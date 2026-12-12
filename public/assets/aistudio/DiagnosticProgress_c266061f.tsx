import { CheckCircle2, Circle, Loader2, AlertTriangle, FlaskConical } from 'lucide-react';
import type { PipelineStage } from '@/types';
import { DashboardCard } from '@/components/ui/DashboardCard';

interface DiagnosticProgressProps {
  stages: PipelineStage[];
  simulated: boolean;
}

const STATUS_ICON = {
  pending: <Circle className="h-4 w-4 text-navy-500" />,
  running: <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />,
  done: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
  error: <AlertTriangle className="h-4 w-4 text-rose-400" />,
} as const;

const STATUS_TEXT = {
  pending: <span className="text-slate-600">Pending</span>,
  running: <span className="text-cyan-300">Running…</span>,
  done: <span className="text-slate-400">Done</span>,
  error: <span className="text-rose-400">Failed</span>,
} as const;

/**
 * Live status of the GCC → Clang-Tidy → UBSan → ASan → evidence → AI pipeline.
 * In mock mode the tools are simulated locally — the header says so
 * explicitly and the UI never presents the run as a real toolchain execution.
 */
export function DiagnosticProgress({ stages, simulated }: DiagnosticProgressProps) {
  return (
    <DashboardCard
      title="Diagnostic pipeline"
      subtitle={simulated ? 'Simulated run — no real compiler or sanitizer is executed' : undefined}
      icon={<FlaskConical className="h-4 w-4" />}
      action={
        simulated && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-400" />
            </span>
            Mock mode
          </span>
        )
      }
    >
      <ol className="space-y-1">
        {stages.map((stage) => (
          <li
            key={stage.id}
            className={`flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors ${
              stage.status === 'running' ? 'bg-cyan-500/5' : ''
            }`}
          >
            <span className="shrink-0">{STATUS_ICON[stage.status]}</span>
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm font-medium ${
                  stage.status === 'pending' ? 'text-slate-500' : 'text-slate-200'
                }`}
              >
                {stage.label}
              </p>
              {stage.detail && (
                <p className="truncate font-mono text-[11px] text-slate-500">{stage.detail}</p>
              )}
            </div>
            <span className="shrink-0 text-xs">{STATUS_TEXT[stage.status]}</span>
          </li>
        ))}
      </ol>
    </DashboardCard>
  );
}
