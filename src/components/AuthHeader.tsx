import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { PageId } from '../types/routes';

export const LANGUAGES = [
  { value: 'en', flag: '🇺🇸', label: 'English' },
  { value: 'es', flag: '🇪🇸', label: 'Spanish' },
  { value: 'fr', flag: '🇫🇷', label: 'French' },
  { value: 'de', flag: '🇩🇪', label: 'German' },
  { value: 'it', flag: '🇮🇹', label: 'Italian' },
  { value: 'pt', flag: '🇵🇹', label: 'Portuguese' },
  { value: 'zh-CN', flag: '🇨🇳', label: 'Chinese' },
  { value: 'ja', flag: '🇯🇵', label: 'Japanese' },
  { value: 'ar', flag: '🇸🇦', label: 'Arabic' },
  { value: 'ru', flag: '🇷🇺', label: 'Russian' },
  { value: 'nl', flag: '🇳🇱', label: 'Dutch' },
  { value: 'tr', flag: '🇹🇷', label: 'Turkish' },
  { value: 'ko', flag: '🇰🇷', label: 'Korean' },
  { value: 'hi', flag: '🇮🇳', label: 'Hindi' },
  { value: 'pl', flag: '🇵🇱', label: 'Polish' },
  { value: 'vi', flag: '🇻🇳', label: 'Vietnamese' },
  { value: 'th', flag: '🇹🇭', label: 'Thai' },
];

interface AuthHeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
}

export function AuthHeader({
  isDark,
  onToggleTheme,
  onNavigate,
}: AuthHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (page: PageId) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 flex h-14 items-center justify-between">
        <div className="mr-4 hidden md:flex items-center">
          <a
            className="mr-6 flex items-center"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              go('home');
            }}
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
          <nav className="flex items-center space-x-6 text-sm font-medium">
            <a
              className="transition-colors hover:text-foreground/80 text-foreground/60"
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                go('home');
              }}
            >
              Home
            </a>
            <a
              className="transition-colors hover:text-foreground/80 text-foreground/60"
              href="#/dashboard"
              onClick={(e) => {
                e.preventDefault();
                go('dashboard');
              }}
            >
              Dashboard
            </a>
            <a
              className="transition-colors hover:text-foreground/80 text-foreground/60"
              href="#/accounts"
              onClick={(e) => {
                e.preventDefault();
                go('accounts');
              }}
            >
              Accounts
            </a>
            <a
              className="transition-colors hover:text-foreground/80 text-foreground/60"
              href="#/transaction-history"
              onClick={(e) => {
                e.preventDefault();
                go('transaction-history');
              }}
            >
              Transactions
            </a>
          </nav>
        </div>

        <div className="flex md:hidden items-center">
          <a
            className="flex items-center"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              go('home');
            }}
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle theme"
            onClick={onToggleTheme}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-10 w-10 text-foreground"
          >
            {isDark ? <Sun className="h-[1.2rem] w-[1.2rem]" /> : <Moon className="h-[1.2rem] w-[1.2rem]" />}
          </button>

          <div className="md:hidden">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground h-10 w-10 text-foreground"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-background px-4 py-3 space-y-1">
          {(
            [
              ['home', 'Home'],
              ['dashboard', 'Dashboard'],
              ['accounts', 'Accounts'],
              ['transaction-history', 'Transactions'],
              ['login', 'Login'],
              ['signup', 'Sign Up'],
            ] as [PageId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-foreground/80 hover:bg-accent hover:text-foreground"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
