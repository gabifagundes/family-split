import { Home, List, Plus, Scale, User } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export type AppTab = 'home' | 'activity' | 'add' | 'balances' | 'profile';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  hidden?: boolean;
  pendingCount?: number;
}

export function BottomNav({
  activeTab,
  onSelectTab,
  hidden = false,
  pendingCount = 0,
}: BottomNavProps) {
  const { t } = useI18n();

  if (hidden) return null;

  const itemClass = (isActive: boolean) =>
    `relative flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors ${
      isActive
        ? 'text-teal-700 dark:text-teal-400'
        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
    }`;

  return (
    <nav
      aria-label={t.nav.label}
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800/80 dark:bg-slate-950/92"
      style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-lg items-end justify-between px-2 pt-1.5">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-current={activeTab === 'home' ? 'page' : undefined}
          className={itemClass(activeTab === 'home')}
        >
          <Home
            className="h-[22px] w-[22px]"
            strokeWidth={activeTab === 'home' ? 2.2 : 1.8}
            aria-hidden="true"
          />
          <span className="max-w-full truncate">{t.nav.home}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('activity')}
          aria-current={activeTab === 'activity' ? 'page' : undefined}
          className={itemClass(activeTab === 'activity')}
        >
          <List
            className="h-[22px] w-[22px]"
            strokeWidth={activeTab === 'activity' ? 2.2 : 1.8}
            aria-hidden="true"
          />
          <span className="max-w-full truncate">{t.nav.activity}</span>
        </button>

        <div className="flex flex-1 flex-col items-center justify-end pb-0.5">
          <button
            type="button"
            onClick={() => onSelectTab('add')}
            aria-label={t.expenseForm.createTitle}
            aria-current={activeTab === 'add' ? 'page' : undefined}
            className={`-mt-5 flex h-13 w-13 items-center justify-center rounded-full shadow-md transition-transform active:scale-95 ${
              activeTab === 'add'
                ? 'bg-teal-800 text-white ring-4 ring-teal-100 dark:bg-teal-400 dark:text-slate-950 dark:ring-teal-950'
                : 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400'
            }`}
          >
            <Plus className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
          </button>
          <span
            className={`mt-0.5 text-[11px] font-medium ${
              activeTab === 'add'
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.nav.add}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('balances')}
          aria-current={activeTab === 'balances' ? 'page' : undefined}
          className={itemClass(activeTab === 'balances')}
        >
          <span className="relative inline-flex">
            <Scale
              className="h-[22px] w-[22px]"
              strokeWidth={activeTab === 'balances' ? 2.2 : 1.8}
              aria-hidden="true"
            />
            {pendingCount > 0 && (
              <span
                className="absolute -top-1 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white"
                aria-hidden="true"
              >
                {pendingCount > 9 ? '9+' : pendingCount}
              </span>
            )}
          </span>
          <span className="max-w-full truncate">{t.nav.balances}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={itemClass(activeTab === 'profile')}
        >
          <User
            className="h-[22px] w-[22px]"
            strokeWidth={activeTab === 'profile' ? 2.2 : 1.8}
            aria-hidden="true"
          />
          <span className="max-w-full truncate">{t.nav.profile}</span>
        </button>
      </div>
    </nav>
  );
}
