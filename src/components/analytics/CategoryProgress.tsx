import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getMisconception } from '@/constants/misconceptions';
import { useApp } from '@/context/AppContext';

export interface CategoryDatum {
  category: string;
  value: number;
}

export function CategoryProgress({
  data,
  mode = 'accuracy',
  suffix = '%',
  height = 240,
}: {
  data: CategoryDatum[];
  mode?: 'count' | 'accuracy';
  suffix?: string;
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
        No category data recorded yet.
      </div>
    );
  }

  const getBarColor = (value: number) => {
    if (mode === 'count') return isLight ? '#0891b2' : '#22d3ee';
    if (value < 50) return isLight ? '#e11d48' : '#fb7185';
    if (value < 75) return isLight ? '#d97706' : '#fbbf24';
    return isLight ? '#0891b2' : '#22d3ee';
  };

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e2e8f0' : '#1b2740'} vertical={false} />
          <XAxis
            dataKey="category"
            interval={0}
            tick={{ fill: isLight ? '#475569' : '#94a3b8', fontSize: 10 }}
            axisLine={{ stroke: isLight ? '#e2e8f0' : '#1b2740' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            domain={mode === 'accuracy' ? [0, 100] : ['auto', 'auto']}
            tick={{ fill: isLight ? '#475569' : '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: isLight ? 'rgba(8, 145, 178, 0.08)' : 'rgba(34, 211, 238, 0.06)' }}
            contentStyle={{
              backgroundColor: isLight ? '#ffffff' : '#0e1627',
              borderColor: isLight ? '#cbd5e1' : '#263455',
              borderRadius: 10,
              color: isLight ? '#0f172a' : '#e2e8f0',
              fontSize: 12,
            }}
            labelFormatter={(label) => {
              const id = String(label ?? '');
              const meta = getMisconception(id);
              return meta ? `${id} · ${meta.name}` : id;
            }}
            formatter={(value: unknown) => [`${value}${suffix}`, mode === 'accuracy' ? 'Accuracy' : 'Count']}
          />
          <Bar dataKey="value" radius={[5, 5, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            {data.map((entry) => (
              <Cell key={entry.category} fill={getBarColor(entry.value)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
