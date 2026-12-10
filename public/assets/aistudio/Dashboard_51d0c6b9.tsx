import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Gauge,
  ListChecks,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type {
  ActivityEvent,
  ActivityPoint,
  HistoryEntry,
  ProgressOverview,
  Recommendation,
} from '@/types';
import {
  getDistribution,
  getHistory,
  getOverview,
  getRecentActivity,
  getRecommendation,
  getActivityTimeline,
} from '@/services/progressService';
import { PROGRESS_UPDATED_EVENT } from '@/services/progressEvents';
import { DashboardCard } from '@/components/ui/DashboardCard';
import { StatCard } from '@/components/ui/StatCard';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { Badge, difficultyTone } from '@/components/ui/Badge';
import { CategoryProgress, type CategoryDatum } from '@/components/analytics/CategoryProgress';
import { ProgressChart } from '@/components/analytics/ProgressChart';
import { ActivityHistory } from '@/components/analytics/ActivityHistory';
import { useApp } from '@/context/AppContext';

const FIRST_NAME = (name: string) => name.split(' ')[0];

export function Dashboard() {
  const { user, mockMode } = useApp();

  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [timeline, setTimeline] = useState<ActivityPoint[]>([]);
  const [distribution, setDistribution] = useState<CategoryDatum[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const loadDashboard = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const [
        overviewData,
        recommendationData,
        activityData,
        historyData,
        timelineData,
        distributionData,
      ] = await Promise.all([
        getOverview(),
        getRecommendation(),
        getRecentActivity(),
        getHistory(),
        getActivityTimeline(14),
        getDistribution(),
      ]);

      if (currentRequest !== requestId.current) return;

      setOverview(overviewData);
      setRecommendation(recommendationData);
      setActivity(activityData);
      setHistory(historyData);
      setTimeline(timelineData);
      setDistribution(
        distributionData.map((item) => ({
          category: item.category,
          value: item.count,
        })),
      );
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load dashboard data. Please try again.',
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadDashboard();

    window.addEventListener(PROGRESS_UPDATED_EVENT, loadDashboard);

    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, loadDashboard);
      requestId.current += 1;
    };
  }, [loadDashboard]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const successRate =
    overview && overview.questions_attempted > 0
      ? `${Math.round(
          (overview.questions_solved / overview.questions_attempted) * 100,
        )}% success rate`
      : 'No practice attempts yet';

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {today}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">
            Welcome back, {FIRST_NAME(user.name)} 👋
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Your compiler diagnostics and AI-generated exercises are ready.
            Focus areas are highlighted below based on your recorded activity.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {mockMode && <Badge tone="amber">Mock data</Badge>}
          <Link to="/analyzer" className="btn-primary">
            <Sparkles className="h-4 w-4" />
            New analysis
          </Link>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          Dashboard data could not be loaded: {error}
        </div>
      )}

      {loading && (
        <p className="text-xs text-slate-500">Loading your latest progress...</p>
      )}

      {/* Stat row */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Code submissions"
          value={overview?.total_submissions ?? '—'}
          icon={Terminal}
          hint="Total recorded analyses"
          tone="cyan"
        />
        <StatCard
          label="Questions attempted"
          value={overview?.questions_attempted ?? '—'}
          icon={ListChecks}
          hint="Total recorded attempts"
          tone="blue"
        />
        <StatCard
          label="Questions solved"
          value={overview?.questions_solved ?? '—'}
          icon={CheckCircle2}
          hint={overview ? successRate : 'Recorded practice results'}
          tone="emerald"
        />
        <StatCard
          label="Learning progress"
          value={overview ? `${overview.overall_progress}%` : '—'}
          icon={Gauge}
          hint="Overall curriculum completion"
          progress={overview?.overall_progress ?? 0}
          tone="violet"
        />
      </section>

      {/* Charts + recommendation */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <DashboardCard
            title="Misconception distribution"
            subtitle="Flagged issues per category across recorded submissions (M1–M8)"
          >
            <CategoryProgress
              data={distribution}
              mode="count"
              suffix=""
              height={264}
            />
          </DashboardCard>

          <DashboardCard
            title="Learning activity"
            subtitle="Submissions and solved questions over the last 14 days"
          >
            <ProgressChart data={timeline} height={240} />
          </DashboardCard>
        </div>

        <div className="min-w-0 space-y-6">
          {recommendation && (
            <div className="card border-cyan-500/25 bg-gradient-to-b from-cyan-500/[0.07] to-transparent p-4 sm:p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                Recommended next practice
              </p>

              <div className="mt-3">
                <MisconceptionBadge
                  category={recommendation.category}
                  name={recommendation.title}
                  size="md"
                />
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {recommendation.reason}
              </p>

              <div className="mt-4 flex items-center justify-between gap-2">
                <Badge tone="amber">
                  {recommendation.suggested_difficulty} difficulty
                </Badge>

                <Link
                  to={`/practice?category=${recommendation.category}&difficulty=${recommendation.suggested_difficulty}`}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  Practice now
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}

          <DashboardCard title="Recent diagnostic activity">
            <ActivityHistory events={activity} max={5} />
          </DashboardCard>
        </div>
      </section>

      {/* Learning history */}
      <DashboardCard
        title="Recent learning history"
        subtitle="Latest practice sessions and outcomes"
      >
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
              {history.slice(0, 5).map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-navy-700/40 transition-colors last:border-0 hover:bg-navy-800/50"
                >
                  <td className="py-2.5 pr-3 text-slate-400">{row.date}</td>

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

