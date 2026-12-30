import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useI18n } from '../../lib/i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(mediaStandalone || iosStandalone);
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function PWAInstallRow() {
  const { t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState<boolean>(() => isRunningStandalone());
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayChange = () => setStandalone(isRunningStandalone());
    media?.addEventListener?.('change', onDisplayChange);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      media?.removeEventListener?.('change', onDisplayChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (standalone) {
    return null;
  }

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setIosGuideOpen(true);
  };

  const ios = isIOSDevice();

  return (
    <>
      <div className="flex items-center justify-between gap-3 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <Smartphone className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.account.installAppTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.account.installAppSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-200 dark:hover:bg-teal-900/70"
        >
          {deferredPrompt ? (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Share className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{t.account.installAppButton}</span>
        </button>
      </div>

      <Dialog.Root open={iosGuideOpen} onOpenChange={setIosGuideOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px]" />
          <Dialog.Content className="dialog-content fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl focus:outline-none dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <Dialog.Title className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t.account.iosInstallTitle}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label={t.common.close}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <Dialog.Description className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {t.account.iosInstallIntro}
            </Dialog.Description>
            <ol className="mt-4 space-y-3 text-sm text-slate-800 dark:text-slate-200">
              <li className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  <Share className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="pt-1 leading-snug">{t.account.iosInstallStep1}</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  <PlusSquare className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="pt-1 leading-snug">{t.account.iosInstallStep2}</span>
              </li>
            </ol>
            {ios && (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {t.account.iosInstallNote}
              </p>
            )}
            <Dialog.Close asChild>
              <button
                type="button"
                className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                {t.account.gotIt}
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
