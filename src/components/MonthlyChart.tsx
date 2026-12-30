import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../lib/i18n';
import type { MonthlySpending } from '../types';

interface MonthlyChartProps {
  data: MonthlySpending[];
  hasMyFamily: boolean;
  theme: 'light' | 'dark';
  embedded?: boolean;
}

export function MonthlyChart({ data, hasMyFamily, theme, embedded = false }: MonthlyChartProps) {
  const { t, formatMonth, formatCurrency } = useI18n();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const groupBarColor = isDark ? '#2dd4bf' : '#0f766e';
  const familyBarColor = isDark ? '#94a3b8' : '#64748b';

  const localizedData = data.map((item) => ({
    ...item,
    label: formatMonth(item.monthKey),
  }));

  const body = (
    <>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {!embedded && (
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.chart.title}
            </h2>
          )}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.chart.subtitle}
          </p>
        </div>

        {localizedData.length > 0 && (
          <div className="flex items-center gap-4 pt-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: groupBarColor }}
                aria-hidden="true"
              />
              {t.chart.groupTotal}
            </span>
            {hasMyFamily && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: familyBarColor }}
                  aria-hidden="true"
                />
                {t.chart.yourFamily}
              </span>
            )}
          </div>
        )}
      </div>

      {localizedData.length === 0 ? (
        <div className="mt-4 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
          {t.chart.empty}
        </div>
      ) : (
        <div className="mt-5 h-56 w-full sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={localizedData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="label"
                tick={{ fill: tickColor, fontSize: 12 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: tickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={64}
                tickFormatter={(value: number) => `R$ ${Math.round(value)}`}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                contentStyle={{
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  borderColor: isDark ? '#334155' : '#e2e8f0',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: isDark ? '#f1f5f9' : '#0f172a',
                }}
                formatter={(value: unknown, name: unknown) => {
                  const num = typeof value === 'number' ? value : Number(value ?? 0);
                  const cents = Math.round(num * 100);
                  const label = name === 'totalBRL' ? t.chart.groupTotal : t.chart.yourFamily;
                  return [formatCurrency(cents), label];
                }}
              />
              <Bar
                dataKey="totalBRL"
                name="totalBRL"
                fill={groupBarColor}
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
              />
              {hasMyFamily && (
                <Bar
                  dataKey="familyShareBRL"
                  name="familyShareBRL"
                  fill={familyBarColor}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={44}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );

  if (embedded) return <div>{body}</div>;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/70 sm:p-6 dark:bg-slate-900 dark:ring-slate-800">
      {body}
    </section>
  );
}
