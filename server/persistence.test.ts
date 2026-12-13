import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createAuthService } from './authOtp.ts';
import {
  buildPoolConfig,
  createPersistentAppStore,
  resolveDatabaseUrl,
} from './persistence.ts';

test('resolveDatabaseUrl supports common Postgres env aliases and strips quotes', () => {
  assert.equal(
    resolveDatabaseUrl({ DATABASE_URL: ' "postgresql://user:pass@db.example.com:5432/app" ' }),
    'postgresql://user:pass@db.example.com:5432/app',
  );
  assert.equal(
    resolveDatabaseUrl({ POSTGRES_URL: 'postgres://user:pass@neon.tech/neondb' }),
    'postgres://user:pass@neon.tech/neondb',
  );
  assert.equal(resolveDatabaseUrl({}), '');
});

test('buildPoolConfig enables TLS for remote databases and disables it for localhost or sslmode=disable', () => {
  const remote = buildPoolConfig('postgresql://u:p@ep-cool-host.us-east-2.aws.neon.tech/neondb');
  assert.deepEqual(remote.ssl, { rejectUnauthorized: false });

  const local = buildPoolConfig('postgresql://postgres:postgres@localhost:5432/debugmind');
  assert.equal(local.ssl, false);

  const disabled = buildPoolConfig('postgresql://u:p@db.internal:5432/debugmind?sslmode=disable');
  assert.equal(disabled.ssl, false);
});

test('createPersistentAppStore persists verified users, secret, analyses, and attempts across store restarts', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'debugmind-persist-test-'));
  try {
    const store1 = await createPersistentAppStore({
      env: { DEBUGMIND_DATA_DIR: tempDir },
      workspaceRoot: tempDir,
    });
    assert.equal(store1.mode, 'file');

    const auth1 = createAuthService({
      store: store1.authStore,
      secret: store1.secret,
      generateOtp: () => '123456',
      sendEmail: async () => ({ mode: 'smtp' }),
    });

    await auth1.register({
      name: 'Sagar',
      email: 'persist-user@example.com',
      password: 'Password1234',
      institution: 'IIT',
      role: 'Student',
    });
    const verified = await auth1.verifyEmail({
      email: 'persist-user@example.com',
      code: '123456',
    });
    await store1.addAnalysis({
      id: 'a1',
      user_id: verified.user.id,
      submitted_at: '2026-12-12T00:00:00.000Z',
      predicted_category: 'M1',
      category_name: 'Null Pointer Misuse',
      confidence: 'high',
      issue_count: 1,
    });
    await store1.close();

    // Simulate container/server restart loading from the same persistent directory
    const store2 = await createPersistentAppStore({
      env: { DEBUGMIND_DATA_DIR: tempDir },
      workspaceRoot: tempDir,
    });
    const auth2 = createAuthService({
      store: store2.authStore,
      secret: store2.secret,
      generateOtp: () => '654321',
      sendEmail: async () => ({ mode: 'smtp' }),
    });

    const authed = await auth2.authenticateBearer(`Bearer ${verified.access_token}`);
    assert.equal(authed.email, 'persist-user@example.com');
    assert.equal(store2.state.analyses.length, 1);

    const loginRes = await auth2.login({
      email: 'persist-user@example.com',
      password: 'Password1234',
    });
    assert.equal('verification_required' in loginRes && loginRes.purpose === 'login', true);
    await store2.close();
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('createPersistentAppStore defaults to workspaceRoot/.debugmind-data/state.json when DEBUGMIND_DATA_DIR is unset', async () => {
  const workspaceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'debugmind-workspace-'));
  try {
    const store = await createPersistentAppStore({
      env: {},
      workspaceRoot: workspaceDir,
    });
    assert.equal(store.mode, 'file');
    assert.equal(store.dataFile, path.join(workspaceDir, '.debugmind-data', 'state.json'));
    await store.close();
  } finally {
    fs.rmSync(workspaceDir, { recursive: true, force: true });
  }
});

