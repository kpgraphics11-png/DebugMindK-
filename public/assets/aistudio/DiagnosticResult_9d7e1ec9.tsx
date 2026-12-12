import { ArrowRight, CheckCircle2, ScanLine } from 'lucide-react';
import type { AnalysisResult, DiagnosticTool } from '@/types';
import { DashboardCard } from '@/components/ui/DashboardCard';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';
import { ConfidenceIndicator } from '@/components/ui/ConfidenceIndicator';
import { Badge, severityTone } from '@/components/ui/Badge';

interface DiagnosticResultProps {
  result: AnalysisResult;
  onViewDiagnosis?: () => void;
}

const TOOL_TONES: Record<DiagnosticTool, string> = {
  GCC: 'text-slate-300 border-slate-600/40 bg-slate-500/10',
  'Clang-Tidy': 'text-violet-300 border-violet-500/30 bg-violet-500/10',
  UBSan: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  ASan: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
  AI: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
};

function ToolChip({ tool }: { tool: DiagnosticTool }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${TOOL_TONES[tool]}`}
    >
      {tool}
    </span>
  );
}

/** Tool report table + AI classification summary after an analysis run. */
export function DiagnosticResult({ result, onViewDiagnosis }: DiagnosticResultProps) {
  const { classification, issues } = result;
  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const highCount = issues.filter((i) => i.severity === 'high').length;

  return (
    <div className="space-y-4">
      {/* AI classification summary */}
      <DashboardCard
        title="AI misconception classification"
        subtitle={
          result.simulated
            ? 'Simulated classification — connect the backend for the real Qwen2.5-Coder-7B verdict'
            : 'Qwen2.5-Coder-7B via Ollama'
        }
        icon={<ScanLine className="h-4 w-4" />}
        action={
          <Badge tone={result.simulated ? 'amber' : 'emerald'}>
            {result.simulated ? 'Simulated' : 'Live'}
          </Badge>
        }
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <MisconceptionBadge
              category={classification.predicted_category}
              name={classification.category_name}
              size="md"
            />
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
              {classification.reasoning}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
            <ConfidenceIndicator confidence={classification.confidence} size="md" />
            {onViewDiagnosis && (
              <button type="button" onClick={onViewDiagnosis} className="btn-primary">
                View complete diagnosis
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </DashboardCard>

      {/* Detected issues */}
      <DashboardCard
        title="Detected issues"
        subtitle={`${issues.length} finding${issues.length === 1 ? '' : 's'} · ${criticalCount} critical · ${highCount} high`}
        action={
          result.simulated && (
            <Badge tone="amber">Simulated tool run</Badge>
          )
        }
      >
        {issues.length === 0 ? (
          <div className="flex items-start gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-medium text-emerald-300">No issues detected</p>
              <p className="mt-1 text-xs text-slate-400">
                The simulated pass found no memory-safety, arithmetic, initialization or conversion
                patterns. Connect the Python backend for a full toolchain verdict.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-navy-700/70 text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3 font-medium">Tool</th>
                  <th className="py-2 pr-3 font-medium">Category</th>
                  <th className="py-2 pr-3 font-medium">Line</th>
                  <th className="py-2 pr-3 font-medium">Message</th>
                  <th className="py-2 font-medium">Severity</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue) => (
                  <tr
                    key={issue.id}
                    className="border-b border-navy-700/40 align-top transition-colors last:border-0 hover:bg-navy-800/50"
                  >
                    <td className="py-2.5 pr-3"><ToolChip tool={issue.tool} /></td>
                    <td className="py-2.5 pr-3">
                      <MisconceptionBadge category={issue.category === 'general' ? null : issue.category} showName={false} />
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-400">{issue.line}</td>
                    <td className="max-w-md py-2.5 pr-3">
                      <p className="text-[13px] text-slate-300">{issue.message}</p>
                      {issue.code_snippet && (
                        <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                          {issue.code_snippet}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5">
                      <Badge tone={severityTone(issue.severity)} className="capitalize">
                        {issue.severity}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>
    </div>
  );
}
