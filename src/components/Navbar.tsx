import { useEffect, useRef, useState } from 'react';
import { PageId } from '../types/routes';

interface NavbarProps {
  activePage: PageId;
  isDark: boolean;
  language: string;
  isAuthenticated?: boolean;
  isAdmin?: boolean;
  memberName?: string;
  onToggleTheme: () => void;
  onLanguageChange: (lang: string) => void;
  onNavigate: (page: PageId) => void;
  onLogout?: () => void;
  onUnavailableRoute: (label: string, path: string) => void;
}

const LANGUAGES = [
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

export function Navbar({
  activePage,
  isDark,
  language,
  isAuthenticated = false,
  isAdmin = false,
  memberName,
  onToggleTheme,
  onLanguageChange,
  onNavigate,
  onLogout,
  onUnavailableRoute,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [desktopServicesOpen, setDesktopServicesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const selectedLang = LANGUAGES.find((l) => l.value === language) ?? LANGUAGES[0];

  useEffect(() => {
    const onDocClick = () => setDesktopServicesOpen(false);
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const handleNav = (page: PageId) => {
    setMobileOpen(false);
    setDesktopServicesOpen(false);
    onNavigate(page);
  };

  const handleSignOut = () => {
    setMobileOpen(false);
    setDesktopServicesOpen(false);
    onLogout?.();
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-50 flex lg:hidden mb-0">
        {isAuthenticated ? (
          <>
            <a
              className="flex-1 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow-lg transition-colors text-center"
              href="/dashboard"
              onClick={(e) => {
                e.preventDefault();
                handleNav('dashboard');
              }}
            >
              <i className="fa-solid fa-university mr-2" />
              My Dashboard
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-6 py-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl text-primary-600 dark:text-primary-400 font-semibold shadow-lg border border-primary-200 dark:border-primary-700 hover:bg-primary-50 dark:hover:bg-gray-700 transition-colors text-center"
            >
              <i className="fa-solid fa-sign-out-alt mr-2" />
              Sign Out
            </button>
          </>
        ) : (
          <>
            <a
              className="flex-1 px-6 py-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-xl text-primary-600 dark:text-primary-400 font-semibold shadow-lg border border-primary-200 dark:border-primary-700 hover:bg-primary-50 dark:hover:bg-gray-700 transition-colors text-center"
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                handleNav('login');
              }}
            >
              <i className="fa-solid fa-sign-in-alt mr-2" />
              Login
            </a>
            <a
              className="flex-1 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow-lg transition-colors text-center"
              href="/signup"
              onClick={(e) => {
                e.preventDefault();
                handleNav('signup');
              }}
            >
              <i className="fa-solid fa-user-plus mr-2" />
              Register
            </a>
          </>
        )}
      </div>

      <nav className="relative bg-gradient-to-r from-white via-primary-50 to-white dark:from-gray-900 dark:via-primary-900 dark:to-gray-900 backdrop-blur-xl border-b border-gradient-to-r from-transparent via-primary-200/50 to-transparent dark:border-primary-700/30 sticky top-0 z-50 shadow-lg shadow-primary-500/5">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-10 -left-10 w-20 h-20 bg-primary-200/20 dark:bg-primary-800/20 rounded-full blur-xl animate-pulse" />
          <div
            className="absolute -top-5 right-1/4 w-16 h-16 bg-teal-200/20 dark:bg-teal-800/20 rounded-full blur-lg animate-pulse"
            style={{ animationDelay: '1s' }}
          />
          <div
            className="absolute -bottom-10 -right-10 w-24 h-24 bg-purple-200/20 dark:bg-purple-800/20 rounded-full blur-xl animate-pulse"
            style={{ animationDelay: '2s' }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 lg:h-18">
            <div className="flex items-center group">
              <a
                className="relative"
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('home');
                }}
              >
                <div className="absolute inset-0 rounded-2xl bg-primary-400/15 blur-lg transition-all duration-300 group-hover:bg-primary-400/25" />
                <div className="relative rounded-2xl px-1 py-1">
                  <div className="flex items-center">
                    <div className="relative flex shrink-0 items-center h-10">
                      <img
                        alt="Valtier Financial Group"
                        className="object-contain"
                        decoding="async"
                        height={40}
                        src="/images/valtier/valtier-dd7340bf.png"
                        style={{ color: 'transparent' }}
                        width={150}
                      />
                    </div>
                  </div>
                </div>
              </a>
            </div>

            <div className="hidden lg:flex items-center space-x-1">
              <a
                className={`relative px-4 py-2 font-medium transition-all duration-300 group ${
                  activePage === 'home'
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
                }`}
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('home');
                }}
              >
                <span className="relative z-10">Home</span>
                <div
                  className={`absolute inset-0 bg-primary-50 dark:bg-primary-900/30 rounded-xl transition-transform duration-300 origin-center ${
                    activePage === 'home' ? 'scale-100' : 'scale-0 group-hover:scale-100'
                  }`}
                />
              </a>

              <a
                className={`relative px-4 py-2 font-medium transition-all duration-300 group ${
                  activePage === 'about'
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
                }`}
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('about');
                }}
              >
                <span className="relative z-10">About</span>
                <div
                  className={`absolute inset-0 bg-primary-50 dark:bg-primary-900/30 rounded-xl transition-transform duration-300 origin-center ${
                    activePage === 'about' ? 'scale-100' : 'scale-0 group-hover:scale-100'
                  }`}
                />
              </a>

              <div
                ref={dropdownRef}
                className={`relative group${desktopServicesOpen ? ' open' : ''}`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDesktopServicesOpen((prev) => !prev);
                  }}
                  className="relative px-4 py-2 font-medium transition-all duration-300 flex items-center text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400"
                >
                  <span className="relative z-10">Services</span>
                  <i className="fa-solid fa-chevron-down ml-1 text-xs group-hover:rotate-180 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-primary-50 dark:bg-primary-900/30 rounded-xl transition-transform duration-300 origin-center scale-0 group-hover:scale-100" />
                </button>
                <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50">
                  <div className="p-2">
                    <a
                      className="flex items-center px-4 py-3 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-xl transition-all duration-300"
                      href="/chart"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('personal');
                      }}
                    >
                      <i className="fa-solid fa-user mr-3 text-primary-500" />
                      Personal Banking
                    </a>
                    <a
                      className="flex items-center px-4 py-3 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-xl transition-all duration-300"
                      href="/alerts"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('alerts');
                      }}
                    >
                      <i className="fa-solid fa-briefcase mr-3 text-blue-500" />
                      Business Banking
                    </a>
                    <a
                      className="flex items-center px-4 py-3 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-xl transition-all duration-300"
                      href="/send-money"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('loans');
                      }}
                    >
                      <i className="fa-solid fa-handshake mr-3 text-green-500" />
                      Loans &amp; Credit
                    </a>
                    <a
                      className="flex items-center px-4 py-3 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-xl transition-all duration-300"
                      href="/cards"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('cards');
                      }}
                    >
                      <i className="fa-solid fa-credit-card mr-3 text-purple-500" />
                      Cards
                    </a>
                    <a
                      className="flex items-center px-4 py-3 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 rounded-xl transition-all duration-300"
                      href="/grants"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('grants');
                      }}
                    >
                      <i className="fa-solid fa-hand-holding-dollar mr-3 text-orange-500" />
                      Grants &amp; Aid
                    </a>
                  </div>
                </div>
              </div>

              <a
                className={`relative px-4 py-2 font-medium transition-all duration-300 group ${
                  activePage === 'contact'
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400'
                }`}
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('contact');
                }}
              >
                <span className="relative z-10">Contact</span>
                <div
                  className={`absolute inset-0 bg-primary-50 dark:bg-primary-900/30 rounded-xl transition-transform duration-300 origin-center ${
                    activePage === 'contact' ? 'scale-100' : 'scale-0 group-hover:scale-100'
                  }`}
                />
              </a>
            </div>

            <div className="hidden lg:flex items-center space-x-3">
              <div
                className="notranslate relative items-center google-translate-container cursor-pointer hidden lg:inline-flex"
                id="google_translate_desktop"
                translate="no"
              >
                <div className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-xl border border-emerald-500/40 hover:border-emerald-500/70 bg-white/95 dark:bg-gray-800/95 text-gray-800 dark:text-gray-100 text-xs font-semibold shadow-sm transition-all pointer-events-none select-none">
                  <span className="text-base leading-none shrink-0">{selectedLang.flag}</span>
                  <span className="truncate max-w-[90px] sm:max-w-[110px]">{selectedLang.label}</span>
                  <svg
                    className="lucide lucide-chevron-down w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0 ml-auto"
                    fill="none"
                    height="24"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    width="24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
                <select
                  aria-label="Select language"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base bg-transparent z-20"
                  id="google_translate_desktop_select"
                  title="Select language"
                  value={language}
                  onChange={(e) => onLanguageChange(e.target.value)}
                >
                  {LANGUAGES.map((lang) => (
                    <option
                      key={lang.value}
                      className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 py-1"
                      value={lang.value}
                    >
                      {lang.flag} {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={onToggleTheme}
                className="relative p-3 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 text-gray-600 dark:text-gray-300 hover:from-primary-50 hover:to-primary-100 dark:hover:from-primary-900/30 dark:hover:to-primary-800/30 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 group"
              >
                <i
                  className={`fa-solid ${
                    isDark ? 'fa-sun' : 'fa-moon'
                  } text-lg group-hover:rotate-12 transition-transform duration-300`}
                />
              </button>

              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <a
                      className="relative px-4 py-2.5 text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-semibold transition-all duration-300 group"
                      href="/admin"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('admin');
                      }}
                    >
                      <span className="relative z-10 flex items-center">
                        <i className="fa-solid fa-shield-alt mr-2" />
                        Admin
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/30 dark:to-primary-800/30 rounded-xl scale-0 group-hover:scale-100 transition-transform duration-300" />
                    </a>
                  )}

                  <a
                    className="relative px-6 py-2.5 bg-gradient-to-r from-primary-600 via-primary-500 to-primary-600 hover:from-primary-700 hover:via-primary-600 hover:to-primary-700 text-white font-semibold rounded-2xl transition-all duration-300 shadow-lg shadow-primary-600/25 hover:shadow-xl hover:shadow-primary-600/40 hover:-translate-y-0.5 group overflow-hidden"
                    href="/dashboard"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('dashboard');
                    }}
                  >
                    <span className="relative z-10 flex items-center">
                      <i className="fa-solid fa-university mr-2" />
                      {memberName ? `${memberName}'s Dashboard` : 'My Dashboard'}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  </a>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="relative px-4 py-2.5 text-gray-600 dark:text-gray-300 hover:text-destructive font-semibold transition-all duration-300"
                    title="Sign Out"
                  >
                    <i className="fa-solid fa-sign-out-alt mr-2" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <a
                    className="relative px-4 py-2.5 text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-semibold transition-all duration-300 group"
                    href="/login"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('login');
                    }}
                  >
                    <span className="relative z-10">Login</span>
                    <div className="absolute inset-0 bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/30 dark:to-primary-800/30 rounded-xl scale-0 group-hover:scale-100 transition-transform duration-300" />
                  </a>

                  <a
                    className="relative px-6 py-2.5 bg-gradient-to-r from-primary-600 via-primary-500 to-primary-600 hover:from-primary-700 hover:via-primary-600 hover:to-primary-700 text-white font-semibold rounded-2xl transition-all duration-300 shadow-lg shadow-primary-600/25 hover:shadow-xl hover:shadow-primary-600/40 hover:-translate-y-0.5 group overflow-hidden"
                    href="/signup"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('signup');
                    }}
                  >
                    <span className="relative z-10 flex items-center">
                      <i className="fa-solid fa-sparkles mr-2 group-hover:animate-spin" />
                      Open Account
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  </a>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden relative p-3 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 text-gray-600 dark:text-gray-300 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
            >
              <i
                className={`fa-solid ${
                  mobileOpen ? 'fa-xmark' : 'fa-bars'
                } text-lg transition-transform duration-300`}
              />
            </button>
          </div>
        </div>

        <div id="vfg-m" className={mobileOpen ? 'open' : ''}>
          <a
            className={`vi${activePage === 'home' ? ' active' : ''}`}
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('home');
            }}
          >
            <i className="fa-solid fa-house ic" />
            Home
          </a>
          <a
            className={`vi${activePage === 'about' ? ' active' : ''}`}
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              handleNav('about');
            }}
          >
            <i className="fa-solid fa-circle-info ic" style={{ color: '#14b8a6' }} />
            About
          </a>
          <button
            className={`vi${mobileServicesOpen ? ' open' : ''}`}
            id="vfg-svc"
            type="button"
            onClick={() => setMobileServicesOpen((prev) => !prev)}
          >
            <i className="fa-solid fa-gears ic" style={{ color: '#a855f7' }} />
            Services
            <i className="fa-solid fa-chevron-down chev" />
          </button>
          <div className={`sub${mobileServicesOpen ? ' open' : ''}`} id="vfg-sub">
            <a
              href="/chart"
              onClick={(e) => {
                e.preventDefault();
                handleNav('personal');
              }}
            >
              <i className="fa-solid fa-user text-primary-500" />
              Personal Banking
            </a>
            <a
              href="/alerts"
              onClick={(e) => {
                e.preventDefault();
                handleNav('alerts');
              }}
            >
              <i className="fa-solid fa-briefcase text-blue-500" />
              Business Banking
            </a>
            <a
              href="/send-money"
              onClick={(e) => {
                e.preventDefault();
                handleNav('loans');
              }}
            >
              <i className="fa-solid fa-handshake text-green-500" />
              Loans &amp; Credit
            </a>
            <a
              href="/cards"
              onClick={(e) => {
                e.preventDefault();
                handleNav('cards');
              }}
            >
              <i className="fa-solid fa-credit-card text-purple-500" />
              Cards
            </a>
            <a
              href="/grants"
              onClick={(e) => {
                e.preventDefault();
                handleNav('grants');
              }}
            >
              <i className="fa-solid fa-hand-holding-dollar text-orange-500" />
              Grants &amp; Aid
            </a>
          </div>
          <a
            className={`vi${activePage === 'contact' ? ' active' : ''}`}
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              handleNav('contact');
            }}
          >
            <i className="fa-solid fa-envelope ic" style={{ color: '#f97316' }} />
            Contact
          </a>
          {isAuthenticated && (
            <>
              <a
                className="vi"
                href="/dashboard"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('dashboard');
                }}
              >
                <i className="fa-solid fa-university ic" style={{ color: '#2563eb' }} />
                My Dashboard
              </a>
              <a
                className="vi"
                href="/support"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('support');
                }}
              >
                <i className="fa-solid fa-headset ic" style={{ color: '#10b981' }} />
                Help Center
              </a>
              {isAdmin && (
                <a
                  className="vi"
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('admin');
                  }}
                >
                  <i className="fa-solid fa-shield-alt ic" style={{ color: '#7c3aed' }} />
                  Admin Control Center
                </a>
              )}
            </>
          )}
          <div className="lang">
            <span className="l">
              <i className="fa-solid fa-globe" />
              Language
            </span>
            <select
              id="vfg-lang"
              aria-label="Select language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.flag} {lang.label}
                </option>
              ))}
            </select>
          </div>
          <hr />
          <button
            className="vi mode"
            id="vfg-mode"
            type="button"
            onClick={onToggleTheme}
          >
            <span className="ic">
              <i className={`fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}`} />
            </span>
            <span id="vfg-modetxt">
              {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
