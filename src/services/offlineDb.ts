import type { GeneratedQuestion } from '../types/index.ts';
import { apiRequest } from './api.ts';
import type {
  StoredAnalysisSummary,
  StoredAttemptSummary,
  StoredPilotSummary,
} from './progressAnalytics.ts';

const DB_NAME = 'debugmind-offline-db';
const DB_VERSION = 1;
const SNAPSHOTS_STORE = 'userSnapshots';
const QUESTIONS_STORE = 'cachedQuestions';
const OFFLINE_MEDIA_STORE = 'offlineResources';

export interface OfflineUserProfile {
  name: string;
  email: string;
  institution: string;
  role: string;
}

export interface OfflineUserSnapshot {
  email: string;
  profile: OfflineUserProfile;
  analyses: StoredAnalysisSummary[];
  attempts: StoredAttemptSummary[];
  pilots: StoredPilotSummary[];
  updatedAt: string;
}

export interface OfflineResourceItem {
  id: string;
  kind: 'video' | 'study-note' | 'code-cache';
  title: string;
  payload: unknown;
  updatedAt: string;
}

let currentOfflineEmail: string | null = null;

export function setOfflineUserEmail(email: string | null): void {
  currentOfflineEmail = email && email.trim() ? email.trim().toLowerCase() : null;
}

export function getOfflineUserEmail(): string | null {
  return currentOfflineEmail;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SNAPSHOTS_STORE)) {
          db.createObjectStore(SNAPSHOTS_STORE, { keyPath: 'email' });
        }
        if (!db.objectStoreNames.contains(QUESTIONS_STORE)) {
          db.createObjectStore(QUESTIONS_STORE, { keyPath: 'question_id' });
        }
        if (!db.objectStoreNames.contains(OFFLINE_MEDIA_STORE)) {
          db.createObjectStore(OFFLINE_MEDIA_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function emptySnapshot(email: string): OfflineUserSnapshot {
  return {
    email: email.toLowerCase(),
    profile: {
      name: email.split('@')[0] || 'Student',
      email: email.toLowerCase(),
      institution: '',
      role: 'Student',
    },
    analyses: [],
    attempts: [],
    pilots: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function loadOfflineSnapshot(
  email: string | null = currentOfflineEmail,
): Promise<OfflineUserSnapshot | null> {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) return null;
  return idbGet<OfflineUserSnapshot>(SNAPSHOTS_STORE, cleanEmail);
}

export async function saveOfflineProfile(profile: OfflineUserProfile): Promise<void> {
  const cleanEmail = profile.email.trim().toLowerCase();
  if (!cleanEmail) return;
  const current = (await loadOfflineSnapshot(cleanEmail)) ?? emptySnapshot(cleanEmail);
  await idbPut<OfflineUserSnapshot>(SNAPSHOTS_STORE, {
    ...current,
    email: cleanEmail,
    profile: { ...profile, email: cleanEmail },
    updatedAt: new Date().toISOString(),
  });
}

export async function appendOfflineAnalysis(
  analysis: StoredAnalysisSummary,
  email: string | null = currentOfflineEmail,
): Promise<void> {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) return;
  const current = (await loadOfflineSnapshot(cleanEmail)) ?? emptySnapshot(cleanEmail);
  const exists = current.analyses.some((a) => a.id === analysis.id);
  const analyses = exists ? current.analyses : [...current.analyses, analysis].slice(-500);
  await idbPut<OfflineUserSnapshot>(SNAPSHOTS_STORE, {
    ...current,
    analyses,
    updatedAt: new Date().toISOString(),
  });
}

export async function appendOfflineAttempt(
  attempt: StoredAttemptSummary,
  email: string | null = currentOfflineEmail,
): Promise<void> {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) return;
  const current = (await loadOfflineSnapshot(cleanEmail)) ?? emptySnapshot(cleanEmail);
  const exists = current.attempts.some((a) => a.id === attempt.id);
  const attempts = exists ? current.attempts : [...current.attempts, attempt].slice(-500);
  await idbPut<OfflineUserSnapshot>(SNAPSHOTS_STORE, {
    ...current,
    attempts,
    updatedAt: new Date().toISOString(),
  });
}

export async function upsertOfflinePilot(
  pilot: StoredPilotSummary,
  email: string | null = currentOfflineEmail,
): Promise<void> {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) return;
  const current = (await loadOfflineSnapshot(cleanEmail)) ?? emptySnapshot(cleanEmail);
  const idx = current.pilots.findIndex(
    (p) =>
      p.study_name === pilot.study_name &&
      p.category === pilot.category &&
      p.phase === pilot.phase,
  );
  const pilots = [...current.pilots];
  if (idx >= 0) pilots[idx] = pilot;
  else pilots.push(pilot);
  await idbPut<OfflineUserSnapshot>(SNAPSHOTS_STORE, {
    ...current,
    pilots,
    updatedAt: new Date().toISOString(),
  });
}

export async function cacheOfflineQuestion(question: GeneratedQuestion): Promise<void> {
  await idbPut(QUESTIONS_STORE, {
    ...question,
    cachedAt: new Date().toISOString(),
  });
}

export async function getCachedOfflineQuestion(
  questionId: string,
): Promise<GeneratedQuestion | null> {
  return idbGet<GeneratedQuestion>(QUESTIONS_STORE, questionId);
}

export async function saveOfflineResource(item: OfflineResourceItem): Promise<void> {
  await idbPut<OfflineResourceItem>(OFFLINE_MEDIA_STORE, item);
}

export async function getOfflineResource(id: string): Promise<OfflineResourceItem | null> {
  return idbGet<OfflineResourceItem>(OFFLINE_MEDIA_STORE, id);
}

export async function syncOfflineSnapshotToServer(
  email: string | null = currentOfflineEmail,
): Promise<void> {
  const snapshot = await loadOfflineSnapshot(email);
  if (!snapshot) return;
  if (
    snapshot.analyses.length === 0 &&
    snapshot.attempts.length === 0 &&
    snapshot.pilots.length === 0
  ) {
    return;
  }
  try {
    await apiRequest('/api/progress/sync', {
      method: 'POST',
      body: {
        analyses: snapshot.analyses,
        attempts: snapshot.attempts,
        pilots: snapshot.pilots,
      },
    });
  } catch {
    // Offline or temporarily unreachable; IndexedDB retains the local snapshot safely
  }
}
