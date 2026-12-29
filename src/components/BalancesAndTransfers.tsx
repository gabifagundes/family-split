import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { createSettlement } from '../lib/firestoreApi';
import { useI18n } from '../lib/i18n';
import { centsToInputBRL, formatBRL, parseBRLToCents, todayISO } from '../lib/splitMath';
import type { FamilyBalance, SuggestedTransfer } from '../types';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface BalancesAndTransfersProps {
  balances: FamilyBalance[];
  transfers: SuggestedTransfer[];
  myFamilyId: string | null;
}

export function BalancesAndTransfers({
  balances,
  transfers,
  myFamilyId,
}: BalancesAndTransfersProps) {
  const { language, t } = useI18n();
  const [selectedTransfer, setSelectedTransfer] = useState<SuggestedTransfer | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(todayISO());
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);

  const maxAbs = Math.max(1, ...balances.map((b) => Math.abs(b.netCents)));

  function openSettlement(transfer: SuggestedTransfer) {
    setSelectedTransfer(transfer);
    setAmountInput(centsToInputBRL(transfer.amountCents));
    setDateInput(todayISO());
    setNotesInput('');
  }

  async function handleConfirmSettlement() {
    if (!selectedTransfer) return;
    const cents = parseBRLToCents(amountInput);
    if (!cents) {
      toast.error(t.toasts.invalidAmount);
      return;
    }

    setSaving(true);
    try {
      await createSettlement({
        fromFamilyId: selectedTransfer.fromFamilyId,
        fromFamilyName: selectedTransfer.fromFamilyName,
        toFamilyId: selectedTransfer.toFamilyId,
        toFamilyName: selectedTransfer.toFamilyName,
        amountCents: cents,
        date: dateInput || todayISO(),
        notes: notesInput,
      });
      toast.success(t.toasts.settlementSaved);
      setSelectedTransfer(null);
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error, language));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="saldos" className="scroll-mt-20 grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* All balances */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.balances.title}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.balances.subtitle}
        </p>

        {balances.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
            {t.balances.emptyFamilies}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {balances.map((item) => {
              const isMe = myFamilyId === item.family.id;
              const isPositive = item.netCents > 0;
              const isNegative = item.netCents < 0;
              const widthPct = Math.round((Math.abs(item.netCents) / maxAbs) * 100);

              return (
                <li key={item.family.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.family.name}
                      </span>
                      {isMe && (
                        <span className="ml-2 text-xs font-medium text-teal-700 dark:text-teal-400">
                          {t.balances.yourFamilyBadge}
                        </span>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.family.adultName} ·{' '}
                        {item.peopleCount === 1
                          ? t.common.onePerson
                          : t.common.peopleCount(item.peopleCount)}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isPositive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isNegative
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {formatBRL(item.netCents)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isPositive
                          ? t.balances.receive
                          : isNegative
                            ? t.balances.pay
                            : t.balances.settled}
                      </p>
                    </div>
                  </div>

                  {item.netCents !== 0 && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isPositive
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-rose-600 dark:bg-rose-500'
                        }`}
                        style={{ width: `${Math.max(4, widthPct)}%` }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pending settlements */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.balances.pendingTitle}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.balances.pendingSubtitle}
        </p>

        {transfers.length === 0 ? (
          <div className="mt-6 flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-5 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>{t.balances.nonePending}</span>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {transfers.map((tr) => (
              <li
                key={`${tr.fromFamilyId}-${tr.toFamilyId}`}
                className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-900 dark:text-slate-100">
                    <span className="font-medium">{tr.fromFamilyName}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="font-medium">{tr.toFamilyName}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                    {formatBRL(tr.amountCents)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openSettlement(tr)}
                  className="min-h-[40px] shrink-0 rounded-lg border border-teal-700/30 bg-teal-50 px-3.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
                >
                  {t.balances.registerPayment}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Radix dialog to record payment */}
      <ConfirmDialog
        open={selectedTransfer !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTransfer(null);
        }}
        title={t.balances.dialogTitle}
        description={
          selectedTransfer
            ? t.balances.dialogDescription(selectedTransfer.fromFamilyName, selectedTransfer.toFamilyName)
            : ''
        }
        confirmLabel={t.balances.confirmPayment}
        loading={saving}
        onConfirm={handleConfirmSettlement}
      >
        <div className="space-y-3">
          <div>
            <label
              htmlFor="settle-amount"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.balances.amountPaidLabel}
            </label>
            <input
              id="settle-amount"
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="settle-date"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.balances.paymentDateLabel}
            </label>
            <input
              id="settle-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="block h-11 w-full min-w-0 max-w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="settle-notes"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.balances.notesLabel}
            </label>
            <input
              id="settle-notes"
              type="text"
              placeholder={t.balances.notesPlaceholder}
              maxLength={500}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>
      </ConfirmDialog>
    </section>
  );
}
