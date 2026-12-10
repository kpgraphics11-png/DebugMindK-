import { ArrowLeft, BrainCircuit, Code2, Lightbulb, ShieldCheck, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { MISCONCEPTIONS } from '@/constants/misconceptions';
import { DashboardCard } from '@/components/ui/DashboardCard';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { ConfidenceIndicator } from '@/components/ui/ConfidenceIndicator';
import { Badge } from '@/components/ui/Badge';

export function AIDiagnosis() {
  const { lastAnalysis, mockMode } = useApp();

  if (!lastAnalysis) {
    return (
      <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-navy-600 bg-navy-850">
          <BrainCircuit className="h-7 w-7 text-cyan-400" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-slate-100">No diagnosis yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
            Submit C++ code in the Code Analyzer first. The AI classification, reasoning and
            supporting evidence will appear here.
          </p>
        </div>
        <Link to="/analyzer" className="btn-primary">
          <Code2 className="h-4 w-4" />
          Open Code Analyzer
        </Link>
      </div>
    );
  }

  const { classification, issues, code, submitted_at, simulated } = lastAnalysis;
  const flaggedLines = [...new Set(issues.map((i) => i.line))].sort((a, b) => a - b);
  const codeLines = code.split('\n');
  const submittedAt = new Date(submitted_at).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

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
              <span className="rounded-md border border-navy-600 bg-navy-800/60 px-2 py-1 font-mono text-[11px] text-slate-400">
                {lastAnalysis.id}
              </span>
              <Badge tone={simulated ? 'amber' : 'emerald'}>
                {simulated ? 'Simulated diagnosis' : 'Live diagnosis'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              Submitted {submittedAt} · {issues.length} diagnostic finding(s) ·{' '}
              {mockMode ? 'mock pipeline' : 'connected backend'}
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Confidence
            </p>
            <ConfidenceIndicator confidence={classification.confidence} size="md" />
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
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Reasoning + evidence */}
        <div className="space-y-6 lg:col-span-3">
          <DashboardCard
            title="AI reasoning"
            subtitle="Why the model picked this category"
            icon={<BrainCircuit className="h-4 w-4" />}
          >
            <p className="text-sm leading-relaxed text-slate-300">{classification.reasoning}</p>
          </DashboardCard>

          <DashboardCard
            title="Supporting diagnostic evidence"
            subtitle="Signatures extracted from tool reports"
            icon={<ShieldCheck className="h-4 w-4" />}
          >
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
            <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
              {issues.slice(0, 4).map((issue) => (
                <li key={issue.id} className="flex gap-2">
                  <span className="font-mono text-slate-600">L{issue.line}</span>
                  <span className="font-medium text-slate-400">{issue.tool}</span>
                  <span className="truncate">{issue.message}</span>
                </li>
              ))}
            </ul>
          </DashboardCard>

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

        {/* Source + all categories */}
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
                      className={`flex gap-3 px-3 ${
                        flagged ? 'bg-rose-500/10' : ''
                      }`}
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

          <DashboardCard title="All misconception categories" subtitle="The eight classes DebugMind detects">
            <div className="grid gap-2">
              {MISCONCEPTIONS.map((meta) => {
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
