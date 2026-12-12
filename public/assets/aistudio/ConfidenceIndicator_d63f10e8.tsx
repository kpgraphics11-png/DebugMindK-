import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge, type BadgeTone } from './Badge';

interface ConfidenceIndicatorProps {
  confidence: string;
  size?: 'sm' | 'md';
}

interface LevelMeta {
  tone: BadgeTone;
  filled: number;
  icon: LucideIcon;
}

const LEVELS: Record<string, LevelMeta> = {
  High: { tone: 'emerald', filled: 3, icon: CheckCircle2 },
  Medium: { tone: 'amber', filled: 2, icon: AlertTriangle },
  Low: { tone: 'rose', filled: 1, icon: AlertTriangle },
};

const BAR_COLORS: Record<BadgeTone, string> = {
  slate: 'bg-slate-400',
  cyan: 'bg-cyan-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  violet: 'bg-violet-400',
  blue: 'bg-blue-400',
};

/** Three-segment meter + label for AI classification confidence. */
export function ConfidenceIndicator({ confidence, size = 'sm' }: ConfidenceIndicatorProps) {
  const key = Object.keys(LEVELS).find((k) => k.toLowerCase() === confidence.toLowerCase());
  const meta: LevelMeta = key
    ? LEVELS[key]
    : { tone: 'slate' as BadgeTone, filled: 0, icon: HelpCircle };
  const label = key ?? confidence ?? 'None';
  const Icon = meta.icon;
  const barW = size === 'md' ? 'h-1.5 w-10' : 'h-1 w-6';

  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-flex items-center gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`${barW} rounded-full ${
              i < meta.filled ? BAR_COLORS[meta.tone] : 'bg-navy-700'
            }`}
          />
        ))}
      </span>
      <Badge tone={meta.tone} className={size === 'md' ? 'px-2.5 py-1 text-xs' : ''}>
        <Icon className={size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} />
        {label}
      </Badge>
    </span>
  );
}
