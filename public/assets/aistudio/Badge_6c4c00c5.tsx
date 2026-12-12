import type { ReactNode } from 'react';

const TONES = {
  slate: 'border-slate-600/40 bg-slate-500/10 text-slate-300',
  cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  violet: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  blue: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
} as const;

export type BadgeTone = keyof typeof TONES;

interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'slate', className = '', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Map a diagnostic severity to a badge tone. */
export function severityTone(severity: string): BadgeTone {
  switch (severity) {
    case 'critical':
      return 'rose';
    case 'high':
      return 'amber';
    case 'medium':
      return 'blue';
    case 'low':
      return 'slate';
    default:
      return 'slate';
  }
}

/** Map a practice difficulty to a badge tone. */
export function difficultyTone(difficulty: string): BadgeTone {
  switch (difficulty) {
    case 'Easy':
      return 'emerald';
    case 'Hard':
      return 'rose';
    default:
      return 'amber';
  }
}
