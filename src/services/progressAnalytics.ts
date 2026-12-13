import { getMisconception, MISCONCEPTIONS } from '../constants/misconceptions.ts';
import type {
  ActivityEvent,
  ActivityPoint,
  CategoryStat,
  Difficulty,
  DistributionItem,
  HistoryEntry,
  MisconceptionProfile,
  PilotEvaluationResult,
  ProgressOverview,
  Recommendation,
} from '../types/index.ts';

export interface StoredAnalysisSummary {
  id: string;
  submitted_at: string;
  predicted_category: string | null;
  category_name: string;
  confidence: string;
  issue_count: number;
}

export interface StoredAttemptSummary {
  id: string;
  question_id: string;
  target_category: string;
  difficulty: Difficulty;
  correct: boolean;
  submitted_at: string;
}

export interface StoredPilotSummary {
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
  recorded_at: string;
}

export interface CodingoContextPayload {
  profile: {
    name: string;
    institution: string;
    role: string;
  };
  code_analyzer: {
    total_submissions: number;
    category_counts: Array<{ category: string; name: string; occurrences: number }>;
    recent_submissions: Array<{
      submitted_at: string;
      predicted_category: string | null;
      category_name: string;
      confidence: string;
      issue_count: number;
    }>;
  };
  practice: {
    total_attempted: number;
    total_solved: number;
    total_incorrect: number;
    accuracy_percent: number | null;
    category_performance: Array<{
      category: string;
      name: string;
      attempted: number;
      solved: number;
      incorrect: number;
      accuracy_percent: number | null;
    }>;
    recent_attempts: Array<{
      submitted_at: string;
      target_category: string;
      difficulty: string;
      correct: boolean;
    }>;
  };
}

function getCategoryName(categoryId: string | null): string {
  if (!categoryId) return 'Uncategorized';
  return getMisconception(categoryId)?.name ?? categoryId;
}

export function computeStreakDays(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
  now: Date = new Date(),
): number {
  const dates = new Set<string>();
  for (const a of analyses) {
    if (a.submitted_at) dates.add(a.submitted_at.slice(0, 10));
  }
  for (const p of attempts) {
    if (p.submitted_at) dates.add(p.submitted_at.slice(0, 10));
  }

  const cursor = new Date(now);
  cursor.setUTCHours(0, 0, 0, 0);
  if (!dates.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function computeOverview(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
  now: Date = new Date(),
): ProgressOverview {
  const total_submissions = analyses.length;
  const questions_attempted = attempts.length;
  const questions_solved = attempts.filter((a) => a.correct).length;
  const overall_progress = questions_attempted
    ? Math.round((questions_solved / questions_attempted) * 1000) / 10
    : 0;

  return {
    total_submissions,
    questions_attempted,
    questions_solved,
    overall_progress,
    current_streak_days: computeStreakDays(analyses, attempts, now),
    total_xp: total_submissions * 15 + questions_solved * 25,
  };
}

export function computeCategoryStats(attempts: StoredAttemptSummary[]): CategoryStat[] {
  return MISCONCEPTIONS.map((cat) => {
    const catAttempts = attempts.filter((a) => a.target_category === cat.id);
    const attempted = catAttempts.length;
    const solved = catAttempts.filter((a) => a.correct).length;
    return {
      category: cat.id,
      attempted,
      solved,
      accuracy: attempted ? Math.round((solved / attempted) * 1000) / 10 : 0,
    };
  });
}

export function computeActivityTimeline(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
  days = 14,
  now: Date = new Date(),
): ActivityPoint[] {
  const clampedDays = Math.min(365, Math.max(1, Math.floor(days) || 14));
  const end = new Date(now);
  end.setUTCHours(0, 0, 0, 0);

  const points: ActivityPoint[] = [];
  for (let i = clampedDays - 1; i >= 0; i -= 1) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const submissions = analyses.filter((a) => a.submitted_at.startsWith(iso)).length;
    const dayAttempts = attempts.filter((a) => a.submitted_at.startsWith(iso));
    points.push({
      date: iso,
      submissions,
      questions: dayAttempts.length,
      solved: dayAttempts.filter((a) => a.correct).length,
    });
  }
  return points;
}

export function computeRecentActivity(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
): ActivityEvent[] {
  return [
    ...analyses.map((a) => ({
      id: a.id,
      kind: 'analysis' as const,
      title: 'Code analysis completed',
      detail: `${getCategoryName(a.predicted_category)}; ${a.issue_count} issue(s) found.`,
      category: a.predicted_category,
      time: a.submitted_at,
    })),
    ...attempts.map((p) => ({
      id: p.id,
      kind: 'practice' as const,
      title: `Practice answer ${p.correct ? 'correct' : 'incorrect'}`,
      detail: `${getCategoryName(p.target_category)} - ${p.difficulty}`,
      category: p.target_category,
      time: p.submitted_at,
    })),
  ]
    .sort((a, b) => (b.time || '').localeCompare(a.time || ''))
    .slice(0, 20);
}

export function computeHistory(attempts: StoredAttemptSummary[]): HistoryEntry[] {
  return [...attempts]
    .sort((a, b) => (b.submitted_at || '').localeCompare(a.submitted_at || ''))
    .slice(0, 200)
    .map((p) => ({
      id: p.id,
      kind: 'practice',
      date: p.submitted_at.slice(0, 10),
      category: p.target_category,
      difficulty: p.difficulty,
      outcome: p.correct ? 'solved' : 'failed',
      score: p.correct ? 100 : 0,
    }));
}

export function computeRecommendation(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
): Recommendation {
  const candidates = MISCONCEPTIONS.map((cat) => {
    const analysisCount = analyses.filter((a) => a.predicted_category === cat.id).length;
    const catAttempts = attempts.filter((a) => a.target_category === cat.id);
    const attempted = catAttempts.length;
    const solved = catAttempts.filter((a) => a.correct).length;
    if (analysisCount === 0 && attempted === 0) return null;
    const accuracy = attempted ? solved / attempted : null;
    const priority = analysisCount + (attempted - solved) * 1.5;
    return { category: cat.id, analysisCount, attempted, solved, accuracy, priority };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  if (candidates.length === 0) {
    return {
      category: 'M1',
      title: 'Start with Null Pointer Misuse',
      reason:
        'No misconception or practice history is available yet. Start with an Easy question to establish a baseline.',
      accuracy: null,
      suggested_difficulty: 'Easy',
      analysis_count: 0,
      practice_attempted: 0,
    };
  }

  candidates.sort((a, b) => b.priority - a.priority);
  const selected = candidates[0];
  const accuracyPct =
    selected.accuracy !== null ? Math.round(selected.accuracy * 1000) / 10 : null;
  const suggested_difficulty: Difficulty =
    accuracyPct === null || accuracyPct < 40
      ? 'Easy'
      : accuracyPct < 75
        ? 'Medium'
        : 'Hard';

  const reasons: string[] = [];
  if (selected.analysisCount) {
    reasons.push(`detected in ${selected.analysisCount} code analysis submission(s)`);
  }
  if (selected.attempted) {
    reasons.push(`practice accuracy is ${accuracyPct}% across ${selected.attempted} answer(s)`);
  }

  return {
    category: selected.category,
    title: `Practice ${getCategoryName(selected.category)}`,
    reason: `Recommended because it was ${reasons.join(' and ')}.`,
    accuracy: accuracyPct,
    suggested_difficulty,
    analysis_count: selected.analysisCount,
    practice_attempted: selected.attempted,
  };
}

export function computeDistribution(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
): DistributionItem[] {
  const counts = new Map<string, number>();
  for (const a of analyses) {
    if (a.predicted_category) {
      counts.set(a.predicted_category, (counts.get(a.predicted_category) ?? 0) + 1);
    }
  }
  for (const p of attempts) {
    counts.set(p.target_category, (counts.get(p.target_category) ?? 0) + 1);
  }
  return MISCONCEPTIONS.map((cat) => ({
    category: cat.id,
    count: counts.get(cat.id) ?? 0,
  }));
}

export function computeMisconceptionProfile(
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
): MisconceptionProfile {
  const sortedAnalyses = [...analyses].sort((a, b) =>
    (a.submitted_at || '').localeCompare(b.submitted_at || ''),
  );
  const categories = MISCONCEPTIONS.map((cat) => {
    const catAnalyses = sortedAnalyses.filter((a) => a.predicted_category === cat.id);
    const catAttempts = attempts.filter((a) => a.target_category === cat.id);
    const solved = catAttempts.filter((a) => a.correct).length;
    const confidence_levels = [...new Set(catAnalyses.map((a) => a.confidence))].sort();
    return {
      category: cat.id,
      name: cat.name,
      analysis_count: catAnalyses.length,
      confidence_levels,
      first_seen: catAnalyses[0]?.submitted_at ?? null,
      last_seen: catAnalyses[catAnalyses.length - 1]?.submitted_at ?? null,
      practice_attempted: catAttempts.length,
      practice_correct: solved,
      practice_incorrect: catAttempts.length - solved,
      practice_accuracy: catAttempts.length
        ? Math.round((solved / catAttempts.length) * 1000) / 10
        : null,
    };
  });

  return {
    total_categories_tracked: categories.filter(
      (c) => c.analysis_count > 0 || c.practice_attempted > 0,
    ).length,
    total_analyses: categories.reduce((sum, c) => sum + c.analysis_count, 0),
    categories,
  };
}

export function computePilotResults(
  pilots: StoredPilotSummary[],
  studyName?: string,
): { results: PilotEvaluationResult[] } {
  const filtered = studyName ? pilots.filter((p) => p.study_name === studyName) : pilots;
  const grouped = new Map<
    string,
    { before?: StoredPilotSummary; after?: StoredPilotSummary; study_name: string; category: string }
  >();

  for (const p of filtered) {
    const key = `${p.study_name}::${p.category}`;
    const entry = grouped.get(key) ?? { study_name: p.study_name, category: p.category };
    entry[p.phase] = p;
    grouped.set(key, entry);
  }

  const results: PilotEvaluationResult[] = [...grouped.values()].map((entry) => {
    const beforeRate = entry.before
      ? Math.round((entry.before.errors / entry.before.total_questions) * 1000) / 10
      : null;
    const afterRate = entry.after
      ? Math.round((entry.after.errors / entry.after.total_questions) * 1000) / 10
      : null;
    return {
      study_name: entry.study_name,
      category: entry.category,
      category_name: getCategoryName(entry.category),
      before: entry.before ? { ...entry.before } : null,
      after: entry.after ? { ...entry.after } : null,
      before_error_rate: beforeRate,
      after_error_rate: afterRate,
      percentage_point_change:
        beforeRate !== null && afterRate !== null
          ? Math.round((afterRate - beforeRate) * 10) / 10
          : null,
      relative_error_reduction:
        beforeRate !== null && afterRate !== null && beforeRate > 0
          ? Math.round(((beforeRate - afterRate) / beforeRate) * 1000) / 10
          : null,
      status:
        entry.before && entry.after
          ? 'complete'
          : entry.before
            ? 'awaiting_after'
            : 'awaiting_before',
    };
  });

  return { results };
}

export function computeCodingoContext(
  profile: { name: string; institution: string; role: string },
  analyses: StoredAnalysisSummary[],
  attempts: StoredAttemptSummary[],
): CodingoContextPayload {
  const attempted = attempts.length;
  const solved = attempts.filter((a) => a.correct).length;

  const categoryCountMap = new Map<
    string,
    { category: string; name: string; occurrences: number }
  >();
  for (const a of analyses) {
    if (!a.predicted_category) continue;
    const existing = categoryCountMap.get(a.predicted_category);
    if (existing) existing.occurrences += 1;
    else {
      categoryCountMap.set(a.predicted_category, {
        category: a.predicted_category,
        name: getCategoryName(a.predicted_category),
        occurrences: 1,
      });
    }
  }

  const categoryPerformance = MISCONCEPTIONS.map((cat) => {
    const catAttempts = attempts.filter((a) => a.target_category === cat.id);
    const catAttempted = catAttempts.length;
    const catSolved = catAttempts.filter((a) => a.correct).length;
    return {
      category: cat.id,
      name: cat.name,
      attempted: catAttempted,
      solved: catSolved,
      incorrect: catAttempted - catSolved,
      accuracy_percent: catAttempted
        ? Math.round((catSolved / catAttempted) * 1000) / 10
        : null,
    };
  }).filter((c) => c.attempted > 0);

  const sortedAnalyses = [...analyses].sort((a, b) =>
    (b.submitted_at || '').localeCompare(a.submitted_at || ''),
  );
  const sortedAttempts = [...attempts].sort((a, b) =>
    (b.submitted_at || '').localeCompare(a.submitted_at || ''),
  );

  return {
    profile,
    code_analyzer: {
      total_submissions: analyses.length,
      category_counts: [...categoryCountMap.values()].sort(
        (a, b) => b.occurrences - a.occurrences,
      ),
      recent_submissions: sortedAnalyses.slice(0, 10).map((a) => ({
        submitted_at: a.submitted_at,
        predicted_category: a.predicted_category,
        category_name: a.category_name,
        confidence: a.confidence,
        issue_count: a.issue_count,
      })),
    },
    practice: {
      total_attempted: attempted,
      total_solved: solved,
      total_incorrect: attempted - solved,
      accuracy_percent: attempted ? Math.round((solved / attempted) * 1000) / 10 : null,
      category_performance: categoryPerformance,
      recent_attempts: sortedAttempts.slice(0, 10).map((p) => ({
        submitted_at: p.submitted_at,
        target_category: p.target_category,
        difficulty: p.difficulty,
        correct: p.correct,
      })),
    },
  };
}
