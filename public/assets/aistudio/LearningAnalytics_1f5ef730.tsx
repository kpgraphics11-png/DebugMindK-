import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, ListChecks, Target, TrendingUp, FlaskConical } from 'lucide-react';
import type {
  ActivityPoint,
  CategoryStat,
  HistoryEntry,
  ProgressOverview,
  MisconceptionProfile,
  PilotEvaluationResult,
} from '@/types';
import {
  getActivityTimeline,
  getCategoryStats,
  getHistory,
  getOverview,
  getMisconceptionProfile,
  getPilotResults,
  recordPilotEvaluation,
} from '@/services/progressService';
import { PROGRESS_UPDATED_EVENT } from '@/services/progressEvents';
import { getMisconception, MISCONCEPTIONS } from '@/constants/misconceptions';
import { DashboardCard } from '@/components/ui/DashboardCard';
import { StatCard } from '@/components/ui/StatCard';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { Badge, difficultyTone } from '@/components/ui/Badge';
import { CategoryProgress, type CategoryDatum } from '@/components/analytics/CategoryProgress';
import { ProgressChart } from '@/components/analytics/ProgressChart';
import { useApp } from '@/context/AppContext';

const RING_SIZE = 168;

function ProgressRing({ value }: { value: number }) {
  const circumference = 2 * Math.PI * 70;
  const dash = (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <svg
      width={RING_SIZE}
      height={RING_SIZE}
      viewBox="0 0 168 168"
      role="img"
      aria-label={`Overall progress ${value}%`}
    >
      <circle cx="84" cy="84" r="70" fill="none" stroke="#131d33" strokeWidth="14" />
      <circle
        cx="84"
        cy="84"
        r="70"
        fill="none"
        stroke="#22d3ee"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`}
        transform="rotate(-90 84 84)"
      />
      <text
        x="84"
        y="80"
        textAnchor="middle"
        className="fill-slate-50"
        fontSize="30"
        fontWeight="700"
      >
        {value}%
      </text>
      <text
        x="84"
        y="102"
        textAnchor="middle"
        className="fill-slate-500"
        fontSize="11"
      >
        overall progress
      </text>
    </svg>
  );
}

export function LearningAnalytics() {
  const { mockMode } = useApp();

  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [stats, setStats] = useState<CategoryStat[]>([]);
  const [timeline, setTimeline] = useState<ActivityPoint[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [profile, setProfile] = useState<MisconceptionProfile | null>(null);
  const [pilotResults, setPilotResults] = useState<PilotEvaluationResult[]>([]);
  const [pilotForm, setPilotForm] = useState({
    study_name: 'classroom_pilot',
    category: 'M1',
    phase: 'before' as 'before' | 'after',
    total_questions: '20',
    errors: '0',
  });
  const [pilotSubmitting, setPilotSubmitting] = useState(false);
  const [pilotMessage, setPilotMessage] = useState<string | null>(null);
  const [pilotError, setPilotError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const loadAnalytics = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const [
        overviewData,
        statsData,
        timelineData,
        historyData,
      ] = await Promise.all([
        getOverview(),
        getCategoryStats(),
        getActivityTimeline(14),
        getHistory(),
      ]);

      if (currentRequest !== requestId.current) return;

      setOverview(overviewData);
      setStats(statsData);
      setTimeline(timelineData);
      setHistory(historyData);

      if (!mockMode) {
        const [profileData, pilotData] = await Promise.all([
          getMisconceptionProfile(),
          getPilotResults(),
        ]);
        if (currentRequest !== requestId.current) return;
        setProfile(profileData);
        setPilotResults(pilotData.results);
      } else {
        setProfile(null);
        setPilotResults([]);
      }
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load learning analytics. Please try again.',
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [mockMode]);

  useEffect(() => {
    void loadAnalytics();

    window.addEventListener(PROGRESS_UPDATED_EVENT, loadAnalytics);

    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, loadAnalytics);
      requestId.current += 1;
    };
  }, [loadAnalytics]);

  const submitPilotEvaluation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPilotSubmitting(true);
    setPilotMessage(null);
    setPilotError(null);

    const totalQuestions = Number(pilotForm.total_questions);
    const errors = Number(pilotForm.errors);

    if (!Number.isInteger(totalQuestions) || totalQuestions <= 0) {
      setPilotError('Total questions must be a positive whole number.');
      setPilotSubmitting(false);
      return;
    }

    if (!Number.isInteger(errors) || errors < 0 || errors > totalQuestions) {
      setPilotError('Errors must be a whole number between 0 and total questions.');
      setPilotSubmitting(false);
      return;
    }

    try {
      await recordPilotEvaluation({
        study_name: pilotForm.study_name.trim(),
        category: pilotForm.category,
        phase: pilotForm.phase,
        total_questions: totalQuestions,
        errors,
      });

      const updated = await getPilotResults();
      setPilotResults(updated.results);
      setPilotMessage('Pilot evaluation saved.');
    } catch (err) {
      setPilotError(
        err instanceof Error ? err.message : 'Unable to save pilot evaluation.',
      );
    } finally {
      setPilotSubmitting(false);
    }
  };

  const accuracy =
    overview && overview.questions_attempted > 0
      ? Math.round(
          (overview.questions_solved / overview.questions_attempted) * 100,
        )
      : 0;

  const categoriesWithAttempts = stats.filter((item) => item.attempted > 0);

  const weakest = [...categoriesWithAttempts]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  const best = [...categoriesWithAttempts].sort(
    (a, b) => b.accuracy - a.accuracy,
  )[0];

  const accuracyBars: CategoryDatum[] = stats.map((item) => ({
    category: item.category,
    value: item.accuracy,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400">
          Analytics calculated from your recorded submissions and practice attempts.
        </p>
        {mockMode && <Badge tone="amber">Mock data</Badge>}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          Analytics data could not be loaded: {error}
        </div>
      )}

      {loading && (
        <p className="text-xs text-slate-500">
          Loading your latest learning analytics...
        </p>
      )}

      {/* Stat row */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Overall accuracy"
          value={`${accuracy}%`}
          icon={Target}
          hint="Across all practice attempts"
          tone="cyan"
        />
        <StatCard
          label="Questions attempted"
          value={overview?.questions_attempted ?? '—'}
          icon={ListChecks}
          hint="Recorded practice attempts"
          tone="blue"
        />
        <StatCard
          label="Questions solved"
          value={overview?.questions_solved ?? '—'}
          icon={TrendingUp}
          hint="Correct answers"
          tone="emerald"
        />
        <StatCard
          label="Current streak"
          value={`${overview?.current_streak_days ?? 0} days`}
          icon={Flame}
          hint="Consecutive active days"
          tone="violet"
        />
      </section>

      {/* Progress ring + category accuracy */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <DashboardCard
          title="Overall progress"
          subtitle="Curriculum completion estimate"
        >
          <div className="flex h-full items-center justify-center py-2">
            <ProgressRing value={overview?.overall_progress ?? 0} />
          </div>
        </DashboardCard>

        <DashboardCard
          title="Category-wise accuracy"
          subtitle="Red below 50% · amber below 75% · cyan above"
          className="min-w-0 lg:col-span-2"
        >
          <CategoryProgress
            data={accuracyBars}
            mode="accuracy"
            height={264}
          />
        </DashboardCard>
      </section>

      {/* Activity over time */}
      <DashboardCard
        title="Learning activity over time"
        subtitle="Daily submissions and solved questions (last 14 days)"
      >
        <ProgressChart data={timeline} height={240} />
      </DashboardCard>

      {/* Weak spots + actual performance */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DashboardCard
          title="Weakest misconception categories"
          subtitle="Lowest accuracy first — where to focus next"
          action={
            <Link
              to="/practice"
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              Drills in Practice Arena →
            </Link>
          }
        >
          {weakest.length > 0 ? (
            <>
              <ul className="space-y-3">
                {weakest.map((item) => {
                  const meta = getMisconception(item.category);

                  return (
                    <li
                      key={item.category}
                      className="flex items-center gap-3"
                    >
                      <MisconceptionBadge
                        category={item.category}
                        showName={false}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-200">
                          {meta?.name ?? item.category}
                        </p>

                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-navy-700">
                          <div
                            className={`h-full rounded-full ${
                              item.accuracy < 50
                                ? 'bg-rose-400'
                                : item.accuracy < 75
                                  ? 'bg-amber-400'
                                  : 'bg-cyan-400'
                            }`}
                            style={{ width: `${item.accuracy}%` }}
                          />
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-xs text-slate-400">
                        {item.accuracy}% · {item.solved}/{item.attempted}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <Link
                to={`/practice?category=${weakest[0].category}&difficulty=Medium`}
                className="btn-secondary mt-4 w-full py-1.5 text-xs"
              >
                Practice {getMisconception(weakest[0].category)?.name ?? weakest[0].category}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">
              Category performance will appear after you complete practice attempts.
            </p>
          )}
        </DashboardCard>

        <DashboardCard
          title="Performance overview"
          subtitle="Based on your actual recorded practice results"
        >
          {best ? (
            <>
              <p className="text-sm leading-relaxed text-slate-300">
                Your strongest recorded category is{' '}
                <span className="font-semibold text-cyan-300">
                  {best.category}
                </span>{' '}
                with {best.accuracy}% accuracy across {best.attempted} attempts.
              </p>

              <div className="mt-4 rounded-lg border border-navy-700/70 bg-navy-800/40 p-3">
                <p className="text-xs leading-relaxed text-slate-400">
                  Historical improvement comparisons are not currently calculated.
                  This section reports recorded performance rather than estimated
                  or fabricated improvement figures.
                </p>
              </div>

              {weakest.length > 0 && (
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  Your lowest-performing category is {weakest[0].category} at{' '}
                  {weakest[0].accuracy}% accuracy.
                </p>
              )}
            </>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">
              Performance comparisons will appear after you complete practice attempts.
            </p>
          )}
        </DashboardCard>
      </section>

      {/* Cross-session misconception profile */}
      <DashboardCard
        title="Learner misconception profile"
        subtitle="Misconceptions tracked across your code analyses and practice sessions"
      >
        {profile ? (
          <>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-navy-700/70 bg-navy-800/40 p-3">
                <p className="text-xs text-slate-500">Categories tracked</p>
                <p className="mt-1 text-xl font-semibold text-slate-100">{profile.total_categories_tracked}</p>
              </div>
              <div className="rounded-lg border border-navy-700/70 bg-navy-800/40 p-3">
                <p className="text-xs text-slate-500">Total diagnoses</p>
                <p className="mt-1 text-xl font-semibold text-slate-100">{profile.total_analyses}</p>
              </div>
              <div className="col-span-2 rounded-lg border border-navy-700/70 bg-navy-800/40 p-3 sm:col-span-1">
                <p className="text-xs text-slate-500">Categories available</p>
                <p className="mt-1 text-xl font-semibold text-slate-100">{profile.categories.length}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-navy-700/70 text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-3 font-medium">Category</th>
                    <th className="py-2 pr-3 font-medium">Diagnoses</th>
                    <th className="py-2 pr-3 font-medium">Confidence levels</th>
                    <th className="py-2 pr-3 font-medium">Practice</th>
                    <th className="py-2 pr-3 font-medium">Incorrect</th>
                    <th className="py-2 font-medium">Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.categories.filter((item) =>
                    item.analysis_count > 0 || item.practice_attempted > 0
                  ).map((item) => (
                    <tr key={item.category} className="border-b border-navy-700/40 last:border-0">
                      <td className="py-2.5 pr-3">
                        <MisconceptionBadge category={item.category} />
                        <p className="mt-1 text-xs text-slate-400">{item.name}</p>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{item.analysis_count}</td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">
                        {item.confidence_levels.length ? item.confidence_levels.join(', ') : '?'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{item.practice_attempted}</td>
                      <td className="py-2.5 pr-3 font-mono text-rose-300">{item.practice_incorrect}</td>
                      <td className="py-2.5 font-mono text-slate-300">
                        {item.practice_accuracy === null ? '?' : `${item.practice_accuracy}%`}
                      </td>
                    </tr>
                  ))}
                  {profile.categories.every((item) =>
                    item.analysis_count === 0 && item.practice_attempted === 0
                  ) && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                        No misconception history recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">
            {mockMode
              ? 'The learner profile requires the connected backend.'
              : 'Learner profile is not available.'}
          </p>
        )}
      </DashboardCard>

      {/* Small pilot evaluation */}
      <DashboardCard
        title="Targeted practice pilot evaluation"
        subtitle="Record aggregate class results before and after targeted practice"
        icon={<FlaskConical className="h-4 w-4" />}
      >
        <p className="mb-4 text-xs leading-relaxed text-slate-400">
          Enter the total questions and errors observed for a category in each phase.
          Use the same study name and category for the before and after measurements.
          These are manually entered aggregate results, not automatically collected participant responses.
        </p>

        <form onSubmit={submitPilotEvaluation} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="pilot-study" className="mb-1.5 block text-xs font-medium text-slate-400">Study name</label>
            <input
              id="pilot-study"
              className="input-field w-full"
              value={pilotForm.study_name}
              maxLength={100}
              required
              onChange={(event) => setPilotForm((form) => ({ ...form, study_name: event.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="pilot-category" className="mb-1.5 block text-xs font-medium text-slate-400">Category</label>
            <select
              id="pilot-category"
              className="input-field w-full"
              value={pilotForm.category}
              onChange={(event) => setPilotForm((form) => ({ ...form, category: event.target.value }))}
            >
              {MISCONCEPTIONS.map((item) => (
                <option key={item.id} value={item.id}>{item.id} ? {item.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pilot-phase" className="mb-1.5 block text-xs font-medium text-slate-400">Phase</label>
            <select
              id="pilot-phase"
              className="input-field w-full"
              value={pilotForm.phase}
              onChange={(event) => setPilotForm((form) => ({ ...form, phase: event.target.value as 'before' | 'after' }))}
            >
              <option value="before">Before practice</option>
              <option value="after">After practice</option>
            </select>
          </div>
          <div>
            <label htmlFor="pilot-total" className="mb-1.5 block text-xs font-medium text-slate-400">Total questions</label>
            <input
              id="pilot-total"
              className="input-field w-full"
              type="number"
              min="1"
              step="1"
              required
              value={pilotForm.total_questions}
              onChange={(event) => setPilotForm((form) => ({ ...form, total_questions: event.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="pilot-errors" className="mb-1.5 block text-xs font-medium text-slate-400">Errors</label>
            <input
              id="pilot-errors"
              className="input-field w-full"
              type="number"
              min="0"
              step="1"
              required
              value={pilotForm.errors}
              onChange={(event) => setPilotForm((form) => ({ ...form, errors: event.target.value }))}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <button type="submit" disabled={pilotSubmitting || mockMode} className="btn-primary w-full justify-center sm:w-auto">
              {pilotSubmitting ? 'Saving...' : 'Save pilot measurement'}
            </button>
          </div>
        </form>

        {mockMode && (
          <p className="mt-3 text-xs text-amber-300">Pilot recording requires the connected backend.</p>
        )}
        {pilotMessage && <p role="status" className="mt-3 text-xs text-emerald-300">{pilotMessage}</p>}
        {pilotError && <p role="alert" className="mt-3 text-xs text-rose-300">{pilotError}</p>}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-navy-700/70 text-[11px] uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3 font-medium">Study</th>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 pr-3 font-medium">Before error rate</th>
                <th className="py-2 pr-3 font-medium">After error rate</th>
                <th className="py-2 pr-3 font-medium">Change</th>
                <th className="py-2 font-medium">Relative reduction</th>
              </tr>
            </thead>
            <tbody>
              {pilotResults.map((result) => (
                <tr key={`${result.study_name}-${result.category}`} className="border-b border-navy-700/40 last:border-0">
                  <td className="py-2.5 pr-3 text-slate-300">{result.study_name}</td>
                  <td className="py-2.5 pr-3">
                    <MisconceptionBadge category={result.category} />
                    <p className="mt-1 text-xs text-slate-400">{result.category_name}</p>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">
                    {result.before_error_rate === null ? 'Pending' : `${result.before_error_rate}%`}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">
                    {result.after_error_rate === null ? 'Pending' : `${result.after_error_rate}%`}
                  </td>
                  <td className={`py-2.5 pr-3 font-mono ${
                    result.percentage_point_change === null
                      ? 'text-slate-500'
                      : result.percentage_point_change < 0
                        ? 'text-emerald-300'
                        : result.percentage_point_change > 0
                          ? 'text-rose-300'
                          : 'text-slate-300'
                  }`}>
                    {result.percentage_point_change === null
                      ? 'Pending'
                      : `${result.percentage_point_change > 0 ? '+' : ''}${result.percentage_point_change} pp`}
                  </td>
                  <td className="py-2.5 font-mono text-slate-300">
                    {result.relative_error_reduction === null
                      ? '?'
                      : `${result.relative_error_reduction}%`}
                  </td>
                </tr>
              ))}
              {pilotResults.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No pilot measurements recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </DashboardCard>

      {/* Recent sessions */}
      <DashboardCard title="Recent practice sessions">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-navy-700/70 text-[11px] uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 pr-3 font-medium">Difficulty</th>
                <th className="py-2 pr-3 font-medium">Outcome</th>
                <th className="py-2 font-medium">Score</th>
              </tr>
            </thead>

            <tbody>
              {history.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-navy-700/40 transition-colors last:border-0 hover:bg-navy-800/50"
                >
                  <td className="py-2.5 pr-3 text-slate-400">
                    {row.date}
                  </td>

                  <td className="py-2.5 pr-3">
                    <MisconceptionBadge
                      category={row.category}
                      showName={false}
                    />
                  </td>

                  <td className="py-2.5 pr-3">
                    <Badge tone={difficultyTone(row.difficulty)}>
                      {row.difficulty}
                    </Badge>
                  </td>

                  <td className="py-2.5 pr-3">
                    <Badge
                      tone={
                        row.outcome === 'solved'
                          ? 'emerald'
                          : row.outcome === 'partial'
                            ? 'amber'
                            : 'rose'
                      }
                      className="capitalize"
                    >
                      {row.outcome}
                    </Badge>
                  </td>

                  <td className="py-2.5 font-mono text-xs text-slate-300">
                    {row.score}%
                  </td>
                </tr>
              ))}

              {!loading && history.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-slate-500"
                  >
                    No practice attempts recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </DashboardCard>
    </div>
  );
}
