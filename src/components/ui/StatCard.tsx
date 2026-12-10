import type { LucideIcon } from 'lucide-react';

type StatTone = 'cyan' | 'blue' | 'emerald' | 'violet';

const ICON_TONE: Record<StatTone, string> = {
  cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
  blue: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  violet: 'border-violet-500/30 bg-violet-500/10 text-violet-400',
};

const BAR_TONE: Record<StatTone, string> = {
  cyan: 'bg-cyan-400',
  blue: 'bg-blue-400',
  emerald: 'bg-emerald-400',
  violet: 'bg-violet-400',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  progress,
  tone = 'cyan',
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  progress?: number;
  tone?: StatTone;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${ICON_TONE[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-50">{value}</p>
      {typeof progress === 'number' && (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-navy-700">
          <div
            className={`h-full rounded-full transition-all ${BAR_TONE[tone]}`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
      {hint && <p className="mt-1.5 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}
