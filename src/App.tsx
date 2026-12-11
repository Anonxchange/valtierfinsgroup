import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AboutPage } from './pages/AboutPage';
import { BusinessBankingPage } from './pages/BusinessBankingPage';
import { ContactPage } from './pages/ContactPage';
import { GrantsPage } from './pages/GrantsPage';
import { HomePage } from './pages/HomePage';
import { LoansPage } from './pages/LoansPage';
import { LoginPage } from './pages/LoginPage';
import { PersonalBankingPage } from './pages/PersonalBankingPage';
import { SignupPage, SignupPayload } from './pages/SignupPage';
import { BankingPortal } from './portal/BankingPortal';
import {
  BankingPortalState,
  formatNow,
  loadPortalState,
  savePortalState,
} from './types/banking';
import {
  getPageFromLocation,
  isAuthPage,
  isPortalPage,
  PAGE_HASH,
  PAGE_TITLES,
  PageId,
} from './types/routes';

export default function App() {
  const [page, setPage] = useState<PageId>(() => getPageFromLocation());
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('valtier_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [language, setLanguage] = useState<string>('en');
  const [notice, setNotice] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [portalState, setPortalState] = useState<BankingPortalState>(() => loadPortalState());

  const updatePortalState = useCallback(
    (updater: (prev: BankingPortalState) => BankingPortalState) => {
      setPortalState((prev) => {
        const next = updater(prev);
        savePortalState(next);
        return next;
      });
    },
    []
  );

  const navigateTo = useCallback((next: PageId) => {
    setNotice(null);
    setPage(next);
    const targetHash = PAGE_HASH[next];
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUnavailableRoute = useCallback(
    (label: string, path: string) => {
      const normalized = path.toLowerCase();
      if (normalized.includes('privacy')) {
        setLegalModal('privacy');
        return;
      }
      if (normalized.includes('terms')) {
        setLegalModal('terms');
        return;
      }
      if (normalized.includes('grants')) {
        navigateTo('grants');
        return;
      }
      if (normalized.includes('login')) {
        navigateTo('login');
        return;
      }
      if (normalized.includes('signup') || normalized.includes('register')) {
        navigateTo('signup');
        return;
      }
      if (normalized.includes('cards')) {
        navigateTo('cards');
        return;
      }
      if (normalized.includes('verify') || normalized.includes('kyc')) {
        navigateTo('kyc');
        return;
      }
      if (normalized.includes('apps') || normalized.includes('dashboard')) {
        navigateTo('dashboard');
        return;
      }
      setNotice(`"${label}" is ready in your Valtier portal.`);
    },
    [navigateTo]
  );

  const handleLoginSuccess = useCallback(
    (email: string) => {
      updatePortalState((prev) => ({
        ...prev,
        isAuthenticated: true,
        profile: {
          ...prev.profile,
          email: email || prev.profile.email,
        },
      }));
      navigateTo('dashboard');
      setNotice('Signed in to Valtier Digital Banking.');
    },
    [navigateTo, updatePortalState]
  );

  const handleSignupSuccess = useCallback(
    (payload: SignupPayload) => {
      const now = formatNow();
      const fullName = `${payload.firstName} ${payload.lastName}`.trim();
      updatePortalState((prev) => ({
        ...prev,
        isAuthenticated: true,
        profile: {
          ...prev.profile,
          firstName: payload.firstName,
          lastName: payload.lastName,
          fullName,
          username: payload.username,
          email: payload.email,
        },
        cards: prev.cards.map((c) => ({ ...c, holderName: fullName })),
        notifications: [
          {
            id: `n-welcome-${Date.now()}`,
            title: 'Account created',
            message: `Welcome to Valtier Financial Group, ${fullName}! Your accounts are ready.`,
            date: now.locale,
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      navigateTo('dashboard');
      setNotice(`Welcome, ${fullName}! Your Valtier account is active.`);
    },
    [navigateTo, updatePortalState]
  );

  const handleLogout = useCallback(() => {
    updatePortalState((prev) => ({ ...prev, isAuthenticated: false }));
    navigateTo('login');
    setNotice('You have been signed out securely.');
  }, [navigateTo, updatePortalState]);

  useEffect(() => {
    document.title = PAGE_TITLES[page];
  }, [page]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    try {
      localStorage.setItem('valtier_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    const onHashChange = () => {
      setPage(getPageFromLocation());
      setNotice(null);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toggleTheme = useCallback(() => setIsDark((prev) => !prev), []);

  const showPortal = isPortalPage(page);
  const showAuth = isAuthPage(page);

  return (
    <div
      className={`bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100${
        page === 'home' ? '' : ' min-h-screen'
      }`}
    >
      {showPortal ? (
        <BankingPortal
          activePage={page}
          state={portalState}
          onChangeState={updatePortalState}
          isDark={isDark}
          language={language}
          onToggleTheme={toggleTheme}
          onLanguageChange={setLanguage}
          onNavigate={navigateTo}
          onLogout={handleLogout}
          onToast={setNotice}
        />
      ) : showAuth ? (
        page === 'login' ? (
          <LoginPage
            defaultEmail={portalState.profile.email}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onNavigate={navigateTo}
            onLoginSuccess={handleLoginSuccess}
          />
        ) : (
          <SignupPage
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onNavigate={navigateTo}
            onSignupSuccess={handleSignupSuccess}
          />
        )
      ) : (
        <>
          <Navbar
            activePage={page}
            isDark={isDark}
            language={language}
            onToggleTheme={toggleTheme}
            onLanguageChange={setLanguage}
            onNavigate={navigateTo}
            onUnavailableRoute={handleUnavailableRoute}
          />

          {page === 'home' && (
            <HomePage onNavigate={navigateTo} onUnavailableRoute={handleUnavailableRoute} />
          )}
          {page === 'about' && (
            <AboutPage onNavigate={navigateTo} onUnavailableRoute={handleUnavailableRoute} />
          )}
          {page === 'personal' && (
            <PersonalBankingPage
              onNavigate={navigateTo}
              onUnavailableRoute={handleUnavailableRoute}
            />
          )}
          {page === 'alerts' && (
            <BusinessBankingPage
              onNavigate={navigateTo}
              onUnavailableRoute={handleUnavailableRoute}
            />
          )}
          {page === 'loans' && (
            <LoansPage onNavigate={navigateTo} onUnavailableRoute={handleUnavailableRoute} />
          )}
          {page === 'grants' && (
            <GrantsPage onNavigate={navigateTo} onUnavailableRoute={handleUnavailableRoute} />
          )}
          {page === 'contact' && (
            <ContactPage onNavigate={navigateTo} onUnavailableRoute={handleUnavailableRoute} />
          )}

          {page === 'home' && (
            <Footer onNavigate={navigateTo} onUnavailableRoute={handleUnavailableRoute} />
          )}
        </>
      )}

      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {legalModal === 'privacy'
                  ? 'Valtier Financial Group — Privacy Policy'
                  : 'Valtier Financial Group — Terms of Service'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="text-xs font-semibold text-gray-500 hover:text-foreground dark:text-gray-400 dark:hover:text-primary-400"
              >
                Close
              </button>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300 space-y-3 leading-relaxed max-h-[85vh] overflow-y-auto">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    Valtier Financial Group protects member financial data using 256-bit TLS transport encryption, multi-factor session controls, and strict access logging.
                  </p>
                  <p>
                    We never sell member personal or transactional information to third-party marketers. Account data is used strictly to deliver deposit, lending, card, and fraud-prevention services.
                  </p>
                  <p>
                    For privacy inquiries or data export requests, contact our compliance office at info@valtierfingroup.com.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    By accessing Valtier Financial Group digital banking services, you agree to maintain the confidentiality of your login credentials and Transfer Authorization PIN.
                  </p>
                  <p>
                    Deposit accounts are subject to standard settlement windows, daily transfer limits, and identity verification (KYC) compliance requirements.
                  </p>
                  <p>
                    Rates and APY figures displayed are subject to change without prior notice. Member support is available 24/7 for disputes or unauthorized activity reporting.
                  </p>
                </>
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-5 h-10 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm text-gray-800 dark:text-gray-100 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="leading-relaxed">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="shrink-0 text-xs font-medium text-gray-500 hover:text-foreground dark:text-gray-400 dark:hover:text-primary-400"
              aria-label="Dismiss notice"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
