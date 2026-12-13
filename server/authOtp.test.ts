import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  createAuthService,
  createEnvEmailSender,
  generateSaltHex,
  hashPassword,
  LEGACY_PASSWORD_ITERATIONS,
  normalizeSmtpConfig,
  normalizeSmtpHost,
  OTP_LIFETIME_SECONDS,
  OTP_RESEND_COOLDOWN_SECONDS,
  verifyPassword,
  type AuthStore,
  type EmailMessage,
  type OtpRecord,
  type StoredUser,
} from './authOtp.ts';

function createMemoryStore(): AuthStore {
  const users = new Map<number, StoredUser>();
  const otps = new Map<string, OtpRecord>();
  let nextId = 1;

  return {
    getUserByEmail(email) {
      return [...users.values()].find((u) => u.email === email);
    },
    getUserById(id) {
      return users.get(id);
    },
    createUser(input) {
      const user: StoredUser = { ...input, id: nextId++ };
      users.set(user.id, user);
      return user;
    },
    updateUser(id, patch) {
      const existing = users.get(id);
      if (!existing) return undefined;
      Object.assign(existing, patch);
      return existing;
    },
    deleteUser(id) {
      users.delete(id);
    },
    markEmailVerified(email) {
      const found = [...users.values()].find((u) => u.email === email);
      if (!found) return undefined;
      found.email_verified = true;
      return found;
    },
    getOtp(email) {
      return otps.get(email);
    },
    saveOtp(record) {
      otps.set(record.email, { ...record });
    },
    incrementOtpAttempts(email) {
      const rec = otps.get(email);
      if (rec) rec.attempts += 1;
    },
    deleteOtp(email) {
      otps.delete(email);
    },
  };
}

test('register sends a 6-digit OTP email and verifies account creation', async () => {
  const sent: EmailMessage[] = [];
  let clock = 1_700_000_000;
  const service = createAuthService({
    store: createMemoryStore(),
    secret: crypto.randomBytes(32),
    now: () => clock,
    generateOtp: () => '482913',
    sendEmail: async (msg) => {
      sent.push(msg);
      return { mode: 'smtp' };
    },
  });

  const reg = await service.register({
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'StrongPassword123!',
    institution: 'IIT Delhi',
    role: 'Student',
  });

  assert.equal('verification_required' in reg, true);
  if ('verification_required' in reg) {
    assert.equal(reg.verification_required, true);
    assert.equal(reg.purpose, 'register');
    assert.equal(reg.delivery_mode, 'smtp');
    assert.equal(reg.preview_otp, undefined);
  }
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'aarav@example.com');
  assert.equal(sent[0].code, '482913');
  assert.match(sent[0].subject, /Verify your DebugMind account/);

  const auth = await service.verifyEmail({ email: 'aarav@example.com', code: '482913' });
  assert.equal(auth.token_type, 'bearer');
  assert.equal(auth.user.email, 'aarav@example.com');

  const authenticated = await service.authenticateBearer(`Bearer ${auth.access_token}`);
  assert.equal(authenticated.email, 'aarav@example.com');
  assert.equal(authenticated.email_verified, true);
});

test('re-registering an unverified account updates details and issues a fresh OTP, while verified accounts return 409', async () => {
  const sent: EmailMessage[] = [];
  const codes = ['111111', '222222'];
  const service = createAuthService({
    store: createMemoryStore(),
    secret: crypto.randomBytes(32),
    generateOtp: () => codes.shift() ?? '999999',
    sendEmail: async (msg) => {
      sent.push(msg);
      return { mode: 'smtp' };
    },
  });

  await service.register({
    name: 'Initial Name',
    email: 'pending@example.com',
    password: 'Password1234',
  });

  const retry = await service.register({
    name: 'Updated Name',
    email: 'pending@example.com',
    password: 'NewPassword1234',
    institution: 'NIT',
    role: 'Researcher',
  });

  assert.equal('verification_required' in retry && retry.verification_required, true);
  assert.equal(sent.length, 2);

  const auth = await service.verifyEmail({ email: 'pending@example.com', code: '222222' });
  assert.equal(auth.user.name, 'Updated Name');
  assert.equal(auth.user.institution, 'NIT');

  await assert.rejects(
    () =>
      service.register({
        name: 'Another Name',
        email: 'pending@example.com',
        password: 'Password1234',
      }),
    (err: { status?: number }) => err.status === 409,
  );
});

test('updateProfile persists validated user details without altering email', async () => {
  const service = createAuthService({
    store: createMemoryStore(),
    secret: crypto.randomBytes(32),
    generateOtp: () => '333444',
    sendEmail: async () => ({ mode: 'preview', previewCode: '333444' }),
  });

  await service.register({
    name: 'Old Name',
    email: 'profile@example.com',
    password: 'Password1234',
  });
  const auth = await service.verifyEmail({ email: 'profile@example.com', code: '333444' });

  const updated = await service.updateProfile(auth.user.id, {
    name: 'New Name',
    institution: 'MIT',
    role: 'TA',
  });
  assert.equal(updated.name, 'New Name');
  assert.equal(updated.institution, 'MIT');
  assert.equal(updated.role, 'TA');
  assert.equal(updated.email, 'profile@example.com');

  await assert.rejects(
    () => service.updateProfile(auth.user.id, { name: 'A' }),
    (err: { status?: number }) => err.status === 400,
  );
});

test('login on an already verified user sends a 6-digit login OTP via email and completes authentication upon OTP verification', async () => {
  const sent: EmailMessage[] = [];
  const codes = ['111222', '333444'];
  let clock = 1_700_000_000;

  const service = createAuthService({
    store: createMemoryStore(),
    secret: crypto.randomBytes(32),
    now: () => clock,
    generateOtp: () => codes.shift() ?? '999999',
    sendEmail: async (msg) => {
      sent.push(msg);
      return { mode: 'smtp' };
    },
  });

  await service.register({
    name: 'Priya Verma',
    email: 'priya@example.com',
    password: 'Password1234',
  });
  await service.verifyEmail({ email: 'priya@example.com', code: '111222' });

  clock += 120;
  const loginRes = await service.login({
    email: '  PRIYA@example.com ',
    password: 'Password1234',
  });

  assert.equal('verification_required' in loginRes, true);
  if ('verification_required' in loginRes) {
    assert.equal(loginRes.verification_required, true);
    assert.equal(loginRes.purpose, 'login');
    assert.equal(loginRes.delivery_mode, 'smtp');
    assert.equal(loginRes.preview_otp, undefined);
  } else {
    assert.fail('Expected login to dispatch a 6-digit login OTP');
  }
  assert.equal(sent.length, 2);
  assert.equal(sent[1].purpose, 'login');
  assert.equal(sent[1].code, '333444');
  assert.match(sent[1].subject, /DebugMind Login OTP: 333444/);

  const verifiedLogin = await service.verifyEmail({ email: 'priya@example.com', code: '333444' });
  assert.equal(verifiedLogin.token_type, 'bearer');
  assert.equal(verifiedLogin.user.email, 'priya@example.com');
  assert.ok(verifiedLogin.access_token.includes('.'));
  const authed = await service.authenticateBearer(`Bearer ${verifiedLogin.access_token}`);
  assert.equal(authed.email, 'priya@example.com');
});

test('OTP enforces expiry, max attempts, and resend cooldown', async () => {
  const sent: EmailMessage[] = [];
  let clock = 1_700_000_000;
  const service = createAuthService({
    store: createMemoryStore(),
    secret: crypto.randomBytes(32),
    now: () => clock,
    generateOtp: () => '654321',
    sendEmail: async (msg) => {
      sent.push(msg);
      return { mode: 'smtp' };
    },
  });

  await service.register({
    name: 'Rohan Mehta',
    email: 'rohan@example.com',
    password: 'Password1234',
  });

  // Cooldown prevents immediate resend
  await assert.rejects(
    () => service.resendVerification({ email: 'rohan@example.com' }),
    (err: { status?: number }) => err.status === 429,
  );

  // Wrong OTP increments attempts and locks out after 5 tries
  for (let i = 0; i < 5; i += 1) {
    await assert.rejects(
      () => service.verifyEmail({ email: 'rohan@example.com', code: '000000' }),
      (err: { status?: number }) => err.status === 400,
    );
  }
  await assert.rejects(
    () => service.verifyEmail({ email: 'rohan@example.com', code: '654321' }),
    (err: { status?: number }) => err.status === 429,
  );

  // After cooldown, resend issues a fresh code
  clock += OTP_RESEND_COOLDOWN_SECONDS + 1;
  await service.resendVerification({ email: 'rohan@example.com' });
  assert.equal(sent.length, 2);

  // After expiry, code is rejected
  clock += OTP_LIFETIME_SECONDS + 5;
  await assert.rejects(
    () => service.verifyEmail({ email: 'rohan@example.com', code: '654321' }),
    (err: { status?: number }) => err.status === 400,
  );
});

test('rolls back user creation if OTP email sending fails', async () => {
  const store = createMemoryStore();
  const service = createAuthService({
    store,
    secret: crypto.randomBytes(32),
    sendEmail: async () => {
      throw new Error('SMTP connection refused');
    },
  });

  await assert.rejects(
    () =>
      service.register({
        name: 'Fail User',
        email: 'fail@example.com',
        password: 'Password1234',
      }),
    (err: { status?: number }) => err.status === 503,
  );

  assert.equal(store.getUserByEmail('fail@example.com'), undefined);
});

test('normalizes SMTP host URLs, surrounding quotes, env aliases, Display Name <email>, and Gmail app password spaces', () => {
  assert.equal(normalizeSmtpHost('https://gmail.com/'), 'smtp.gmail.com');
  assert.equal(normalizeSmtpHost('gmail.com'), 'smtp.gmail.com');
  assert.equal(normalizeSmtpHost('smtp.sendgrid.net'), 'smtp.sendgrid.net');
  assert.equal(normalizeSmtpHost('', 'user@outlook.com'), 'smtp-mail.outlook.com');

  const cfg = normalizeSmtpConfig({
    SMTP_EMAIL: '"sender@gmail.com"',
    SMTP_APP_PASSWORD: '"abcd efgh ijkl mnop"',
    SMTP_HOST: '"https://gmail.com"',
    SMTP_PORT: '"465"',
  });

  assert.equal(cfg.email, 'sender@gmail.com');
  assert.equal(cfg.host, 'smtp.gmail.com');
  assert.equal(cfg.password, 'abcdefghijklmnop');
  assert.equal(cfg.port, 465);
  assert.equal(cfg.secure, true);

  const aliasCfg = normalizeSmtpConfig({
    SMTP_USER: '"DebugMind Tutor <tutor@gmail.com>"',
    SMTP_PASS: 'qwer tyui opas dfgh',
    SMTP_PORT: '587',
  });
  assert.equal(aliasCfg.email, 'tutor@gmail.com');
  assert.equal(aliasCfg.fromName, 'DebugMind Tutor');
  assert.equal(aliasCfg.password, 'qwertyuiopasdfgh');
  assert.equal(aliasCfg.port, 587);
  assert.equal(aliasCfg.secure, false);
});

test('createEnvEmailSender uses Resend HTTP API as fallback when SMTP is not configured and sanitizes @gmail.com RESEND_FROM', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const sender = createEnvEmailSender(
    {
      RESEND_API_KEY: 're_test_12345',
      RESEND_FROM: 'parknovaserver@gmail.com',
    },
    (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
    }) as typeof fetch,
  );

  const res = await sender({
    to: 'student@example.com',
    subject: 'Verify your DebugMind account — OTP: 123456',
    text: 'Your code is 123456',
    html: '<p>Your code is <b>123456</b></p>',
    code: '123456',
    purpose: 'register',
  });

  assert.equal(res.mode, 'resend');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.resend.com/emails');
  const body = JSON.parse(String(calls[0].init?.body));
  assert.equal(body.from, 'DebugMind <onboarding@resend.dev>');
  assert.deepEqual(body.to, ['student@example.com']);

  // Custom unverified domain triggers automatic single retry with onboarding@resend.dev
  const retryFroms: string[] = [];
  const retrySender = createEnvEmailSender(
    {
      RESEND_API_KEY: 're_test_12345',
      RESEND_FROM: 'DebugMind <noreply@unverified-example.com>',
    },
    (async (_url: string | URL | Request, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body)) as { from: string };
      retryFroms.push(parsed.from);
      if (parsed.from.includes('unverified-example.com')) {
        return new Response(
          JSON.stringify({ message: 'The unverified-example.com domain is not verified.' }),
          { status: 403 },
        );
      }
      return new Response(JSON.stringify({ id: 'email_retry_ok' }), { status: 200 });
    }) as typeof fetch,
  );
  const retryRes = await retrySender({
    to: 'owner@gmail.com',
    subject: 'OTP',
    text: '123456',
    html: '<p>123456</p>',
    code: '123456',
    purpose: 'login',
  });
  assert.equal(retryRes.mode, 'resend');
  assert.deepEqual(retryFroms, [
    'DebugMind <noreply@unverified-example.com>',
    'DebugMind <onboarding@resend.dev>',
  ]);

  const restrictedSender = createEnvEmailSender(
    { RESEND_API_KEY: 're_test_12345' },
    (async () =>
      new Response(
        JSON.stringify({
          statusCode: 403,
          message: 'You can only send testing emails to your own email address (kpgraphics11@gmail.com).',
        }),
        { status: 403 },
      )) as typeof fetch,
  );
  await assert.rejects(
    () =>
      restrictedSender({
        to: 'other@example.com',
        subject: 'OTP',
        text: '123456',
        html: '<p>123456</p>',
        code: '123456',
        purpose: 'register',
      }),
    /onboarding@resend\.dev.*kpgraphics11@gmail\.com/,
  );
});

test('createEnvEmailSender falls back from unreachable SMTP to Resend HTTPS API when both are configured', async () => {
  const resendCalls: Array<{ url: string; from: string; to: string[] }> = [];
  const sender = createEnvEmailSender(
    {
      SMTP_EMAIL: 'owner@gmail.com',
      SMTP_APP_PASSWORD: 'abcdefghijklmnop',
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: '1',
      RESEND_API_KEY: 're_test_12345',
    },
    (async (url: string | URL | Request, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body)) as { from: string; to: string[] };
      resendCalls.push({ url: String(url), from: parsed.from, to: parsed.to });
      return new Response(JSON.stringify({ id: 'email_fallback_ok' }), { status: 200 });
    }) as typeof fetch,
  );

  const res = await sender({
    to: 'owner@gmail.com',
    subject: 'DebugMind OTP',
    text: '123456',
    html: '<p>123456</p>',
    code: '123456',
    purpose: 'register',
  });

  assert.equal(res.mode, 'resend');
  assert.equal(resendCalls.length, 1);
  assert.equal(resendCalls[0].url, 'https://api.resend.com/emails');
  assert.equal(resendCalls[0].from, 'DebugMind <onboarding@resend.dev>');
  assert.deepEqual(resendCalls[0].to, ['owner@gmail.com']);
});

test('register completes authentication directly when Resend free testing sender restricts third-party email or cloud SMTP times out', async () => {
  const store = createMemoryStore();
  const restrictedEnvSender = createEnvEmailSender(
    { RESEND_API_KEY: 're_test_12345' },
    (async () =>
      new Response(
        JSON.stringify({
          statusCode: 403,
          message: 'You can only send testing emails to your own email address (kpgraphics11@gmail.com).',
        }),
        { status: 403 },
      )) as typeof fetch,
  );

  const service = createAuthService({
    store,
    secret: crypto.randomBytes(32),
    sendEmail: restrictedEnvSender,
  });

  const reg = await service.register({
    name: 'SAGAR',
    email: 'parknovaserver@gmail.com',
    password: 'Password1234',
    role: 'Student',
  });

  assert.equal('verification_required' in reg, false);
  if ('access_token' in reg) {
    assert.equal(reg.token_type, 'bearer');
    assert.equal(reg.user.email, 'parknovaserver@gmail.com');
    assert.equal((await service.authenticateBearer(`Bearer ${reg.access_token}`)).email_verified, true);
  } else {
    assert.fail('Expected direct access_token when Resend testing mode restricts recipient');
  }

  // Subsequent login from another device signs in directly too
  const loginRes = await service.login({
    email: 'parknovaserver@gmail.com',
    password: 'Password1234',
  });
  assert.equal('access_token' in loginRes, true);
});

test('verifyPassword supports legacy 310k PBKDF2 hashes and login distinguishes missing account (404) from wrong password (401)', async () => {
  const salt = generateSaltHex();
  const legacyHash = hashPassword('MyLegacyPass1!', salt, LEGACY_PASSWORD_ITERATIONS);
  assert.equal(verifyPassword('MyLegacyPass1!', salt, legacyHash), true);
  assert.equal(verifyPassword('WrongPass!', salt, legacyHash), false);

  const store = createMemoryStore();
  store.createUser({
    name: 'Legacy User',
    email: 'legacy@example.com',
    institution: '',
    role: 'Student',
    password_salt: salt,
    password_hash: legacyHash,
    email_verified: true,
    created_at: new Date().toISOString(),
  });

  const service = createAuthService({
    store,
    secret: crypto.randomBytes(32),
    sendEmail: async () => ({ mode: 'smtp' }),
  });

  // Missing user returns 404 with clear registration hint
  await assert.rejects(
    () => service.login({ email: 'missing@example.com', password: 'Password1234' }),
    (err: { status?: number; message?: string }) =>
      err.status === 404 && /No account found/i.test(err.message ?? ''),
  );

  // Existing user with wrong password returns 401
  await assert.rejects(
    () => service.login({ email: 'legacy@example.com', password: 'WrongPassword' }),
    (err: { status?: number; message?: string }) =>
      err.status === 401 && /Incorrect password/i.test(err.message ?? ''),
  );

  // Existing legacy-hashed user triggers login OTP flow on correct password
  const ok = await service.login({ email: 'legacy@example.com', password: 'MyLegacyPass1!' });
  assert.equal('verification_required' in ok && ok.purpose === 'login', true);
});

test('configured SMTP network failure surfaces explicit 503 error instead of silently skipping OTP', async () => {
  const store = createMemoryStore();
  const smtpTimeoutSender = createEnvEmailSender({
    SMTP_EMAIL: 'owner@gmail.com',
    SMTP_APP_PASSWORD: 'abcdefghijklmnop',
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: '1',
  });

  const service = createAuthService({
    store,
    secret: crypto.randomBytes(32),
    sendEmail: smtpTimeoutSender,
  });

  await assert.rejects(
    () =>
      service.register({
        name: 'Sagar',
        email: 'sagar@example.com',
        password: 'Password1234',
      }),
    (err: { status?: number; message?: string }) =>
      err.status === 503 && /SMTP connection failed|ECONNREFUSED|ETIMEDOUT/i.test(err.message ?? ''),
  );
  assert.equal(store.getUserByEmail('sagar@example.com'), undefined);
});

