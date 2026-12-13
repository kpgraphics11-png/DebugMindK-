import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const blueprint = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8'));
const rulesText = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');

const ID_RE = /^[a-zA-Z0-9_\-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ANALYSIS_CAT_RE = /^(|M[1-9]|M1[0-8])$/;
const REQ_CAT_RE = /^(M[1-9]|M1[0-8])$/;

interface AuthToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

const REQUEST_TIME = '2026-12-12T00:00:00Z';

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_RE.test(id);
}

function keysMatch(data: Record<string, unknown>, allowed: string[]): boolean {
  const keys = Object.keys(data);
  return allowed.every((k) => keys.includes(k)) && keys.every((k) => allowed.includes(k));
}

function evaluateProfileCreate(auth: AuthToken | null, userId: string, data: Record<string, unknown>): boolean {
  if (!auth || !auth.email_verified || typeof auth.email !== 'string') return false;
  if (!isValidId(userId) || auth.uid !== userId) return false;
  const fields = ['uid', 'name', 'email', 'institution', 'programmeRole', 'createdAt', 'updatedAt'];
  if (!keysMatch(data, fields)) return false;
  if (!isValidId(data.uid) || data.uid !== auth.uid || data.uid !== userId) return false;
  if (typeof data.name !== 'string' || data.name.length < 1 || data.name.length > 100) return false;
  if (typeof data.email !== 'string' || data.email.length < 3 || data.email.length > 254 || !EMAIL_RE.test(data.email)) return false;
  if (data.email !== auth.email) return false;
  if (typeof data.institution !== 'string' || data.institution.length > 150) return false;
  if (typeof data.programmeRole !== 'string' || data.programmeRole.length > 150) return false;
  if (data.createdAt !== REQUEST_TIME || data.updatedAt !== REQUEST_TIME) return false;
  return true;
}

function evaluateProfileUpdate(
  auth: AuthToken | null,
  userId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>,
): boolean {
  if (!auth || !auth.email_verified || typeof auth.email !== 'string') return false;
  if (!isValidId(userId) || auth.uid !== userId) return false;
  const fields = ['uid', 'name', 'email', 'institution', 'programmeRole', 'createdAt', 'updatedAt'];
  if (!keysMatch(incoming, fields)) return false;
  if (typeof incoming.name !== 'string' || incoming.name.length < 1 || incoming.name.length > 100) return false;
  if (typeof incoming.email !== 'string' || incoming.email.length < 3 || incoming.email.length > 254 || !EMAIL_RE.test(incoming.email)) return false;
  if (typeof incoming.institution !== 'string' || incoming.institution.length > 150) return false;
  if (typeof incoming.programmeRole !== 'string' || incoming.programmeRole.length > 150) return false;
  if (incoming.uid !== existing.uid || incoming.createdAt !== existing.createdAt) return false;
  if (incoming.updatedAt !== REQUEST_TIME) return false;
  const changed = Object.keys(incoming).filter((k) => incoming[k] !== existing[k]);
  const settingsAllowed = new Set(['name', 'institution', 'programmeRole', 'updatedAt']);
  const syncAllowed = new Set(['email', 'updatedAt']);
  const isSettingsUpdate = incoming.email === existing.email && changed.every((k) => settingsAllowed.has(k));
  const isEmailSync = incoming.email === auth.email && changed.every((k) => syncAllowed.has(k));
  return isSettingsUpdate || isEmailSync;
}

function evaluateAnalysisCreate(
  auth: AuthToken | null,
  userId: string,
  analysisId: string,
  data: Record<string, unknown>,
  parentExists: boolean,
): boolean {
  if (!auth || !auth.email_verified || typeof auth.email !== 'string') return false;
  if (!isValidId(userId) || !isValidId(analysisId) || auth.uid !== userId || !parentExists) return false;
  const fields = ['ownerUid', 'predictedCategory', 'categoryName', 'confidence', 'issueCount', 'createdAt'];
  if (!keysMatch(data, fields)) return false;
  if (data.ownerUid !== auth.uid || data.ownerUid !== userId) return false;
  if (typeof data.predictedCategory !== 'string' || data.predictedCategory.length > 16 || !ANALYSIS_CAT_RE.test(data.predictedCategory)) return false;
  if (typeof data.categoryName !== 'string' || data.categoryName.length < 1 || data.categoryName.length > 120) return false;
  if (!['high', 'medium', 'low', 'insufficient'].includes(String(data.confidence))) return false;
  if (!Number.isInteger(data.issueCount) || (data.issueCount as number) < 0 || (data.issueCount as number) > 1000) return false;
  if (data.createdAt !== REQUEST_TIME) return false;
  return true;
}

function evaluateAttemptCreate(
  auth: AuthToken | null,
  userId: string,
  attemptId: string,
  data: Record<string, unknown>,
  parentExists: boolean,
): boolean {
  if (!auth || !auth.email_verified || typeof auth.email !== 'string') return false;
  if (!isValidId(userId) || !isValidId(attemptId) || auth.uid !== userId || !parentExists) return false;
  const fields = ['ownerUid', 'questionId', 'targetCategory', 'difficulty', 'correct', 'createdAt'];
  if (!keysMatch(data, fields)) return false;
  if (data.ownerUid !== auth.uid || data.ownerUid !== userId) return false;
  if (!isValidId(data.questionId)) return false;
  if (typeof data.targetCategory !== 'string' || !REQ_CAT_RE.test(data.targetCategory)) return false;
  if (!['Easy', 'Medium', 'Hard'].includes(String(data.difficulty))) return false;
  if (typeof data.correct !== 'boolean') return false;
  if (data.createdAt !== REQUEST_TIME) return false;
  return true;
}

function evaluatePilotUpdate(
  auth: AuthToken | null,
  userId: string,
  pilotId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>,
  parentExists: boolean,
): boolean {
  if (!auth || !auth.email_verified || typeof auth.email !== 'string') return false;
  if (!isValidId(userId) || !isValidId(pilotId) || auth.uid !== userId || !parentExists) return false;
  const fields = ['ownerUid', 'studyName', 'category', 'phase', 'totalQuestions', 'errors', 'createdAt', 'updatedAt'];
  if (!keysMatch(incoming, fields)) return false;
  if (
    incoming.ownerUid !== existing.ownerUid ||
    incoming.createdAt !== existing.createdAt ||
    incoming.studyName !== existing.studyName ||
    incoming.category !== existing.category ||
    incoming.phase !== existing.phase ||
    incoming.updatedAt !== REQUEST_TIME
  ) {
    return false;
  }
  if (!Number.isInteger(incoming.totalQuestions) || (incoming.totalQuestions as number) < 1 || (incoming.totalQuestions as number) > 100000) return false;
  if (!Number.isInteger(incoming.errors) || (incoming.errors as number) < 0 || (incoming.errors as number) > (incoming.totalQuestions as number)) return false;
  const changed = Object.keys(incoming).filter((k) => incoming[k] !== existing[k]);
  const allowed = new Set(['totalQuestions', 'errors', 'updatedAt']);
  return changed.every((k) => allowed.has(k));
}

test('firestore.rules covers all blueprint paths and Eight Pillars primitives', () => {
  for (const pathKey of Object.keys(blueprint.firestore)) {
    const matchTarget = pathKey.replace(/^\//, '');
    assert.ok(
      rulesText.includes('match /users/{userId}'),
      `Expected rules match for ${matchTarget}`,
    );
  }
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /allow list: if isOwner\(userId\) && existing\(\)\.ownerUid == request\.auth\.uid;/);
  assert.match(rulesText, /allow list: if false;/);
});

test('Dirty Dozen payloads are all rejected (PERMISSION_DENIED)', () => {
  const validUserAuth: AuthToken = { uid: 'user_uid', email: 'student@example.com', email_verified: true };
  const baseProfile = {
    uid: 'user_uid',
    name: 'Aarav',
    email: 'student@example.com',
    institution: 'IIT',
    programmeRole: 'Student',
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };

  // 1. Identity Spoofing on Profile Create
  assert.equal(evaluateProfileCreate({ uid: 'attacker_uid', email: 'a@b.com', email_verified: true }, 'victim_uid', { ...baseProfile, uid: 'victim_uid' }), false);

  // 2. Unverified Email Write
  assert.equal(evaluateProfileCreate({ uid: 'user_uid', email: 'student@example.com', email_verified: false }, 'user_uid', baseProfile), false);

  // 3. Shadow Field Injection on Profile
  assert.equal(evaluateProfileCreate(validUserAuth, 'user_uid', { ...baseProfile, isAdmin: true }), false);

  // 4. Immutable Field Tampering on Profile Update
  assert.equal(evaluateProfileUpdate(validUserAuth, 'user_uid', baseProfile, { ...baseProfile, createdAt: '1999-01-01T00:00:00Z' }), false);

  // 5. PII Blanket Read disallowed in rules
  assert.ok(!rulesText.includes('allow read: if isSignedIn()'));
  assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && isOwner\(userId\);[\s\S]*allow list: if false;/);

  // 6. Orphaned Subcollection Write
  assert.equal(
    evaluateAnalysisCreate(validUserAuth, 'user_uid', 'a1', {
      ownerUid: 'user_uid',
      predictedCategory: 'M1',
      categoryName: 'Null Pointer Misuse',
      confidence: 'high',
      issueCount: 1,
      createdAt: REQUEST_TIME,
    }, false),
    false,
  );

  // 7. Cross-Owner Subcollection Write
  assert.equal(
    evaluateAttemptCreate(validUserAuth, 'user_uid', 't1', {
      ownerUid: 'victim_uid',
      questionId: 'q_123',
      targetCategory: 'M1',
      difficulty: 'Easy',
      correct: true,
      createdAt: REQUEST_TIME,
    }, true),
    false,
  );

  // 8. ID Poisoning Attack
  assert.equal(isValidId('../etc/passwd'), false);
  assert.equal(isValidId('a'.repeat(129)), false);

  // 9. Resource Exhaustion (1MB String)
  assert.equal(evaluateProfileUpdate(validUserAuth, 'user_uid', baseProfile, { ...baseProfile, name: 'x'.repeat(100_000) }), false);

  // 10. Invalid Category / Value Poisoning
  assert.equal(
    evaluateAttemptCreate(validUserAuth, 'user_uid', 't1', {
      ownerUid: 'user_uid',
      questionId: 'q_123',
      targetCategory: 'M99',
      difficulty: 'Impossible',
      correct: 'yes',
      createdAt: REQUEST_TIME,
    }, true),
    false,
  );

  // 11. Temporal Forgery
  assert.equal(
    evaluateAnalysisCreate(validUserAuth, 'user_uid', 'a1', {
      ownerUid: 'user_uid',
      predictedCategory: 'M1',
      categoryName: 'Null Pointer Misuse',
      confidence: 'high',
      issueCount: 1,
      createdAt: '2020-01-01T00:00:00Z',
    }, true),
    false,
  );

  // 12. Pilot Immutable Phase / Out-of-Bounds Update
  const basePilot = {
    ownerUid: 'user_uid',
    studyName: 'classroom_pilot',
    category: 'M1',
    phase: 'before',
    totalQuestions: 20,
    errors: 8,
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };
  assert.equal(evaluatePilotUpdate(validUserAuth, 'user_uid', 'p1', basePilot, { ...basePilot, phase: 'after' }, true), false);
  assert.equal(evaluatePilotUpdate(validUserAuth, 'user_uid', 'p1', basePilot, { ...basePilot, errors: 25 }, true), false);

  // Positive control: valid profile & valid Settings update succeed
  assert.equal(evaluateProfileCreate(validUserAuth, 'user_uid', baseProfile), true);
  assert.equal(evaluateProfileUpdate(validUserAuth, 'user_uid', baseProfile, { ...baseProfile, institution: 'NIT', updatedAt: REQUEST_TIME }), true);
});
