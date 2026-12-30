import { zodResolver } from '@hookform/resolvers/zod';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword, type User } from 'firebase/auth';
import { Globe, KeyRound, LogOut, Moon, Pencil, Plus, Sun, Trash2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { getFirebaseAuthErrorMessage, getFriendlyFirestoreError } from '../lib/firebase';
import { createFamily, deleteFamilyRecord, updateFamilyAdmin } from '../lib/firestoreApi';
import { useI18n } from '../lib/i18n';
import {
  createChangePasswordSchema,
  createFamilySchema,
  type ChangePasswordFormValues,
  type FamilyFormValues,
} from '../lib/schemas';
import { LANGUAGE_OPTIONS, type Family, type LanguageCode } from '../types';
import { LanguageSelect } from './LanguageSelect';
import { ThemeToggle } from './ThemeToggle';
import { FamilyAvatar } from './ui/CategoryIcon';
import { CollapsibleSection } from './ui/CollapsibleSection';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { PWAInstallRow } from './ui/PWAInstallPrompt';
import { SelectField } from './ui/SelectField';

interface AccountAndAdminProps {
  user: User;
  myFamily: Family | null;
  isAdmin: boolean;
  families: Family[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onChangeUserLanguage: (language: LanguageCode) => void;
  onSignOut: () => void;
}

export function AccountAndAdmin({
  user,
  myFamily,
  isAdmin,
  families,
  theme,
  onToggleTheme,
  onChangeUserLanguage,
  onSignOut,
}: AccountAndAdminProps) {
  const { language, t } = useI18n();
  const displayName = myFamily?.name ?? user.email?.split('@')[0] ?? t.common.familyFallback;

  return (
    <section className="view-enter space-y-4">
      {/* User header card */}
      <div className="flex items-center gap-3.5 rounded-2xl bg-white p-4 shadow-xs ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
        <FamilyAvatar name={displayName} seed={myFamily?.id ?? user.uid} size="lg" highlight />
        <div className="min-w-0 flex-1">
          <h1 className="break-words font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {displayName}
          </h1>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            {user.email ?? '—'}
          </p>
          <span className="mt-1 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
            {isAdmin ? t.common.adminRole : t.common.memberRole}
          </span>
        </div>
      </div>

      {/* Grouped iOS-style preferences */}
      <div className="divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-xs ring-1 ring-slate-200/70 dark:divide-slate-800 dark:bg-slate-900 dark:ring-slate-800">
        {/* Language */}
        <div className="flex items-center justify-between gap-3 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <Globe className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.account.languageTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.account.languageSubtitle}
              </p>
            </div>
          </div>
          <LanguageSelect value={language} onChange={onChangeUserLanguage} compact={false} />
        </div>

        {/* Appearance */}
        <div className="flex items-center justify-between gap-3 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              {theme === 'dark' ? (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.account.appearanceTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {theme === 'dark' ? t.common.darkMode : t.common.lightMode}
              </p>
            </div>
          </div>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        {/* Install on iPhone / PWA */}
        <PWAInstallRow />
      </div>

      <ChangePasswordSection user={user} />
      {isAdmin && <AdminFamiliesSection user={user} families={families} />}

      <button
        type="button"
        onClick={onSignOut}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700 shadow-xs transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {t.common.signOut}
      </button>
    </section>
  );
}

function ChangePasswordSection({ user }: { user: User }) {
  const { language, t } = useI18n();
  const schema = useMemo(() => createChangePasswordSchema(t.validation), [t.validation]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: ChangePasswordFormValues) {
    if (!user.email) {
      toast.error(t.toasts.emailUnavailable);
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(user.email, values.currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, values.newPassword);
      toast.success(t.toasts.passwordUpdated);
      reset();
    } catch (error) {
      toast.error(getFirebaseAuthErrorMessage(error, language));
    }
  }

  return (
    <CollapsibleSection
      title={t.account.passwordTitle}
      subtitle={t.account.passwordSubtitle(user.email ?? '—')}
      icon={<KeyRound className="h-5 w-5" />}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4" noValidate>
        <div>
          <label
            htmlFor="pwd-current"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {t.account.currentPassword}
          </label>
          <input
            id="pwd-current"
            type="password"
            autoComplete="current-password"
            {...register('currentPassword')}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              {t.account.newPassword}
            </label>
            <input
              id="pwd-new"
              type="password"
              autoComplete="new-password"
              {...register('newPassword')}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
              {t.account.confirmPassword}
            </label>
            <input
              id="pwd-confirm"
              type="password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
          className="min-h-11 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          {isSubmitting ? t.account.updatingPassword : t.account.updatePassword}
        </button>
      </form>
    </CollapsibleSection>
  );
}

function AdminFamiliesSection({ user, families }: { user: User; families: Family[] }) {
  const { language, t } = useI18n();
  const [editingFamily, setEditingFamily] = useState<Family | null>(null);
  const [familyToDelete, setFamilyToDelete] = useState<Family | null>(null);
  const [deleting, setDeleting] = useState(false);

  const schema = useMemo(() => createFamilySchema(t.validation), [t.validation]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FamilyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      adultName: '',
      kidsCount: 0,
      ownerUid: '',
      role: 'member',
      language: 'pt',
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
      language: family.language,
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
      language: 'pt',
      active: true,
    });
  }

  async function onSubmit(values: FamilyFormValues) {
    try {
      if (editingFamily) {
        await updateFamilyAdmin(editingFamily.id, values);
        toast.success(t.toasts.familyUpdated);
        cancelEdit();
      } else {
        await createFamily(values);
        toast.success(t.toasts.familyCreated);
        cancelEdit();
      }
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error, language));
    }
  }

  async function handleConfirmDelete() {
    if (!familyToDelete) return;
    setDeleting(true);
    try {
      await deleteFamilyRecord(familyToDelete.id);
      toast.success(t.toasts.familyDeleted);
      setFamilyToDelete(null);
    } catch (error) {
      toast.error(getFriendlyFirestoreError(error, language));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <CollapsibleSection
      id="admin"
      title={t.account.adminTitle}
      subtitle={t.account.adminSubtitle}
      defaultOpen={false}
      icon={<Users className="h-5 w-5" />}
    >
      <div className="space-y-6">
        <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
          {t.account.adminHelper.before}
          <strong>UID</strong>
          {t.account.adminHelper.after}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="fam-name"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.account.familyNameLabel}
              </label>
              <input
                id="fam-name"
                type="text"
                placeholder={t.account.familyNamePlaceholder}
                {...register('name')}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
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
                {t.account.adultNameLabel}
              </label>
              <input
                id="fam-adult"
                type="text"
                placeholder={t.account.adultNamePlaceholder}
                {...register('adultName')}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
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
                {t.account.kidsCountLabel}
              </label>
              <input
                id="fam-kids"
                type="number"
                inputMode="numeric"
                min={0}
                max={15}
                {...register('kidsCount', { valueAsNumber: true })}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-base tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {errors.kidsCount && (
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                  {errors.kidsCount.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="fam-uid"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.account.ownerUidLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setValue('ownerUid', user.uid, { shouldValidate: true })}
                  className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                >
                  {t.account.useMyUid}
                </button>
              </div>
              <input
                id="fam-uid"
                type="text"
                placeholder={t.account.ownerUidPlaceholder}
                {...register('ownerUid')}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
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
                {t.account.roleLabel}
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
                      { value: 'member', label: t.common.memberRole },
                      { value: 'admin', label: t.common.adminRole },
                    ]}
                    ariaLabel={t.account.roleAria}
                  />
                )}
              />
            </div>

            <div>
              <label
                htmlFor="fam-language"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.account.memberLanguageLabel}
              </label>
              <Controller
                control={control}
                name="language"
                render={({ field }) => (
                  <SelectField
                    id="fam-language"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={LANGUAGE_OPTIONS.map((opt) => ({
                      value: opt.value,
                      label: opt.label,
                    }))}
                    ariaLabel={t.account.memberLanguageAria}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex items-center">
            <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                {...register('active')}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 dark:border-slate-600 dark:bg-slate-900"
              />
              {t.account.activeCheckbox}
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {isSubmitting
                ? t.common.saving
                : editingFamily
                  ? t.account.saveFamily
                  : t.account.createFamily}
            </button>
            {editingFamily && (
              <button
                type="button"
                onClick={cancelEdit}
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.common.cancel}
              </button>
            )}
          </div>
        </form>

        {families.length > 0 && (
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.account.registeredFamilies(families.length)}
            </h3>
            <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {families.map((fam) => {
                const langLabel =
                  LANGUAGE_OPTIONS.find((opt) => opt.value === fam.language)?.label ?? 'Português';

                return (
                  <li
                    key={fam.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FamilyAvatar name={fam.name} seed={fam.id} size="sm" />
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                          {fam.name}
                          {!fam.active && (
                            <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                              ({t.common.inactive})
                            </span>
                          )}
                        </p>
                        <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                          {fam.adultName} ·{' '}
                          {fam.kidsCount === 0
                            ? t.common.noKids
                            : fam.kidsCount === 1
                              ? t.common.oneKid
                              : t.common.kidsCount(fam.kidsCount)}{' '}
                          · {fam.role === 'admin' ? t.common.adminRole : t.common.memberRole} ·{' '}
                          {langLabel} ·{' '}
                          {fam.ownerUid ? t.account.uidLinked : t.account.uidNotLinked}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(fam)}
                        className="flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFamilyToDelete(fam)}
                        className="flex min-h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.common.remove}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={familyToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setFamilyToDelete(null);
        }}
        title={t.account.deleteFamilyTitle}
        description={
          familyToDelete ? t.account.deleteFamilyDescription(familyToDelete.name) : ''
        }
        confirmLabel={t.account.confirmRemove}
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
      />
    </CollapsibleSection>
  );
}
