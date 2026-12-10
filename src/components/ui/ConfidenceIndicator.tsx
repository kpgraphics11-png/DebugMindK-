import type { ConfidenceLevel } from '@/types';
import { Badge, type BadgeTone } from './Badge';

const CONFIDENCE_MAP: Record<ConfidenceLevel, { label: string; tone: BadgeTone; bars: number }> = {
  high: { label: 'High confidence', tone: 'emerald', bars: 3 },
  medium: { label: 'Medium confidence', tone: 'amber', bars: 2 },
  low: { label: 'Low confidence', tone: 'rose', bars: 1 },
  insufficient: { label: 'Insufficient evidence', tone: 'slate', bars: 0 },
};

export function ConfidenceIndicator({
  confidence,
  size = 'sm',
}: {
  confidence: ConfidenceLevel;
  size?: 'sm' | 'md';
}) {
  const config = CONFIDENCE_MAP[confidence] ?? CONFIDENCE_MAP.insufficient;
  return (
    <div className="inline-flex items-center gap-2">
      <div className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`w-1.5 rounded-sm ${
              step <= config.bars ? 'bg-cyan-400' : 'bg-navy-700'
            }`}
            style={{ height: `${step * 4 + 4}px` }}
          />
        ))}
      </div>
      <Badge tone={config.tone} className={size === 'md' ? 'px-2.5 py-1 text-xs' : ''}>
        {config.label}
      </Badge>
    </div>
  );
}
