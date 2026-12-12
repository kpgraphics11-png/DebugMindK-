import { getMisconception } from '@/constants/misconceptions';

const COLOR_STYLES: Record<string, { box: string; code: string }> = {
  cyan: {
    box: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
    code: 'text-cyan-200',
  },
  rose: {
    box: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    code: 'text-rose-200',
  },
  amber: {
    box: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    code: 'text-amber-200',
  },
  violet: {
    box: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
    code: 'text-violet-200',
  },
  orange: {
    box: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    code: 'text-amber-200',
  },
  blue: {
    box: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    code: 'text-blue-200',
  },
  emerald: {
    box: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    code: 'text-emerald-200',
  },
};

export function MisconceptionBadge({
  category,
  name,
  showName = true,
  size = 'sm',
}: {
  category: string | null | undefined;
  name?: string;
  showName?: boolean;
  size?: 'sm' | 'md';
}) {
  const code = category || 'General';
  const meta = getMisconception(category);
  const label = name || meta?.name;
  const style = COLOR_STYLES[meta?.color ?? 'cyan'] ?? COLOR_STYLES.cyan;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium ${style.box} ${
        size === 'md' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <span className={`font-mono font-bold ${style.code}`}>{code}</span>
      {showName && label && <span className="truncate text-slate-200">{label}</span>}
    </span>
  );
}
