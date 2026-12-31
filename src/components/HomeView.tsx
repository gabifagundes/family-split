import { ArrowRight, BarChart3, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n';
import type {
  Bill,
  Family,
  FamilyBalance,
  MonthlySpending,
  SuggestedTransfer,
} from '../types';
import { CategoryIcon, FamilyAvatar, getInitials } from './ui/CategoryIcon';

const LazyMonthlyChart = lazy(() =>
  import('./MonthlyChart').then((mod) => ({ default: mod.MonthlyChart })),
);

interface HomeViewProps {
  myFamily: Family | null;
  myBalance: FamilyBalance | null;
  allBalances: FamilyBalance[];
  bills: Bill[];
  families: Family[];
  transfers: SuggestedTransfer[];
  monthlyData: MonthlySpending[];
  activeFamiliesCount: number;
  isAdmin: boolean;
  theme: 'light' | 'dark';
  onAddExpense: () => void;
  onViewActivity: () => void;
  onOpenBill: (billId: string) => void;
  onViewBalances: () => void;
  onQuickSettle: (transfer: SuggestedTransfer) => void;
}

export function HomeView({
  myFamily,
  myBalance,
  allBalances,
  bills,
  families,
  transfers,
  monthlyData,
  activeFamiliesCount,
  isAdmin,
  theme,
  onAddExpense,
  onViewActivity,
  onOpenBill,
  onViewBalances,
  onQuickSettle,
}: HomeViewProps) {
  const { t, formatCurrency, formatDate, formatNumber } = useI18n();
  const [chartOpen, setChartOpen] = useState(false);

  const familyMap = useMemo(() => {
    const map = new Map<string, Family>();
    for (const f of families) map.set(f.id, f);
    return map;
  }, [families]);

  const totalSpentCents = useMemo(
    () => bills.filter((b) => b.type === 'expense').reduce((sum, b) => sum + b.amountCents, 0),
    [bills],
  );

  const totalPeople = useMemo(
    () =>
      allBalances
        .filter((b) => b.family.active)
        .reduce((sum, b) => sum + b.peopleCount, 0),
    [allBalances],
  );

  const myPendingTransfers = useMemo(() => {
    if (!myFamily) return [];
    return transfers.filter(
      (tr) => tr.fromFamilyId === myFamily.id || tr.toFamilyId === myFamily.id,
    );
  }, [transfers, myFamily]);

  const recentExpenses = useMemo(
    () => bills.filter((b) => b.type === 'expense').slice(0, 5),
    [bills],
  );

  const netCents = myBalance?.netCents ?? 0;
  const isPositive = Boolean(myBalance) && netCents > 0;
  const isNegative = Boolean(myBalance) && netCents < 0;

  const heroCardClass = isPositive
    ? 'bg-gradient-to-br from-teal-700 via-teal-700 to-teal-800 dark:from-teal-900 dark:via-teal-900 dark:to-slate-900'
    : isNegative
      ? 'bg-gradient-to-br from-rose-700 via-rose-700 to-rose-800 dark:from-rose-900 dark:via-rose-900 dark:to-slate-900'
      : 'bg-gradient-to-br from-slate-700 via-slate-700 to-slate-800 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900';

  const heroMutedTextClass = isPositive
    ? 'text-teal-100/90'
    : isNegative
      ? 'text-rose-100/90'
      : 'text-slate-200/90';

  return (
    <div className="view-enter space-y-5">
      {/* Hero personal balance */}
      <section
        aria-label={t.summary.ariaLabel}
        className={`overflow-hidden rounded-3xl p-6 text-white shadow-sm transition-colors ${heroCardClass}`}
      >
        {myBalance ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 font-display text-xs font-semibold tracking-tight text-white"
                  aria-hidden="true"
                >
                  {getInitials(myBalance.family.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {myBalance.family.name}
                  </p>
                  <p className={`text-xs ${heroMutedTextClass}`}>
                    {myBalance.family.kidsCount === 0
                      ? t.summary.onePersonDetail
                      : t.summary.familyPeopleDetail(
                          myBalance.peopleCount,
                          myBalance.family.kidsCount,
                        )}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white">
                {isPositive
                  ? t.summary.toReceive
                  : isNegative
                    ? t.summary.youOwe
                    : t.summary.allSettled}
              </span>
            </div>

            <div className="mt-5">
              <p className="font-display text-4xl font-bold tracking-tight tabular-nums sm:text-[42px]">
                {isNegative ? `-${formatCurrency(Math.abs(netCents))}` : formatCurrency(Math.abs(netCents))}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4 border-t border-white/15 pt-4 text-xs">
              <div>
                <p className={heroMutedTextClass}>{t.summary.paidInExpenses}</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                  {formatCurrency(myBalance.paidCents)}
                </p>
              </div>
              <div className="text-right">
                <p className={heroMutedTextClass}>{t.summary.yourShare}</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
                  {formatCurrency(myBalance.owedCents)}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <p className={`text-xs font-medium ${heroMutedTextClass}`}>{t.summary.groupSummary}</p>
            <p className="font-display text-3xl font-bold tracking-tight tabular-nums">
              {formatCurrency(totalSpentCents)}
            </p>
            <p className={`text-xs ${heroMutedTextClass}`}>
              {isAdmin ? t.summary.adminHint : t.summary.unlinkedHint}
            </p>
          </div>
        )}
      </section>

      {/* Pending payments involving the current user */}
      {myPendingTransfers.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.summary.yourPendingTitle}
            </h2>
            <button
              type="button"
              onClick={onViewBalances}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              {t.summary.viewAll}
            </button>
          </div>

          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/70 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
            {myPendingTransfers.map((tr) => {
              const iPay = myFamily?.id === tr.fromFamilyId;
              return (
                <li
                  key={`${tr.fromFamilyId}-${tr.toFamilyId}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <FamilyAvatar
                      name={iPay ? tr.toFamilyName : tr.fromFamilyName}
                      seed={iPay ? tr.toFamilyId : tr.fromFamilyId}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                        {iPay
                          ? t.summary.youPayTo(tr.toFamilyName)
                          : t.summary.owesYou(tr.fromFamilyName)}
                      </p>
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          iPay
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {formatCurrency(tr.amountCents)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickSettle(tr)}
                    className="min-h-10 shrink-0 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-200 dark:hover:bg-teal-900/70"
                  >
                    {t.balances.registerPayment}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Recent expenses */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.summary.recentExpenses}
          </h2>
          {bills.length > 0 && (
            <button
              type="button"
              onClick={onViewActivity}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              <span>{t.summary.viewAll}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentExpenses.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.summary.noExpensesYet}</p>
            <button
              type="button"
              onClick={onAddExpense}
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t.summary.addFirstExpense}
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/70 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
            {recentExpenses.map((bill) => {
              const payerName = familyMap.get(bill.paidByFamilyId)?.name ?? t.common.familyFallback;
              return (
                <li key={bill.id}>
                  <button
                    type="button"
                    onClick={() => onOpenBill(bill.id)}
                    className="flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <CategoryIcon category={bill.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                        {bill.title}
                      </p>
                      <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                        {t.bills.paidByLine(payerName)} · {formatDate(bill.date)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(bill.amountCents)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Compact group overview */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-100/80 px-4 py-3 text-xs text-slate-600 dark:bg-slate-900/70 dark:text-slate-400">
        <span>
          {t.summary.groupOverviewLine(activeFamiliesCount, totalPeople)}
        </span>
        <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
          {t.summary.totalSpent}: {formatCurrency(totalSpentCents)}
        </span>
      </div>

      {/* Secondary collapsible monthly chart (lazy-loaded) */}
      <section className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <button
          type="button"
          onClick={() => setChartOpen((prev) => !prev)}
          aria-expanded={chartOpen}
          className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
            <BarChart3 className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>{chartOpen ? t.summary.hideMonthlyChart : t.summary.showMonthlyChart}</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
              chartOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {chartOpen && (
          <div className="border-t border-slate-100 p-4 dark:border-slate-800">
            <Suspense
              fallback={
                <div className="flex h-52 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  {t.common.loading} ({formatNumber(monthlyData.length)})
                </div>
              }
            >
              <LazyMonthlyChart
                data={monthlyData}
                hasMyFamily={Boolean(myFamily)}
                theme={theme}
                embedded
              />
            </Suspense>
          </div>
        )}
      </section>
    </div>
  );
}
