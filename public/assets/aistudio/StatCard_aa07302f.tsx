import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  /** Optional 0–100 progress bar shown under the value. */
  progress?: number;
  tone?: 'cyan' | 'emerald' | 'violet' | 'blue';
}

const TONE_CLASSES = {
  cyan: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  emerald: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  violet: 'text-violet-300 bg-violet-500/10 border-violet-500/25',
  blue: 'text-blue-300 bg-blue-500/10 border-blue-500/25',
} as const;

const BAR_TONES = {
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  violet: 'bg-violet-400',
  blue: 'bg-blue-400',
} as const;

export function StatCard({ label, value, icon: Icon, hint, progress, tone = 'cyan' }: StatCardProps) {
  return (
    <div className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <span className={`grid h-8 w-8 place-items-center rounded-lg border ${TONE_CLASSES[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div>
        <p className="text-2xl font-bold tracking-tight text-slate-50">{value}</p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {progress !== undefined && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-700">
          <div
            className={`h-full rounded-full ${BAR_TONES[tone]}`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
}
