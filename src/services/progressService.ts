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
import { apiRequest } from './api';

export function getOverview(): Promise<ProgressOverview> {
  return apiRequest<ProgressOverview>('/api/progress/overview');
}

export function getCategoryStats(): Promise<CategoryStat[]> {
  return apiRequest<CategoryStat[]>('/api/progress/categories');
}

export function getActivityTimeline(days = 14): Promise<ActivityPoint[]> {
  return apiRequest<ActivityPoint[]>(`/api/progress/activity?days=${days}`);
}

export function getRecentActivity(): Promise<ActivityEvent[]> {
  return apiRequest<ActivityEvent[]>('/api/progress/recent');
}

export function getHistory(): Promise<HistoryEntry[]> {
  return apiRequest<HistoryEntry[]>('/api/progress/history');
}

export function getRecommendation(): Promise<Recommendation> {
  return apiRequest<Recommendation>('/api/progress/recommendation');
}

export function getDistribution(): Promise<DistributionItem[]> {
  return apiRequest<DistributionItem[]>('/api/progress/distribution');
}

export function getMisconceptionProfile(): Promise<MisconceptionProfile> {
  return apiRequest<MisconceptionProfile>('/api/progress/profile');
}

export function getPilotResults(
  studyName?: string,
): Promise<{ results: PilotEvaluationResult[] }> {
  const query = studyName ? `?study_name=${encodeURIComponent(studyName)}` : '';
  return apiRequest<{ results: PilotEvaluationResult[] }>(`/api/progress/pilot${query}`);
}

export function recordPilotEvaluation(payload: {
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
}): Promise<{ saved: boolean }> {
  return apiRequest<{ saved: boolean }>('/api/progress/pilot', {
    method: 'POST',
    body: payload,
  });
}
