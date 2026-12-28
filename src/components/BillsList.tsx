import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, Pencil, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { deleteBillRecord } from '../lib/firestoreApi';
import {
  formatBRL,
  formatDateBR,
  formatMonthBR,
  getTotalShares,
  splitAmountByShares,
} from '../lib/splitMath';
import {
  CATEGORY_LABELS,
  PARTICIPATION_LABELS,
  type Bill,
  type Family,
} from '../types';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { SelectField } from './ui/SelectField';

interface BillsListProps {
  bills: Bill[];
  families: Family[];
  currentUid: string;
  isAdmin: boolean;
  onEditBill: (bill: Bill) => void;
}

type TypeFilter = 'all' | 'expense' | 'settlement';

export function BillsList({ bills, families, currentUid, isAdmin, onEditBill }: BillsListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [billToDelete, setBillToDelete] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState(false);

  const familyMap = useMemo(() => {
    const map = new Map<string, Family>();
    for (const f of families) map.set(f.id, f);
    return map;
  }, [families]);

  const monthOptions = useMemo(() => {
    const keys = Array.from(new Set(bills.map((b) => b.monthKey))).sort((a, b) =>
      b.localeCompare(a),
    );
    return [
      { value: 'all', label: 'Todos os meses' },
      ...keys.map((k) => ({ value: k, label: formatMonthBR(k) })),
    ];
  }, [bills]);

  const filtered = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return bills.filter((bill) => {
      if (typeFilter !== 'all' && bill.type !== typeFilter) return false;
      if (monthFilter !== 'all' && bill.monthKey !== monthFilter) return false;
      if (query) {
        const payerName = familyMap.get(bill.paidByFamilyId)?.name.toLowerCase() ?? '';
        const catLabel = CATEGORY_LABELS[bill.category].toLowerCase();
        const hit =
          bill.title.toLowerCase().includes(query) ||
          payerName.includes(query) ||
          catLabel.includes(query) ||
          bill.notes.toLowerCase().includes(query);
        if (!hit) return false;
      }
      return true;
    });
  }, [bills, typeFilter, monthFilter, searchTerm, familyMap]);

  async function handleDeleteConfirm() {
    if (!billToDelete) return;
    setDeleting(true);
    try {
      await deleteBillRecord(billToDelete.id);
      toast.success(
        billToDelete.type === 'settlement' ? 'Acerto excluído.' : 'Despesa excluída.',
      );
      setBillToDelete(null);
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section
      id="contas"
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Contas e histórico
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {filtered.length} {filtered.length === 1 ? 'registro encontrado' : 'registros encontrados'}. Toque em um item para ver a divisão por família.
          </p>
        </div>

        {/* Segmented filter control */}
        <div
          role="group"
          aria-label="Filtrar tipo de lançamento"
          className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 sm:inline-flex dark:bg-slate-800"
        >
          {(
            [
              { value: 'all', label: 'Todas' },
              { value: 'expense', label: 'Despesas' },
              { value: 'settlement', label: 'Acertos' },
            ] as { value: TypeFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={`min-h-[38px] whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                typeFilter === tab.value
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-teal-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Busca e filtro por mês */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por descrição, família ou categoria..."
            aria-label="Buscar contas"
            className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
        <div>
          <SelectField
            value={monthFilter}
            onValueChange={setMonthFilter}
            options={monthOptions}
            ariaLabel="Filtrar por mês"
          />
        </div>
      </div>

      {/* Lista de contas */}
      {filtered.length === 0 ? (
        <div className="mt-6 rounded-lg bg-slate-50 px-4 py-10 text-center text-sm text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
          {bills.length === 0
            ? 'Nenhuma conta lançada ainda. Use o formulário acima para registrar a primeira despesa.'
            : 'Nenhum registro encontrado com os filtros selecionados.'}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {filtered.map((bill) => {
            const payer = familyMap.get(bill.paidByFamilyId);
            const receiver = bill.toFamilyId ? familyMap.get(bill.toFamilyId) : undefined;
            const canModify = isAdmin || bill.createdByUid === currentUid;
            const isSettlement = bill.type === 'settlement';
            const totalShares = getTotalShares(bill.sharesByFamily);
            const splitCents = splitAmountByShares(bill.amountCents, bill.sharesByFamily);

            return (
              <li key={bill.id}>
                <Collapsible.Root>
                  <div className="flex items-center gap-2 py-3.5">
                    <Collapsible.Trigger className="group flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 rounded-lg text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 px-1.5 -mx-1.5 dark:hover:bg-slate-800/40">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {bill.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {formatDateBR(bill.date)} · {CATEGORY_LABELS[bill.category]} ·{' '}
                          {isSettlement
                            ? `${payer?.name ?? 'Família'} pagou para ${receiver?.name ?? 'Família'}`
                            : `Pago por ${payer?.name ?? 'Família'}`}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div className="text-right">
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums ${
                              isSettlement
                                ? 'text-teal-700 dark:text-teal-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {formatBRL(bill.amountCents)}
                          </span>
                          {!isSettlement && totalShares > 0 && (
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                              {totalShares} {totalShares === 1 ? 'cota' : 'cotas'}
                            </span>
                          )}
                        </div>
                        <ChevronDown
                          className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180"
                          aria-hidden="true"
                        />
                      </div>
                    </Collapsible.Trigger>
                  </div>

                  <Collapsible.Content className="collapsible-content pb-4 pl-1.5 pr-1.5">
                    <div className="rounded-lg bg-slate-50 p-3.5 text-xs dark:bg-slate-800/50">
                      {!isSettlement ? (
                        <div className="space-y-1.5">
                          <p className="font-medium text-slate-700 dark:text-slate-200">
                            Divisão por família ({totalShares}{' '}
                            {totalShares === 1 ? 'pessoa' : 'pessoas'})
                          </p>
                          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                            {Object.entries(bill.participants).map(([familyId, mode]) => {
                              const fam = familyMap.get(familyId);
                              const shares = bill.sharesByFamily[familyId] ?? 0;
                              const cents = splitCents[familyId] ?? 0;
                              return (
                                <div
                                  key={familyId}
                                  className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300"
                                >
                                  <span className="truncate">
                                    {fam?.name ?? 'Família'} · {PARTICIPATION_LABELS[mode]}
                                    {shares > 0 ? ` (${shares})` : ''}
                                  </span>
                                  <span className="shrink-0 font-mono tabular-nums">
                                    {mode === 'out' ? 'R$ 0,00' : formatBRL(cents)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-600 dark:text-slate-300">
                          Pagamento de acerto registrado entre{' '}
                          <strong className="font-medium text-slate-900 dark:text-slate-100">
                            {payer?.name ?? 'Família'}
                          </strong>{' '}
                          e{' '}
                          <strong className="font-medium text-slate-900 dark:text-slate-100">
                            {receiver?.name ?? 'Família'}
                          </strong>
                          .
                        </p>
                      )}

                      {bill.notes && (
                        <p className="mt-2.5 border-t border-slate-200 pt-2 text-slate-600 dark:border-slate-700 dark:text-slate-300">
                          Observação: {bill.notes}
                        </p>
                      )}

                      {canModify && (
                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-700">
                          {!isSettlement && (
                            <button
                              type="button"
                              onClick={() => onEditBill(bill)}
                              className="flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Editar
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setBillToDelete(bill)}
                            className="flex min-h-[36px] items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Excluir
                          </button>
                        </div>
                      )}
                    </div>
                  </Collapsible.Content>
                </Collapsible.Root>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={billToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setBillToDelete(null);
        }}
        title={billToDelete?.type === 'settlement' ? 'Excluir acerto?' : 'Excluir despesa?'}
        description={
          billToDelete
            ? `Tem certeza de que deseja excluir "${billToDelete.title}" (${formatBRL(billToDelete.amountCents)})? Os saldos serão recalculados imediatamente.`
            : ''
        }
        confirmLabel="Sim, excluir"
        destructive
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </section>
  );
}
