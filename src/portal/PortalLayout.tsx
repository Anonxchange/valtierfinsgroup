import { ReactNode, useState } from 'react';
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Clock,
  CreditCard,
  Home,
  Lock,
  LogOut,
  Menu,
  Moon,
  Send,
  Shield,
  Sun,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import { LANGUAGES } from '../components/AuthHeader';
import { PAGE_PATH, PageId, PortalPageId } from '../types/routes';

export const DEFAULT_AVATAR_SRC =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><rect width='40' height='40' fill='%23e5e7eb'/><circle cx='20' cy='15' r='7' fill='%239ca3af'/><path d='M6 38c2-9 9-12 14-12s12 3 14 12z' fill='%239ca3af'/></svg>";

interface PortalLayoutProps {
  activePage: PortalPageId;
  userName: string;
  userEmail: string;
  unreadNotifications: number;
  pendingCount: number;
  isAdmin?: boolean;
  isDark: boolean;
  language: string;
  onToggleTheme: () => void;
  onLanguageChange: (lang: string) => void;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  children: ReactNode;
}

const MAIN_NAV: { id: PortalPageId; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'transaction-history', label: 'Transactions', icon: TrendingUp },
  { id: 'accounts', label: 'Accounts', icon: CreditCard },
];

const SERVICES_NAV: { id: PortalPageId; label: string; icon: typeof CreditCard }[] = [
  { id: 'cards', label: 'Cards', icon: CreditCard },
  { id: 'kyc', label: 'KYC Verification', icon: Lock },
  { id: 'deposit', label: 'Deposit', icon: Wallet },
  { id: 'transfers', label: 'Transfers', icon: Send },
  { id: 'wire-transfer', label: 'Wire Transfer', icon: Lock },
  { id: 'pending-transactions', label: 'Pending', icon: Clock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'support', label: 'Help Center', icon: CircleHelp },
];

export function PortalLayout({
  activePage,
  userName,
  userEmail,
  unreadNotifications,
  pendingCount,
  isAdmin = false,
  isDark,
  language,
  onToggleTheme,
  onLanguageChange,
  onNavigate,
  onLogout,
  children,
}: PortalLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const selectedLang = LANGUAGES.find((l) => l.value === language) ?? LANGUAGES[0];
  const isFullBleedPage = activePage === 'cards' || activePage === 'kyc';

  const handleNav = (page: PageId) => {
    setDrawerOpen(false);
    onNavigate(page);
  };

  const renderSidebarInner = (idSuffix: string) => (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('home');
            }}
            className="flex items-center"
            title="Valtier Financial Group — Website Home (session stays active)"
          >
            <div className="relative flex shrink-0 items-center h-10">
              <img
                alt="Valtier Financial Group"
                width={150}
                height={40}
                decoding="async"
                className="object-contain"
                src="/images/valtier/valtier-dd7340bf.png"
              />
            </div>
          </a>
        </div>

        <nav className="space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              MAIN
            </h3>
            <div className="space-y-1">
              {MAIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <a
                    key={item.id}
                    href={PAGE_PATH[item.id]}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.id);
                    }}
                    className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.label}
                  </a>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              SERVICES
            </h3>
            <div className="space-y-1">
              {SERVICES_NAV.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <a
                    key={item.id}
                    href={PAGE_PATH[item.id]}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.id);
                    }}
                    className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.label}
                    {item.id === 'notifications' && unreadNotifications > 0 && (
                      <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80 ml-auto">
                        {unreadNotifications}
                      </div>
                    )}
                    {item.id === 'pending-transactions' && pendingCount > 0 && (
                      <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold border-amber-200 dark:border-amber-900/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 ml-auto">
                        {pendingCount}
                      </div>
                    )}
                  </a>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="flex items-center text-left min-w-0"
          >
            <img
              alt="Profile Picture"
              loading="lazy"
              width={32}
              height={32}
              decoding="async"
              className="h-8 w-8 rounded-full mr-3 object-cover border border-gray-200 dark:border-gray-700 shrink-0"
              src={DEFAULT_AVATAR_SRC}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{userName}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{userEmail}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-8 w-8 shrink-0 ml-2"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <label
          htmlFor={`google_translate_user_${idSuffix}_select`}
          className="mb-3 flex items-center justify-between cursor-pointer"
        >
          <span className="text-xs text-gray-500 dark:text-gray-400">Language</span>
          <div
            translate="no"
            className="relative inline-flex items-center google-translate-container cursor-pointer"
          >
            <div className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-xl border border-emerald-500/40 hover:border-emerald-500/70 bg-white/95 dark:bg-gray-800/95 text-gray-800 dark:text-gray-100 text-xs font-semibold shadow-sm transition-all pointer-events-none select-none">
              <span className="text-base leading-none shrink-0">{selectedLang.flag}</span>
              <span className="truncate max-w-[90px] sm:max-w-[110px]">{selectedLang.label}</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0 ml-auto" />
            </div>
            <select
              id={`google_translate_user_${idSuffix}_select`}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base bg-transparent z-20"
              aria-label="Select language"
              title="Select language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              {LANGUAGES.map((lang) => (
                <option
                  key={lang.value}
                  value={lang.value}
                  className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 py-1"
                >
                  {lang.flag} {lang.label}
                </option>
              ))}
            </select>
          </div>
        </label>

        {isAdmin && (
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="mb-2 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white h-9 px-4 w-full"
          >
            <Shield className="h-4 w-4" />
            Admin Control Center
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 w-full"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={
        isFullBleedPage
          ? 'flex min-h-screen'
          : 'min-h-screen bg-gray-50 dark:bg-gray-900 flex'
      }
    >
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 h-screen sticky top-0 print:hidden">
        {renderSidebarInner('desktop')}
      </aside>

      <div className="md:hidden fixed top-4 left-4 z-50 print:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={drawerOpen}
          aria-label="Open navigation menu"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 w-10"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/80 print:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-72 max-w-full h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarInner('mobile')}
          </aside>
        </div>
      )}

      {isFullBleedPage ? (
        <div className="flex-1">{children}</div>
      ) : (
        <main className="flex-1 md:ml-0">
          <div className="p-4 md:p-6 lg:p-8">{children}</div>
        </main>
      )}
    </div>
  );
}
