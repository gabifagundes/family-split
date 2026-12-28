import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Users } from 'lucide-react';
import { formatBRL } from '../lib/splitMath';
import type { Bill, FamilyBalance } from '../types';

interface FamilySummaryCardProps {
  myBalance: FamilyBalance | null;
  allBalances: FamilyBalance[];
  bills: Bill[];
  activeFamiliesCount: number;
  isAdmin: boolean;
}

export function FamilySummaryCard({
  myBalance,
  allBalances,
  bills,
  activeFamiliesCount,
  isAdmin,
}: FamilySummaryCardProps) {
  const expenses = bills.filter((b) => b.type === 'expense');
  const totalExpensesCents = expenses.reduce((sum, b) => sum + b.amountCents, 0);
  const totalPeople = allBalances
    .filter((b) => b.family.active)
    .reduce((sum, b) => sum + b.peopleCount, 0);

  const net = myBalance?.netCents ?? 0;
  const isPositive = net > 0;
  const isNegative = net < 0;

  return (
    <section id="resumo" aria-label="Resumo da família" className="scroll-mt-20 space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        {myBalance ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {myBalance.family.name} · {myBalance.peopleCount}{' '}
                {myBalance.peopleCount === 1 ? 'pessoa (1 adulto)' : `pessoas (1 adulto + ${myBalance.family.kidsCount} ${myBalance.family.kidsCount === 1 ? 'criança' : 'crianças'})`}
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                <span
                  className={`font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl ${
                    isPositive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : isNegative
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {isPositive ? '+' : ''}
                  {formatBRL(net)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {isPositive ? (
                    <>
                      <ArrowDownLeft className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      Você tem a receber
                    </>
                  ) : isNegative ? (
                    <>
                      <ArrowUpRight className="h-4 w-4 text-rose-700 dark:text-rose-400" aria-hidden="true" />
                      Você deve ao grupo
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                      Tudo quitado
                    </>
                  )}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0 sm:text-right dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Pago em despesas</p>
                <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatBRL(myBalance.paidCents)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Sua parte no grupo</p>
                <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatBRL(myBalance.owedCents)}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                Resumo do grupo
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isAdmin
                  ? 'Cadastre as famílias na seção abaixo e vincule seu UID à sua família para ver seu saldo individual aqui.'
                  : 'Sua conta ainda não está vinculada a uma família ativa.'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>{activeFamiliesCount} famílias ativas</span>
            </div>
          </div>
        )}
      </div>

      {/* Faixa de indicadores do grupo */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total gasto</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatBRL(totalExpensesCents)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Despesas lançadas</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {expenses.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Famílias ativas</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {activeFamiliesCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pessoas no grupo</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {totalPeople}
          </p>
        </div>
      </div>
    </section>
  );
}
