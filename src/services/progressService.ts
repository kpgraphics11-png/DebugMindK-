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
import {
  fetchUserAnalyses,
  fetchUserAttempts,
  fetchUserPilots,
  upsertPilotInFirestore,
} from './firestoreData';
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

export async function getOverview(): Promise<ProgressOverview> {
  const [analyses, attempts] = await Promise.all([
    fetchUserAnalyses(),
    fetchUserAttempts(),
  ]);
  return computeOverview(analyses, attempts);
}

export async function getCategoryStats(): Promise<CategoryStat[]> {
  const attempts = await fetchUserAttempts();
  return computeCategoryStats(attempts);
}

export async function getActivityTimeline(days = 14): Promise<ActivityPoint[]> {
  const [analyses, attempts] = await Promise.all([
    fetchUserAnalyses(),
    fetchUserAttempts(),
  ]);
  return computeActivityTimeline(analyses, attempts, days);
}

export async function getRecentActivity(): Promise<ActivityEvent[]> {
  const [analyses, attempts] = await Promise.all([
    fetchUserAnalyses(),
    fetchUserAttempts(),
  ]);
  return computeRecentActivity(analyses, attempts);
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const attempts = await fetchUserAttempts();
  return computeHistory(attempts);
}

export async function getRecommendation(): Promise<Recommendation> {
  const [analyses, attempts] = await Promise.all([
    fetchUserAnalyses(),
    fetchUserAttempts(),
  ]);
  return computeRecommendation(analyses, attempts);
}

export async function getDistribution(): Promise<DistributionItem[]> {
  const [analyses, attempts] = await Promise.all([
    fetchUserAnalyses(),
    fetchUserAttempts(),
  ]);
  return computeDistribution(analyses, attempts);
}

export async function getMisconceptionProfile(): Promise<MisconceptionProfile> {
  const [analyses, attempts] = await Promise.all([
    fetchUserAnalyses(),
    fetchUserAttempts(),
  ]);
  return computeMisconceptionProfile(analyses, attempts);
}

export async function getPilotResults(
  studyName?: string,
): Promise<{ results: PilotEvaluationResult[] }> {
  const pilots = await fetchUserPilots();
  return computePilotResults(pilots, studyName);
}

export async function recordPilotEvaluation(payload: {
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
}): Promise<{ saved: boolean }> {
  const res = await upsertPilotInFirestore(payload);
  emitProgressUpdated();
  return res;
}
