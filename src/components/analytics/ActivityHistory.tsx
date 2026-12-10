import { CheckCircle2, Terminal } from 'lucide-react';
import type { ActivityEvent } from '@/types';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';

export function ActivityHistory({
  events,
  max = 5,
}: {
  events: ActivityEvent[];
  max?: number;
}) {
  const visible = events.slice(0, max);

  if (visible.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        No diagnostic or practice activity yet.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {visible.map((event) => (
        <li
          key={event.id}
          className="flex items-start gap-3 rounded-lg border border-navy-700/60 bg-navy-800/40 p-3"
        >
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-navy-600 bg-navy-900 text-cyan-400">
            {event.kind === 'analysis' ? (
              <Terminal className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-200">{event.title}</p>
              {event.category && (
                <MisconceptionBadge category={event.category} showName={false} />
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{event.detail}</p>
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              {new Date(event.time).toLocaleString()}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
