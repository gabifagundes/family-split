import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatBRL } from '../lib/splitMath';
import type { MonthlySpending } from '../types';

interface MonthlyChartProps {
  data: MonthlySpending[];
  hasMyFamily: boolean;
  theme: 'light' | 'dark';
}

export function MonthlyChart({ data, hasMyFamily, theme }: MonthlyChartProps) {
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const groupBarColor = isDark ? '#2dd4bf' : '#0f766e';
  const familyBarColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <section
      id="grafico"
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Gastos por mês
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Acompanhamento mensal das despesas compartilhadas (acertos não entram no total).
          </p>
        </div>

        {data.length > 0 && (
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: groupBarColor }}
                aria-hidden="true"
              />
              Total do grupo
            </span>
            {hasMyFamily && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: familyBarColor }}
                  aria-hidden="true"
                />
                Sua família
              </span>
            )}
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <div className="mt-6 rounded-lg bg-slate-50 px-4 py-10 text-center text-sm text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
          Lance sua primeira despesa para visualizar o gráfico de gastos por mês.
        </div>
      ) : (
        <div className="mt-6 h-64 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="label"
                tick={{ fill: tickColor, fontSize: 12 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: tickColor, fontSize: 12 }}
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
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: isDark ? '#f1f5f9' : '#0f172a',
                }}
                formatter={(value: unknown, name: unknown) => {
                  const num = typeof value === 'number' ? value : Number(value ?? 0);
                  const cents = Math.round(num * 100);
                  const label = name === 'totalBRL' ? 'Total do grupo' : 'Sua família';
                  return [formatBRL(cents), label];
                }}
              />
              <Bar
                dataKey="totalBRL"
                name="totalBRL"
                fill={groupBarColor}
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
              {hasMyFamily && (
                <Bar
                  dataKey="familyShareBRL"
                  name="familyShareBRL"
                  fill={familyBarColor}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
