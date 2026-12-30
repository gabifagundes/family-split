import { zodResolver } from '@hookform/resolvers/zod';
import { reload, sendEmailVerification, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { Check, Copy, Eye, EyeOff, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { auth, getFirebaseAuthErrorMessage } from '../lib/firebase';
import { useI18n } from '../lib/i18n';
import { createLoginSchema, type LoginFormValues } from '../lib/schemas';
import { LanguageSelect } from './LanguageSelect';
import { ThemeToggle } from './ThemeToggle';

interface LoginViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function LoginView({ theme, onToggleTheme }: LoginViewProps) {
  const { language, setLanguage, t } = useI18n();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = useMemo(() => createLoginSchema(t.validation), [t.validation]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password);
      toast.success(t.toasts.signedIn);
    } catch (error) {
      setServerError(getFirebaseAuthErrorMessage(error, language));
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="flex items-center justify-end gap-2 p-4 sm:p-6">
        <LanguageSelect value={language} onChange={setLanguage} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-2">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center">
            <img
              src="/apple-touch-icon.png"
              alt=""
              width={64}
              height={64}
              className="mb-4 h-16 w-16 rounded-2xl shadow-sm"
            />
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Family Split
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.auth.loginSubtitle}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.auth.signInTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.auth.signInHint}
            </p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.auth.emailLabel}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  {...register('email')}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.auth.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder={t.auth.passwordPlaceholder}
                    {...register('password')}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-3 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-r-lg dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-400">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {serverError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-11 w-full items-center justify-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500 dark:focus-visible:ring-offset-slate-900"
              >
                {isSubmitting ? t.auth.signingIn : t.auth.signInButton}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.auth.footerNote}
          </p>
        </div>
      </main>
    </div>
  );
}

interface VerifyEmailViewProps {
  user: User;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onVerified: () => void;
}

export function VerifyEmailView({ user, theme, onToggleTheme, onVerified }: VerifyEmailViewProps) {
  const { language, setLanguage, t } = useI18n();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  const verifyBody = t.auth.verifyBody(user.email ?? '');

  async function handleResend() {
    setSending(true);
    try {
      await sendEmailVerification(user);
      toast.success(t.toasts.verificationSent);
    } catch (error) {
      toast.error(getFirebaseAuthErrorMessage(error, language));
    } finally {
      setSending(false);
    }
  }

  async function handleCheck() {
    setChecking(true);
    try {
      await reload(user);
      if (auth.currentUser?.emailVerified) {
        toast.success(t.toasts.emailVerified);
        onVerified();
      } else {
        toast.info(t.toasts.emailNotVerifiedYet);
      }
    } catch {
      toast.error(t.toasts.statusRefreshError);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="flex items-center justify-end gap-2 p-4 sm:p-6">
        <LanguageSelect value={language} onChange={setLanguage} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.auth.verifyTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {verifyBody.before}{' '}
            <strong className="font-medium text-slate-900 dark:text-slate-100">{user.email}</strong>
            {verifyBody.after}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleCheck}
              disabled={checking}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {checking ? t.auth.verifyChecking : t.auth.verifyCheck}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={sending}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {sending ? t.auth.verifySending : t.auth.verifyResend}
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="mt-1 flex min-h-[40px] items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t.common.signOut}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

interface NoAccessViewProps {
  user: User;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRetry: () => void;
}

export function NoAccessView({ user, theme, onToggleTheme, onRetry }: NoAccessViewProps) {
  const { language, setLanguage, t } = useI18n();
  const [copied, setCopied] = useState(false);

  async function handleCopyUid() {
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopied(true);
      toast.success(t.toasts.uidCopied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t.toasts.copyError);
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="flex items-center justify-end gap-2 p-4 sm:p-6">
        <LanguageSelect value={language} onChange={setLanguage} />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
            {t.auth.noAccessTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.auth.noAccessBody}
          </p>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <span className="block text-xs text-slate-500 dark:text-slate-400">{t.auth.yourUid}</span>
            <div className="mt-1 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                {user.uid}
              </code>
              <button
                type="button"
                onClick={handleCopyUid}
                className="flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    {t.common.copied}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.common.copy}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t.auth.retryAccess}
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="flex min-h-[40px] items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t.common.signOut}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
