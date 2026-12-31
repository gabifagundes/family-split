import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { deleteBillRecord } from '../lib/firestoreApi';
import { useI18n } from '../lib/i18n';
import { getTotalShares, splitAmountByShares } from '../lib/splitMath';
import type { Bill, Family } from '../types';
import { CategoryIcon } from './ui/CategoryIcon';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { SelectField } from './ui/SelectField';

interface BillsListProps {
  bills: Bill[];
  families: Family[];
  currentUid: string;
  isAdmin: boolean;
  onEditBill: (bill: Bill) => void;
  focusBillId?: string | null;
  onClearFocusBill?: () => void;
}

type TypeFilter = 'all' | 'expense' | 'settlement';

export function BillsList({
  bills,
  families,
  currentUid,
  isAdmin,
  onEditBill,
  focusBillId = null,
  onClearFocusBill,
}: BillsListProps) {
  const { language, t, formatDate, formatMonth, formatCurrency } = useI18n();
  const isOnline = useOnlineStatus();
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [expandedBillId, setExpandedBillId] = useState<string | null>(null);
  const [billToDelete, setBillToDelete] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);

  useEffect(() => {
    if (!focusBillId) return;
    setSearchTerm('');
    setTypeFilter('all');
    setMonthFilter('all');
    setExpandedBillId(focusBillId);
    const targetId = focusBillId;
    const timer = window.setTimeout(() => {
      document.getElementById(`bill-row-${targetId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      onClearFocusBill?.();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [focusBillId, onClearFocusBill]);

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
      { value: 'all', label: t.bills.allMonths },
      ...keys.map((k) => ({ value: k, label: formatMonth(k) })),
    ];
  }, [bills, t.bills.allMonths, formatMonth]);

  const filtered = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return bills.filter((bill) => {
      if (typeFilter !== 'all' && bill.type !== typeFilter) return false;
      if (monthFilter !== 'all' && bill.monthKey !== monthFilter) return false;
      if (query) {
        const payerName = familyMap.get(bill.paidByFamilyId)?.name.toLowerCase() ?? '';
        const catLabel = t.categories[bill.category].toLowerCase();
        const hit =
          bill.title.toLowerCase().includes(query) ||
          payerName.includes(query) ||
          catLabel.includes(query) ||
          bill.notes.toLowerCase().includes(query);
        if (!hit) return false;
      }
      return true;
    });
  }, [bills, typeFilter, monthFilter, searchTerm, familyMap, t.categories]);

  async function handleDeleteConfirm() {
    if (!billToDelete || deletingRef.current) return;
    if (!isOnline) {
      toast.error(t.auth.errors.offline);
      return;
    }
    deletingRef.current = true;
    setDeleting(true);
    try {
      await deleteBillRecord(billToDelete.id);
      toast.success(
        billToDelete.type === 'settlement' ? t.toasts.settlementDeleted : t.toasts.expenseDeleted,
      );
      if (expandedBillId === billToDelete.id) {
        setExpandedBillId(null);
      }
      setBillToDelete(null);
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error, language));
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  return (
    <section className="view-enter space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.bills.title}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.bills.countSubtitle(filtered.length)}
          </p>
        </div>

        <div
          role="group"
          aria-label={t.bills.filterGroupAria}
          className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 sm:inline-flex dark:bg-slate-800"
        >
          {(
            [
              { value: 'all', label: t.bills.filterAll },
              { value: 'expense', label: t.bills.filterExpenses },
              { value: 'settlement', label: t.bills.filterSettlements },
            ] as { value: TypeFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={`min-h-10 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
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

      {/* Search and month filter */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.bills.searchPlaceholder}
            aria-label={t.bills.searchAria}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-base text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
        <div>
          <SelectField
            value={monthFilter}
            onValueChange={setMonthFilter}
            options={monthOptions}
            ariaLabel={t.bills.monthFilterAria}
          />
        </div>
      </div>

      {/* Bills list */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white px-4 py-12 text-center text-sm text-slate-500 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
          {bills.length === 0 ? t.bills.emptyNone : t.bills.emptyFiltered}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/70 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
          {filtered.map((bill) => {
            const payer = familyMap.get(bill.paidByFamilyId);
            const receiver = bill.toFamilyId ? familyMap.get(bill.toFamilyId) : undefined;
            const canModify = isAdmin || bill.createdByUid === currentUid;
            const isSettlement = bill.type === 'settlement';
            const totalShares = getTotalShares(bill.sharesByFamily);
            const splitCents = splitAmountByShares(bill.amountCents, bill.sharesByFamily);
            const payerName = payer?.name ?? t.common.familyFallback;
            const receiverName = receiver?.name ?? t.common.familyFallback;

            return (
              <li key={bill.id} id={`bill-row-${bill.id}`}>
                <Collapsible.Root
                  open={expandedBillId === bill.id}
                  onOpenChange={(open) => setExpandedBillId(open ? bill.id : null)}
                >
                  <Collapsible.Trigger className="group flex min-h-[64px] w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 dark:hover:bg-slate-800/50">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <CategoryIcon category={bill.category} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                          {bill.title}
                        </p>
                        <p className="mt-0.5 break-words text-xs leading-snug text-slate-500 dark:text-slate-400">
                          {isSettlement
                            ? t.bills.settlementLine(payerName, receiverName)
                            : t.bills.paidByLine(payerName)}{' '}
                          · {formatDate(bill.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      <div className="text-right">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            isSettlement
                              ? 'text-teal-700 dark:text-teal-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {formatCurrency(bill.amountCents)}
                        </span>
                        {!isSettlement && totalShares > 0 && (
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            {totalShares === 1
                              ? t.common.oneShare
                              : t.common.sharesCount(totalShares)}
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180"
                        aria-hidden="true"
                      />
                    </div>
                  </Collapsible.Trigger>

                  <Collapsible.Content className="collapsible-content border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/50">
                    {!isSettlement ? (
                      <div className="space-y-2">
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                          {t.bills.splitHeader(totalShares)}
                        </p>
                        <div className="space-y-1.5">
                          {Object.entries(bill.participants).map(([familyId, mode]) => {
                            const fam = familyMap.get(familyId);
                            const shares = bill.sharesByFamily[familyId] ?? 0;
                            const cents = splitCents[familyId] ?? 0;
                            return (
                              <div
                                key={familyId}
                                className="flex items-start justify-between gap-3 text-slate-600 dark:text-slate-300"
                              >
                                <span className="break-words">
                                  <span className="font-medium text-slate-800 dark:text-slate-200">
                                    {fam?.name ?? t.common.familyFallback}
                                  </span>{' '}
                                  · {t.participation[mode]}
                                  {shares > 0 ? ` (${shares})` : ''}
                                </span>
                                <span className="shrink-0 font-mono tabular-nums">
                                  {mode === 'out' ? formatCurrency(0) : formatCurrency(cents)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-slate-600 dark:text-slate-300">
                        {t.bills.settlementDetail(payerName, receiverName)}
                      </p>
                    )}

                    {bill.notes && (
                      <p className="mt-2.5 break-words border-t border-slate-200 pt-2 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {t.bills.notesPrefix} {bill.notes}
                      </p>
                    )}

                    {canModify ? (
                      <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                        {!isSettlement && (
                          <button
                            type="button"
                            disabled={!isOnline}
                            onClick={() => onEditBill(bill)}
                            className="flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            {t.common.edit}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => setBillToDelete(bill)}
                          className="flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.common.delete}
                        </button>
                      </div>
                    ) : (
                      <p className="mt-3 border-t border-slate-200 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        {t.bills.readOnlyHint}
                      </p>
                    )}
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
        title={
          billToDelete?.type === 'settlement'
            ? t.bills.deleteSettlementTitle
            : t.bills.deleteExpenseTitle
        }
        description={
          billToDelete
            ? t.bills.deleteDescription(billToDelete.title, formatCurrency(billToDelete.amountCents))
            : ''
        }
        confirmLabel={t.bills.confirmDelete}
        destructive
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </section>
  );
}
