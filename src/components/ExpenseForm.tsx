import { zodResolver } from '@hookform/resolvers/zod';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, Plus, Save, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { getFriendlyFirestoreError } from '../lib/firebase';
import { createExpense, updateExpense } from '../lib/firestoreApi';
import { billSchema, type BillFormValues } from '../lib/schemas';
import {
  centsToInputBRL,
  computeSharesByFamily,
  formatBRL,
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
import { SelectField } from './ui/SelectField';

interface ExpenseFormProps {
  families: Family[];
  myFamilyId: string | null;
  editingBill: Bill | null;
  onCancelEdit: () => void;
}

const MODE_OPTIONS: { value: ParticipationMode; label: string; shortLabel: string }[] = [
  { value: 'with_kids', label: 'Adulto + crianças', shortLabel: '+ Crianças' },
  { value: 'adult_only', label: 'Só o adulto', shortLabel: 'Só adulto' },
  { value: 'out', label: 'Fora', shortLabel: 'Fora' },
];

export function ExpenseForm({
  families,
  myFamilyId,
  editingBill,
  onCancelEdit,
}: ExpenseFormProps) {
  const activeFamilies = useMemo(() => families.filter((f) => f.active), [families]);
  const [participants, setParticipants] = useState<Record<string, ParticipationMode>>({});
  const [participantError, setParticipantError] = useState<string | null>(null);
  const [splitOpen, setSplitOpen] = useState(false);

  const defaultPayerId = useMemo(() => {
    if (editingBill) return editingBill.paidByFamilyId;
    if (myFamilyId && activeFamilies.some((f) => f.id === myFamilyId)) return myFamilyId;
    return activeFamilies[0]?.id ?? '';
  }, [editingBill, myFamilyId, activeFamilies]);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BillFormValues>({
    resolver: zodResolver(billSchema),
    defaultValues: {
      title: '',
      category: 'alimentacao',
      amountText: '',
      paidByFamilyId: defaultPayerId,
      date: todayISO(),
      notes: '',
    },
  });

  // Inicializa o formulário e a lista de participação ao trocar entre criar/editar ou carregar famílias
  useEffect(() => {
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
      for (const f of activeFamilies) {
        next[f.id] = editingBill.participants[f.id] ?? 'out';
      }
      setParticipants(next);
      setParticipantError(null);
    } else {
      reset({
        title: '',
        category: 'alimentacao',
        amountText: '',
        paidByFamilyId: myFamilyId && activeFamilies.some((f) => f.id === myFamilyId)
          ? myFamilyId
          : activeFamilies[0]?.id ?? '',
        date: todayISO(),
        notes: '',
      });
      const next: Record<string, ParticipationMode> = {};
      for (const f of activeFamilies) {
        next[f.id] = 'with_kids';
      }
      setParticipants(next);
      setParticipantError(null);
    }
  }, [editingBill, activeFamilies, myFamilyId, reset]);

  const watchedAmount = watch('amountText');
  const amountCents = parseBRLToCents(watchedAmount ?? '') ?? 0;

  const sharesByFamily = useMemo(
    () => computeSharesByFamily(activeFamilies, participants),
    [activeFamilies, participants],
  );
  const totalShares = getTotalShares(sharesByFamily);
  const previewSplit = useMemo(
    () => splitAmountByShares(amountCents, sharesByFamily),
    [amountCents, sharesByFamily],
  );

  function setAllModes(mode: ParticipationMode) {
    const next: Record<string, ParticipationMode> = {};
    for (const f of activeFamilies) {
      next[f.id] = mode;
    }
    setParticipants(next);
    setParticipantError(null);
  }

  async function onSubmit(values: BillFormValues) {
    const cents = parseBRLToCents(values.amountText);
    if (!cents) return;

    const computedShares = computeSharesByFamily(activeFamilies, participants);
    if (getTotalShares(computedShares) <= 0) {
      setParticipantError('Selecione pelo menos uma família para dividir a despesa.');
      setSplitOpen(true);
      return;
    }
    setParticipantError(null);

    const cleanParticipants: Record<string, ParticipationMode> = {};
    for (const f of activeFamilies) {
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
        toast.success('Despesa atualizada.');
        onCancelEdit();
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
        toast.success('Despesa salva.');
        reset({
          title: '',
          category: values.category,
          amountText: '',
          paidByFamilyId: values.paidByFamilyId,
          date: todayISO(),
          notes: '',
        });
        const defaults: Record<string, ParticipationMode> = {};
        for (const f of activeFamilies) defaults[f.id] = 'with_kids';
        setParticipants(defaults);
      }
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error));
    }
  }

  if (activeFamilies.length === 0) {
    return (
      <section
        id="lancar"
        className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Lançar despesa
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Cadastre pelo menos uma família ativa na seção de administração para começar a registrar despesas.
        </p>
      </section>
    );
  }

  return (
    <section
      id="lancar"
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            {editingBill ? 'Editar despesa' : 'Lançar despesa'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            A divisão é por pessoa (cada criança conta igual a um adulto).
          </p>
        </div>
        {editingBill && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancelar
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="bill-title"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Descrição
            </label>
            <input
              id="bill-title"
              type="text"
              placeholder="Ex.: Mercado da viagem, Pizza, Aluguel da casa"
              {...register('title')}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="bill-amount"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Valor (R$)
            </label>
            <input
              id="bill-amount"
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              {...register('amountText')}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
            />
            {errors.amountText && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                {errors.amountText.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="bill-date"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Data
            </label>
            <input
              id="bill-date"
              type="date"
              {...register('date')}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400"
            />
            {errors.date && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{errors.date.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="bill-category"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Categoria
            </label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <SelectField
                  id="bill-category"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={EXPENSE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
                  ariaLabel="Categoria da despesa"
                />
              )}
            />
          </div>

          <div>
            <label
              htmlFor="bill-payer"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Quem pagou
            </label>
            <Controller
              control={control}
              name="paidByFamilyId"
              render={({ field }) => (
                <SelectField
                  id="bill-payer"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={activeFamilies.map((f) => ({
                    value: f.id,
                    label: f.name,
                    sublabel: f.adultName,
                  }))}
                  placeholder="Selecione a família"
                  ariaLabel="Família que pagou"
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

        {/* Participação por família (acordeão) */}
        <Collapsible.Root
          open={splitOpen}
          onOpenChange={setSplitOpen}
          className="border-t border-slate-100 pt-4 dark:border-slate-800"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Collapsible.Trigger
              type="button"
              className="group flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg py-1 pr-1 text-left transition-colors hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:hover:bg-slate-800/50"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Quem entra na divisão
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {totalShares} {totalShares === 1 ? 'pessoa no total' : 'pessoas no total'}
                  {amountCents > 0 && totalShares > 0
                    ? ` · ${formatBRL(Math.round(amountCents / totalShares))} por pessoa`
                    : ''}
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 dark:text-slate-400 ${
                  splitOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </Collapsible.Trigger>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAllModes('with_kids')}
                className="min-h-[34px] rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Todos + crianças
              </button>
              <button
                type="button"
                onClick={() => setAllModes('adult_only')}
                className="min-h-[34px] rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Só adultos
              </button>
            </div>
          </div>

          <Collapsible.Content className="collapsible-content">
            <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {activeFamilies.map((family) => {
                const mode = participants[family.id] ?? 'with_kids';
                const shareCount = getFamilySharesForMode(family, mode);
                const familyCents = previewSplit[family.id] ?? 0;

                return (
                  <div
                    key={family.id}
                    className="flex flex-col gap-3 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {family.name}
                        </span>
                        <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                          {shareCount} {shareCount === 1 ? 'cota' : 'cotas'}
                          {amountCents > 0 && shareCount > 0 ? ` · ${formatBRL(familyCents)}` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {family.adultName} ·{' '}
                        {family.kidsCount === 0
                          ? 'sem crianças'
                          : `${family.kidsCount} ${family.kidsCount === 1 ? 'criança' : 'crianças'}`}
                      </p>
                    </div>

                    <div
                      role="group"
                      aria-label={`Participação de ${family.name}`}
                      className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 sm:w-auto sm:shrink-0 dark:bg-slate-800"
                    >
                      {MODE_OPTIONS.map((opt) => {
                        const active = mode === opt.value;
                        const disabledOption = opt.value === 'with_kids' && family.kidsCount === 0;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            disabled={disabledOption}
                            onClick={() => {
                              setParticipants((prev) => ({ ...prev, [family.id]: opt.value }));
                              setParticipantError(null);
                            }}
                            className={`min-h-[38px] whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 ${
                              active
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-teal-300'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                            }`}
                          >
                            <span className="sm:hidden">{opt.shortLabel}</span>
                            <span className="hidden sm:inline">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Collapsible.Content>

          {participantError && (
            <p className="mt-2 text-xs text-rose-700 dark:text-rose-400">{participantError}</p>
          )}
        </Collapsible.Root>

        <div>
          <label
            htmlFor="bill-notes"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Observações (opcional)
          </label>
          <input
            id="bill-notes"
            type="text"
            placeholder="Ex.: Cupom no grupo, inclui bebidas"
            {...register('notes')}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
          />
          {errors.notes && (
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{errors.notes.message}</p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {editingBill && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancelar edição
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500 dark:focus-visible:ring-offset-slate-900"
          >
            {editingBill ? (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? 'Salvando...' : 'Salvar alterações'}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {isSubmitting ? 'Salvando...' : 'Salvar despesa'}
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
