import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { AccountAndAdmin } from './components/AccountAndAdmin';
import { BalancesAndTransfers } from './components/BalancesAndTransfers';
import { BillsList } from './components/BillsList';
import { BottomNav, type AppTab } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpenseForm } from './components/ExpenseForm';
import { HomeView } from './components/HomeView';
import { LoginView, NoAccessView, VerifyEmailView } from './components/LoginView';
import { ThemeToggle } from './components/ThemeToggle';
import { useKeyboardOpen } from './hooks/useKeyboardOpen';
import { OfflineBanner } from './hooks/useOnlineStatus';
import { auth, getFriendlyFirestoreError, testConnection } from './lib/firebase';
import {
  checkUserAccess,
  saveUserLanguage,
  subscribeBills,
  subscribeFamilies,
  syncPrivateUserInfo,
} from './lib/firestoreApi';
import {
  getHtmlLang,
  getInitialLanguage,
  I18nProvider,
  LANGUAGE_STORAGE_KEY,
  TRANSLATIONS,
} from './lib/i18n';
import {
  computeBalances,
  computeMonthlySpending,
  computeSuggestedTransfers,
} from './lib/splitMath';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type Bill,
  type Family,
  type LanguageCode,
  type SuggestedTransfer,
} from './types';

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem('family-split-theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}

function persistLanguageLocally(lang: LanguageCode) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = getHtmlLang(lang);
  }
}

function FamilySplitApp() {
  const { theme, toggleTheme } = useTheme();
  const keyboardOpen = useKeyboardOpen();
  const [language, setLanguageState] = useState<LanguageCode>(() => getInitialLanguage());
  const loadedUserLangRef = useRef<boolean>(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [focusBillId, setFocusBillId] = useState<string | null>(null);
  const [pendingTransferToOpen, setPendingTransferToOpen] = useState<SuggestedTransfer | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);

  const [accessChecked, setAccessChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [memberFamilyId, setMemberFamilyId] = useState<string | null>(null);
  const [accessRetryTick, setAccessRetryTick] = useState(0);

  const [families, setFamilies] = useState<Family[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);

  const t = TRANSLATIONS[language];

  // Keep <html lang="..."> synced with selected language
  useEffect(() => {
    persistLanguageLocally(language);
  }, [language]);

  // Initial Firestore connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Monitor Firebase Auth session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        loadedUserLangRef.current = false;
        setAccessChecked(false);
        setIsAdmin(false);
        setIsMember(false);
        setMemberFamilyId(null);
        setFamilies([]);
        setBills([]);
        setDataLoading(false);
        setActiveTab('home');
        setEditingBill(null);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const email = user?.email ?? null;
  const emailVerified = Boolean(user?.emailVerified);

  // Verify access (admin or member) and load user's saved language preference
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setAccessChecked(false);
      return;
    }

    let cancelled = false;
    setDataLoading(true);

    const isBootstrapped =
      (email ?? '').trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    async function verifyAccess() {
      try {
        const { isAdminDoc, memberFamilyId: famId, userLanguage } = await checkUserAccess(uid!);
        if (cancelled) return;
        const adminFlag = isBootstrapped || isAdminDoc;
        setIsAdmin(adminFlag);
        setIsMember(adminFlag || Boolean(famId));
        setMemberFamilyId(famId);
        setAccessChecked(true);

        if (userLanguage) {
          loadedUserLangRef.current = true;
          setLanguageState(userLanguage);
        }

        if (email) {
          void syncPrivateUserInfo(uid!, email, userLanguage ?? getInitialLanguage())
            .then((resolvedLang) => {
              if (!cancelled && !loadedUserLangRef.current) {
                loadedUserLangRef.current = true;
                setLanguageState(resolvedLang);
              }
            })
            .catch(() => {
              // Auxiliary sync must not block access
            });
        }
      } catch (error) {
        if (cancelled) return;
        toast.error(getFriendlyFirestoreError(error, getInitialLanguage()));
        setAccessChecked(true);
        setIsAdmin(isBootstrapped);
        setIsMember(isBootstrapped);
        setDataLoading(false);
      }
    }

    void verifyAccess();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, email, emailVerified, emailVerifiedTick, accessRetryTick]);

  // Real-time listeners for families and bills
  useEffect(() => {
    if (!authReady || !uid || !emailVerified || !accessChecked || !isMember) {
      return;
    }

    setDataLoading(true);
    let familiesLoaded = false;
    let billsLoaded = false;

    const markLoaded = () => {
      if (familiesLoaded && billsLoaded) {
        setDataLoading(false);
      }
    };

    const unsubFamilies = subscribeFamilies(
      isAdmin,
      (items) => {
        setFamilies(items);
        familiesLoaded = true;
        markLoaded();
      },
      (err) => {
        toast.error(getFriendlyFirestoreError(err, getInitialLanguage()));
        familiesLoaded = true;
        markLoaded();
      },
    );

    const unsubBills = subscribeBills(
      (items) => {
        setBills(items);
        billsLoaded = true;
        markLoaded();
      },
      (err) => {
        toast.error(getFriendlyFirestoreError(err, getInitialLanguage()));
        billsLoaded = true;
        markLoaded();
      },
    );

    return () => {
      unsubFamilies();
      unsubBills();
    };
  }, [authReady, uid, emailVerified, accessChecked, isMember, isAdmin]);

  const myFamily = useMemo(() => {
    if (!uid) return null;
    if (memberFamilyId) {
      const byMemberDoc = families.find((f) => f.id === memberFamilyId);
      if (byMemberDoc) return byMemberDoc;
    }
    return families.find((f) => f.ownerUid === uid) ?? null;
  }, [families, memberFamilyId, uid]);

  // If user has no saved user-level language yet, inherit their family's language configured by admin
  useEffect(() => {
    if (!loadedUserLangRef.current && myFamily?.language) {
      loadedUserLangRef.current = true;
      setLanguageState(myFamily.language);
    }
  }, [myFamily]);

  const handleLanguageChange = useCallback(
    (nextLang: LanguageCode) => {
      loadedUserLangRef.current = true;
      setLanguageState(nextLang);
      persistLanguageLocally(nextLang);

      if (uid && emailVerified) {
        const ownedFamilyId = myFamily && myFamily.ownerUid === uid ? myFamily.id : null;
        void saveUserLanguage(uid, email, nextLang, ownedFamilyId)
          .then(() => {
            toast.success(TRANSLATIONS[nextLang].toasts.languageUpdated);
          })
          .catch(() => {
            toast.error(TRANSLATIONS[nextLang].toasts.languageSaveError);
          });
      }
    },
    [uid, email, emailVerified, myFamily],
  );

  const balances = useMemo(() => computeBalances(families, bills), [families, bills]);
  const transfers = useMemo(() => computeSuggestedTransfers(balances), [balances]);
  const myBalance = useMemo(
    () => (myFamily ? balances.find((b) => b.family.id === myFamily.id) ?? null : null),
    [balances, myFamily],
  );
  const monthlyData = useMemo(
    () => computeMonthlySpending(bills, myFamily?.id ?? null),
    [bills, myFamily],
  );
  const activeFamiliesCount = useMemo(
    () => families.filter((f) => f.active).length,
    [families],
  );

  // Active families settled at R$ 0,00 (with prior bill or settlement activity) are excluded from new expenses
  const settledFamilyIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of balances) {
      const hasActivity =
        item.settlementsSentCents > 0 ||
        item.settlementsReceivedCents > 0 ||
        item.paidCents > 0 ||
        item.owedCents > 0;
      if (item.family.active && item.netCents === 0 && hasActivity) {
        ids.add(item.family.id);
      }
    }
    return ids;
  }, [balances]);

  const myPendingCount = useMemo(() => {
    if (!myFamily) return 0;
    return transfers.filter(
      (tr) => tr.fromFamilyId === myFamily.id || tr.toFamilyId === myFamily.id,
    ).length;
  }, [transfers, myFamily]);

  const handleSelectTab = useCallback(
    (nextTab: AppTab) => {
      if (nextTab === 'add' && activeTab !== 'add') {
        setPreviousTab(activeTab);
        setEditingBill(null);
      } else if (nextTab !== 'add' && activeTab === 'add') {
        setEditingBill(null);
      }
      setActiveTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeTab],
  );

  function handleOpenBill(billId: string) {
    setFocusBillId(billId);
    setActiveTab('activity');
  }

  const handleClearFocusBill = useCallback(() => {
    setFocusBillId(null);
  }, []);

  function handleEditBill(bill: Bill) {
    setPreviousTab(activeTab);
    setEditingBill(bill);
    setActiveTab('add');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleQuickSettle(transfer: SuggestedTransfer) {
    setPendingTransferToOpen(transfer);
    setActiveTab('balances');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      toast.success(t.toasts.signedOut);
    } catch {
      toast.error(t.toasts.signOutError);
    }
  }

  const desktopTabClass = (tab: AppTab) =>
    `whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      activeTab === tab
        ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
    }`;

  let content: React.ReactNode;

  if (!authReady) {
    content = (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.common.loading}</p>
      </div>
    );
  } else if (!user) {
    content = (
      <>
        <Toaster richColors position="top-center" theme={theme} />
        <LoginView theme={theme} onToggleTheme={toggleTheme} />
      </>
    );
  } else if (!user.emailVerified) {
    content = (
      <>
        <Toaster richColors position="top-center" theme={theme} />
        <VerifyEmailView
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onVerified={() => setEmailVerifiedTick((tick) => tick + 1)}
        />
      </>
    );
  } else if (!accessChecked) {
    content = (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.common.checkingAccess}</p>
      </div>
    );
  } else if (!isMember) {
    content = (
      <>
        <Toaster richColors position="top-center" theme={theme} />
        <NoAccessView
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRetry={() => setAccessRetryTick((tick) => tick + 1)}
        />
      </>
    );
  } else {
    content = (
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Toaster
          richColors
          position="top-center"
          theme={theme}
          offset="calc(env(safe-area-inset-top) + 12px)"
        />

        {/* Compact sticky top bar with iOS safe-area top padding */}
        <header
          className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="mx-auto flex h-13 max-w-2xl items-center justify-between gap-4 px-4 md:max-w-4xl">
            <button
              type="button"
              onClick={() => handleSelectTab('home')}
              className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              <img
                src="/apple-touch-icon.png"
                alt=""
                width={26}
                height={26}
                className="h-[26px] w-[26px] rounded-lg"
              />
              <span>Family Split</span>
            </button>

            <nav
              aria-label={t.nav.label}
              className="hidden items-center gap-1 md:flex"
            >
              <button
                type="button"
                onClick={() => handleSelectTab('home')}
                aria-current={activeTab === 'home' ? 'page' : undefined}
                className={desktopTabClass('home')}
              >
                {t.nav.home}
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('activity')}
                aria-current={activeTab === 'activity' ? 'page' : undefined}
                className={desktopTabClass('activity')}
              >
                {t.nav.activity}
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('balances')}
                aria-current={activeTab === 'balances' ? 'page' : undefined}
                className={desktopTabClass('balances')}
              >
                {t.nav.balances}
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('profile')}
                aria-current={activeTab === 'profile' ? 'page' : undefined}
                className={desktopTabClass('profile')}
              >
                {t.nav.profile}
              </button>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectTab('add')}
                className="hidden min-h-9 items-center gap-1.5 rounded-xl bg-teal-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-800 md:inline-flex dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.expenseForm.createTitle}</span>
              </button>
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>
          </div>
        </header>

        {/* Main tab content */}
        <main
          className="mx-auto max-w-2xl px-4 pt-4 md:max-w-4xl md:pt-6 md:pb-12"
          style={{
            paddingBottom: keyboardOpen
              ? '1.5rem'
              : 'calc(5.75rem + env(safe-area-inset-bottom))',
          }}
        >
          <OfflineBanner />

          {dataLoading ? (
            <div className="mt-2 space-y-4">
              <div className="h-44 animate-pulse rounded-3xl bg-white shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800" />
              <div className="h-32 animate-pulse rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800" />
              <div className="h-48 animate-pulse rounded-2xl bg-white shadow-xs ring-1 ring-slate-200/60 dark:bg-slate-900 dark:ring-slate-800" />
            </div>
          ) : (
            <div className="mt-2">
              {activeTab === 'home' && (
                <HomeView
                  myFamily={myFamily}
                  myBalance={myBalance}
                  allBalances={balances}
                  bills={bills}
                  families={families}
                  transfers={transfers}
                  monthlyData={monthlyData}
                  activeFamiliesCount={activeFamiliesCount}
                  isAdmin={isAdmin}
                  theme={theme}
                  onAddExpense={() => handleSelectTab('add')}
                  onViewActivity={() => handleSelectTab('activity')}
                  onOpenBill={handleOpenBill}
                  onViewBalances={() => handleSelectTab('balances')}
                  onQuickSettle={handleQuickSettle}
                />
              )}

              {activeTab === 'activity' && (
                <BillsList
                  bills={bills}
                  families={families}
                  currentUid={user.uid}
                  isAdmin={isAdmin}
                  onEditBill={handleEditBill}
                  focusBillId={focusBillId}
                  onClearFocusBill={handleClearFocusBill}
                />
              )}

              {activeTab === 'add' && (
                <ExpenseForm
                  families={families}
                  myFamilyId={myFamily?.id ?? null}
                  settledFamilyIds={settledFamilyIds}
                  isAdmin={isAdmin}
                  editingBill={editingBill}
                  onCancelEdit={() => {
                    const billId = editingBill?.id ?? null;
                    setEditingBill(null);
                    if (billId && previousTab === 'activity') {
                      setFocusBillId(billId);
                    }
                    setActiveTab(previousTab === 'add' ? 'home' : previousTab);
                  }}
                  onBack={() => {
                    const billId = editingBill?.id ?? null;
                    setEditingBill(null);
                    if (billId && previousTab === 'activity') {
                      setFocusBillId(billId);
                    }
                    setActiveTab(previousTab === 'add' ? 'home' : previousTab);
                  }}
                  onSaved={() => {
                    const editedId = editingBill?.id ?? null;
                    setEditingBill(null);
                    if (editedId) {
                      setFocusBillId(editedId);
                      setActiveTab('activity');
                    } else {
                      setActiveTab('home');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                />
              )}

              {activeTab === 'balances' && (
                <BalancesAndTransfers
                  balances={balances}
                  transfers={transfers}
                  myFamilyId={myFamily?.id ?? null}
                  pendingTransferToOpen={pendingTransferToOpen}
                  onClearPendingTransfer={() => setPendingTransferToOpen(null)}
                />
              )}

              {activeTab === 'profile' && (
                <AccountAndAdmin
                  user={user}
                  myFamily={myFamily}
                  isAdmin={isAdmin}
                  families={families}
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onChangeUserLanguage={handleLanguageChange}
                  onSignOut={handleSignOut}
                />
              )}
            </div>
          )}
        </main>

        {/* Persistent iOS-style mobile bottom tab bar (hidden when keyboard is open) */}
        <BottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          hidden={keyboardOpen}
          pendingCount={myPendingCount}
        />
      </div>
    );
  }

  return (
    <I18nProvider language={language} setLanguage={handleLanguageChange}>
      {content}
    </I18nProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FamilySplitApp />
    </ErrorBoundary>
  );
}
