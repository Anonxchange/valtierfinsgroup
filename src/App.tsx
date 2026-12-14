import { useCallback, useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AboutPage } from './pages/AboutPage';
import { AdminLoginPage, AdminBootstrapPayload } from './pages/AdminLoginPage';
import { BusinessBankingPage } from './pages/BusinessBankingPage';
import { ContactPage } from './pages/ContactPage';
import { GrantsPage } from './pages/GrantsPage';
import { HomePage } from './pages/HomePage';
import { LoansPage } from './pages/LoansPage';
import { LoginPage } from './pages/LoginPage';
import { PersonalBankingPage } from './pages/PersonalBankingPage';
import { SignupPage, SignupPayload } from './pages/SignupPage';
import { AdminPanel } from './admin/AdminPanel';
import {
  KycDocumentSide,
  MemberRole,
  bootstrapFirstAdminWithSupabase,
  checkHasAdminAccount,
  loadAdminAuditLogs,
  loadPlatformFromSupabase,
  logAdminActionToSupabase,
  removeKycDocumentFromSupabase,
  removeProfileAvatarFromSupabase,
  resetPasswordWithSupabase,
  signInAdminWithSupabase,
  signInWithSupabase,
  signOutFromSupabase,
  signUpWithSupabase,
  subscribeToBankingChanges,
  syncPlatformChangesToSupabase,
  updateMemberPasswordWithSupabase,
  uploadKycDocumentToSupabase,
  uploadProfileAvatarToSupabase,
} from './lib/bankingService';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { BankingPortal } from './portal/BankingPortal';
import {
  AdminAuditLog,
  BankingPortalState,
  MemberRecord,
  PlatformState,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  formatIbanFromAccount,
  formatNow,
  generateUniqueAccountNumber,
  isSafeAvatarUrl,
  loadPlatformState,
  savePlatformState,
} from './types/banking';
import {
  getPageFromLocation,
  isAdminPage,
  isAuthPage,
  isPortalPage,
  PAGE_PATH,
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
  const [language, setLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem('valtier_lang') || 'en';
    } catch {
      return 'en';
    }
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const [platformState, setPlatformState] = useState<PlatformState>(() => loadPlatformState());
  const [supabaseRole, setSupabaseRole] = useState<MemberRole | null>(null);
  const [hasSupabaseSession, setHasSupabaseSession] = useState<boolean>(false);
  const [authInitialized, setAuthInitialized] = useState<boolean>(!isSupabaseConfigured);
  const [hasAdminAccount, setHasAdminAccount] = useState<boolean | null>(
    isSupabaseConfigured ? null : false
  );
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [localAdminAuthenticated, setLocalAdminAuthenticated] = useState<boolean>(false);
  const [localAdminAccount, setLocalAdminAccount] = useState<{
    email: string;
    fullName: string;
    password: string;
  } | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [adminVerified, setAdminVerified] = useState<boolean>(false);
  const adminVerifiedRef = useRef<boolean>(false);
  const refreshSeqRef = useRef<number>(0);
  const activeIdRef = useRef<string>(platformState.activeMemberId);

  useEffect(() => {
    activeIdRef.current = platformState.activeMemberId;
  }, [platformState.activeMemberId]);

  const activeMember: MemberRecord =
    platformState.members.find((m) => m.id === platformState.activeMemberId) ??
    platformState.members[0];

  const refreshFromSupabase = useCallback(async (preserveAdmin = false, resetActiveToOwn = false) => {
    if (!isSupabaseConfigured) return;
    const seq = ++refreshSeqRef.current;
    const loaded = await loadPlatformFromSupabase(
      resetActiveToOwn ? undefined : activeIdRef.current,
      preserveAdmin || adminVerifiedRef.current
    );
    // Ignore stale out-of-order responses
    if (seq !== refreshSeqRef.current) return;
    if (loaded) {
      activeIdRef.current = loaded.platform.activeMemberId;
      const effectiveRole: MemberRole =
        loaded.role === 'admin' || preserveAdmin || adminVerifiedRef.current
          ? 'admin'
          : 'member';
      setHasSupabaseSession(true);
      setSupabaseRole(effectiveRole);
      if (effectiveRole === 'admin') {
        adminVerifiedRef.current = true;
        setAdminVerified(true);
      }
      setPlatformState(loaded.platform);
      savePlatformState(loaded.platform);
      const signedInProfile = loaded.platform.members.find(
        (m) => m.id === loaded.signedInMemberId
      );
      if (effectiveRole === 'admin') {
        if (signedInProfile?.profile.email) {
          setAdminEmail(signedInProfile.profile.email);
        }
        const logs = await loadAdminAuditLogs();
        if (seq === refreshSeqRef.current) {
          setAuditLogs(logs);
        }
      } else {
        setAuditLogs([]);
      }
    }
  }, []);

  // Live Supabase Auth & Realtime subscription when VITE_SUPABASE_URL/KEY are set
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;

    let mounted = true;
    const init = async () => {
      try {
        const adminExists = await checkHasAdminAccount();
        if (mounted) {
          setHasAdminAccount(adminExists);
        }
        const {
          data: { session },
        } = await client.auth.getSession();
        if (!mounted) return;
        if (session?.user) {
          setHasSupabaseSession(true);
          await refreshFromSupabase();
        } else {
          adminVerifiedRef.current = false;
          setAdminVerified(false);
          setHasSupabaseSession(false);
          setSupabaseRole(null);
          setAdminEmail('');
        }
      } finally {
        if (mounted) {
          setAuthInitialized(true);
        }
      }
    };
    void init();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        setHasSupabaseSession(true);
        void refreshFromSupabase();
      } else {
        adminVerifiedRef.current = false;
        setAdminVerified(false);
        setHasSupabaseSession(false);
        setSupabaseRole(null);
        setAdminEmail('');
        setAuditLogs([]);
      }
    });

    const unsubscribeRealtime = subscribeToBankingChanges(() => {
      if (mounted) {
        void refreshFromSupabase();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      unsubscribeRealtime();
    };
  }, [refreshFromSupabase]);

  const updatePlatformState = useCallback(
    (updater: (prev: PlatformState) => PlatformState) => {
      setPlatformState((prev) => {
        const next = updater(prev);
        savePlatformState(next);
        if (isSupabaseConfigured) {
          void syncPlatformChangesToSupabase(prev, next).then((err) => {
            if (err) {
              setNotice(`Database sync error: ${err}`);
              void refreshFromSupabase();
            }
          });
        }
        return next;
      });
    },
    [refreshFromSupabase]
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
    const targetPath = PAGE_PATH[next];
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({ page: next }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isMemberSessionActive = isSupabaseConfigured
    ? hasSupabaseSession
    : Boolean(activeMember?.isAuthenticated);

  const isAdminSessionActive = isSupabaseConfigured
    ? adminVerified || (hasSupabaseSession && supabaseRole === 'admin')
    : localAdminAuthenticated;

  const isRolePending = isSupabaseConfigured && hasSupabaseSession && supabaseRole === null && !adminVerified;

  // Enforce Auth & Admin role guards AND keep active sessions seamless (Home -> Dashboard without re-login)
  useEffect(() => {
    if (isSupabaseConfigured && (!authInitialized || isRolePending)) return;

    if (page === 'admin') {
      if (!isAdminSessionActive) {
        navigateTo('admin-login');
        setNotice(
          'Please sign in with an authorized administrator account to open the Admin Control Center.'
        );
      }
      return;
    }

    if (page === 'admin-login' && isAdminSessionActive) {
      navigateTo('admin');
      return;
    }

    if ((page === 'login' || page === 'signup') && isMemberSessionActive) {
      navigateTo('dashboard');
      return;
    }

    if (isPortalPage(page) && !isMemberSessionActive) {
      navigateTo('login');
      setNotice('Please sign in to access your Valtier Member Dashboard.');
    }
  }, [
    page,
    authInitialized,
    isRolePending,
    isMemberSessionActive,
    isAdminSessionActive,
    navigateTo,
  ]);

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
        navigateTo(isAdminSessionActive ? 'admin' : 'admin-login');
        return;
      }
      if (normalized.includes('login')) {
        navigateTo(isMemberSessionActive ? 'dashboard' : 'login');
        return;
      }
      if (normalized.includes('signup') || normalized.includes('register')) {
        navigateTo(isMemberSessionActive ? 'dashboard' : 'signup');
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
      if (normalized.includes('support') || normalized.includes('help')) {
        navigateTo(isMemberSessionActive ? 'support' : 'contact');
        return;
      }
      if (normalized.includes('contact')) {
        navigateTo('contact');
        return;
      }
      if (normalized.includes('apps') || normalized.includes('dashboard')) {
        navigateTo('dashboard');
        return;
      }
      setNotice(`"${label}" is available inside your Valtier portal.`);
    },
    [isAdminSessionActive, isMemberSessionActive, navigateTo]
  );

  const handleLoginSuccess = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      if (isSupabaseConfigured) {
        const { error } = await signInWithSupabase(email, password);
        if (error) return error;
        await refreshFromSupabase(false, true);
        setHasSupabaseSession(true);
        navigateTo('dashboard');
        setNotice('Signed in to Valtier Digital Banking.');
        return null;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const matched = platformState.members.find(
        (m) => m.profile.email.toLowerCase() === normalizedEmail
      );
      if (matched?.memberStatus === 'Suspended') {
        return 'Your account is currently suspended. Please contact Valtier support.';
      }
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
      return null;
    },
    [navigateTo, platformState.members, refreshFromSupabase, updatePlatformState]
  );

  const handleSignupSuccess = useCallback(
    async (payload: SignupPayload): Promise<string | null> => {
      const fullName = `${payload.firstName} ${payload.lastName}`.trim();

      if (isSupabaseConfigured) {
        const { error, requiresEmailConfirmation } = await signUpWithSupabase(payload);
        if (error) return error;
        if (requiresEmailConfirmation) {
          navigateTo('login');
          setNotice(
            `Account created for ${payload.email}. Please verify your email before logging in.`
          );
          return null;
        }
        await refreshFromSupabase(false, true);
        setHasSupabaseSession(true);
        navigateTo('dashboard');
        setNotice(`Welcome, ${fullName}! Your Valtier account is active.`);
        return null;
      }

      const now = formatNow();
      const id = `mem-${Date.now()}`;
      const suffix = Math.floor(100000 + Math.random() * 900000).toString();
      const accNum1 = generateUniqueAccountNumber('40');
      const accNum2 = generateUniqueAccountNumber('41');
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
          addressLine1: '',
          addressLine2: '',
          city: '',
          state: '',
          zipCode: '',
          country: 'United States',
          dateOfBirth: '',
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
            routingNumber: VALTIER_ROUTING_NUMBER,
            iban: formatIbanFromAccount(accNum1),
            swift: VALTIER_SWIFT,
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
            routingNumber: VALTIER_ROUTING_NUMBER,
            iban: formatIbanFromAccount(accNum2),
            swift: VALTIER_SWIFT,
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
        ...prev,
        members: [newMember, ...prev.members],
        activeMemberId: newMember.id,
      }));
      navigateTo('dashboard');
      setNotice(`Welcome, ${fullName}! Your Valtier account is active.`);
      return null;
    },
    [navigateTo, refreshFromSupabase, updatePlatformState]
  );

  const handleResetPassword = useCallback(async (email: string): Promise<string | null> => {
    if (!isSupabaseConfigured) return null;
    const { error } = await resetPasswordWithSupabase(email);
    return error;
  }, []);

  const handleUpdatePassword = useCallback(
    async (newPassword: string): Promise<string | null> => {
      if (!isSupabaseConfigured) return null;
      const { error } = await updateMemberPasswordWithSupabase(newPassword);
      return error;
    },
    []
  );

  const handleUploadAvatar = useCallback(
    async (file: File): Promise<{ url: string | null; error: string | null }> => {
      const targetMemberId = activeMember.id;
      const prevUrl = activeMember.profile.avatarUrl;
      const res = await uploadProfileAvatarToSupabase(file, targetMemberId, prevUrl);
      if (res.error || !res.url) {
        return res;
      }
      const nextUrl = res.url;
      setPlatformState((prev) => {
        const next: PlatformState = {
          ...prev,
          members: prev.members.map((m) =>
            m.id === targetMemberId
              ? { ...m, profile: { ...m.profile, avatarUrl: nextUrl } }
              : m
          ),
        };
        savePlatformState(next);
        return next;
      });
      setNotice('Profile photo updated.');
      return { url: nextUrl, error: null };
    },
    [activeMember.id, activeMember.profile.avatarUrl]
  );

  const handleRemoveAvatar = useCallback(async (): Promise<string | null> => {
    const targetMemberId = activeMember.id;
    const prevUrl = activeMember.profile.avatarUrl;
    const { error } = await removeProfileAvatarFromSupabase(targetMemberId, prevUrl);
    if (error) return error;
    setPlatformState((prev) => {
      const next: PlatformState = {
        ...prev,
        members: prev.members.map((m) =>
          m.id === targetMemberId
            ? { ...m, profile: { ...m.profile, avatarUrl: '' } }
            : m
        ),
      };
      savePlatformState(next);
      return next;
    });
    setNotice('Profile photo removed.');
    return null;
  }, [activeMember.id, activeMember.profile.avatarUrl]);

  const handleUploadKycDocument = useCallback(
    async (
      side: KycDocumentSide,
      file: File
    ): Promise<{ path: string | null; previewUrl: string | null; error: string | null }> => {
      const targetMemberId = activeMember.id;
      const previousPath =
        side === 'front' ? activeMember.kyc.frontFileName : activeMember.kyc.backFileName;
      const result = await uploadKycDocumentToSupabase(file, targetMemberId, side, previousPath);
      if (result.error || !result.path) {
        return result;
      }
      const nextPath = result.path;
      setPlatformState((prev) => {
        const next: PlatformState = {
          ...prev,
          members: prev.members.map((m) =>
            m.id === targetMemberId
              ? {
                  ...m,
                  kyc: {
                    ...m.kyc,
                    ...(side === 'front'
                      ? { frontFileName: nextPath }
                      : { backFileName: nextPath }),
                  },
                }
              : m
          ),
        };
        savePlatformState(next);
        return next;
      });
      setNotice(`KYC ${side === 'front' ? 'front' : 'back'} document uploaded securely.`);
      return result;
    },
    [activeMember.id, activeMember.kyc.frontFileName, activeMember.kyc.backFileName]
  );

  const handleRemoveKycDocument = useCallback(
    async (side: KycDocumentSide): Promise<string | null> => {
      const targetMemberId = activeMember.id;
      const previousPath =
        side === 'front' ? activeMember.kyc.frontFileName : activeMember.kyc.backFileName;
      const { error } = await removeKycDocumentFromSupabase(targetMemberId, side, previousPath);
      if (error) return error;
      setPlatformState((prev) => {
        const next: PlatformState = {
          ...prev,
          members: prev.members.map((m) =>
            m.id === targetMemberId
              ? {
                  ...m,
                  kyc: {
                    ...m.kyc,
                    ...(side === 'front' ? { frontFileName: '' } : { backFileName: '' }),
                  },
                }
              : m
          ),
        };
        savePlatformState(next);
        return next;
      });
      setNotice(`KYC ${side === 'front' ? 'front' : 'back'} document removed.`);
      return null;
    },
    [activeMember.id, activeMember.kyc.frontFileName, activeMember.kyc.backFileName]
  );

  const handlePublicContactSubmit = useCallback(
    (payload: {
      name: string;
      email: string;
      phone: string;
      category: string;
      priority: 'Normal' | 'Urgent';
      subject: string;
      message: string;
    }): string => {
      const ticketId = `TKT-${Date.now().toString().slice(-5)}`;
      if (isMemberSessionActive) {
        const now = formatNow();
        updatePortalState((prev) => ({
          ...prev,
          tickets: [
            {
              id: ticketId,
              ...payload,
              status: 'Open',
              createdAt: now.short,
            },
            ...prev.tickets,
          ],
          notifications: [
            {
              id: `n-${Date.now()}`,
              title: 'Support Case Created',
              message: `Your inquiry "${payload.subject}" (${ticketId}) has been routed to Valtier Client Concierge.`,
              date: now.locale,
              read: false,
            },
            ...prev.notifications,
          ],
        }));
      }
      return ticketId;
    },
    [isMemberSessionActive, updatePortalState]
  );

  const handleLogAdminAction = useCallback(
    (action: string, targetMemberId: string | null, details: Record<string, unknown> = {}) => {
      const actor = adminEmail || 'admin@valtierfingroup.com';
      const entry: AdminAuditLog = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        adminEmail: actor,
        action,
        targetMemberId,
        details,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
      if (isSupabaseConfigured) {
        void logAdminActionToSupabase(action, targetMemberId, details);
      }
    },
    [adminEmail]
  );

  const handleAdminLogin = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      if (isSupabaseConfigured) {
        const res = await signInAdminWithSupabase(email, password);
        if (res.error) return res.error;
        adminVerifiedRef.current = true;
        setAdminVerified(true);
        setHasSupabaseSession(true);
        setSupabaseRole('admin');
        setAdminEmail(res.adminEmail || email);
        setHasAdminAccount(true);
        await refreshFromSupabase(true);
        navigateTo('admin');
        setNotice('Administrator session verified.');
        return null;
      }

      if (!localAdminAccount) {
        return 'No local administrator has been initialized yet. Create your first admin account below.';
      }
      if (
        localAdminAccount.email.toLowerCase() !== email.trim().toLowerCase() ||
        localAdminAccount.password !== password
      ) {
        return 'Invalid administrator email or password.';
      }
      setLocalAdminAuthenticated(true);
      setAdminEmail(localAdminAccount.email);
      handleLogAdminAction('ADMIN_LOGIN', null, { mode: 'preview' });
      navigateTo('admin');
      setNotice('Signed in to Valtier Admin Control Center.');
      return null;
    },
    [handleLogAdminAction, localAdminAccount, navigateTo, refreshFromSupabase]
  );

  const handleAdminBootstrap = useCallback(
    async (
      payload: AdminBootstrapPayload
    ): Promise<{ error: string | null; requiresEmailConfirmation?: boolean }> => {
      if (isSupabaseConfigured) {
        const res = await bootstrapFirstAdminWithSupabase(payload);
        if (res.error) return { error: res.error };
        setHasAdminAccount(true);
        if (res.requiresEmailConfirmation) {
          return { error: null, requiresEmailConfirmation: true };
        }
        adminVerifiedRef.current = true;
        setAdminVerified(true);
        setHasSupabaseSession(true);
        setSupabaseRole('admin');
        setAdminEmail(payload.email);
        await refreshFromSupabase(true);
        navigateTo('admin');
        setNotice(`Administrator ${payload.fullName} initialized and signed in.`);
        return { error: null };
      }

      setLocalAdminAccount({
        email: payload.email,
        fullName: payload.fullName,
        password: payload.password,
      });
      setHasAdminAccount(true);
      setLocalAdminAuthenticated(true);
      setAdminEmail(payload.email);
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          adminEmail: payload.email,
          action: 'ADMIN_BOOTSTRAP',
          targetMemberId: null,
          details: { fullName: payload.fullName },
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      navigateTo('admin');
      setNotice(`Administrator ${payload.fullName} created and signed in.`);
      return { error: null };
    },
    [navigateTo, refreshFromSupabase]
  );

  const handleAdminLogout = useCallback(() => {
    if (isSupabaseConfigured) {
      void signOutFromSupabase();
      adminVerifiedRef.current = false;
      setAdminVerified(false);
      setHasSupabaseSession(false);
      setSupabaseRole(null);
      setAdminEmail('');
      setAuditLogs([]);
    } else {
      setLocalAdminAuthenticated(false);
    }
    navigateTo('admin-login');
    setNotice('Signed out of the Admin Control Center.');
  }, [navigateTo]);

  const handleLogout = useCallback(() => {
    if (isSupabaseConfigured) {
      void signOutFromSupabase();
      adminVerifiedRef.current = false;
      setAdminVerified(false);
      setHasSupabaseSession(false);
      setSupabaseRole(null);
      setAdminEmail('');
      setAuditLogs([]);
    } else {
      updatePortalState((prev) => ({ ...prev, isAuthenticated: false }));
    }
    navigateTo('login');
    setNotice('You have been signed out securely.');
  }, [navigateTo, updatePortalState]);

  useEffect(() => {
    document.title = PAGE_TITLES[page];
  }, [page]);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('valtier_lang', language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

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
    // Strip legacy #/ hash URLs to clean paths immediately on mount
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      const resolved = getPageFromLocation();
      window.history.replaceState({ page: resolved }, '', PAGE_PATH[resolved]);
    }
    const onPopState = () => {
      setPage(getPageFromLocation());
      setNotice(null);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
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
        page === 'admin-login' || !isAdminSessionActive ? (
          <AdminLoginPage
            isDark={isDark}
            isSupabaseMode={isSupabaseConfigured}
            hasAdminAccount={hasAdminAccount}
            onToggleTheme={toggleTheme}
            onNavigate={navigateTo}
            onAdminLogin={handleAdminLogin}
            onAdminBootstrap={handleAdminBootstrap}
          />
        ) : (
          <AdminPanel
            platform={platformState}
            onChangePlatform={updatePlatformState}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onNavigate={navigateTo}
            onToast={setNotice}
            adminEmail={adminEmail}
            auditLogs={auditLogs}
            onAdminLogout={handleAdminLogout}
            onLogAdminAction={handleLogAdminAction}
          />
        )
      ) : showPortal ? (
        <BankingPortal
          key={activeMember.id}
          activePage={page}
          state={activeMember}
          cryptoAddresses={platformState.cryptoAddresses}
          memberAvatars={platformState.members
            .filter((m) => isSafeAvatarUrl(m.profile.avatarUrl))
            .map((m) => ({
              name: m.profile.fullName,
              firstName: m.profile.firstName,
              email: m.profile.email,
              accountNumbers: m.accounts.map((a) => a.accountNumber).filter(Boolean),
              avatarUrl: m.profile.avatarUrl || '',
            }))}
          onChangeState={updatePortalState}
          isDark={isDark}
          language={language}
          onToggleTheme={toggleTheme}
          onLanguageChange={setLanguage}
          onNavigate={navigateTo}
          onLogout={handleLogout}
          onToast={setNotice}
          onUpdatePassword={handleUpdatePassword}
          onUploadAvatar={handleUploadAvatar}
          onRemoveAvatar={handleRemoveAvatar}
          onUploadKycDocument={handleUploadKycDocument}
          onRemoveKycDocument={handleRemoveKycDocument}
        />
      ) : showAuth ? (
        page === 'login' ? (
          <LoginPage
            defaultEmail={isSupabaseConfigured ? '' : activeMember.profile.email}
            isSupabaseMode={isSupabaseConfigured}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onNavigate={navigateTo}
            onLoginSuccess={handleLoginSuccess}
            onResetPassword={handleResetPassword}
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
            isAuthenticated={isMemberSessionActive}
            isAdmin={isAdminSessionActive}
            memberName={activeMember?.profile.firstName || activeMember?.profile.fullName}
            onToggleTheme={toggleTheme}
            onLanguageChange={setLanguage}
            onNavigate={navigateTo}
            onLogout={handleLogout}
            onUnavailableRoute={handleUnavailableRoute}
          />

          {page === 'home' && (
            <HomePage
              isAuthenticated={isMemberSessionActive}
              onNavigate={navigateTo}
              onUnavailableRoute={handleUnavailableRoute}
            />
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
            <ContactPage
              isAuthenticated={isMemberSessionActive}
              memberProfile={isMemberSessionActive ? activeMember?.profile : undefined}
              onSubmitInquiry={handlePublicContactSubmit}
              onNavigate={navigateTo}
              onUnavailableRoute={handleUnavailableRoute}
            />
          )}

          <Footer
            isAuthenticated={isMemberSessionActive}
            onNavigate={navigateTo}
            onUnavailableRoute={handleUnavailableRoute}
          />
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
                    For privacy inquiries or data export requests, contact our compliance office at support@valtierfinsgroup.com.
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
