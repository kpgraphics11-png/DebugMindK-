import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeActivityTimeline,
  computeCategoryStats,
  computeCodingoContext,
  computeOverview,
  computePilotResults,
  computeRecommendation,
  computeStreakDays,
  type StoredAnalysisSummary,
  type StoredAttemptSummary,
  type StoredPilotSummary,
} from './progressAnalytics';

test('computeOverview and computeStreakDays calculate XP, accuracy, and streak accurately', () => {
  const now = new Date('2026-12-12T12:00:00.000Z');
  const analyses: StoredAnalysisSummary[] = [
    {
      id: 'a1',
      submitted_at: '2026-12-12T08:00:00.000Z',
      predicted_category: 'M1',
      category_name: 'Null Pointer Misuse',
      confidence: 'high',
      issue_count: 1,
    },
  ];
  const attempts: StoredAttemptSummary[] = [
    {
      id: 't1',
      question_id: 'm1-e-1__abc',
      target_category: 'M1',
      difficulty: 'Easy',
      correct: true,
      submitted_at: '2026-12-11T09:00:00.000Z',
    },
    {
      id: 't2',
      question_id: 'm4-m-1__def',
      target_category: 'M4',
      difficulty: 'Medium',
      correct: false,
      submitted_at: '2026-12-10T09:00:00.000Z',
    },
  ];

  const overview = computeOverview(analyses, attempts, now);
  assert.equal(overview.total_submissions, 1);
  assert.equal(overview.questions_attempted, 2);
  assert.equal(overview.questions_solved, 1);
  assert.equal(overview.overall_progress, 50);
  assert.equal(overview.current_streak_days, 3);
  assert.equal(overview.total_xp, 15 + 25);
  assert.equal(computeStreakDays(analyses, attempts, now), 3);
});

test('computeRecommendation prioritizes frequent weak category and sets difficulty', () => {
  const baseline = computeRecommendation([], []);
  assert.equal(baseline.category, 'M1');
  assert.equal(baseline.suggested_difficulty, 'Easy');

  const analyses: StoredAnalysisSummary[] = [
    {
      id: 'a1',
      submitted_at: '2026-12-12T08:00:00.000Z',
      predicted_category: 'M4',
      category_name: 'Array Indexing Errors',
      confidence: 'high',
      issue_count: 2,
    },
  ];
  const attempts: StoredAttemptSummary[] = [
    {
      id: 't1',
      question_id: 'm4-e-1__1',
      target_category: 'M4',
      difficulty: 'Easy',
      correct: false,
      submitted_at: '2026-12-12T09:00:00.000Z',
    },
    {
      id: 't2',
      question_id: 'm4-e-2__2',
      target_category: 'M4',
      difficulty: 'Easy',
      correct: true,
      submitted_at: '2026-12-12T09:05:00.000Z',
    },
  ];

  const rec = computeRecommendation(analyses, attempts);
  assert.equal(rec.category, 'M4');
  assert.equal(rec.accuracy, 50);
  assert.equal(rec.suggested_difficulty, 'Medium');
});

test('computePilotResults computes error rate reduction and status', () => {
  const pilots: StoredPilotSummary[] = [
    {
      study_name: 'cs101_pilot',
      category: 'M2',
      phase: 'before',
      total_questions: 20,
      errors: 10,
      recorded_at: '2026-12-01T00:00:00.000Z',
    },
    {
      study_name: 'cs101_pilot',
      category: 'M2',
      phase: 'after',
      total_questions: 20,
      errors: 4,
      recorded_at: '2026-12-10T00:00:00.000Z',
    },
  ];

  const { results } = computePilotResults(pilots);
  assert.equal(results.length, 1);
  assert.equal(results[0].before_error_rate, 50);
  assert.equal(results[0].after_error_rate, 20);
  assert.equal(results[0].percentage_point_change, -30);
  assert.equal(results[0].relative_error_reduction, 60);
  assert.equal(results[0].status, 'complete');
});

test('computeActivityTimeline, computeCategoryStats, and computeCodingoContext produce consistent summaries', () => {
  const now = new Date('2026-12-12T12:00:00.000Z');
  const attempts: StoredAttemptSummary[] = [
    {
      id: 't1',
      question_id: 'm5-h-1__xyz',
      target_category: 'M5',
      difficulty: 'Hard',
      correct: true,
      submitted_at: '2026-12-12T10:00:00.000Z',
    },
  ];
  const timeline = computeActivityTimeline([], attempts, 7, now);
  assert.equal(timeline.length, 7);
  assert.equal(timeline[6].questions, 1);
  assert.equal(timeline[6].solved, 1);

  const stats = computeCategoryStats(attempts);
  const m5 = stats.find((s) => s.category === 'M5');
  assert.equal(m5?.attempted, 1);
  assert.equal(m5?.accuracy, 100);

  const ctx = computeCodingoContext(
    { name: 'Riya', institution: 'BITS', role: 'Student' },
    [],
    attempts,
  );
  assert.equal(ctx.practice.total_attempted, 1);
  assert.equal(ctx.practice.category_performance[0]?.category, 'M5');
});
