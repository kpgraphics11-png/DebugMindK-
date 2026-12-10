import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import type { PipelineStage } from '@/types';
import { Badge } from '@/components/ui/Badge';

export function DiagnosticProgress({
  stages,
  simulated = false,
}: {
  stages: PipelineStage[];
  simulated?: boolean;
}) {
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-100">Diagnostic pipeline</h3>
        <Badge tone={simulated ? 'amber' : 'cyan'}>
          {simulated ? 'Simulated' : 'Running'}
        </Badge>
      </div>
      <ul className="space-y-3">
        {stages.map((stage) => (
          <li key={stage.id} className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0">
              {stage.status === 'done' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : stage.status === 'running' ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              ) : stage.status === 'error' ? (
                <XCircle className="h-4 w-4 text-rose-400" />
              ) : (
                <Circle className="h-4 w-4 text-slate-600" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-200">{stage.label}</p>
              <p className="text-[11px] text-slate-500">{stage.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
