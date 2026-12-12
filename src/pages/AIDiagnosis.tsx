import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  BrainCircuit,
  Code2,
  GitCommitHorizontal,
  Lightbulb,
  Search,
  ShieldCheck,
  Target,
  Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { getMisconception, MISCONCEPTIONS } from '@/constants/misconceptions';
import { DashboardCard } from '@/components/ui/DashboardCard';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { ConfidenceIndicator } from '@/components/ui/ConfidenceIndicator';
import { Badge } from '@/components/ui/Badge';

const EVENT_LABEL: Record<string, string> = {
  allocation: 'Memory Allocation',
  deallocation: 'Memory Deallocation',
  invalid_access: 'Invalid / Flagged Access',
};

export function AIDiagnosis() {
  const { lastAnalysis, mockMode } = useApp();
  const [taxonomyFilter, setTaxonomyFilter] = useState('');

  const filteredTaxonomy = useMemo(() => {
    const q = taxonomyFilter.trim().toLowerCase();
    if (!q) return MISCONCEPTIONS;
    return MISCONCEPTIONS.filter(
      (m) =>
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q),
    );
  }, [taxonomyFilter]);

  if (!lastAnalysis) {
    return (
      <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-navy-600 bg-navy-850">
          <BrainCircuit className="h-7 w-7 text-cyan-400" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-slate-100">No diagnosis yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
            Submit C++ code in the Code Analyzer first. The AI classification, causal timeline, and
            supporting diagnostic evidence across M1–M18 will appear here.
          </p>
        </div>
        <Link to="/analyzer" className="btn-primary">
          <Code2 className="h-4 w-4" />
          Open Code Analyzer
        </Link>
      </div>
    );
  }

  const {
    classification,
    issues,
    code,
    submitted_at,
    simulated,
    aggregated_evidence,
    explanation,
    causal_context,
    tools_run,
  } = lastAnalysis;
  const flaggedLines = [...new Set(issues.map((i) => i.line))].sort((a, b) => a - b);
  const codeLines = code.split('\n');
  const predictedMeta = getMisconception(classification.predicted_category);
  const submittedAt = new Date(submitted_at).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const causalSnippets = [
    causal_context?.allocation ? { title: 'Allocation site', loc: causal_context.allocation } : null,
    causal_context?.deallocation ? { title: 'Deallocation site', loc: causal_context.deallocation } : null,
    causal_context?.error ? { title: 'Flagged site', loc: causal_context.error } : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="card p-4 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Predicted misconception
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <MisconceptionBadge
                category={classification.predicted_category}
                name={classification.category_name}
                size="md"
              />
              {aggregated_evidence && (
                <Badge
                  tone={
                    aggregated_evidence.overall_assessment === 'strong'
                      ? 'emerald'
                      : aggregated_evidence.overall_assessment === 'ambiguous'
                        ? 'amber'
                        : 'slate'
                  }
                >
                  Evidence: {aggregated_evidence.overall_assessment}
                </Badge>
              )}
              <Badge tone={simulated ? 'amber' : 'emerald'}>
                {simulated ? 'Simulated diagnosis' : 'Live diagnosis'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              Submitted {submittedAt} · {issues.length} diagnostic finding(s) ·{' '}
              {tools_run?.length ? `Analyzers: ${tools_run.join(', ')}` : mockMode ? 'mock pipeline' : 'connected backend'}
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Confidence
            </p>
            <ConfidenceIndicator confidence={classification.confidence} size="md" />
            <div className="flex flex-wrap gap-2">
              {classification.predicted_category && (
                <Link
                  to={`/practice?category=${classification.predicted_category}&difficulty=Medium`}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <Target className="h-3.5 w-3.5" />
                  Practice {classification.predicted_category}
                </Link>
              )}
              <Link
                to="/analyzer"
                state={{ code }}
                className="btn-secondary px-3 py-1.5 text-xs"
                title="Return to the original code submission"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to submission
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Reasoning, evidence & causal timeline */}
        <div className="space-y-6 lg:col-span-3">
          <DashboardCard
            title="AI reasoning & learning goal"
            subtitle="Conceptual diagnosis and target skill"
            icon={<BrainCircuit className="h-4 w-4" />}
          >
            <p className="text-sm leading-relaxed text-slate-300">{classification.reasoning}</p>
            {predictedMeta && (
              <div className="mt-4 space-y-2.5 rounded-lg border border-navy-700/70 bg-navy-900/60 p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  Teaching goal
                </div>
                <p className="text-xs leading-relaxed text-slate-300">{predictedMeta.teachingGoal}</p>
                {predictedMeta.examples.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {predictedMeta.examples.map((ex) => (
                      <span
                        key={ex}
                        className="rounded-md border border-navy-700 bg-navy-800/70 px-2 py-0.5 text-[11px] text-slate-400"
                      >
                        e.g. {ex}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </DashboardCard>

          <DashboardCard
            title="Evidence assessment & observations"
            subtitle={aggregated_evidence?.explanation ?? 'Signatures extracted from diagnostic tools'}
            icon={<ShieldCheck className="h-4 w-4" />}
          >
            {explanation && (
              <div className="mb-4 space-y-3 rounded-lg border border-navy-700/70 bg-navy-900/50 p-3.5">
                <p className="text-xs leading-relaxed text-slate-300">{explanation.summary}</p>
                {explanation.observations.length > 0 && (
                  <ul className="space-y-1.5 text-xs">
                    {explanation.observations.map((obs, idx) => (
                      <li key={`${obs.tool}-${obs.finding}-${idx}`} className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            obs.type === 'primary'
                              ? 'emerald'
                              : obs.type === 'conflicting'
                                ? 'rose'
                                : 'amber'
                          }
                        >
                          {obs.type}
                        </Badge>
                        <span className="font-mono text-slate-300">{obs.tool}</span>
                        <span className="text-slate-400">{obs.finding.replaceAll('_', ' ')}</span>
                        {obs.line !== null && (
                          <span className="font-mono text-slate-500">line {obs.line}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {explanation.limitations.length > 0 && (
                  <div className="flex items-start gap-2 border-t border-navy-700/60 pt-2 text-[11px] text-slate-500">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{explanation.limitations.join(' ')}</span>
                  </div>
                )}
              </div>
            )}

            {classification.supporting_evidence.length === 0 ? (
              <p className="text-sm text-slate-500">
                No tool signatures were attached to this classification.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {classification.supporting_evidence.map((ev) => (
                  <span
                    key={ev}
                    className="rounded-md border border-cyan-500/25 bg-cyan-500/5 px-2.5 py-1 font-mono text-xs text-cyan-300"
                  >
                    {ev}
                  </span>
                ))}
              </div>
            )}

            {issues.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
                {issues.slice(0, 5).map((issue) => (
                  <li key={issue.id} className="flex gap-2">
                    <span className="font-mono text-slate-500">L{issue.line}</span>
                    <span className="font-medium text-slate-400">{issue.tool}</span>
                    <span className="truncate">{issue.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </DashboardCard>

          {causal_context && (causal_context.events.length > 0 || causalSnippets.length > 0) && (
            <DashboardCard
              title="Causal execution context"
              subtitle="Chronological sequence of allocation, deallocation, and flagged lines"
              icon={<GitCommitHorizontal className="h-4 w-4" />}
            >
              <p className="mb-3 text-xs leading-relaxed text-slate-300">{causal_context.analysis}</p>

              {causal_context.causal_sequence.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  {causal_context.causal_sequence.map((ev, idx) => (
                    <div key={`${ev.event}-${ev.line}-${idx}`} className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-navy-600 bg-navy-900/70 px-2.5 py-1 text-xs">
                        <span className="font-semibold text-cyan-300">
                          {EVENT_LABEL[ev.event] ?? ev.event}
                        </span>
                        <span className="font-mono text-slate-400">L{ev.line}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                {causalSnippets.map(({ title, loc }) => (
                  <div key={`${title}-${loc.line}`} className="overflow-hidden rounded-lg border border-navy-700 bg-navy-900">
                    <div className="border-b border-navy-700/70 bg-navy-800/60 px-3 py-1.5 text-[11px] font-semibold text-slate-400">
                      {title} · Line {loc.line}
                    </div>
                    {loc.context && (
                      <pre className="overflow-x-auto py-1.5 font-mono text-[11px] leading-relaxed">
                        {loc.context.map((ctxLine) => (
                          <div
                            key={ctxLine.line}
                            className={`flex gap-3 px-3 ${ctxLine.is_error_line ? 'bg-rose-500/15' : ''}`}
                          >
                            <span className={`w-6 shrink-0 text-right ${ctxLine.is_error_line ? 'text-rose-400' : 'text-slate-500'}`}>
                              {ctxLine.line}
                            </span>
                            <code className={ctxLine.is_error_line ? 'text-rose-200' : 'text-slate-300'}>
                              {ctxLine.code || ' '}
                            </code>
                          </div>
                        ))}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </DashboardCard>
          )}

          <DashboardCard
            title="Alternative explanations"
            subtitle="What else could match this evidence"
            icon={<Lightbulb className="h-4 w-4" />}
          >
            {classification.alternative_explanations.length === 0 ? (
              <p className="text-sm text-slate-500">No alternatives for this classification.</p>
            ) : (
              <ul className="space-y-2.5">
                {classification.alternative_explanations.map((alt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-600" />
                    {alt}
                  </li>
                ))}
              </ul>
            )}
          </DashboardCard>
        </div>

        {/* Source + full M1-M18 taxonomy */}
        <div className="space-y-6 lg:col-span-2">
          <DashboardCard
            title="Relevant source lines"
            subtitle="Flagged lines are highlighted"
            icon={<Workflow className="h-4 w-4" />}
          >
            <div className="max-h-80 overflow-auto rounded-lg border border-navy-700 bg-navy-900">
              <pre className="w-max min-w-full font-mono text-[12px] leading-relaxed">
                {codeLines.map((line, idx) => {
                  const lineNo = idx + 1;
                  const flagged = flaggedLines.includes(lineNo);
                  return (
                    <div
                      key={lineNo}
                      className={`flex gap-3 px-3 ${flagged ? 'bg-rose-500/10' : ''}`}
                    >
                      <span
                        className={`w-8 shrink-0 select-none text-right ${
                          flagged ? 'text-rose-400' : 'text-slate-600'
                        }`}
                      >
                        {lineNo}
                      </span>
                      <code className={flagged ? 'text-rose-200' : 'text-slate-300'}>
                        {line || ' '}
                      </code>
                    </div>
                  );
                })}
              </pre>
            </div>
          </DashboardCard>

          <DashboardCard
            title="Misconception taxonomy (M1–M18)"
            subtitle="All 18 C++ misconception categories"
          >
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={taxonomyFilter}
                onChange={(e) => setTaxonomyFilter(e.target.value)}
                placeholder="Filter M1–M18 categories…"
                className="input-field pl-8 py-1.5 text-xs"
                aria-label="Filter misconception taxonomy"
              />
            </div>
            <div className="grid max-h-[540px] gap-2 overflow-y-auto pr-1">
              {filteredTaxonomy.map((meta) => {
                const active = meta.id === classification.predicted_category;
                return (
                  <div
                    key={meta.id}
                    className={`flex items-start gap-2.5 rounded-lg border p-2.5 transition-colors ${
                      active
                        ? 'border-cyan-500/40 bg-cyan-500/[0.08]'
                        : 'border-navy-700/60 bg-navy-800/40'
                    }`}
                  >
                    <MisconceptionBadge category={meta.id} showName={false} />
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold ${
                          active ? 'text-cyan-200' : 'text-slate-300'
                        }`}
                      >
                        {meta.name}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                        {meta.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
}
