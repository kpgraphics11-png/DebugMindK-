import type {
  ActivityEvent,
  ActivityPoint,
  CategoryStat,
  DistributionItem,
  HistoryEntry,
  MisconceptionProfile,
  PilotEvaluationResult,
  ProgressOverview,
  Recommendation,
} from '@/types';
import { ApiError, apiRequest } from './api';
import { loadOfflineSnapshot, upsertOfflinePilot } from './offlineDb';
import {
  computeActivityTimeline,
  computeCategoryStats,
  computeDistribution,
  computeHistory,
  computeMisconceptionProfile,
  computeOverview,
  computePilotResults,
  computeRecentActivity,
  computeRecommendation,
} from './progressAnalytics';
import { emitProgressUpdated } from './progressEvents';

async function withOfflineFallback<T>(
  remoteFn: () => Promise<T>,
  fallbackFn: () => Promise<T | null>,
): Promise<T> {
  try {
    return await remoteFn();
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      throw err;
    }
    const offline = await fallbackFn();
    if (offline !== null) {
      return offline;
    }
    throw err;
  }
}

export async function getOverview(): Promise<ProgressOverview> {
  return withOfflineFallback(
    () => apiRequest<ProgressOverview>('/api/progress/overview'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeOverview(snap.analyses, snap.attempts) : null;
    },
  );
}

export async function getCategoryStats(): Promise<CategoryStat[]> {
  return withOfflineFallback(
    () => apiRequest<CategoryStat[]>('/api/progress/categories'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeCategoryStats(snap.attempts) : null;
    },
  );
}

export async function getActivityTimeline(days = 14): Promise<ActivityPoint[]> {
  return withOfflineFallback(
    () => apiRequest<ActivityPoint[]>(`/api/progress/timeline?days=${encodeURIComponent(days)}`),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeActivityTimeline(snap.analyses, snap.attempts, days) : null;
    },
  );
}

export async function getRecentActivity(): Promise<ActivityEvent[]> {
  return withOfflineFallback(
    () => apiRequest<ActivityEvent[]>('/api/progress/recent'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeRecentActivity(snap.analyses, snap.attempts) : null;
    },
  );
}

export async function getHistory(): Promise<HistoryEntry[]> {
  return withOfflineFallback(
    () => apiRequest<HistoryEntry[]>('/api/progress/history'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeHistory(snap.attempts) : null;
    },
  );
}

export async function getRecommendation(): Promise<Recommendation> {
  return withOfflineFallback(
    () => apiRequest<Recommendation>('/api/progress/recommendation'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeRecommendation(snap.analyses, snap.attempts) : null;
    },
  );
}

export async function getDistribution(): Promise<DistributionItem[]> {
  return withOfflineFallback(
    () => apiRequest<DistributionItem[]>('/api/progress/distribution'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeDistribution(snap.analyses, snap.attempts) : null;
    },
  );
}

export async function getMisconceptionProfile(): Promise<MisconceptionProfile> {
  return withOfflineFallback(
    () => apiRequest<MisconceptionProfile>('/api/progress/profile'),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computeMisconceptionProfile(snap.analyses, snap.attempts) : null;
    },
  );
}

export async function getPilotResults(
  studyName?: string,
): Promise<{ results: PilotEvaluationResult[] }> {
  const qs = studyName ? `?study_name=${encodeURIComponent(studyName)}` : '';
  return withOfflineFallback(
    () => apiRequest<{ results: PilotEvaluationResult[] }>(`/api/progress/pilot${qs}`),
    async () => {
      const snap = await loadOfflineSnapshot();
      return snap ? computePilotResults(snap.pilots, studyName) : null;
    },
  );
}

export async function recordPilotEvaluation(payload: {
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
}): Promise<{ saved: boolean }> {
  const res = await apiRequest<{ saved: boolean }>('/api/progress/pilot', {
    method: 'POST',
    body: payload,
  });
  await upsertOfflinePilot({
    ...payload,
    recorded_at: new Date().toISOString(),
  });
  emitProgressUpdated();
  return res;
}
