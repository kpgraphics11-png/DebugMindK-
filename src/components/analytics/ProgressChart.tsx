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
import { useApp } from '@/context/AppContext';

export function ProgressChart({
  data,
  height = 240,
}: {
  data: ActivityPoint[];
  height?: number;
}) {
  const { theme } = useApp();
  const isLight = theme === 'light';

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

  const cyanColor = isLight ? '#0891b2' : '#22d3ee';
  const emeraldColor = isLight ? '#059669' : '#34d399';

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
          <defs>
            <linearGradient id="dmCyan" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={cyanColor} stopOpacity={0.35} />
              <stop offset="95%" stopColor={cyanColor} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="dmEmerald" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={emeraldColor} stopOpacity={0.35} />
              <stop offset="95%" stopColor={emeraldColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#1b2740'} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: isLight ? '#475569' : '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: isLight ? '#e2e8f0' : '#1b2740' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: isLight ? '#475569' : '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: isLight ? '#ffffff' : '#0e1627',
              borderColor: isLight ? '#cbd5e1' : '#263455',
              borderRadius: 10,
              color: isLight ? '#0f172a' : '#e2e8f0',
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="submissions"
            name="Code submissions"
            stroke={cyanColor}
            strokeWidth={2}
            fill="url(#dmCyan)"
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="solved"
            name="Questions solved"
            stroke={emeraldColor}
            strokeWidth={2}
            fill="url(#dmEmerald)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
