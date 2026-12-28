import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { AccountAndAdmin } from './components/AccountAndAdmin';
import { BalancesAndTransfers } from './components/BalancesAndTransfers';
import { BillsList } from './components/BillsList';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpenseForm } from './components/ExpenseForm';
import { FamilySummaryCard } from './components/FamilySummaryCard';
import { LoginView, NoAccessView, VerifyEmailView } from './components/LoginView';
import { MonthlyChart } from './components/MonthlyChart';
import { ThemeToggle } from './components/ThemeToggle';
import { auth, getFriendlyFirestoreError, testConnection } from './lib/firebase';
import {
  checkUserAccess,
  subscribeBills,
  subscribeFamilies,
  syncPrivateUserInfo,
} from './lib/firestoreApi';
import {
  computeBalances,
  computeMonthlySpending,
  computeSuggestedTransfers,
} from './lib/splitMath';
import { BOOTSTRAPPED_ADMIN_EMAIL, type Bill, type Family } from './types';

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

function FamilySplitApp() {
  const { theme, toggleTheme } = useTheme();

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

  // Teste inicial de conexão ao Firestore
  useEffect(() => {
    void testConnection();
  }, []);

  // Monitora sessão do Firebase Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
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

  // Checa permissão (admin ou membro) somente após login com e-mail verificado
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
        const { isAdminDoc, memberFamilyId: famId } = await checkUserAccess(uid!);
        if (cancelled) return;
        const adminFlag = isBootstrapped || isAdminDoc;
        setIsAdmin(adminFlag);
        setIsMember(adminFlag || Boolean(famId));
        setMemberFamilyId(famId);
        setAccessChecked(true);

        if (email) {
          void syncPrivateUserInfo(uid!, email).catch(() => {
            // Sincronização auxiliar não deve bloquear o acesso
          });
        }
      } catch (error) {
        if (cancelled) return;
        toast.error(getFriendlyFirestoreError(error));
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

  // Listeners em tempo real de families e bills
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
        toast.error(getFriendlyFirestoreError(err));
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
        toast.error(getFriendlyFirestoreError(err));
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
      toast.success('Você saiu da sua conta.');
    } catch {
      toast.error('Não foi possível encerrar a sessão.');
    }
  }

  // Carregando estado inicial de autenticação
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500 dark:text-slate-400">Carregando...</p>
      </div>
    );
  }

  // Tela de login (sem cadastro aberto)
  if (!user) {
    return (
      <>
        <Toaster richColors position="top-center" theme={theme} />
        <LoginView theme={theme} onToggleTheme={toggleTheme} />
      </>
    );
  }

  // Verificação de e-mail obrigatória para segurança do grupo
  if (!user.emailVerified) {
    return (
      <>
        <Toaster richColors position="top-center" theme={theme} />
        <VerifyEmailView
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onVerified={() => setEmailVerifiedTick((t) => t + 1)}
        />
      </>
    );
  }

  // Checando vínculo com o grupo
  if (!accessChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500 dark:text-slate-400">Verificando acesso ao grupo...</p>
      </div>
    );
  }

  // Usuário autenticado mas ainda não vinculado pelo administrador
  if (!isMember) {
    return (
      <>
        <Toaster richColors position="top-center" theme={theme} />
        <NoAccessView
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRetry={() => setAccessRetryTick((t) => t + 1)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Toaster richColors position="top-center" theme={theme} />

      {/* Barra superior compacta (3 zonas) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          <a
            href="#resumo"
            className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Family Split
          </a>

          <nav
            aria-label="Seções"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-400"
          >
            <a href="#resumo" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
              Resumo
            </a>
            <a href="#lancar" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
              Despesas
            </a>
            <a href="#saldos" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
              Saldos
            </a>
            <a href="#contas" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
              Histórico
            </a>
            <a href="#conta" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-slate-100">
              Conta
            </a>
            {isAdmin && (
              <a href="#admin" className="whitespace-nowrap shrink-0 font-semibold text-teal-700 transition-colors hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300">
                Admin
              </a>
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sair da conta"
              className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo em página única */}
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

            <AccountAndAdmin user={user} isAdmin={isAdmin} families={families} />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Family Split · Divisão justa por pessoa em reais (R$)
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FamilySplitApp />
    </ErrorBoundary>
  );
}
