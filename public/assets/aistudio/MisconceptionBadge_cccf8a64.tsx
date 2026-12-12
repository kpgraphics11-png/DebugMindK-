import { getMisconception } from '@/constants/misconceptions';

interface MisconceptionBadgeProps {
  category: string | null | undefined;
  /** Optional override for the label (defaults to the category name). */
  name?: string;
  size?: 'sm' | 'md';
  /** Show the full category name next to the id. */
  showName?: boolean;
}

/**
 * Distinct, readable chip for the eight misconception categories (M1–M8).
 * Unknown ids and null fall back to a neutral "Unclassified" style.
 */
export function MisconceptionBadge({
  category,
  name,
  size = 'sm',
  showName = true,
}: MisconceptionBadgeProps) {
  const meta = getMisconception(category);
  const pad = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';

  if (!meta) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-600/40 bg-slate-500/10 font-medium text-slate-300 ${pad}`}
      >
        <span className="font-mono">—</span>
        {showName && <span>{name ?? 'Unclassified'}</span>}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border font-medium ${meta.badge} ${pad}`}
      title={meta.description}
    >
      <span className="font-mono font-semibold">{meta.id}</span>
      {showName && <span>{name ?? meta.name}</span>}
    </span>
  );
}
