import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { AccountAndAdmin } from './components/AccountAndAdmin';
import { BalancesAndTransfers } from './components/BalancesAndTransfers';
import { BillsList } from './components/BillsList';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpenseForm } from './components/ExpenseForm';
import { FamilySummaryCard } from './components/FamilySummaryCard';
import { LanguageSelect } from './components/LanguageSelect';
import { LoginView, NoAccessView, VerifyEmailView } from './components/LoginView';
import { MonthlyChart } from './components/MonthlyChart';
import { ThemeToggle } from './components/ThemeToggle';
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
  const [language, setLanguageState] = useState<LanguageCode>(() => getInitialLanguage());
  const loadedUserLangRef = useRef<boolean>(false);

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

  function handleEditBill(bill: Bill) {
    setEditingBill(bill);
    document.getElementById('lancar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      toast.success(t.toasts.signedOut);
    } catch {
      toast.error(t.toasts.signOutError);
    }
  }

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
        <Toaster richColors position="top-center" theme={theme} />

        {/* Compact top bar (3 zones) */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
            <a
              href="#resumo"
              className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Family Split
            </a>

            <nav
              aria-label={t.nav.label}
              className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-400"
            >
              <a href="#resumo" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
                {t.nav.summary}
              </a>
              <a href="#lancar" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
                {t.nav.expenses}
              </a>
              <a href="#saldos" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
                {t.nav.balances}
              </a>
              <a href="#contas" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
                {t.nav.history}
              </a>
              <a href="#conta" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
                {t.nav.account}
              </a>
              {isAdmin && (
                <a href="#admin" className="whitespace-nowrap shrink-0 font-semibold text-teal-700 transition-colors hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">
                  {t.nav.admin}
                </a>
              )}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <LanguageSelect value={language} onChange={handleLanguageChange} />
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={t.common.signOut}
                className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.common.signOut}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Single-page content */}
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          {dataLoading ? (
            <div className="space-y-4">
              <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            </div>
          ) : (
            <>
              <FamilySummaryCard
                myBalance={myBalance}
                allBalances={balances}
                bills={bills}
                activeFamiliesCount={activeFamiliesCount}
                isAdmin={isAdmin}
              />

              <ExpenseForm
                families={families}
                myFamilyId={myFamily?.id ?? null}
                editingBill={editingBill}
                onCancelEdit={() => setEditingBill(null)}
              />

              <BalancesAndTransfers
                balances={balances}
                transfers={transfers}
                myFamilyId={myFamily?.id ?? null}
              />

              <MonthlyChart
                data={monthlyData}
                hasMyFamily={Boolean(myFamily)}
                theme={theme}
              />

              <BillsList
                bills={bills}
                families={families}
                currentUid={user.uid}
                isAdmin={isAdmin}
                onEditBill={handleEditBill}
              />

              <AccountAndAdmin
                user={user}
                isAdmin={isAdmin}
                families={families}
                onChangeUserLanguage={handleLanguageChange}
              />
            </>
          )}
        </main>

        <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t.nav.footer}
        </footer>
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
