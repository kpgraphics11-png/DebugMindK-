import { AlertTriangle, ArrowRight, CheckCircle2, Sparkles, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnalysisResult } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { ConfidenceIndicator } from '@/components/ui/ConfidenceIndicator';

function assessmentTone(assessment?: 'strong' | 'ambiguous' | 'insufficient') {
  if (assessment === 'strong') return 'emerald' as const;
  if (assessment === 'ambiguous') return 'amber' as const;
  return 'slate' as const;
}

export function DiagnosticResult({
  result,
  onViewDiagnosis,
}: {
  result: AnalysisResult;
  onViewDiagnosis: () => void;
}) {
  const { classification, issues, aggregated_evidence, explanation, tools_run } = result;
  const targetCategory = classification.predicted_category;

  return (
    <div className="card space-y-5 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Diagnostic summary
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <MisconceptionBadge
              category={classification.predicted_category}
              name={classification.category_name}
              size="md"
            />
            <ConfidenceIndicator confidence={classification.confidence} />
            {aggregated_evidence && (
              <Badge tone={assessmentTone(aggregated_evidence.overall_assessment)}>
                Evidence: {aggregated_evidence.overall_assessment}
              </Badge>
            )}
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
            {classification.reasoning}
          </p>
          {tools_run && tools_run.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
              <span>Analyzers active:</span>
              {tools_run.map((tool) => (
                <Badge key={tool} tone="slate">
                  {tool}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {targetCategory && (
            <Link
              to={`/practice?category=${targetCategory}&difficulty=Medium`}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              <Target className="h-3.5 w-3.5 text-cyan-400" />
              Practice {targetCategory}
            </Link>
          )}
          <button
            type="button"
            onClick={onViewDiagnosis}
            className="btn-primary px-3.5 py-2 text-xs"
          >
            Full AI Diagnosis
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {explanation && (
        <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/[0.05] px-3.5 py-2.5 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            Next step:
          </span>{' '}
          {explanation.recommended_next_step}
        </div>
      )}

      {issues.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          No critical compiler or sanitizer issues detected in this submission.
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-400">
            Detected issues ({issues.length})
          </p>
          <ul className="space-y-2">
            {issues.map((issue) => (
              <li
                key={issue.id}
                className="rounded-lg border border-navy-700/70 bg-navy-900/60 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  <Badge tone="cyan">{issue.tool}</Badge>
                  <Badge
                    tone={
                      issue.severity === 'high'
                        ? 'rose'
                        : issue.severity === 'medium'
                          ? 'amber'
                          : 'slate'
                    }
                  >
                    Line {issue.line}
                  </Badge>
                  <MisconceptionBadge category={issue.category} showName={false} />
                </div>
                <p className="mt-2 text-sm text-slate-200">{issue.message}</p>
                {issue.code_snippet && (
                  <pre className="mt-2 overflow-x-auto rounded bg-navy-950 px-3 py-1.5 font-mono text-xs text-rose-200">
                    {issue.code_snippet}
                  </pre>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
