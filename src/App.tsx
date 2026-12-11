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
import { AdminPanel } from './admin/AdminPanel';
import { BankingPortal } from './portal/BankingPortal';
import {
  BankingPortalState,
  MemberRecord,
  PlatformState,
  formatNow,
  loadPlatformState,
  savePlatformState,
} from './types/banking';
import {
  getPageFromLocation,
  isAdminPage,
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
  const [platformState, setPlatformState] = useState<PlatformState>(() => loadPlatformState());

  const activeMember: MemberRecord =
    platformState.members.find((m) => m.id === platformState.activeMemberId) ??
    platformState.members[0];

  const updatePlatformState = useCallback(
    (updater: (prev: PlatformState) => PlatformState) => {
      setPlatformState((prev) => {
        const next = updater(prev);
        savePlatformState(next);
        return next;
      });
    },
    []
  );

  const updatePortalState = useCallback(
    (updater: (prev: BankingPortalState) => BankingPortalState) => {
      updatePlatformState((prev) => {
        const targetId = prev.members.some((m) => m.id === prev.activeMemberId)
          ? prev.activeMemberId
          : prev.members[0].id;
        return {
          ...prev,
          members: prev.members.map((m) => {
            if (m.id !== targetId) return m;
            const nextPortal = updater(m);
            return {
              ...m,
              ...nextPortal,
            };
          }),
        };
      });
    },
    [updatePlatformState]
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
      if (normalized.includes('admin')) {
        navigateTo('admin');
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
      const normalizedEmail = email.trim().toLowerCase();
      updatePlatformState((prev) => {
        const existing = prev.members.find(
          (m) => m.profile.email.toLowerCase() === normalizedEmail
        );
        if (existing) {
          return {
            ...prev,
            activeMemberId: existing.id,
            members: prev.members.map((m) =>
              m.id === existing.id ? { ...m, isAuthenticated: true } : m
            ),
          };
        }
        const targetId = prev.activeMemberId || prev.members[0].id;
        return {
          ...prev,
          members: prev.members.map((m) =>
            m.id === targetId
              ? {
                  ...m,
                  isAuthenticated: true,
                  profile: {
                    ...m.profile,
                    email: email || m.profile.email,
                  },
                }
              : m
          ),
        };
      });
      navigateTo('dashboard');
      setNotice('Signed in to Valtier Digital Banking.');
    },
    [navigateTo, updatePlatformState]
  );

  const handleSignupSuccess = useCallback(
    (payload: SignupPayload) => {
      const now = formatNow();
      const fullName = `${payload.firstName} ${payload.lastName}`.trim();
      const id = `mem-${Date.now()}`;
      const suffix = Math.floor(100000 + Math.random() * 900000).toString();
      const accNum1 = `1000${suffix}`;
      const accNum2 = `1001${suffix}`;
      const todayIso = new Date().toISOString().slice(0, 10);

      const newMember: MemberRecord = {
        id,
        memberStatus: 'Active',
        createdAt: todayIso,
        isAuthenticated: true,
        dailyLimit: 500000,
        primaryAccountId: `${id}-a1`,
        profile: {
          firstName: payload.firstName,
          lastName: payload.lastName,
          fullName,
          username: payload.username,
          email: payload.email,
          phone: '',
          addressLine1: '1 Sample Street',
          addressLine2: '',
          city: 'New York',
          state: 'NY',
          zipCode: '10170',
          country: 'United States',
          dateOfBirth: '1990-01-01',
          clientNumber: `C-${suffix}`,
          transferPin: '1234',
        },
        accounts: [
          {
            id: `${id}-a1`,
            name: 'Savings',
            type: 'Savings',
            accountNumber: accNum1,
            maskedNumber: `**** ${accNum1.slice(-4)}`,
            routingNumber: '251480576',
            iban: `US89 VALT 2514 8057 60${suffix}`,
            swift: 'VALTUS33',
            balance: 0,
            status: 'Active',
            openedAt: todayIso,
          },
          {
            id: `${id}-a2`,
            name: 'Checking',
            type: 'Checking',
            accountNumber: accNum2,
            maskedNumber: `**** ${accNum2.slice(-4)}`,
            routingNumber: '251480576',
            iban: `US89 VALT 2514 8057 61${suffix}`,
            swift: 'VALTUS33',
            balance: 0,
            status: 'Active',
            openedAt: todayIso,
          },
        ],
        transactions: [],
        cards: [],
        notifications: [
          {
            id: `n-welcome-${Date.now()}`,
            title: 'Account created',
            message: `Welcome to Valtier Financial Group, ${fullName}! Your accounts are ready.`,
            date: now.locale,
            read: false,
          },
        ],
        tickets: [],
        kyc: {
          status: 'Pending Review',
          approvedDate: '',
          ssn: '',
          frontFileName: '',
          backFileName: '',
        },
      };

      updatePlatformState((prev) => ({
        members: [newMember, ...prev.members],
        activeMemberId: newMember.id,
      }));
      navigateTo('dashboard');
      setNotice(`Welcome, ${fullName}! Your Valtier account is active.`);
    },
    [navigateTo, updatePlatformState]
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

  const showAdmin = isAdminPage(page);
  const showPortal = isPortalPage(page);
  const showAuth = isAuthPage(page);

  return (
    <div
      className={`bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100${
        page === 'home' ? '' : ' min-h-screen'
      }`}
    >
      {showAdmin ? (
        <AdminPanel
          platform={platformState}
          onChangePlatform={updatePlatformState}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onNavigate={navigateTo}
          onToast={setNotice}
        />
      ) : showPortal ? (
        <BankingPortal
          activePage={page}
          state={activeMember}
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
            defaultEmail={activeMember.profile.email}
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
