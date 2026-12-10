import type { ReactNode } from 'react';
import type { Difficulty } from '@/types';

export type BadgeTone = 'cyan' | 'emerald' | 'amber' | 'rose' | 'violet' | 'blue' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  violet: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  blue: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
  slate: 'border-navy-600 bg-navy-800/70 text-slate-300',
};

export function difficultyTone(difficulty: Difficulty): BadgeTone {
  if (difficulty === 'Easy') return 'emerald';
  if (difficulty === 'Medium') return 'amber';
  return 'rose';
}

export function Badge({
  tone = 'slate',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
