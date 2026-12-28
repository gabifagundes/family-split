import { zodResolver } from '@hookform/resolvers/zod';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword, type User } from 'firebase/auth';
import { KeyRound, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { getFirebaseAuthErrorMessage, getFriendlyFirestoreError } from '../lib/firebase';
import { createFamily, deleteFamilyRecord, updateFamilyAdmin } from '../lib/firestoreApi';
import {
  changePasswordSchema,
  familySchema,
  type ChangePasswordFormValues,
  type FamilyFormValues,
} from '../lib/schemas';
import type { Family } from '../types';
import { CollapsibleSection } from './ui/CollapsibleSection';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { SelectField } from './ui/SelectField';

interface AccountAndAdminProps {
  user: User;
  isAdmin: boolean;
  families: Family[];
}

export function AccountAndAdmin({ user, isAdmin, families }: AccountAndAdminProps) {
  return (
    <section id="conta" className="scroll-mt-20 space-y-4">
      <ChangePasswordSection user={user} />
      {isAdmin && <AdminFamiliesSection user={user} families={families} />}
    </section>
  );
}

function ChangePasswordSection({ user }: { user: User }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: ChangePasswordFormValues) {
    if (!user.email) {
      toast.error('E-mail não disponível nesta conta.');
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(user.email, values.currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, values.newPassword);
      toast.success('Senha alterada com sucesso.');
      reset();
    } catch (error) {
      toast.error(getFirebaseAuthErrorMessage(error));
    }
  }

  return (
    <CollapsibleSection
      title="Troca de senha"
      subtitle={`Conta conectada: ${user.email ?? '—'}`}
      icon={<KeyRound className="h-5 w-5" />}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4" noValidate>
        <div>
          <label
            htmlFor="pwd-current"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Senha atual
          </label>
          <input
            id="pwd-current"
            type="password"
            autoComplete="current-password"
            {...register('currentPassword')}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          {errors.currentPassword && (
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
              {errors.currentPassword.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="pwd-new"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Nova senha
            </label>
            <input
              id="pwd-new"
              type="password"
              autoComplete="new-password"
              {...register('newPassword')}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {errors.newPassword && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="pwd-confirm"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Confirmar nova senha
            </label>
            <input
              id="pwd-confirm"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[44px] rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          {isSubmitting ? 'Atualizando...' : 'Atualizar senha'}
        </button>
      </form>
    </CollapsibleSection>
  );
}

function AdminFamiliesSection({ user, families }: { user: User; families: Family[] }) {
  const [editingFamily, setEditingFamily] = useState<Family | null>(null);
  const [familyToDelete, setFamilyToDelete] = useState<Family | null>(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FamilyFormValues>({
    resolver: zodResolver(familySchema),
    defaultValues: {
      name: '',
      adultName: '',
      kidsCount: 0,
      ownerUid: '',
      role: 'member',
      active: true,
    },
  });

  function startEdit(family: Family) {
    setEditingFamily(family);
    reset({
      name: family.name,
      adultName: family.adultName,
      kidsCount: family.kidsCount,
      ownerUid: family.ownerUid,
      role: family.role,
      active: family.active,
    });
  }

  function cancelEdit() {
    setEditingFamily(null);
    reset({
      name: '',
      adultName: '',
      kidsCount: 0,
      ownerUid: '',
      role: 'member',
      active: true,
    });
  }

  async function onSubmit(values: FamilyFormValues) {
    try {
      if (editingFamily) {
        await updateFamilyAdmin(editingFamily.id, values);
        toast.success('Família atualizada.');
        cancelEdit();
      } else {
        await createFamily(values);
        toast.success('Família cadastrada.');
        cancelEdit();
      }
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error));
    }
  }

  async function handleConfirmDelete() {
    if (!familyToDelete) return;
    setDeleting(true);
    try {
      await deleteFamilyRecord(familyToDelete.id);
      toast.success('Família removida.');
      setFamilyToDelete(null);
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <CollapsibleSection
      id="admin"
      title="Cadastro de famílias"
      subtitle="Área exclusiva do administrador · Gerenciar adultos, crianças e acessos"
      defaultOpen={true}
      icon={<Users className="h-5 w-5" />}
    >
      <div className="space-y-6">
        <p className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
          Como não há cadastro aberto, crie o login do adulto (e-mail e senha) no Console do Firebase → Authentication → Users e cole o <strong>UID</strong> dele abaixo para vincular à família. E-mails não ficam visíveis para as outras famílias.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="fam-name"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Nome da família
              </label>
              <input
                id="fam-name"
                type="text"
                placeholder="Ex.: Família Silva"
                {...register('name')}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="fam-adult"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Adulto responsável
              </label>
              <input
                id="fam-adult"
                type="text"
                placeholder="Ex.: Ana Silva"
                {...register('adultName')}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {errors.adultName && (
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                  {errors.adultName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="fam-kids"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Quantidade de crianças
              </label>
              <input
                id="fam-kids"
                type="number"
                min={0}
                max={15}
                {...register('kidsCount', { valueAsNumber: true })}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {errors.kidsCount && (
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                  {errors.kidsCount.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="fam-uid"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  UID do adulto (opcional)
                </label>
                <button
                  type="button"
                  onClick={() => setValue('ownerUid', user.uid, { shouldValidate: true })}
                  className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                >
                  Usar meu UID
                </button>
              </div>
              <input
                id="fam-uid"
                type="text"
                placeholder="Cole o UID do Firebase Auth"
                {...register('ownerUid')}
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              {errors.ownerUid && (
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                  {errors.ownerUid.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="fam-role"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Perfil
              </label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <SelectField
                    id="fam-role"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={[
                      { value: 'member', label: 'Membro' },
                      { value: 'admin', label: 'Administrador' },
                    ]}
                    ariaLabel="Perfil da família"
                  />
                )}
              />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  {...register('active')}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 dark:border-slate-600 dark:bg-slate-900"
                />
                Família ativa no grupo
              </label>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {isSubmitting
                ? 'Salvando...'
                : editingFamily
                  ? 'Salvar família'
                  : 'Cadastrar família'}
            </button>
            {editingFamily && (
              <button
                type="button"
                onClick={cancelEdit}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {/* Lista de famílias cadastradas */}
        {families.length > 0 && (
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Famílias cadastradas ({families.length})
            </h3>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {families.map((fam) => (
                <li
                  key={fam.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {fam.name}
                      {!fam.active && (
                        <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                          (inativa)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {fam.adultName} ·{' '}
                      {fam.kidsCount === 0
                        ? 'sem crianças'
                        : `${fam.kidsCount} ${fam.kidsCount === 1 ? 'criança' : 'crianças'}`}{' '}
                      · {fam.role === 'admin' ? 'Administrador' : 'Membro'} ·{' '}
                      {fam.ownerUid ? 'UID vinculado' : 'Sem UID vinculado'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(fam)}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setFamilyToDelete(fam)}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={familyToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setFamilyToDelete(null);
        }}
        title="Remover família?"
        description={
          familyToDelete
            ? `Tem certeza de que deseja remover "${familyToDelete.name}"? Para manter o histórico intacto, prefira apenas desativá-la editando o cadastro.`
            : ''
        }
        confirmLabel="Sim, remover"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
      />
    </CollapsibleSection>
  );
}
