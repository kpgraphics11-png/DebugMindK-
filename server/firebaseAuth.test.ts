import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFirebaseTokenVerifier,
  loadValidFirebaseProjectId,
  resolveQuestionBankItem,
} from './firebaseAuth';

test('loadValidFirebaseProjectId ignores remix placeholder and loads real projectId', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dm-fb-test-'));
  try {
    assert.equal(loadValidFirebaseProjectId(tmpDir), null);

    fs.writeFileSync(
      path.join(tmpDir, 'firebase-applet-config.json'),
      JSON.stringify({ projectId: 'remixed-project-id' }),
    );
    assert.equal(loadValidFirebaseProjectId(tmpDir), null);

    fs.writeFileSync(
      path.join(tmpDir, 'firebase-applet-config.json'),
      JSON.stringify({ projectId: 'eloquent-coil-44cnq' }),
    );
    assert.equal(loadValidFirebaseProjectId(tmpDir), 'eloquent-coil-44cnq');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('verifyBearer rejects missing or malformed authorization headers', async () => {
  const verifier = createFirebaseTokenVerifier(process.cwd());
  await assert.rejects(() => verifier.verifyBearer(undefined), { status: 401 });
  await assert.rejects(() => verifier.verifyBearer('Basic abc'), { status: 401 });
  await assert.rejects(() => verifier.verifyBearer('Bearer   '), { status: 401 });
});

test('resolveQuestionBankItem resolves both direct IDs and stateless suffixed question IDs', () => {
  const direct = resolveQuestionBankItem('m1-e-1');
  assert.ok(direct);
  assert.equal(direct.id, 'm1-e-1');

  const suffixed = resolveQuestionBankItem('m1-e-1__deadbeef1234');
  assert.ok(suffixed);
  assert.equal(suffixed.id, 'm1-e-1');

  assert.equal(resolveQuestionBankItem('nonexistent-id__1234'), null);
});
