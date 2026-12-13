import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '@/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';
import type { AnalysisResult, Difficulty } from '@/types';
import type {
  StoredAnalysisSummary,
  StoredAttemptSummary,
  StoredPilotSummary,
} from './progressAnalytics';

export interface FirestoreUserProfile {
  uid: string;
  name: string;
  email: string;
  institution: string;
  role: string;
}

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const VALID_CATEGORIES = new Set(
  Array.from({ length: 18 }, (_, idx) => `M${idx + 1}`),
);
const VALID_CONFIDENCE = new Set(['high', 'medium', 'low', 'insufficient']);
const VALID_DIFFICULTY = new Set<Difficulty>(['Easy', 'Medium', 'Hard']);

function clampText(value: unknown, maxLength: number, fallback = ''): string {
  const cleaned = typeof value === 'string' ? value.trim() : fallback;
  return cleaned.slice(0, maxLength);
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  if (cleaned && ID_PATTERN.test(cleaned)) return cleaned;
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`.slice(0, 128);
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function buildPilotDocId(studyName: string, category: string, phase: 'before' | 'after'): string {
  const safeStudy = studyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'study';
  let hash = 2166136261;
  const rawKey = `${studyName}::${category}::${phase}`;
  for (let i = 0; i < rawKey.length; i += 1) {
    hash ^= rawKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hexHash = (hash >>> 0).toString(16).padStart(8, '0');
  return sanitizeId(`${safeStudy}_${category}_${phase}_${hexHash}`, 'pilot');
}

interface UserDataCache {
  uid: string;
  analyses?: { data: StoredAnalysisSummary[]; fetchedAt: number; promise?: Promise<StoredAnalysisSummary[]> };
  attempts?: { data: StoredAttemptSummary[]; fetchedAt: number; promise?: Promise<StoredAttemptSummary[]> };
  pilots?: { data: StoredPilotSummary[]; fetchedAt: number; promise?: Promise<StoredPilotSummary[]> };
}

const CACHE_TTL_MS = 2500;
let userCache: UserDataCache | null = null;

function getCache(uid: string): UserDataCache {
  if (!userCache || userCache.uid !== uid) {
    userCache = { uid };
  }
  return userCache;
}

export function clearFirestoreUserCache(): void {
  userCache = null;
}

export function requireCurrentUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required. Please sign in with Google.');
  }
  return uid;
}

export async function ensureUserProfileDoc(
  firebaseUser: User,
  fallbackProfile?: { name?: string; institution?: string; role?: string },
): Promise<FirestoreUserProfile> {
  const uid = firebaseUser.uid;
  const docPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  const verifiedEmail = clampText(firebaseUser.email, 254, '');
  if (!verifiedEmail) {
    throw new Error('Account did not provide a verified email address.');
  }

  const fallbackName = clampText(
    fallbackProfile?.name || firebaseUser.displayName || verifiedEmail.split('@')[0] || 'DebugMind Learner',
    100,
    'DebugMind Learner',
  );

  if (!existingSnap.exists()) {
    const newProfile = {
      uid,
      name: fallbackName,
      email: verifiedEmail,
      institution: clampText(fallbackProfile?.institution, 150, ''),
      programmeRole: clampText(fallbackProfile?.role, 150, 'Student') || 'Student',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return {
      uid,
      name: newProfile.name,
      email: newProfile.email,
      institution: newProfile.institution,
      role: newProfile.programmeRole,
    };
  }

  const data = existingSnap.data();
  const currentEmail = clampText(data.email, 254);
  if (currentEmail !== verifiedEmail) {
    try {
      await updateDoc(userRef, {
        email: verifiedEmail,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  return {
    uid,
    name: clampText(data.name, 100, fallbackName),
    email: verifiedEmail,
    institution: clampText(data.institution, 150, ''),
    role: clampText(data.programmeRole, 150, 'Student'),
  };
}

export async function updateUserProfileDoc(patch: {
  name: string;
  institution: string;
  role: string;
}): Promise<FirestoreUserProfile> {
  const uid = requireCurrentUid();
  const email = clampText(auth.currentUser?.email, 254);
  const name = clampText(patch.name, 100);
  if (name.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  const institution = clampText(patch.institution, 150);
  const programmeRole = clampText(patch.role, 150);

  const docPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name,
      institution,
      programmeRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }

  return {
    uid,
    name,
    email,
    institution,
    role: programmeRole,
  };
}

export async function fetchUserAnalyses(force = false): Promise<StoredAnalysisSummary[]> {
  const uid = requireCurrentUid();
  const cache = getCache(uid);
  const now = Date.now();
  if (!force && cache.analyses?.promise) return cache.analyses.promise;
  if (!force && cache.analyses && now - cache.analyses.fetchedAt < CACHE_TTL_MS) {
    return cache.analyses.data;
  }

  const path = `users/${uid}/analyses`;
  const promise = (async () => {
    try {
      const q = query(
        collection(db, 'users', uid, 'analyses'),
        where('ownerUid', '==', uid),
        limit(300),
      );
      const snap = await getDocs(q);
      const items: StoredAnalysisSummary[] = snap.docs
        .map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          const rawCat = clampText(data.predictedCategory, 16);
          return {
            id: d.id,
            submitted_at: timestampToIso(data.createdAt),
            predicted_category: rawCat ? rawCat : null,
            category_name: clampText(data.categoryName, 120, 'Uncategorized'),
            confidence: clampText(data.confidence, 16, 'low'),
            issue_count: typeof data.issueCount === 'number' ? data.issueCount : 0,
          };
        })
        .sort((a, b) => (b.submitted_at || '').localeCompare(a.submitted_at || ''));
      cache.analyses = { data: items, fetchedAt: Date.now() };
      return items;
    } catch (error) {
      cache.analyses = undefined;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  })();

  cache.analyses = { data: cache.analyses?.data ?? [], fetchedAt: 0, promise };
  return promise;
}

export async function fetchUserAttempts(force = false): Promise<StoredAttemptSummary[]> {
  const uid = requireCurrentUid();
  const cache = getCache(uid);
  const now = Date.now();
  if (!force && cache.attempts?.promise) return cache.attempts.promise;
  if (!force && cache.attempts && now - cache.attempts.fetchedAt < CACHE_TTL_MS) {
    return cache.attempts.data;
  }

  const path = `users/${uid}/attempts`;
  const promise = (async () => {
    try {
      const q = query(
        collection(db, 'users', uid, 'attempts'),
        where('ownerUid', '==', uid),
        limit(500),
      );
      const snap = await getDocs(q);
      const items: StoredAttemptSummary[] = snap.docs
        .map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          const diffRaw = String(data.difficulty ?? 'Medium');
          const difficulty: Difficulty = VALID_DIFFICULTY.has(diffRaw as Difficulty)
            ? (diffRaw as Difficulty)
            : 'Medium';
          return {
            id: d.id,
            question_id: clampText(data.questionId, 128, d.id),
            target_category: clampText(data.targetCategory, 16, 'M1'),
            difficulty,
            correct: Boolean(data.correct),
            submitted_at: timestampToIso(data.createdAt),
          };
        })
        .sort((a, b) => (b.submitted_at || '').localeCompare(a.submitted_at || ''));
      cache.attempts = { data: items, fetchedAt: Date.now() };
      return items;
    } catch (error) {
      cache.attempts = undefined;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  })();

  cache.attempts = { data: cache.attempts?.data ?? [], fetchedAt: 0, promise };
  return promise;
}

export async function fetchUserPilots(force = false): Promise<StoredPilotSummary[]> {
  const uid = requireCurrentUid();
  const cache = getCache(uid);
  const now = Date.now();
  if (!force && cache.pilots?.promise) return cache.pilots.promise;
  if (!force && cache.pilots && now - cache.pilots.fetchedAt < CACHE_TTL_MS) {
    return cache.pilots.data;
  }

  const path = `users/${uid}/pilots`;
  const promise = (async () => {
    try {
      const q = query(
        collection(db, 'users', uid, 'pilots'),
        where('ownerUid', '==', uid),
        limit(200),
      );
      const snap = await getDocs(q);
      const items: StoredPilotSummary[] = snap.docs.map((d) => {
        const data = d.data({ serverTimestamps: 'estimate' });
        return {
          study_name: clampText(data.studyName, 100, 'pilot'),
          category: clampText(data.category, 16, 'M1'),
          phase: data.phase === 'after' ? 'after' : 'before',
          total_questions: typeof data.totalQuestions === 'number' ? data.totalQuestions : 1,
          errors: typeof data.errors === 'number' ? data.errors : 0,
          recorded_at: timestampToIso(data.updatedAt ?? data.createdAt),
        };
      });
      cache.pilots = { data: items, fetchedAt: Date.now() };
      return items;
    } catch (error) {
      cache.pilots = undefined;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  })();

  cache.pilots = { data: cache.pilots?.data ?? [], fetchedAt: 0, promise };
  return promise;
}

export async function recordAnalysisToFirestore(result: AnalysisResult): Promise<void> {
  const uid = requireCurrentUid();
  const analysisId = sanitizeId(result.id || '', 'analysis');
  const rawPred = result.classification.predicted_category ?? '';
  const predictedCategory = VALID_CATEGORIES.has(rawPred) ? rawPred : '';
  const categoryName = clampText(result.classification.category_name, 120, 'Analysis Completed');
  const confidence = VALID_CONFIDENCE.has(result.classification.confidence)
    ? result.classification.confidence
    : 'low';
  const issueCount = Math.min(
    1000,
    Math.max(0, Math.floor(Array.isArray(result.issues) ? result.issues.length : 0)),
  );

  const docPath = `users/${uid}/analyses/${analysisId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'analyses', analysisId), {
      ownerUid: uid,
      predictedCategory,
      categoryName,
      confidence,
      issueCount,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  getCache(uid).analyses = undefined;
}

export async function recordAttemptToFirestore(params: {
  question_id: string;
  target_category: string;
  difficulty: Difficulty;
  correct: boolean;
}): Promise<void> {
  const uid = requireCurrentUid();
  const attemptId = sanitizeId(crypto.randomUUID().replace(/-/g, ''), 'attempt');
  const questionId = sanitizeId(params.question_id, 'q');
  const targetCategory = VALID_CATEGORIES.has(params.target_category)
    ? params.target_category
    : 'M1';
  const difficulty: Difficulty = VALID_DIFFICULTY.has(params.difficulty)
    ? params.difficulty
    : 'Medium';

  const docPath = `users/${uid}/attempts/${attemptId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'attempts', attemptId), {
      ownerUid: uid,
      questionId,
      targetCategory,
      difficulty,
      correct: Boolean(params.correct),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  getCache(uid).attempts = undefined;
}

export async function upsertPilotInFirestore(payload: {
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
}): Promise<{ saved: boolean }> {
  const uid = requireCurrentUid();
  const studyName = clampText(payload.study_name, 100);
  if (!studyName) {
    throw new Error('Study name must contain 1-100 characters.');
  }
  if (!VALID_CATEGORIES.has(payload.category)) {
    throw new Error('Unknown misconception category.');
  }
  const phase = payload.phase === 'after' ? 'after' : 'before';
  const totalQuestions = Math.floor(payload.total_questions);
  const errors = Math.floor(payload.errors);
  if (!Number.isInteger(totalQuestions) || totalQuestions < 1 || totalQuestions > 100000) {
    throw new Error('Total questions must be between 1 and 100,000.');
  }
  if (!Number.isInteger(errors) || errors < 0 || errors > totalQuestions) {
    throw new Error('Errors must be between 0 and total questions.');
  }

  const pilotId = buildPilotDocId(studyName, payload.category, phase);
  const docPath = `users/${uid}/pilots/${pilotId}`;
  const pilotRef = doc(db, 'users', uid, 'pilots', pilotId);

  let existingSnap;
  try {
    existingSnap = await getDoc(pilotRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(pilotRef, {
        ownerUid: uid,
        studyName,
        category: payload.category,
        phase,
        totalQuestions,
        errors,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  } else {
    try {
      await updateDoc(pilotRef, {
        totalQuestions,
        errors,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }

  getCache(uid).pilots = undefined;
  return { saved: true };
}
