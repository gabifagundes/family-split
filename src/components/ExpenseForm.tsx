import { zodResolver } from '@hookform/resolvers/zod';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ArrowLeft, Check, CheckCircle2, ChevronDown, Plus, Save, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { createExpense, updateExpense } from '../lib/firestoreApi';
import { useI18n } from '../lib/i18n';
import { createBillSchema, type BillFormValues } from '../lib/schemas';
import {
  centsToInputBRL,
  computeSharesByFamily,
  getFamilySharesForMode,
  getTotalShares,
  parseBRLToCents,
  splitAmountByShares,
  todayISO,
} from '../lib/splitMath';
import {
  EXPENSE_CATEGORIES,
  type Bill,
  type Family,
  type ParticipationMode,
} from '../types';
import { FamilyAvatar } from './ui/CategoryIcon';
import { SelectField } from './ui/SelectField';

interface ExpenseFormProps {
  families: Family[];
  myFamilyId: string | null;
  settledFamilyIds?: Set<string>;
  isAdmin?: boolean;
  editingBill: Bill | null;
  onCancelEdit: () => void;
  onBack?: () => void;
  onSaved?: () => void;
}

const MODE_ORDER: ParticipationMode[] = ['with_kids', 'adult_only', 'out'];

export function ExpenseForm({
  families,
  myFamilyId,
  settledFamilyIds,
  isAdmin = false,
  editingBill,
  onCancelEdit,
  onBack,
  onSaved,
}: ExpenseFormProps) {
  const { language, t, formatCurrency } = useI18n();
  const isOnline = useOnlineStatus();
  const [includeSettled, setIncludeSettled] = useState(false);

  const activeFamilies = useMemo(() => families.filter((f) => f.active), [families]);

  const excludedSettledFamilies = useMemo(() => {
    if (editingBill || !settledFamilyIds || settledFamilyIds.size === 0) return [];
    const excluded = activeFamilies.filter((f) => settledFamilyIds.has(f.id));
    return excluded.length < activeFamilies.length ? excluded : [];
  }, [activeFamilies, editingBill, settledFamilyIds]);

  const eligibleFamilies = useMemo(() => {
    if (editingBill) {
      const referencedIds = new Set<string>([
        editingBill.paidByFamilyId,
        ...Object.keys(editingBill.participants),
      ]);
      return families.filter((f) => f.active || referencedIds.has(f.id));
    }
    if (includeSettled || !settledFamilyIds || settledFamilyIds.size === 0) {
      return activeFamilies;
    }
    const remaining = activeFamilies.filter((f) => !settledFamilyIds.has(f.id));
    return remaining.length > 0 ? remaining : activeFamilies;
  }, [activeFamilies, editingBill, families, includeSettled, settledFamilyIds]);

  const isMyFamilySettledOut = Boolean(
    !editingBill &&
      !isAdmin &&
      myFamilyId &&
      settledFamilyIds?.has(myFamilyId),
  );

  const [participants, setParticipants] = useState<Record<string, ParticipationMode>>({});
  const [participantError, setParticipantError] = useState<string | null>(null);
  const [splitOpen, setSplitOpen] = useState(true);

  const schema = useMemo(() => createBillSchema(t.validation), [t.validation]);

  const defaultPayerId = useMemo(() => {
    if (editingBill) return editingBill.paidByFamilyId;
    if (myFamilyId && eligibleFamilies.some((f) => f.id === myFamilyId)) return myFamilyId;
    return eligibleFamilies[0]?.id ?? '';
  }, [editingBill, myFamilyId, eligibleFamilies]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BillFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      category: 'alimentacao',
      amountText: '',
      paidByFamilyId: defaultPayerId,
      date: todayISO(),
      notes: '',
    },
  });

  const lastEditingIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const currentEditingId = editingBill?.id ?? null;
    if (lastEditingIdRef.current !== currentEditingId) {
      lastEditingIdRef.current = currentEditingId;
      if (editingBill) {
        reset({
          title: editingBill.title,
          category: editingBill.category === 'acerto' ? 'outros' : editingBill.category,
          amountText: centsToInputBRL(editingBill.amountCents),
          paidByFamilyId: editingBill.paidByFamilyId,
          date: editingBill.date,
          notes: editingBill.notes,
        });
        const next: Record<string, ParticipationMode> = {};
        for (const f of eligibleFamilies) {
          next[f.id] = editingBill.participants[f.id] ?? 'out';
        }
        setParticipants(next);
        setParticipantError(null);
        setSplitOpen(true);
      } else {
        reset({
          title: '',
          category: 'alimentacao',
          amountText: '',
          paidByFamilyId: defaultPayerId,
          date: todayISO(),
          notes: '',
        });
        const next: Record<string, ParticipationMode> = {};
        for (const f of eligibleFamilies) {
          next[f.id] = f.kidsCount > 0 ? 'with_kids' : 'adult_only';
        }
        setParticipants(next);
        setParticipantError(null);
      }
      return;
    }

    // Preserve typed form fields when eligibleFamilies changes (e.g. toggling includeSettled)
    const currentPayer = getValues('paidByFamilyId');
    if (
      !editingBill &&
      eligibleFamilies.length > 0 &&
      !eligibleFamilies.some((f) => f.id === currentPayer)
    ) {
      setValue('paidByFamilyId', defaultPayerId);
    }

    setParticipants((prev) => {
      const next: Record<string, ParticipationMode> = {};
      for (const f of eligibleFamilies) {
        if (prev[f.id]) {
          next[f.id] = prev[f.id];
        } else if (editingBill) {
          next[f.id] = editingBill.participants[f.id] ?? 'out';
        } else {
          next[f.id] = f.kidsCount > 0 ? 'with_kids' : 'adult_only';
        }
      }
      return next;
    });
  }, [defaultPayerId, editingBill, eligibleFamilies, getValues, reset, setValue]);

  const watchedAmount = watch('amountText');
  const amountCents = parseBRLToCents(watchedAmount ?? '') ?? 0;

  const sharesByFamily = useMemo(
    () => computeSharesByFamily(eligibleFamilies, participants),
    [eligibleFamilies, participants],
  );
  const totalShares = getTotalShares(sharesByFamily);
  const previewSplit = useMemo(
    () => splitAmountByShares(amountCents, sharesByFamily),
    [amountCents, sharesByFamily],
  );

  function setAllModes(mode: ParticipationMode) {
    const next: Record<string, ParticipationMode> = {};
    for (const f of eligibleFamilies) {
      if (mode === 'with_kids' && f.kidsCount === 0) {
        next[f.id] = 'adult_only';
      } else {
        next[f.id] = mode;
      }
    }
    setParticipants(next);
    setParticipantError(null);
  }

  const hasAnyFamilyWithKids = useMemo(
    () => eligibleFamilies.some((f) => f.kidsCount > 0),
    [eligibleFamilies],
  );

  const allWithKidsSelected = useMemo(
    () =>
      hasAnyFamilyWithKids &&
      eligibleFamilies.every((f) => {
        const mode = participants[f.id] ?? 'with_kids';
        return f.kidsCount > 0
          ? mode === 'with_kids'
          : mode === 'with_kids' || mode === 'adult_only';
      }),
    [eligibleFamilies, hasAnyFamilyWithKids, participants],
  );

  const allAdultOnlySelected = useMemo(
    () =>
      eligibleFamilies.length > 0 &&
      eligibleFamilies.every((f) => (participants[f.id] ?? 'with_kids') === 'adult_only'),
    [eligibleFamilies, participants],
  );

  const isCustomSelection = !allWithKidsSelected && !allAdultOnlySelected;

  async function onSubmit(values: BillFormValues) {
    if (!isOnline) {
      toast.error(t.auth.errors.offline);
      return;
    }

    const cents = parseBRLToCents(values.amountText);
    if (!cents) return;

    const computedShares = computeSharesByFamily(eligibleFamilies, participants);
    if (getTotalShares(computedShares) <= 0) {
      setParticipantError(t.expenseForm.selectAtLeastOne);
      setSplitOpen(true);
      return;
    }
    setParticipantError(null);

    const cleanParticipants: Record<string, ParticipationMode> = {};
    for (const f of eligibleFamilies) {
      cleanParticipants[f.id] = participants[f.id] ?? 'out';
    }

    try {
      if (editingBill) {
        await updateExpense(editingBill.id, {
          title: values.title,
          category: values.category,
          amountCents: cents,
          paidByFamilyId: values.paidByFamilyId,
          date: values.date,
          participants: cleanParticipants,
          sharesByFamily: computedShares,
          notes: values.notes,
        });
        toast.success(t.toasts.expenseUpdated);
        onSaved?.();
      } else {
        await createExpense({
          title: values.title,
          category: values.category,
          amountCents: cents,
          paidByFamilyId: values.paidByFamilyId,
          date: values.date,
          participants: cleanParticipants,
          sharesByFamily: computedShares,
          notes: values.notes,
        });
        toast.success(t.toasts.expenseSaved);
        reset({
          title: '',
          category: values.category,
          amountText: '',
          paidByFamilyId: values.paidByFamilyId,
          date: todayISO(),
          notes: '',
        });
        const defaults: Record<string, ParticipationMode> = {};
        for (const f of eligibleFamilies) {
          defaults[f.id] = f.kidsCount > 0 ? 'with_kids' : 'adult_only';
        }
        setParticipants(defaults);
        onSaved?.();
      }
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error, language));
    }
  }

  if (isMyFamilySettledOut) {
    return (
      <section className="view-enter space-y-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={t.nav.back}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200/80 transition-colors hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <div className="rounded-2xl bg-white p-6 text-center shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.expenseForm.settledUserTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.expenseForm.settledUserBody}
          </p>
        </div>
      </section>
    );
  }

  if (eligibleFamilies.length === 0) {
    return (
      <section className="view-enter rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.expenseForm.emptyTitle}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {t.expenseForm.emptyBody}
        </p>
      </section>
    );
  }

  return (
    <section className="view-enter space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t.nav.back}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs ring-1 ring-slate-200/80 transition-colors hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {editingBill ? t.expenseForm.editTitle : t.expenseForm.createTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.expenseForm.subtitle}
            </p>
          </div>
        </div>

        {editingBill && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-medium text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            {t.common.cancel}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {/* Prominent decimal amount card */}
        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <label
            htmlFor="bill-amount"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            {t.expenseForm.amountLabel}
          </label>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className="font-display text-2xl font-semibold text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            >
              R$
            </span>
            <input
              id="bill-amount"
              type="text"
              inputMode="decimal"
              enterKeyHint="next"
              autoComplete="off"
              placeholder="0,00"
              {...register('amountText')}
              className="w-full min-w-0 bg-transparent font-display text-4xl font-bold tracking-tight tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-600"
            />
          </div>
          {errors.amountText && (
            <p className="mt-2 text-xs text-rose-700 dark:text-rose-400">
              {errors.amountText.message}
            </p>
          )}
          {amountCents > 0 && totalShares > 0 && (
            <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {t.expenseForm.totalPeople(totalShares)} ·{' '}
              <span className="font-semibold text-teal-700 dark:text-teal-400">
                {t.expenseForm.perPerson(formatCurrency(Math.round(amountCents / totalShares)))}
              </span>
            </p>
          )}
        </div>

        {/* Core expense fields */}
        <div className="space-y-4 rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <div>
            <label
              htmlFor="bill-title"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.expenseForm.descriptionLabel}
            </label>
            <input
              id="bill-title"
              type="text"
              enterKeyHint="next"
              placeholder={t.expenseForm.descriptionPlaceholder}
              {...register('title')}
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400 dark:focus:bg-slate-950"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="bill-date"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {t.expenseForm.dateLabel}
              </label>
              <input
                id="bill-date"
                type="date"
                {...register('date')}
                className="block h-12 w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-left text-base text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
              />
              {errors.date && (
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                  {errors.date.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="bill-category"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {t.expenseForm.categoryLabel}
              </label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <SelectField
                    id="bill-category"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={EXPENSE_CATEGORIES.map((c) => ({
                      value: c.value,
                      label: t.categories[c.value],
                    }))}
                    ariaLabel={t.expenseForm.categoryAria}
                  />
                )}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="bill-payer"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              {t.expenseForm.payerLabel}
            </label>
            <Controller
              control={control}
              name="paidByFamilyId"
              render={({ field }) => (
                <SelectField
                  id="bill-payer"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={eligibleFamilies.map((f) => ({
                    value: f.id,
                    label: f.name,
                    sublabel: f.adultName,
                  }))}
                  placeholder={t.expenseForm.payerPlaceholder}
                  ariaLabel={t.expenseForm.payerAria}
                />
              )}
            />
            {errors.paidByFamilyId && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                {errors.paidByFamilyId.message}
              </p>
            )}
          </div>
        </div>

        {/* Participant selector with clear presets and live split preview */}
        <Collapsible.Root
          open={splitOpen}
          onOpenChange={setSplitOpen}
          className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800"
        >
          <div className="space-y-3">
            <Collapsible.Trigger
              type="button"
              className="flex w-full items-center justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-lg"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t.expenseForm.splitTitle}
                  </h2>
                  {isCustomSelection && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                      {t.expenseForm.customSelection}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t.expenseForm.totalPeople(totalShares)}
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  splitOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </Collapsible.Trigger>

            {/* Crystal clear preset buttons */}
            <div
              role="group"
              aria-label={t.expenseForm.splitTitle}
              className="grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                aria-pressed={allWithKidsSelected}
                disabled={!hasAnyFamilyWithKids}
                onClick={() => setAllModes('with_kids')}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-40 ${
                  allWithKidsSelected
                    ? 'border-teal-700 bg-teal-700 text-white shadow-xs dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {allWithKidsSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span>{t.expenseForm.allWithKids}</span>
              </button>
              <button
                type="button"
                aria-pressed={allAdultOnlySelected}
                onClick={() => setAllModes('adult_only')}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  allAdultOnlySelected
                    ? 'border-teal-700 bg-teal-700 text-white shadow-xs dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {allAdultOnlySelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span>{t.expenseForm.adultsOnly}</span>
              </button>
            </div>
            {excludedSettledFamilies.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <span className="min-w-0 break-words">
                  {t.expenseForm.excludedSettledNote(
                    excludedSettledFamilies.map((f) => f.name).join(', '),
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setIncludeSettled((prev) => !prev)}
                  className="shrink-0 font-semibold text-teal-700 hover:underline dark:text-teal-400"
                >
                  {includeSettled ? t.expenseForm.hideSettled : t.expenseForm.includeSettled}
                </button>
              </div>
            )}
          </div>

          <Collapsible.Content className="collapsible-content">
            <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {eligibleFamilies.map((family) => {
                const mode = participants[family.id] ?? 'with_kids';
                const shareCount = getFamilySharesForMode(family, mode);
                const familyCents = previewSplit[family.id] ?? 0;

                return (
                  <li key={family.id} className="space-y-2.5 py-3.5 last:pb-1">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FamilyAvatar
                          name={family.name}
                          seed={family.id}
                          size="sm"
                          highlight={family.id === myFamilyId}
                        />
                        <div className="min-w-0">
                          <p className="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                            {family.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {family.adultName} ·{' '}
                            {family.kidsCount === 0
                              ? t.common.noKids
                              : family.kidsCount === 1
                                ? t.common.oneKid
                                : t.common.kidsCount(family.kidsCount)}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {amountCents > 0 && shareCount > 0 ? (
                          <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(familyCents)}
                          </p>
                        ) : (
                          <p className="font-mono text-sm tabular-nums text-slate-400">
                            {mode === 'out' ? '—' : formatCurrency(0)}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {shareCount === 0
                            ? t.participation.out
                            : shareCount === 1
                              ? t.common.oneShare
                              : t.common.sharesCount(shareCount)}
                        </p>
                      </div>
                    </div>

                    <div
                      role="group"
                      aria-label={t.expenseForm.participationAria(family.name)}
                      className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
                    >
                      {MODE_ORDER.map((opt) => {
                        const active = mode === opt;
                        const disabledOption = opt === 'with_kids' && family.kidsCount === 0;
                        return (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={active}
                            disabled={disabledOption}
                            onClick={() => {
                              setParticipants((prev) => ({ ...prev, [family.id]: opt }));
                              setParticipantError(null);
                            }}
                            className={`inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-35 ${
                              active
                                ? 'bg-teal-700 text-white shadow-xs dark:bg-teal-500 dark:text-slate-950'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                            }`}
                          >
                            <span className="sm:hidden">{t.participationShort[opt]}</span>
                            <span className="hidden sm:inline">{t.participation[opt]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Collapsible.Content>

          {participantError && (
            <p className="mt-3 text-xs font-medium text-rose-700 dark:text-rose-400">
              {participantError}
            </p>
          )}
        </Collapsible.Root>

        {/* Optional notes */}
        <div className="rounded-2xl bg-white p-5 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
          <label
            htmlFor="bill-notes"
            className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {t.expenseForm.notesLabel}
          </label>
          <input
            id="bill-notes"
            type="text"
            enterKeyHint="done"
            placeholder={t.expenseForm.notesPlaceholder}
            {...register('notes')}
            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
          />
          {errors.notes && (
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{errors.notes.message}</p>
          )}
        </div>

        {/* Submit bar */}
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          {editingBill && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-12 rounded-2xl border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.expenseForm.cancelEdit}
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || !isOnline}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 dark:focus-visible:ring-offset-slate-950"
          >
            {editingBill ? (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? t.common.saving : t.expenseForm.saveChanges}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? t.common.saving : t.expenseForm.saveExpense}
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
