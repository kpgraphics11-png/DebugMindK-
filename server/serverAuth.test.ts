import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAuthService } from './authOtp.ts';
import { createPersistentAppStore } from './persistence.ts';
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  extractAuthHeaderFromRequest,
  isSafeCookieMutation,
  parseCookieHeader,
  resolveQuestionBankItem,
  SESSION_COOKIE_NAME,
} from './serverAuth.ts';

test('direct password auth registers and logs in cleanly into local JSON state file when requireEmailOtp is false', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'debugmind-direct-auth-'));
  try {
    const store1 = await createPersistentAppStore({
      env: { DEBUGMIND_DATA_DIR: tempDir },
      workspaceRoot: tempDir,
    });
    assert.equal(store1.mode, 'file');

    const auth1 = createAuthService({
      store: store1.authStore,
      secret: store1.secret,
      sendEmail: async () => {
        throw new Error('Should not require email sending when requireEmailOtp=false');
      },
      requireEmailOtp: false,
    });

    const reg = await auth1.register({
      name: 'Karan Patel',
      email: 'karan@example.com',
      password: 'Password1234',
      institution: 'NIT Surat',
      role: 'Student',
    });
    assert.equal('access_token' in reg, true);
    if ('access_token' in reg) {
      assert.equal(reg.user.email, 'karan@example.com');
      assert.equal(reg.user.institution, 'NIT Surat');
    }
    await store1.close();

    // Reload JSON file from disk and sign in with password
    const store2 = await createPersistentAppStore({
      env: { DEBUGMIND_DATA_DIR: tempDir },
      workspaceRoot: tempDir,
    });
    const auth2 = createAuthService({
      store: store2.authStore,
      secret: store2.secret,
      sendEmail: async () => ({ mode: 'preview' }),
      requireEmailOtp: false,
    });

    const loginRes = await auth2.login({
      email: 'KARAN@example.com',
      password: 'Password1234',
    });
    assert.equal('access_token' in loginRes, true);
    if ('access_token' in loginRes) {
      const verified = await auth2.authenticateBearer(`Bearer ${loginRes.access_token}`);
      assert.equal(verified.email, 'karan@example.com');
      assert.equal(verified.email_verified, true);
    }

    assert.equal(fs.existsSync(path.join(tempDir, 'state.json')), true);
    await store2.close();
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('cookie session extraction, secure cookie attributes, CSRF mutation checks, and question fallback work properly', () => {
  const token = `${crypto.randomUUID()}.sig`;
  const secureCookie = buildSessionCookieHeader(token, true);
  assert.match(secureCookie, /HttpOnly/);
  assert.match(secureCookie, /Secure/);
  assert.match(secureCookie, /SameSite=None/);
  assert.match(secureCookie, /Partitioned/);

  const cleared = buildClearSessionCookieHeader(true);
  assert.match(cleared, /Max-Age=0/);

  const parsed = parseCookieHeader(`other=1; ${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`);
  assert.equal(parsed[SESSION_COOKIE_NAME], token);

  assert.equal(
    extractAuthHeaderFromRequest({ headers: { cookie: `${SESSION_COOKIE_NAME}=${token}` } }),
    `Bearer ${token}`,
  );
  assert.equal(
    extractAuthHeaderFromRequest({ headers: { authorization: 'Bearer abc', cookie: `${SESSION_COOKIE_NAME}=${token}` } }),
    'Bearer abc',
  );

  assert.equal(
    isSafeCookieMutation({ method: 'POST', headers: { 'x-requested-with': 'DebugMind' } }, new Set()),
    true,
  );
  assert.equal(
    isSafeCookieMutation(
      { method: 'POST', headers: { origin: 'https://evil.example', host: 'app.example' } },
      new Set(),
    ),
    false,
  );
  assert.equal(
    isSafeCookieMutation(
      { method: 'POST', headers: { origin: 'https://app.example', 'x-forwarded-host': 'app.example' } },
      new Set(),
    ),
    true,
  );

  const q = resolveQuestionBankItem('m1-e-1__deadbeef1234');
  assert.ok(q);
  assert.equal(q.id, 'm1-e-1');
});
