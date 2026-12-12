import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getMisconception } from '@/constants/misconceptions';

export interface CategoryDatum {
  category: string;
  value: number;
}

interface CategoryProgressProps {
  data: CategoryDatum[];
  height?: number;
  /** 'accuracy' colors bars by threshold; 'count' uses one accent color. */
  mode?: 'accuracy' | 'count';
  suffix?: string;
}

function barColor(value: number, mode: 'accuracy' | 'count'): string {
  if (mode === 'count') return '#38bdf8';
  if (value < 50) return '#fb7185';
  if (value < 75) return '#fbbf24';
  return '#22d3ee';
}

interface TooltipItem {
  value?: number | string;
}

function ChartTooltip({
  active,
  payload,
  label,
  suffix,
}: {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string | number;
  suffix?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const meta = getMisconception(String(label));
  return (
    <div className="max-w-52 rounded-lg border border-navy-600 bg-navy-900/95 px-3 py-2 text-xs shadow-card">
      <p className="font-medium text-slate-300">{meta ? meta.name : label}</p>
      <p className="mt-1 text-slate-400">
        {payload[0]?.value}
        {suffix ?? ''}
      </p>
    </div>
  );
}

/** Horizontal bars for M1–M8 (accuracy % or issue counts). */
export function CategoryProgress({
  data,
  height = 280,
  mode = 'accuracy',
  suffix = '%',
}: CategoryProgressProps) {
  const max = mode === 'accuracy' ? 100 : Math.max(...data.map((d) => d.value), 1);
  const filled = data.filter((d) => d.value > 0);

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart
          data={filled}
          layout="vertical"
          margin={{ top: 4, right: 40, left: 0, bottom: 0 }}
          barCategoryGap="28%"
        >
          <XAxis type="number" hide domain={[0, max]} />
          <YAxis
            type="category"
            dataKey="category"
            width={36}
            tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={<ChartTooltip suffix={suffix} />}
            cursor={{ fill: '#131d33', opacity: 0.6 }}
          />
          <Bar
            dataKey="value"
            radius={[0, 6, 6, 0]}
            barSize={13}
            background={{ fill: '#131d33', radius: 6 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="value"
              position="right"
              fill="#94a3b8"
              fontSize={11}
              formatter={(v: number | string) => `${v}${suffix}`}
            />
            {filled.map((d) => (
              <Cell key={d.category} fill={barColor(d.value, mode)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
