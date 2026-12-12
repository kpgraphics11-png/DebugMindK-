import { Award, ScanLine, Target } from 'lucide-react';
import type { ActivityEvent, ActivityKind } from '@/types';
import { MisconceptionBadge } from '@/components/ui/MisconceptionBadge';

const KIND_ICONS: Record<ActivityKind, { icon: typeof ScanLine; classes: string }> = {
  analysis: { icon: ScanLine, classes: 'border-cyan-500/25 bg-cyan-500/10 text-cyan-300' },
  practice: { icon: Target, classes: 'border-violet-500/25 bg-violet-500/10 text-violet-300' },
  achievement: { icon: Award, classes: 'border-amber-500/25 bg-amber-500/10 text-amber-300' },
};

interface ActivityHistoryProps {
  events: ActivityEvent[];
  max?: number;
}

/** Recent diagnostic / practice / achievement events. */
export function ActivityHistory({ events, max = 6 }: ActivityHistoryProps) {
  if (events.length === 0) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>;
  }

  return (
    <ul className="divide-y divide-navy-700/40">
      {events.slice(0, max).map((event) => {
        const { icon: Icon, classes } = KIND_ICONS[event.kind];

        return (
          <li
            key={event.id}
            className="flex min-w-0 items-start gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span
              className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${classes}`}
            >
              <Icon className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="whitespace-normal break-words text-sm font-medium leading-5 text-slate-200">
                {event.title}
              </p>

              <p className="mt-1 whitespace-normal break-words text-xs leading-5 text-slate-500">
                {event.detail}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] leading-4 text-slate-500">
                  {event.time}
                </span>

                {event.category && (
                  <MisconceptionBadge category={event.category} showName={false} />
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
