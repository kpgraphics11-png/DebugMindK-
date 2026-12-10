import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActivityPoint } from '@/types';

export function ProgressChart({
  data,
  height = 240,
}: {
  data: ActivityPoint[];
  height?: number;
}) {
  if (!data.length) {
    return (
      <div
        className="grid place-items-center text-sm text-slate-500"
        style={{ height }}
      >
        No recent activity recorded yet.
      </div>
    );
  }

  const formatted = data.map((point) => ({
    ...point,
    label: point.date.slice(5),
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
          <defs>
            <linearGradient id="dmCyan" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="dmEmerald" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#34d399" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1b2740" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#1b2740' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0e1627',
              borderColor: '#263455',
              borderRadius: 10,
              color: '#e2e8f0',
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="submissions"
            name="Code submissions"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#dmCyan)"
          />
          <Area
            type="monotone"
            dataKey="solved"
            name="Questions solved"
            stroke="#34d399"
            strokeWidth={2}
            fill="url(#dmEmerald)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
