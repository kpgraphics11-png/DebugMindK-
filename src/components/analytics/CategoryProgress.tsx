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
    if (mode === 'count') return '#22d3ee';
    if (value < 50) return '#fb7185';
    if (value < 75) return '#fbbf24';
    return '#22d3ee';
  };

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1b2740" vertical={false} />
          <XAxis
            dataKey="category"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={{ stroke: '#1b2740' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            domain={mode === 'accuracy' ? [0, 100] : ['auto', 'auto']}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(34, 211, 238, 0.06)' }}
            contentStyle={{
              backgroundColor: '#0e1627',
              borderColor: '#263455',
              borderRadius: 10,
              color: '#e2e8f0',
              fontSize: 12,
            }}
            formatter={(value: unknown) => [`${value}${suffix}`, mode === 'accuracy' ? 'Accuracy' : 'Count']}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={38}>
            {data.map((entry) => (
              <Cell key={entry.category} fill={getBarColor(entry.value)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
