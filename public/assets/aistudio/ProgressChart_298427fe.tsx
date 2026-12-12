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

interface ProgressChartProps {
  data: ActivityPoint[];
  height?: number;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-navy-600 bg-navy-900/95 px-3 py-2 text-xs shadow-card">
      <p className="mb-1 font-medium text-slate-300">{label}</p>
      {payload.map((item) => (
        <p key={item.name} className="flex items-center gap-1.5 text-slate-400">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: item.color ?? '#22d3ee' }}
          />
          <span className="capitalize">{item.name}:</span>
          <span className="font-medium text-slate-200">{item.value}</span>
        </p>
      ))}
    </div>
  );
}

/** Learning activity over time (submissions vs. practice questions). */
export function ProgressChart({ data, height = 260 }: ProgressChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="gradSubmissions" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="gradSolved" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#34d399" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1b2740" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: '#1b2740' }}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#263455' }} />
          <Area
            type="monotone"
            dataKey="submissions"
            name="submissions"
            stroke="#22d3ee"
            strokeWidth={2}
            fill="url(#gradSubmissions)"
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="solved"
            name="solved"
            stroke="#34d399"
            strokeWidth={2}
            fill="url(#gradSolved)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
