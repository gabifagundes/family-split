import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { createSettlement } from '../lib/firestoreApi';
import { useI18n } from '../lib/i18n';
import { centsToInputBRL, parseBRLToCents, todayISO } from '../lib/splitMath';
import type { FamilyBalance, SuggestedTransfer } from '../types';
import { FamilyAvatar } from './ui/CategoryIcon';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface BalancesAndTransfersProps {
  balances: FamilyBalance[];
  transfers: SuggestedTransfer[];
  myFamilyId: string | null;
  pendingTransferToOpen?: SuggestedTransfer | null;
  onClearPendingTransfer?: () => void;
}

export function BalancesAndTransfers({
  balances,
  transfers,
  myFamilyId,
  pendingTransferToOpen = null,
  onClearPendingTransfer,
}: BalancesAndTransfersProps) {
  const { language, t, formatCurrency } = useI18n();
  const isOnline = useOnlineStatus();
  const [selectedTransfer, setSelectedTransfer] = useState<SuggestedTransfer | null>(null);
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(todayISO());
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);
  // Synchronous lock to prevent duplicate settlement submissions from rapid double-taps
  const submittingRef = useRef(false);

  const openSettlement = (transfer: SuggestedTransfer) => {
    setSelectedTransfer(transfer);
    setAmountInput(centsToInputBRL(transfer.amountCents));
    setDateInput(todayISO());
    setNotesInput('');
  };

  useEffect(() => {
    if (pendingTransferToOpen) {
      openSettlement(pendingTransferToOpen);
      onClearPendingTransfer?.();
    }
  }, [pendingTransferToOpen, onClearPendingTransfer]);

  const { myTransfers, otherTransfers } = useMemo(() => {
    if (!myFamilyId) {
      return { myTransfers: [], otherTransfers: transfers };
    }
    const mine: SuggestedTransfer[] = [];
    const others: SuggestedTransfer[] = [];
    for (const tr of transfers) {
      if (tr.fromFamilyId === myFamilyId || tr.toFamilyId === myFamilyId) {
        mine.push(tr);
      } else {
        others.push(tr);
      }
    }
    return { myTransfers: mine, otherTransfers: others };
  }, [transfers, myFamilyId]);

  async function handleConfirmSettlement() {
    if (!selectedTransfer || submittingRef.current) return;
    if (!isOnline) {
      toast.error(t.auth.errors.offline);
      return;
    }

    const cents = parseBRLToCents(amountInput);
    if (!cents) {
      toast.error(t.toasts.invalidAmount);
      return;
    }

    submittingRef.current = true;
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
      submittingRef.current = false;
      setSaving(false);
    }
  }

  function renderTransferRow(tr: SuggestedTransfer) {
    const isMyPayment = myFamilyId === tr.fromFamilyId;
    const isPaidToMe = myFamilyId === tr.toFamilyId;
    return (
      <li
        key={`${tr.fromFamilyId}-${tr.toFamilyId}`}
        className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3">
          <FamilyAvatar
            name={tr.fromFamilyName}
            seed={tr.fromFamilyId}
            size="sm"
            highlight={isMyPayment}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-900 dark:text-slate-100">
              <span className="break-words font-medium">{tr.fromFamilyName}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="break-words font-medium">{tr.toFamilyName}</span>
            </div>
            <p
              className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                isPaidToMe
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {formatCurrency(tr.amountCents)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!isOnline}
          onClick={() => openSettlement(tr)}
          className="min-h-11 shrink-0 rounded-xl bg-teal-50 px-4 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50 dark:bg-teal-950/70 dark:text-teal-200 dark:hover:bg-teal-900/70"
        >
          {t.balances.registerPayment}
        </button>
      </li>
    );
  }

  return (
    <section className="view-enter space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.balances.title}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.balances.subtitle}
        </p>
      </div>

      {/* Pending settlements FIRST, with current user's payments highlighted at the top */}
      <div className="space-y-3">
        <div className="px-1">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.balances.pendingTitle}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.balances.pendingSubtitle}
          </p>
        </div>

        {transfers.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-5 text-sm text-slate-600 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
            <CheckCircle2
              className="h-5 w-5 shrink-0 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <span>{t.balances.nonePending}</span>
          </div>
        ) : (
          <div className="space-y-4">
            {myTransfers.length > 0 && (
              <div className="space-y-1.5">
                {otherTransfers.length > 0 && (
                  <p className="px-1 text-xs font-medium text-teal-700 dark:text-teal-400">
                    {t.balances.yourPaymentsTitle}
                  </p>
                )}
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-teal-600/25 dark:divide-slate-800 dark:bg-slate-900 dark:ring-teal-500/30">
                  {myTransfers.map(renderTransferRow)}
                </ul>
              </div>
            )}

            {otherTransfers.length > 0 && (
              <div className="space-y-1.5">
                {myTransfers.length > 0 && (
                  <p className="px-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.balances.otherPaymentsTitle}
                  </p>
                )}
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/70 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
                  {otherTransfers.map(renderTransferRow)}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Everyone's balances (clean avatar rows, no progress bars) */}
      <div className="space-y-2.5">
        <h2 className="px-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t.balances.title}
        </h2>

        {balances.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-sm text-slate-500 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
            {t.balances.emptyFamilies}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/70 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
            {balances.map((item) => {
              const isMe = myFamilyId === item.family.id;
              const isPositive = item.netCents > 0;
              const isNegative = item.netCents < 0;

              return (
                <li
                  key={item.family.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FamilyAvatar
                      name={item.family.name}
                      seed={item.family.id}
                      size="md"
                      highlight={isMe}
                    />
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.family.name}
                        {isMe && (
                          <span className="ml-2 text-xs font-medium text-teal-700 dark:text-teal-400">
                            · {t.balances.yourFamilyBadge}
                          </span>
                        )}
                      </p>
                      <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                        {item.family.adultName} ·{' '}
                        {item.peopleCount === 1
                          ? t.common.onePerson
                          : t.common.peopleCount(item.peopleCount)}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        isPositive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : isNegative
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {formatCurrency(item.netCents)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isPositive
                        ? t.balances.receive
                        : isNegative
                          ? t.balances.pay
                          : t.balances.settled}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Confirmation dialog to record settlement payment */}
      <ConfirmDialog
        open={selectedTransfer !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setSelectedTransfer(null);
        }}
        title={t.balances.dialogTitle}
        description={
          selectedTransfer
            ? t.balances.dialogDescription(
                selectedTransfer.fromFamilyName,
                selectedTransfer.toFamilyName,
              )
            : ''
        }
        confirmLabel={t.balances.confirmPayment}
        loading={saving}
        onConfirm={handleConfirmSettlement}
      >
        <div className="space-y-3">
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            {t.balances.confirmWarning}
          </p>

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
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-base font-semibold tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              className="block h-12 w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-300 bg-white px-3.5 text-left text-base text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>
      </ConfirmDialog>
    </section>
  );
}
