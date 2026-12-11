import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  createAuthService,
  createEnvEmailSender,
  normalizeSmtpConfig,
  normalizeSmtpHost,
  OTP_LIFETIME_SECONDS,
  OTP_RESEND_COOLDOWN_SECONDS,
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

  assert.equal(reg.verification_required, true);
  assert.equal(reg.purpose, 'register');
  assert.equal(reg.delivery_mode, 'smtp');
  assert.equal(reg.preview_otp, undefined);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'aarav@example.com');
  assert.equal(sent[0].code, '482913');
  assert.match(sent[0].subject, /Verify your DebugMind account/);

  const auth = await service.verifyEmail({ email: 'aarav@example.com', code: '482913' });
  assert.equal(auth.token_type, 'bearer');
  assert.equal(auth.user.email, 'aarav@example.com');

  const authenticated = service.authenticateBearer(`Bearer ${auth.access_token}`);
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

  assert.equal(retry.verification_required, true);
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

  const updated = service.updateProfile(auth.user.id, {
    name: 'New Name',
    institution: 'MIT',
    role: 'TA',
  });
  assert.equal(updated.name, 'New Name');
  assert.equal(updated.institution, 'MIT');
  assert.equal(updated.role, 'TA');
  assert.equal(updated.email, 'profile@example.com');

  assert.throws(
    () => service.updateProfile(auth.user.id, { name: 'A' }),
    (err: { status?: number }) => err.status === 400,
  );
});

test('login on an already verified user sends a fresh login OTP email and verifies it', async () => {
  const sent: EmailMessage[] = [];
  const codes = ['111222', '774499'];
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
    email: 'priya@example.com',
    password: 'Password1234',
  });

  assert.equal(loginRes.verification_required, true);
  assert.equal(loginRes.purpose, 'login');
  assert.equal(sent.length, 2);
  assert.equal(sent[1].purpose, 'login');
  assert.equal(sent[1].code, '774499');
  assert.match(sent[1].subject, /DebugMind Login OTP: 774499/);

  const verifiedLogin = await service.verifyEmail({
    email: 'priya@example.com',
    code: '774499',
  });
  assert.equal(verifiedLogin.user.email, 'priya@example.com');
  assert.ok(verifiedLogin.access_token.includes('.'));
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

test('normalizes SMTP host URLs, surrounding quotes, and Gmail app password spaces', () => {
  assert.equal(normalizeSmtpHost('https://gmail.com/'), 'smtp.gmail.com');
  assert.equal(normalizeSmtpHost('gmail.com'), 'smtp.gmail.com');
  assert.equal(normalizeSmtpHost('smtp.sendgrid.net'), 'smtp.sendgrid.net');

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
});

test('createEnvEmailSender prioritizes Resend HTTP API over SMTP and sanitizes @gmail.com RESEND_FROM', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const sender = createEnvEmailSender(
    {
      RESEND_API_KEY: 're_test_12345',
      RESEND_FROM: 'parknovaserver@gmail.com',
      SMTP_EMAIL: 'sender@gmail.com',
      SMTP_APP_PASSWORD: 'abcd efgh ijkl mnop',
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




