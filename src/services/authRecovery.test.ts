import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRestoredRegistrationInput } from './authRecovery.ts';
import type { OfflineUserSnapshot } from './offlineDb.ts';

test('buildRestoredRegistrationInput preserves valid offline profile metadata', () => {
  const snapshot: OfflineUserSnapshot = {
    email: 'parknovaserver@gmail.com',
    profile: {
      name: '  Karan Patel  ',
      email: 'parknovaserver@gmail.com',
      institution: '  Delhi Tech  ',
      role: '  Student  ',
    },
    analyses: [],
    attempts: [],
    pilots: [],
    updatedAt: '2026-12-13T00:00:00.000Z',
  };

  const payload = buildRestoredRegistrationInput('  ParkNovaServer@gmail.com ', 'Secret123!', snapshot);
  assert.deepEqual(payload, {
    name: 'Karan Patel',
    email: 'parknovaserver@gmail.com',
    password: 'Secret123!',
    institution: 'Delhi Tech',
    role: 'Student',
  });
});

test('buildRestoredRegistrationInput falls back cleanly when stored name is too short or empty', () => {
  const shortSnapshot: OfflineUserSnapshot = {
    email: 'kp@example.com',
    profile: {
      name: 'A',
      email: 'kp@example.com',
      institution: '',
      role: '',
    },
    analyses: [],
    attempts: [],
    pilots: [],
    updatedAt: '2026-12-13T00:00:00.000Z',
  };

  const payload = buildRestoredRegistrationInput('kp@example.com', 'Secret123!', shortSnapshot);
  assert.equal(payload.name, 'kp');
  assert.equal(payload.role, 'Student');

  const singleCharLocal: OfflineUserSnapshot = {
    ...shortSnapshot,
    email: 'a@example.com',
    profile: {
      name: '',
      email: 'a@example.com',
      institution: '',
      role: '',
    },
  };
  const fallbackPayload = buildRestoredRegistrationInput('a@example.com', 'Secret123!', singleCharLocal);
  assert.equal(fallbackPayload.name, 'DebugMind Learner');
});
