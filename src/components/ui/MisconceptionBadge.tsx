import { getMisconception } from '@/constants/misconceptions';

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

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 font-medium text-cyan-300 ${
        size === 'md' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <span className="font-mono font-bold text-cyan-200">{code}</span>
      {showName && label && <span className="truncate text-slate-200">{label}</span>}
    </span>
  );
}
