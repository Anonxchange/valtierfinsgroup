import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import './member-portal.css';
import {
  BankAccount,
  BankingPortalState,
  BankTransaction,
  CryptoDepositAddress,
  KycInfo,
  MemberProfile,
  VALTIER_BANK_ADDRESS,
  VALTIER_BANK_NAME,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  VirtualCard,
  deriveDeterministicAccountNumber,
  formatAccountNumber,
  formatCurrency,
  formatIbanFromAccount,
  isSafeAvatarUrl,
} from '../types/banking';
import { PageId, PortalPageId } from '../types/routes';
import {
  MobileAccountsSubView,
  MobileDepositPanel,
  MobileHelpCenterSubView,
  MobileKycSubView,
  MobileNotificationsSubView,
  MobileProfileSecuritySubView,
} from './MemberSubViews';
import {
  AdaptiveSheetModal,
  AnimatedBalance,
  InteractiveSpendChart,
  MetallicVirtualCard,
  MiniMetallicCard,
} from './SwissPortalCraft';
import { SwissExpenseAnalytics } from './SwissExpenseAnalytics';
import {
  ConfirmedTransferReceipt,
  LOCKOUT_MS,
  MAX_PIN_ATTEMPTS,
  PinAuthRequest,
  SavedBeneficiary,
  SwissConfirmationSheet,
  SwissPinAuthModal,
  SwissSessionLockOverlay,
  exportAccountStatement,
  exportTransactionsCsv,
  loadSavedBeneficiaries,
  saveSavedBeneficiaries,
} from './SwissSecurityModals';
import {
  IconArrowDown,
  IconArrowDownLeft,
  IconArrowUp,
  IconArrowUpRight,
  IconBell,
  IconCard,
  IconCheck,
  IconChevronRight,
  IconClock,
  IconClose,
  IconCoins,
  IconCopy,
  IconCrypto,
  IconDetails,
  IconDocument,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconHelp,
  IconHome,
  IconLink,
  IconLock,
  IconMoon,
  IconMore,
  IconPlus,
  IconProfile,
  IconSearch,
  IconSend,
  IconSettings,
  IconShield,
  IconSignOut,
  IconSun,
  IconTransfer,
  IconTrend,
  IconVault,
  IconWallet,
  IconWire,
  ValtierMonogram,
} from './ValtierIcons';

export interface MemberAvatarEntry {
  name: string;
  firstName?: string;
  email?: string;
  accountNumbers?: string[];
  avatarUrl: string;
}

export interface MemberMobilePortalProps {
  activePage: PortalPageId;
  state: BankingPortalState;
  cryptoAddresses: CryptoDepositAddress[];
  memberAvatars?: MemberAvatarEntry[];
  preselectedTransferSource?: string;
  isDark: boolean;
  language: string;
  onToggleTheme: () => void;
  onLanguageChange: (lang: string) => void;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  onToast: (message: string) => void;
  onSelectPrimaryAccount: (accountId: string) => void;
  onQuickPayBill: (payload: { accountId: string; biller: string; amount: number }) => string | null;
  onRequestPayment: (payload: { fromName: string; email: string; amount: number; note: string }) => void;
  onAddAccount: (payload: { name: string; type: BankAccount['type']; initialDeposit: number }) => void;
  onApplyCard: (payload: { accountId: string; network: 'VISA' | 'MASTERCARD'; dailyLimit: number; label: string }) => void;
  onToggleFreezeCard: (cardId: string) => void;
  onUpdateKyc: (payload: { kyc: Partial<KycInfo>; profile: Partial<MemberProfile> }) => void;
  onRecordDeposit: (payload: { accountId: string; amount: number; method: string; reference?: string }) => void;
  onExecuteTransfer: (payload: {
    mode: 'internal' | 'local' | 'international' | 'withdrawal';
    sourceAccountId: string;
    targetAccountId?: string;
    recipientName?: string;
    bankName?: string;
    amount: number;
    description: string;
    category: string;
  }) => string | null;
  onCreateWireTransfer: (payload: {
    accountId: string;
    recipientAccount: string;
    recipientEmail: string;
    bankName: string;
    bankAddress: string;
    sortCode: string;
    amount: number;
    description: string;
    category: string;
    authorized: boolean;
  }) => string | null;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onUpdateProfile: (updates: Partial<MemberProfile>) => void;
  onUploadAvatar?: (file: File) => Promise<{ url: string | null; error: string | null }>;
  onRemoveAvatar?: () => Promise<string | null>;
  onUploadKycDocument?: (
    side: 'front' | 'back',
    file: File
  ) => Promise<{ path: string | null; previewUrl: string | null; error: string | null }>;
  onRemoveKycDocument?: (side: 'front' | 'back') => Promise<string | null>;
  onUpdatePassword?: (newPassword: string) => Promise<string | null>;
  onSubmitTicket: (payload: {
    name: string;
    email: string;
    phone: string;
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => string;
  onTransferFromAccount: (accountId: string) => void;
}

function groupTransactions(txs: BankTransaction[]): { label: string; items: BankTransaction[] }[] {
  const todayStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const groups: Map<string, BankTransaction[]> = new Map();
  for (const tx of txs) {
    const raw = (tx.dateShort || tx.date || 'Recent').trim();
    const label = raw === todayStr ? 'Today' : raw === yesterdayStr ? 'Yesterday' : raw;
    const list = groups.get(label) ?? [];
    list.push(tx);
    groups.set(label, list);
  }
  return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
}

function formatCardNumberMasked(num: string | undefined, revealed: boolean): string {
  const digits = String(num || '').replace(/\D/g, '').padEnd(16, '0').slice(0, 16);
  if (revealed) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`;
  }
  return `•••• •••• •••• ${digits.slice(-4)}`;
}

const PAYEE_COLORS = ['#1e3a8a', '#0f5c63', '#334155', '#5b3a8c', '#8a5a2b'];
const SWISS_SPRING = { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.8 };

export function MemberMobilePortal({
  activePage,
  state,
  cryptoAddresses,
  memberAvatars = [],
  preselectedTransferSource,
  isDark,
  language,
  onToggleTheme,
  onLanguageChange,
  onNavigate,
  onLogout,
  onToast,
  onSelectPrimaryAccount,
  onQuickPayBill,
  onRequestPayment,
  onAddAccount,
  onApplyCard,
  onToggleFreezeCard,
  onUpdateKyc,
  onRecordDeposit,
  onExecuteTransfer,
  onCreateWireTransfer,
  onMarkRead,
  onMarkAllRead,
  onUpdateProfile,
  onUploadAvatar,
  onRemoveAvatar,
  onUploadKycDocument,
  onRemoveKycDocument,
  onUpdatePassword,
  onSubmitTicket,
  onTransferFromAccount,
}: MemberMobilePortalProps) {
  /* Header dropdown & search */
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [failedAvatarUrls, setFailedAvatarUrls] = useState<Record<string, boolean>>({});
  const profileDropRef = useRef<HTMLDivElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarLoadFailed(false);
  }, [state.profile.avatarUrl]);

  const hasValidAvatar = !avatarLoadFailed && isSafeAvatarUrl(state.profile.avatarUrl);

  const markAvatarUrlFailed = (url: string) => {
    if (url === state.profile.avatarUrl) {
      setAvatarLoadFailed(true);
    } else {
      setFailedAvatarUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
    }
  };

  /* Resolve recipient member profile picture or fallback to logged-in user's profile picture (including internal accounts) */
  const resolveEntityAvatarUrl = (opts?: {
    label?: string;
    description?: string;
    toAccount?: string;
    isInternal?: boolean;
  }): string | null => {
    const labelLower = (opts?.label || '').trim().toLowerCase();
    const descLower = (opts?.description || '').trim().toLowerCase();
    const toLower = (opts?.toAccount || '').trim().toLowerCase();

    if (!opts?.isInternal && memberAvatars.length > 0) {
      const matchedMember = memberAvatars.find((entry) => {
        if (!isSafeAvatarUrl(entry.avatarUrl) || failedAvatarUrls[entry.avatarUrl]) return false;
        const full = entry.name.trim().toLowerCase();
        const first = (entry.firstName || '').trim().toLowerCase();
        const email = (entry.email || '').trim().toLowerCase();
        if (full && (labelLower === full || descLower.includes(full) || toLower.includes(full))) {
          return true;
        }
        if (email && (labelLower === email || descLower.includes(email) || toLower.includes(email))) {
          return true;
        }
        if (
          first &&
          first.length >= 3 &&
          (labelLower === first || toLower.startsWith(first))
        ) {
          return true;
        }
        if (
          entry.accountNumbers?.some(
            (acct) => acct && (toLower.includes(acct.toLowerCase()) || descLower.includes(acct.toLowerCase()))
          )
        ) {
          return true;
        }
        return false;
      });
      if (matchedMember) return matchedMember.avatarUrl;
    }

    if (hasValidAvatar && state.profile.avatarUrl) {
      return state.profile.avatarUrl;
    }
    return null;
  };

  const renderAvatarContent = (iconSize: number, active?: boolean) =>
    hasValidAvatar ? (
      <img
        src={state.profile.avatarUrl}
        alt={state.profile.fullName}
        className="cbm-avatar-img"
        onError={() => setAvatarLoadFailed(true)}
      />
    ) : (
      <IconProfile size={iconSize} active={active} />
    );

  /* Hero & Dashboard modals/sheets */
  const [hideBalances, setHideBalances] = useState(false);
  const [showAccountsSheet, setShowAccountsSheet] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const promoTrackRef = useRef<HTMLDivElement | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  /* Cards state */
  const [selectedCardId, setSelectedCardId] = useState<string>(state.cards[0]?.id ?? '');
  const [showCardSecret, setShowCardSecret] = useState(false);
  const [showAllCards, setShowAllCards] = useState(false);
  const [showApplyCardModal, setShowApplyCardModal] = useState(false);
  const [showCardDetailsModal, setShowCardDetailsModal] = useState(false);
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [applyCardAccountId, setApplyCardAccountId] = useState(state.accounts[0]?.id ?? '');
  const [applyCardNetwork, setApplyCardNetwork] = useState<'VISA' | 'MASTERCARD'>('VISA');
  const [applyCardLimit, setApplyCardLimit] = useState('25000');
  const [applyCardLabel, setApplyCardLabel] = useState('Virtual Spending Card');

  /* Transactions filter & receipt modal */
  const [txFilter, setTxFilter] = useState<'all' | 'in' | 'out' | 'pending'>(
    activePage === 'pending-transactions' ? 'pending' : 'all'
  );
  const [txCategoryFilter, setTxCategoryFilter] = useState<string | null>(null);
  const [receiptTx, setReceiptTx] = useState<BankTransaction | null>(null);

  /* Transfer Hub mode & deposit tab */
  const [depositInitialTab, setDepositInitialTab] = useState<'bank' | 'crypto'>('bank');
  const [transferSubTab, setTransferSubTab] = useState<'send' | 'deposit' | 'wire' | 'withdraw' | 'bills'>(
    activePage === 'deposit'
      ? 'deposit'
      : activePage === 'wire-transfer'
        ? 'wire'
        : 'send'
  );

  /* Profile nested sub-screen */
  const [profileSubView, setProfileSubView] = useState<'menu' | 'details' | 'preferences'>('menu');

  /* Transfer form state */
  const [sendMode, setSendMode] = useState<'local' | 'internal' | 'international'>('local');
  const [sourceAccountId, setSourceAccountId] = useState(
    preselectedTransferSource || state.primaryAccountId || state.accounts[0]?.id || ''
  );
  const [targetAccountId, setTargetAccountId] = useState(
    state.accounts[1]?.id ?? state.accounts[0]?.id ?? ''
  );
  const [recipientName, setRecipientName] = useState('');
  const [recipientAccount, setRecipientAccount] = useState('');
  const [recipientBank, setRecipientBank] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendNote, setSendNote] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);

  /* Wire form state */
  const [wireBank, setWireBank] = useState('');
  const [wireBankAddress, setWireBankAddress] = useState('');
  const [wireSortCode, setWireSortCode] = useState('');
  const [wireAccount, setWireAccount] = useState('');
  const [wireEmail, setWireEmail] = useState('');
  const [wireAmount, setWireAmount] = useState('');
  const [wireNote, setWireNote] = useState('');
  const [wireError, setWireError] = useState<string | null>(null);

  /* Withdrawal form state */
  const [withdrawDest, setWithdrawDest] = useState('');
  const [withdrawBank, setWithdrawBank] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawNote, setWithdrawNote] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  /* Bills & Request state */
  const [biller, setBiller] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billError, setBillError] = useState<string | null>(null);
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqAmount, setReqAmount] = useState('');
  const [reqNote, setReqNote] = useState('');

  /* Swiss PIN Authorization, Confirmation Receipt, Beneficiaries & Session Lock */
  const [pinRequest, setPinRequest] = useState<PinAuthRequest | null>(null);
  const [pinFailedAttempts, setPinFailedAttempts] = useState(0);
  const [pinLockedUntil, setPinLockedUntil] = useState<number | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<ConfirmedTransferReceipt | null>(null);
  const [sessionLocked, setSessionLocked] = useState(false);
  const [saveSendBeneficiary, setSaveSendBeneficiary] = useState(false);
  const [saveWireBeneficiary, setSaveWireBeneficiary] = useState(false);

  const beneficiaryStorageKey =
    state.profile.clientNumber || state.profile.email || 'member';
  const [beneficiaries, setBeneficiaries] = useState<SavedBeneficiary[]>(() =>
    loadSavedBeneficiaries(beneficiaryStorageKey)
  );

  useEffect(() => {
    setBeneficiaries(loadSavedBeneficiaries(beneficiaryStorageKey));
  }, [beneficiaryStorageKey]);

  const recordPinFailure = () => {
    setPinFailedAttempts((prev) => {
      const base = pinLockedUntil && pinLockedUntil <= Date.now() ? 0 : prev;
      const next = base + 1;
      if (next >= MAX_PIN_ATTEMPTS) {
        setPinLockedUntil(Date.now() + LOCKOUT_MS);
        return 0;
      }
      return next;
    });
  };

  const clearPinFailures = () => {
    setPinFailedAttempts(0);
    setPinLockedUntil(null);
  };

  const saveBeneficiaryItem = (item: Omit<SavedBeneficiary, 'id'>) => {
    setBeneficiaries((prev) => {
      const exists = prev.find(
        (b) =>
          b.kind === item.kind &&
          b.accountNumber.toLowerCase() === item.accountNumber.toLowerCase()
      );
      const next: SavedBeneficiary[] = exists
        ? prev.map((b) => (b.id === exists.id ? { ...b, ...item } : b))
        : [{ ...item, id: `bene-${Date.now()}` }, ...prev].slice(0, 12);
      saveSavedBeneficiaries(beneficiaryStorageKey, next);
      return next;
    });
  };

  const removeBeneficiaryItem = (id: string) => {
    setBeneficiaries((prev) => {
      const next = prev.filter((b) => b.id !== id);
      saveSavedBeneficiaries(beneficiaryStorageKey, next);
      return next;
    });
  };

  /* Auto-lock session after 5 minutes of inactivity */
  useEffect(() => {
    if (sessionLocked) return;
    const INACTIVITY_LOCK_MS = 5 * 60 * 1000;
    let timer = window.setTimeout(() => setSessionLocked(true), INACTIVITY_LOCK_MS);
    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setSessionLocked(true), INACTIVITY_LOCK_MS);
    };
    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
    ];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [sessionLocked]);

  /* Close dropdowns on outside click/tap */
  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (profileDropRef.current && !profileDropRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, []);

  /* Sync route-driven sub-tabs */
  useEffect(() => {
    if (activePage === 'deposit') setTransferSubTab('deposit');
    else if (activePage === 'wire-transfer') setTransferSubTab('wire');
    else if (activePage === 'transfers') setTransferSubTab('send');

    if (activePage === 'pending-transactions') setTxFilter('pending');
    else if (activePage === 'transaction-history' && txFilter === 'pending') setTxFilter('all');

    setProfileMenuOpen(false);
  }, [activePage]);

  useEffect(() => {
    if (preselectedTransferSource) setSourceAccountId(preselectedTransferSource);
  }, [preselectedTransferSource]);

  useEffect(() => {
    if (state.accounts.length > 0 && !state.accounts.some((a) => a.id === sourceAccountId)) {
      setSourceAccountId(state.primaryAccountId || state.accounts[0].id);
    }
    if (state.accounts.length > 0 && !state.accounts.some((a) => a.id === applyCardAccountId)) {
      setApplyCardAccountId(state.accounts[0].id);
    }
  }, [state.accounts, state.primaryAccountId, sourceAccountId, applyCardAccountId]);

  useEffect(() => {
    if (state.cards.length > 0 && !state.cards.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(state.cards[0].id);
    }
  }, [state.cards, selectedCardId]);

  /* Auto-rotate overlaying banner carousel */
  useEffect(() => {
    if (activePage !== 'dashboard' || promoDismissed) return;
    const timer = window.setInterval(() => {
      setPromoIndex((i) => {
        const next = (i + 1) % 3;
        const el = promoTrackRef.current;
        if (el) {
          el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
        }
        return next;
      });
    }, 6000);
    return () => window.clearInterval(timer);
  }, [activePage, promoDismissed]);

  /* Computed live financial metrics from Supabase state */
  const orderedAccounts: BankAccount[] = useMemo(() => {
    if (state.accounts.length === 0) {
      const fallbackNum = deriveDeterministicAccountNumber(
        state.profile.clientNumber || state.profile.email || 'valtier'
      );
      return [
        {
          id: 'default-savings',
          name: 'Main',
          type: 'Savings',
          accountNumber: fallbackNum,
          maskedNumber: `•••• ${fallbackNum.slice(-4)}`,
          routingNumber: VALTIER_ROUTING_NUMBER,
          iban: formatIbanFromAccount(fallbackNum),
          swift: VALTIER_SWIFT,
          balance: 0,
          status: 'Active',
          openedAt: new Date().toISOString().slice(0, 10),
        },
      ];
    }
    return [...state.accounts].sort((a, b) => {
      if (a.id === state.primaryAccountId) return -1;
      if (b.id === state.primaryAccountId) return 1;
      const rank = (name: string) =>
        name === 'Savings' ? 0 : name === 'Business' ? 1 : name === 'Checking' ? 2 : 3;
      return rank(a.name) - rank(b.name);
    });
  }, [state.accounts, state.primaryAccountId, state.profile.clientNumber, state.profile.email]);

  const primaryAccount = orderedAccounts[0];

  const combinedBalance = useMemo(
    () => orderedAccounts.reduce((sum, a) => sum + a.balance, 0),
    [orderedAccounts]
  );

  const linkedBalance = useMemo(
    () =>
      orderedAccounts
        .filter((a) => a.type !== 'Savings')
        .reduce((sum, a) => sum + a.balance, 0),
    [orderedAccounts]
  );

  const cashBalance = useMemo(
    () =>
      orderedAccounts
        .filter((a) => a.type === 'Savings')
        .reduce((sum, a) => sum + a.balance, 0),
    [orderedAccounts]
  );

  const incomeTotal = useMemo(
    () =>
      state.transactions
        .filter((t) => t.amount > 0 && t.status === 'approved')
        .reduce((sum, t) => sum + t.amount, 0),
    [state.transactions]
  );

  const expenseTotal = useMemo(
    () =>
      state.transactions
        .filter((t) => t.amount < 0 && t.status === 'approved')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0),
    [state.transactions]
  );

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const pendingTransactions = useMemo(
    () => state.transactions.filter((t) => t.status === 'pending'),
    [state.transactions]
  );
  const pendingCount = pendingTransactions.length;

  /* Live Swiss 4-step KYC verification progress */
  const kycProgress = useMemo(() => {
    const hasPersonal = Boolean(
      state.profile.fullName?.trim() &&
        state.profile.dateOfBirth?.trim() &&
        state.profile.addressLine1?.trim() &&
        state.profile.country?.trim()
    );
    const hasTaxId = Boolean(state.kyc.ssn?.trim());
    const hasFront = Boolean(state.kyc.frontFileName?.trim());
    const hasBack = Boolean(state.kyc.backFileName?.trim());
    const hasDocs = hasFront && hasBack;
    const isApproved = state.kyc.status === 'Approved';

    if (isApproved) {
      return {
        percent: 100,
        completedSteps: 4,
        segments: [1, 1, 1, 1],
        tone: 'ok' as const,
        statusLabel: 'Verified',
        nextHint: 'Full transfer & card limits active',
      };
    }

    const docFill = hasDocs ? 1 : hasFront || hasBack ? 0.5 : 0;
    const segments = [hasPersonal ? 1 : 0, hasTaxId ? 1 : 0, docFill, 0];
    const completedSteps = (hasPersonal ? 1 : 0) + (hasTaxId ? 1 : 0) + (hasDocs ? 1 : 0);
    const percent = Math.round(((segments[0] + segments[1] + segments[2] + segments[3]) / 4) * 100);

    let nextHint = 'Awaiting compliance review';
    if (!hasPersonal) nextHint = 'Next: Personal & address details';
    else if (!hasTaxId) nextHint = 'Next: Add SSN or Tax ID';
    else if (!hasFront && !hasBack) nextHint = 'Next: Upload front & back ID';
    else if (!hasFront) nextHint = 'Next: Upload front ID document';
    else if (!hasBack) nextHint = 'Next: Upload back ID document';

    const tone: 'warn' | 'pri' =
      completedSteps === 3 && state.kyc.status === 'Pending Review' ? 'warn' : 'pri';

    return {
      percent,
      completedSteps,
      segments,
      tone,
      statusLabel: state.kyc.status,
      nextHint,
    };
  }, [state.profile, state.kyc]);

  const recentPreview = useMemo(() => state.transactions.slice(0, 3), [state.transactions]);

  const filteredTransactions = useMemo(() => {
    let base = state.transactions;
    if (txFilter === 'in') base = base.filter((t) => t.amount >= 0);
    else if (txFilter === 'out') base = base.filter((t) => t.amount < 0);
    else if (txFilter === 'pending') base = base.filter((t) => t.status === 'pending');

    if (txCategoryFilter) {
      const resolveCat = (tx: BankTransaction) => {
        const raw = (tx.category || '').trim();
        if (raw) return raw;
        if (tx.type === 'wire transfer') return 'Wire Transfers';
        if (tx.type === 'withdrawal') return 'Withdrawals';
        if (tx.type === 'payment') return 'Bill Payments';
        return 'Transfers';
      };
      if (txCategoryFilter !== 'Other') {
        base = base.filter((t) => t.amount < 0 && resolveCat(t) === txCategoryFilter);
      } else {
        base = base.filter((t) => t.amount < 0);
      }
    }
    return base;
  }, [state.transactions, txFilter, txCategoryFilter]);

  const filteredGroups = useMemo(
    () => groupTransactions(filteredTransactions),
    [filteredTransactions]
  );

  /* Recent payees extracted from real outgoing transactions (including internal accounts) */
  const recentPayees = useMemo(() => {
    const seen = new Set<string>();
    const list: {
      name: string;
      fullName: string;
      initial: string;
      color: string;
      avatarUrl: string | null;
      isInternal: boolean;
      targetAccountId?: string;
    }[] = [];

    for (const tx of state.transactions ?? []) {
      if (tx.amount < 0) {
        const toAcctText = (tx.toAccount || '').trim();
        const matchedOwnAcc = state.accounts.find(
          (a) =>
            (toAcctText &&
              (toAcctText.toLowerCase().includes(a.maskedNumber.toLowerCase()) ||
                toAcctText.toLowerCase().startsWith(a.name.toLowerCase()))) ||
            (tx.description || '').toLowerCase().includes('internal account transfer')
        );
        const isInternal = Boolean(
          matchedOwnAcc &&
            (toAcctText.toLowerCase().includes(matchedOwnAcc.maskedNumber.toLowerCase()) ||
              (tx.description || '').toLowerCase().includes('internal'))
        );

        const cleaned = isInternal && matchedOwnAcc
          ? matchedOwnAcc.name
          : (tx.description || '')
              .replace(/^(Transfer to|Wire to|Withdrawal to|Bill Payment —|Payment to)\s+/i, '')
              .trim();
        const label = cleaned.split(/[·—(]/)[0].trim();

        if (label && label.length >= 2 && !seen.has(label.toLowerCase())) {
          seen.add(label.toLowerCase());
          list.push({
            name: label.length > 12 ? `${label.slice(0, 11)}…` : label,
            fullName: label,
            initial: label[0].toUpperCase(),
            color: PAYEE_COLORS[list.length % PAYEE_COLORS.length],
            avatarUrl: resolveEntityAvatarUrl({
              label,
              description: tx.description,
              toAccount: tx.toAccount,
              isInternal,
            }),
            isInternal,
            targetAccountId: isInternal ? matchedOwnAcc?.id : undefined,
          });
        }
      }
      if (list.length >= 5) break;
    }
    return list;
  }, [state.transactions, state.accounts, state.profile.avatarUrl, hasValidAvatar, memberAvatars, failedAvatarUrls]);



  /* Live Search results across actions, accounts & transactions */
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const actions: { label: string; sub: string; run: () => void }[] = [
      {
        label: 'Deposit Funds (Bank & Crypto)',
        sub: 'View IBAN, SWIFT & crypto wallets',
        run: () => {
          setDepositInitialTab('bank');
          onNavigate('deposit');
        },
      },
      {
        label: 'Send Money / Transfer',
        sub: 'Local, internal & international',
        run: () => onNavigate('transfers'),
      },
      {
        label: 'Wire Transfer',
        sub: 'Domestic & international SWIFT wire',
        run: () => onNavigate('wire-transfer'),
      },
      {
        label: 'Virtual Cards',
        sub: 'View card numbers, limits & freeze',
        run: () => onNavigate('cards'),
      },
      {
        label: 'My Accounts',
        sub: 'Manage accounts & open new account',
        run: () => onNavigate('accounts'),
      },
      {
        label: 'KYC Verification',
        sub: `Status: ${state.kyc.status}`,
        run: () => onNavigate('kyc'),
      },
      {
        label: 'Help Centre & Support',
        sub: '24/7 concierge & support tickets',
        run: () => onNavigate('support'),
      },
    ].filter(
      (a) => a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)
    );

    const txs = (state.transactions ?? [])
      .filter(
        (t) =>
          (t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.reference || '').toLowerCase().includes(q) ||
          String(Math.abs(t.amount || 0)).includes(q)
      )
      .slice(0, 5);

    return { actions, txs };
  }, [searchQuery, state.transactions, state.kyc?.status, onNavigate]);

  const activeCard: VirtualCard | null =
    state.cards.find((c) => c.id === selectedCardId) ?? state.cards[0] ?? null;

  const selectedSourceAccount =
    state.accounts.find((a) => a.id === sourceAccountId) ?? orderedAccounts[0];

  /* Live formatted bank details for Details modal */
  const liveBankDetails = useMemo(() => {
    const fallbackRaw = deriveDeterministicAccountNumber(
      state.profile.clientNumber || state.profile.email || 'valtier'
    );
    const rawAcct =
      !primaryAccount?.accountNumber ||
      primaryAccount.accountNumber.startsWith('0000') ||
      primaryAccount.accountNumber === '1000000000'
        ? fallbackRaw
        : primaryAccount.accountNumber;
    const iban =
      !primaryAccount?.iban || primaryAccount.iban.toUpperCase().includes('XX00')
        ? formatIbanFromAccount(rawAcct)
        : primaryAccount.iban;
    const swift =
      !primaryAccount?.swift || primaryAccount.swift.toUpperCase().includes('SAMPLE')
        ? VALTIER_SWIFT
        : primaryAccount.swift;
    return [
      { label: 'Account Holder', value: state.profile.fullName },
      { label: 'Account Number', value: formatAccountNumber(rawAcct) },
      { label: 'Routing (ABA)', value: primaryAccount?.routingNumber || VALTIER_ROUTING_NUMBER },
      { label: 'IBAN', value: iban },
      { label: 'SWIFT / BIC', value: swift },
      { label: 'Client Number', value: state.profile.clientNumber || 'C-482910' },
      { label: 'Bank Name', value: VALTIER_BANK_NAME },
      { label: 'Bank Address', value: VALTIER_BANK_ADDRESS },
    ];
  }, [primaryAccount, state.profile]);

  const promos = [
    {
      title: 'Complimentary Wire & Transfers',
      desc: 'Priority domestic and international SWIFT settlement for Valtier members.',
      cta: 'Initiate transfer ›',
      accent: '#2b3ca8',
      image: '/images/valtier/portal-banner-1.jpg',
      alt: 'Priority wire transfers illustration',
      onClick: () => onNavigate('transfers'),
    },
    {
      title: 'Valtier Virtual Cards',
      desc: 'Manage card credentials, configure daily limits, or lock instantly.',
      cta: 'Manage cards ›',
      accent: '#146c43',
      image: '/images/valtier/portal-banner-2.jpg',
      alt: 'Virtual cards illustration',
      onClick: () => onNavigate('cards'),
    },
    {
      title: 'Private Client Referrals',
      desc: 'Introduce qualified members to Valtier Private Banking.',
      cta: 'Copy invite link ›',
      accent: '#9a4a17',
      image: '/images/valtier/portal-banner-3.jpg',
      alt: 'Private client referral illustration',
      onClick: () => {
        const refLink = `${window.location.origin}/signup?ref=${encodeURIComponent(
          state.profile.clientNumber || 'VALTIER'
        )}`;
        navigator.clipboard?.writeText(refLink).catch(() => {});
        onToast('Private client referral link copied');
      },
    },
  ];

  /* Bottom Nav highlight logic */
  const isTransferArea = activePage === 'transfers' || activePage === 'wire-transfer';
  const isDepositPage = activePage === 'deposit';
  const isTxArea =
    activePage === 'transaction-history' || activePage === 'pending-transactions';

  /* Handlers */
  const handleCopyDetail = (label: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedField(label);
    onToast(`${label} copied`);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleDownloadReceipt = (tx: BankTransaction) => {
    const content = [
      'VALTIER FINANCIAL GROUP — TRANSACTION RECEIPT',
      '==============================================',
      `Transaction ID : ${tx.id}`,
      `Reference      : ${tx.reference ?? tx.id}`,
      `Type           : ${tx.type}`,
      `Status         : ${tx.status}`,
      tx.status === 'declined' && tx.declineReason ? `Decline Reason : ${tx.declineReason}` : '',
      `Amount         : ${tx.amount >= 0 ? '+' : '-'}$${Math.abs(tx.amount).toFixed(2)}`,
      `Category       : ${tx.category}`,
      `Date           : ${tx.date}`,
      `Description    : ${tx.description}`,
      tx.fromAccount ? `From Account   : ${tx.fromAccount}` : '',
      tx.toAccount ? `To Account     : ${tx.toAccount}` : '',
      tx.recipientEmail ? `Recipient Email: ${tx.recipientEmail}` : '',
      tx.senderEmail ? `Sender Email   : ${tx.senderEmail}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valtier-receipt-${tx.id.replace('#', '')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Receipt downloaded');
  };

  const UNVERIFIED_KYC_SINGLE_CAP = 2500;
  const expectedTransferPin = state.profile.transferPin || '1234';
  const isDefaultTransferPin = expectedTransferPin === '1234';
  const dailyLimitValue = Number(state.dailyLimit) > 0 ? Number(state.dailyLimit) : 50000;

  const todayOutgoingTotal = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return (state.transactions ?? [])
      .filter(
        (t) =>
          t.amount < 0 &&
          t.status !== 'declined' &&
          (t.date.startsWith(todayKey) ||
            t.dateShort === todayLabel ||
            t.date.includes(todayLabel))
      )
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  }, [state.transactions]);

  const remainingDailyAllowance = Math.max(0, dailyLimitValue - todayOutgoingTotal);
  const dailyLimitPercent = Math.min(
    100,
    Math.round((todayOutgoingTotal / dailyLimitValue) * 100)
  );

  const transferBeneficiaries = useMemo(
    () => beneficiaries.filter((b) => b.kind === 'transfer'),
    [beneficiaries]
  );
  const wireBeneficiaries = useMemo(
    () => beneficiaries.filter((b) => b.kind === 'wire'),
    [beneficiaries]
  );

  const precheckOutgoing = (
    amount: number,
    kind: 'internal' | 'local' | 'international' | 'withdrawal' | 'wire' | 'bill'
  ): string | null => {
    if (!selectedSourceAccount) return 'Select a valid source account.';
    if (selectedSourceAccount.status === 'Frozen') {
      return `${selectedSourceAccount.name} account is currently frozen.`;
    }
    if (selectedSourceAccount.balance < amount) {
      return `Insufficient funds in ${selectedSourceAccount.name} (${formatCurrency(selectedSourceAccount.balance)} available).`;
    }
    if (kind === 'internal') return null;

    if (todayOutgoingTotal + amount > dailyLimitValue) {
      return `Exceeds your daily transfer limit of ${formatCurrency(dailyLimitValue)}. Remaining today: ${formatCurrency(remainingDailyAllowance)}.`;
    }
    const kycApproved = state.kyc.status === 'Approved';
    if (!kycApproved && (kind === 'international' || kind === 'wire')) {
      return 'Complete KYC verification to authorize international transfers and SWIFT wires.';
    }
    if (!kycApproved && amount > UNVERIFIED_KYC_SINGLE_CAP) {
      return `Unverified accounts are limited to ${formatCurrency(UNVERIFIED_KYC_SINGLE_CAP)} per external transaction. Complete KYC verification to unlock full limits.`;
    }
    return null;
  };

  const makeReceiptMeta = (prefix: string) => ({
    reference: `${prefix}-${Date.now().toString().slice(-8)}`,
    timestamp: new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }),
  });

  const handleDownloadConfirmedReceipt = (r: ConfirmedTransferReceipt) => {
    const content = [
      'VALTIER FINANCIAL GROUP — AUTHORIZED TRANSACTION RECEIPT',
      '========================================================',
      `Reference      : ${r.reference}`,
      `Transaction    : ${r.title}`,
      `Status         : ${r.statusLabel}`,
      `Amount         : ${formatCurrency(r.amount)}`,
      `From Account   : ${r.fromAccount}`,
      `Recipient      : ${r.recipient}`,
      `Category       : ${r.category}`,
      ...(r.note ? [`Memo           : ${r.note}`] : []),
      `Timestamp      : ${r.timestamp}`,
      '========================================================',
      `${VALTIER_BANK_NAME} · ${VALTIER_BANK_ADDRESS}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valtier-receipt-${r.reference.replace(/[^a-zA-Z0-9_-]/g, '')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Confirmation receipt downloaded');
  };

  const handleSendSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(sendAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setTransferError('Enter an amount greater than 0.');
      return;
    }
    const sourceLabel = selectedSourceAccount
      ? `${selectedSourceAccount.name} (${selectedSourceAccount.maskedNumber})`
      : 'Primary Account';

    if (sendMode === 'internal') {
      if (!targetAccountId || targetAccountId === sourceAccountId) {
        setTransferError('Choose a different destination account.');
        return;
      }
      const targetAcc = state.accounts.find((a) => a.id === targetAccountId);
      if (targetAcc?.status === 'Frozen') {
        setTransferError(`${targetAcc.name} account is currently frozen.`);
        return;
      }
      const preErr = precheckOutgoing(numeric, 'internal');
      if (preErr) {
        setTransferError(preErr);
        return;
      }
      setTransferError(null);
      const targetLabel = targetAcc
        ? `${targetAcc.name} (${targetAcc.maskedNumber})`
        : 'Destination Account';
      const noteValue = sendNote.trim();
      setPinRequest({
        title: 'Authorize Internal Transfer',
        subtitle: 'Instant movement between your Valtier accounts',
        amount: numeric,
        rows: [
          { label: 'From Account', value: sourceLabel },
          { label: 'To Account', value: targetLabel },
          ...(noteValue ? [{ label: 'Memo', value: noteValue }] : []),
        ],
        confirmLabel: 'Authorize Transfer',
        processingTitle: 'Processing Internal Transfer',
        processingSteps: [
          'Verifying 4-digit authorization PIN',
          'Validating Valtier account balances',
          'Settling internal transfer instantaneously',
        ],
        onAuthorized: () => {
          const err = onExecuteTransfer({
            mode: 'internal',
            sourceAccountId,
            targetAccountId,
            amount: numeric,
            description: noteValue || 'Internal Account Transfer',
            category: 'Transfer',
          });
          if (err) {
            setTransferError(err);
            return;
          }
          setTransferError(null);
          setSendAmount('');
          setSendNote('');
          const meta = makeReceiptMeta('VLT-INT');
          setConfirmedReceipt({
            title: 'Internal Account Transfer',
            statusLabel: 'Completed Instantly',
            amount: numeric,
            reference: meta.reference,
            timestamp: meta.timestamp,
            fromAccount: sourceLabel,
            recipient: targetLabel,
            category: 'Internal Transfer',
            note: noteValue || undefined,
          });
        },
      });
      return;
    }

    if (!recipientName.trim()) {
      setTransferError('Enter the recipient name.');
      return;
    }
    if (recipientAccount.trim().length < 6) {
      setTransferError('Enter a valid recipient account number or IBAN.');
      return;
    }
    const preErr = precheckOutgoing(numeric, sendMode);
    if (preErr) {
      setTransferError(preErr);
      return;
    }
    setTransferError(null);
    const trimmedName = recipientName.trim();
    const trimmedAcct = recipientAccount.trim();
    const trimmedBank =
      recipientBank.trim() ||
      (sendMode === 'international' ? 'International Bank' : 'External Bank');
    const noteValue = sendNote.trim();
    const shouldSaveBene = saveSendBeneficiary;
    const modeSnapshot = sendMode;

    setPinRequest({
      title:
        modeSnapshot === 'international'
          ? 'Authorize International Transfer'
          : 'Authorize Bank Transfer',
      subtitle: 'Verify recipient details and enter your 4-digit PIN',
      amount: numeric,
      rows: [
        { label: 'From Account', value: sourceLabel },
        { label: 'Recipient', value: trimmedName },
        { label: 'Bank', value: trimmedBank },
        { label: 'Account / IBAN', value: trimmedAcct, mono: true },
        ...(noteValue ? [{ label: 'Memo', value: noteValue }] : []),
      ],
      confirmLabel: 'Authorize Transfer',
      processingTitle:
        modeSnapshot === 'international'
          ? 'Processing International Transfer'
          : 'Processing Bank Transfer',
      processingSteps: [
        'Verifying 4-digit authorization PIN',
        'Validating daily limit & KYC clearance',
        modeSnapshot === 'international'
          ? 'Routing cross-border clearing instruction'
          : 'Submitting bank transfer instruction',
      ],
      onAuthorized: () => {
        const err = onExecuteTransfer({
          mode: modeSnapshot,
          sourceAccountId,
          recipientName: trimmedName,
          bankName: trimmedBank,
          amount: numeric,
          description: noteValue || `Transfer to ${trimmedName}`,
          category: 'Transfer',
        });
        if (err) {
          setTransferError(err);
          return;
        }
        if (shouldSaveBene) {
          saveBeneficiaryItem({
            name: trimmedName,
            bankName: trimmedBank,
            accountNumber: trimmedAcct,
            kind: 'transfer',
          });
        }
        setTransferError(null);
        setRecipientName('');
        setRecipientAccount('');
        setRecipientBank('');
        setSendAmount('');
        setSendNote('');
        setSaveSendBeneficiary(false);
        const meta = makeReceiptMeta(modeSnapshot === 'international' ? 'VLT-INTL' : 'VLT-TRF');
        setConfirmedReceipt({
          title:
            modeSnapshot === 'international'
              ? `International Transfer to ${trimmedName}`
              : `Bank Transfer to ${trimmedName}`,
          statusLabel: 'Authorized · Pending Settlement',
          amount: numeric,
          reference: meta.reference,
          timestamp: meta.timestamp,
          fromAccount: sourceLabel,
          recipient: `${trimmedName} (${trimmedBank})`,
          category: modeSnapshot === 'international' ? 'International Transfer' : 'Local Transfer',
          note: noteValue || undefined,
        });
      },
    });
  };

  const handleWireSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(wireAmount);
    if (!wireBank.trim() || !wireAccount.trim()) {
      setWireError('Enter recipient bank name and account/IBAN.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setWireError('Enter a wire amount greater than 0.');
      return;
    }
    const preErr = precheckOutgoing(numeric, 'wire');
    if (preErr) {
      setWireError(preErr);
      return;
    }
    setWireError(null);
    const sourceLabel = selectedSourceAccount
      ? `${selectedSourceAccount.name} (${selectedSourceAccount.maskedNumber})`
      : 'Primary Account';
    const bankSnapshot = wireBank.trim();
    const acctSnapshot = wireAccount.trim();
    const sortSnapshot = wireSortCode.trim() || VALTIER_SWIFT;
    const emailSnapshot = wireEmail.trim();
    const addrSnapshot = wireBankAddress.trim() || 'International Wire';
    const noteSnapshot = wireNote.trim();
    const shouldSaveBene = saveWireBeneficiary;

    setPinRequest({
      title: 'Authorize SWIFT Wire Transfer',
      subtitle: 'Irreversible wire instruction · PIN required',
      amount: numeric,
      rows: [
        { label: 'From Account', value: sourceLabel },
        { label: 'Recipient Bank', value: bankSnapshot },
        { label: 'SWIFT / Routing', value: sortSnapshot, mono: true },
        { label: 'Beneficiary Account', value: acctSnapshot, mono: true },
        ...(noteSnapshot ? [{ label: 'Purpose', value: noteSnapshot }] : []),
      ],
      confirmLabel: 'Authorize Wire',
      processingTitle: 'Transmitting SWIFT Wire',
      processingSteps: [
        'Verifying 4-digit authorization PIN',
        'Validating SWIFT / IBAN & compliance rules',
        'Queuing institutional wire settlement',
      ],
      onAuthorized: () => {
        const err = onCreateWireTransfer({
          accountId: sourceAccountId,
          recipientAccount: acctSnapshot,
          recipientEmail: emailSnapshot,
          bankName: bankSnapshot,
          bankAddress: addrSnapshot,
          sortCode: sortSnapshot,
          amount: numeric,
          description: noteSnapshot || `Wire to ${bankSnapshot}`,
          category: 'Wire Transfer',
          authorized: true,
        });
        if (err) {
          setWireError(err);
          return;
        }
        if (shouldSaveBene) {
          saveBeneficiaryItem({
            name: bankSnapshot,
            bankName: bankSnapshot,
            accountNumber: acctSnapshot,
            sortCode: sortSnapshot,
            email: emailSnapshot || undefined,
            bankAddress: addrSnapshot,
            kind: 'wire',
          });
        }
        setWireError(null);
        setWireBank('');
        setWireBankAddress('');
        setWireSortCode('');
        setWireAccount('');
        setWireEmail('');
        setWireAmount('');
        setWireNote('');
        setSaveWireBeneficiary(false);
        const meta = makeReceiptMeta('VLT-WIRE');
        setConfirmedReceipt({
          title: `SWIFT Wire to ${bankSnapshot}`,
          statusLabel: 'Authorized · Wire Queued',
          amount: numeric,
          reference: meta.reference,
          timestamp: meta.timestamp,
          fromAccount: sourceLabel,
          recipient: `${bankSnapshot} · ${acctSnapshot}`,
          category: 'Wire Transfer',
          note: noteSnapshot || undefined,
        });
      },
    });
  };

  const handleWithdrawSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(withdrawAmount);
    if (!withdrawDest.trim()) {
      setWithdrawError('Enter destination account or wallet.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setWithdrawError('Enter a withdrawal amount greater than 0.');
      return;
    }
    const preErr = precheckOutgoing(numeric, 'withdrawal');
    if (preErr) {
      setWithdrawError(preErr);
      return;
    }
    setWithdrawError(null);
    const sourceLabel = selectedSourceAccount
      ? `${selectedSourceAccount.name} (${selectedSourceAccount.maskedNumber})`
      : 'Primary Account';
    const destSnapshot = withdrawDest.trim();
    const bankSnapshot = withdrawBank.trim() || 'External Payout';
    const noteSnapshot = withdrawNote.trim();

    setPinRequest({
      title: 'Authorize Withdrawal',
      subtitle: 'Verify payout destination and enter your 4-digit PIN',
      amount: numeric,
      rows: [
        { label: 'From Account', value: sourceLabel },
        { label: 'Destination', value: destSnapshot, mono: true },
        { label: 'Bank / Network', value: bankSnapshot },
        ...(noteSnapshot ? [{ label: 'Memo', value: noteSnapshot }] : []),
      ],
      confirmLabel: 'Authorize Withdrawal',
      processingTitle: 'Processing Withdrawal',
      processingSteps: [
        'Verifying 4-digit authorization PIN',
        'Validating liquidity & payout limits',
        'Dispatching external payout instruction',
      ],
      onAuthorized: () => {
        const err = onExecuteTransfer({
          mode: 'withdrawal',
          sourceAccountId,
          recipientName: destSnapshot,
          bankName: bankSnapshot,
          amount: numeric,
          description: noteSnapshot || `Withdrawal to ${destSnapshot}`,
          category: 'Withdrawal',
        });
        if (err) {
          setWithdrawError(err);
          return;
        }
        setWithdrawError(null);
        setWithdrawDest('');
        setWithdrawBank('');
        setWithdrawAmount('');
        setWithdrawNote('');
        const meta = makeReceiptMeta('VLT-WDR');
        setConfirmedReceipt({
          title: `Withdrawal to ${bankSnapshot}`,
          statusLabel: 'Authorized · Pending Payout',
          amount: numeric,
          reference: meta.reference,
          timestamp: meta.timestamp,
          fromAccount: sourceLabel,
          recipient: `${destSnapshot} (${bankSnapshot})`,
          category: 'Withdrawal',
          note: noteSnapshot || undefined,
        });
      },
    });
  };

  const handleBillSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(billAmount);
    if (!biller.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      setBillError('Enter a valid biller name and amount.');
      return;
    }
    const preErr = precheckOutgoing(numeric, 'bill');
    if (preErr) {
      setBillError(preErr);
      return;
    }
    setBillError(null);
    const sourceLabel = selectedSourceAccount
      ? `${selectedSourceAccount.name} (${selectedSourceAccount.maskedNumber})`
      : 'Primary Account';
    const billerSnapshot = biller.trim();

    setPinRequest({
      title: 'Authorize Bill Payment',
      subtitle: 'Enter your 4-digit PIN to settle this bill',
      amount: numeric,
      rows: [
        { label: 'From Account', value: sourceLabel },
        { label: 'Biller', value: billerSnapshot },
        { label: 'Settlement', value: 'Immediate Debit' },
      ],
      confirmLabel: 'Authorize Payment',
      processingTitle: 'Settling Bill Payment',
      processingSteps: [
        'Verifying 4-digit authorization PIN',
        'Confirming account funds & daily allowance',
        'Posting immediate settlement to biller',
      ],
      onAuthorized: () => {
        const err = onQuickPayBill({
          accountId: sourceAccountId,
          biller: billerSnapshot,
          amount: numeric,
        });
        if (err) {
          setBillError(err);
          return;
        }
        setBillError(null);
        setBiller('');
        setBillAmount('');
        const meta = makeReceiptMeta('VLT-BILL');
        setConfirmedReceipt({
          title: `Bill Payment — ${billerSnapshot}`,
          statusLabel: 'Paid & Settled',
          amount: numeric,
          reference: meta.reference,
          timestamp: meta.timestamp,
          fromAccount: sourceLabel,
          recipient: billerSnapshot,
          category: 'Bill Payment',
        });
      },
    });
  };

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(reqAmount);
    if (!reqName.trim() || !reqEmail.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    onRequestPayment({
      fromName: reqName.trim(),
      email: reqEmail.trim(),
      amount: numeric,
      note: reqNote.trim() || 'Payment request',
    });
    setReqName('');
    setReqEmail('');
    setReqAmount('');
    setReqNote('');
  };

  const handleApplyCardSubmit = (e: FormEvent) => {
    e.preventDefault();
    onApplyCard({
      accountId: applyCardAccountId || orderedAccounts[0].id,
      network: applyCardNetwork,
      dailyLimit: Math.max(100, Number(applyCardLimit) || 10000),
      label: applyCardLabel.trim() || `${applyCardNetwork} Virtual Card`,
    });
    setShowApplyCardModal(false);
  };

  const renderTransactionRow = (tx: BankTransaction) => {
    const isCredit = tx.amount >= 0;
    const statusLabel =
      tx.status === 'approved'
        ? 'Completed'
        : tx.status === 'pending'
          ? 'Pending'
          : 'Declined';
    const isInternalTx =
      (tx.description || '').toLowerCase().includes('internal') ||
      state.accounts.some(
        (a) => tx.toAccount && tx.toAccount.includes(a.maskedNumber)
      );
    const txAvatarUrl = resolveEntityAvatarUrl({
      description: tx.description,
      toAccount: tx.toAccount,
      isInternal: isInternalTx,
    });
    return (
      <button
        key={tx.id}
        type="button"
        className="cbm-tx-row"
        onClick={() => setReceiptTx(tx)}
      >
        <div
          className={`cbm-tx-av${txAvatarUrl ? ' has-photo' : ''}`}
          style={{
            background: isCredit ? 'rgba(13, 138, 95, 0.12)' : 'var(--pri-soft)',
            color: isCredit ? 'var(--green)' : 'var(--pri)',
          }}
        >
          {txAvatarUrl ? (
            <img
              src={txAvatarUrl}
              alt={tx.description || 'Account holder'}
              className="cbm-avatar-img"
              onError={() => markAvatarUrlFailed(txAvatarUrl)}
            />
          ) : (
            (tx.description || 'V')[0].toUpperCase()
          )}
          <span
            className="cbm-tx-subbadge"
            style={{
              background:
                tx.status === 'declined'
                  ? 'var(--red)'
                  : isCredit
                    ? 'var(--green)'
                    : 'var(--pri)',
            }}
          >
            {isCredit ? <IconArrowDownLeft size={10} /> : <IconArrowUpRight size={10} />}
          </span>
        </div>
        <div className="tx-mid" style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: 14,
              color: 'var(--ink)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {tx.description}
          </div>
          <div style={{ fontSize: 12, color: 'var(--mute)', marginTop: 2 }}>
            {tx.date} · {tx.category}
          </div>
          <div
            style={{
              fontSize: 11.5,
              marginTop: 1,
              color:
                tx.status === 'declined'
                  ? 'var(--red)'
                  : tx.status === 'pending'
                    ? '#d97706'
                    : 'var(--mute)',
            }}
          >
            · {statusLabel}
            {tx.status === 'declined' && tx.declineReason ? ` — ${tx.declineReason}` : ''}
          </div>
        </div>
        <div
          className="cbm-tnum"
          style={{
            marginLeft: 'auto',
            fontWeight: 700,
            fontSize: 14.5,
            whiteSpace: 'nowrap',
            color: isCredit ? 'var(--green)' : 'var(--ink)',
          }}
        >
          {isCredit ? '+' : '-'}
          {formatCurrency(Math.abs(tx.amount))}
        </div>
      </button>
    );
  };

  /* Top Header Row shared across Dashboard Hero & Sub-Pages */
  const renderHeaderRow = () => (
    <div className="cbm-hdr" ref={profileDropRef}>
      {/* Left: Normal Profile Icon button that opens Profile & Settings dropdown */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.93 }}
        className={`cbm-icon-btn${hasValidAvatar ? ' has-avatar' : ''}`}
        aria-label="Profile and Settings menu"
        aria-expanded={profileMenuOpen}
        onClick={() => setProfileMenuOpen((v) => !v)}
      >
        {renderAvatarContent(20, profileMenuOpen)}
      </motion.button>

      {/* Center: Live Search bar */}
      <div className="cbm-search-wrap" ref={searchWrapRef}>
        <div className="cbm-search">
          <IconSearch size={16} style={{ opacity: 0.85, flex: 'none' }} />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Search"
            aria-label="Search transactions, accounts, or actions"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              style={{ display: 'grid', placeItems: 'center', opacity: 0.8 }}
            >
              <IconClose size={14} />
            </button>
          )}
        </div>

        <AnimatePresence>
          {searchFocused && searchResults && (
            <motion.div
              className="cbm-search-pop"
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={SWISS_SPRING}
            >
              {searchResults.actions.length === 0 && searchResults.txs.length === 0 ? (
                <div style={{ padding: '14px 10px', textAlign: 'center', color: 'var(--mute)', fontSize: 13 }}>
                  No matches for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                <>
                  {searchResults.actions.length > 0 && (
                    <div style={{ marginBottom: 6 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--mute)', padding: '4px 8px' }}>
                        Quick Actions
                      </div>
                      {searchResults.actions.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          className="cbm-profile-drop-item"
                          onClick={() => {
                            setSearchQuery('');
                            setSearchFocused(false);
                            item.run();
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{item.label}</div>
                            <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>{item.sub}</div>
                          </div>
                          <span className="cbm-right">
                            <IconChevronRight size={15} />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.txs.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--mute)', padding: '4px 8px' }}>
                        Transactions
                      </div>
                      {searchResults.txs.map((tx) => (
                        <button
                          key={tx.id}
                          type="button"
                          className="cbm-profile-drop-item"
                          onClick={() => {
                            setSearchFocused(false);
                            setReceiptTx(tx);
                          }}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {tx.description}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--mute)' }}>{tx.date}</div>
                          </div>
                          <span
                            className="cbm-tnum"
                            style={{
                              fontWeight: 700,
                              fontSize: 13,
                              color: tx.amount >= 0 ? 'var(--green)' : 'var(--ink)',
                            }}
                          >
                            {tx.amount >= 0 ? '+' : '-'}
                            {formatCurrency(Math.abs(tx.amount))}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right: 2 Circular Action Buttons (Notifications + Cards) */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.93 }}
        className="cbm-icon-btn"
        aria-label="Notifications"
        onClick={() => onNavigate('notifications')}
      >
        <IconBell size={19} active={activePage === 'notifications'} />
        {unreadNotifications > 0 && <span className="cbm-dot" />}
      </motion.button>

      <motion.button
        type="button"
        whileTap={{ scale: 0.93 }}
        className="cbm-icon-btn"
        aria-label="Virtual Cards"
        onClick={() => onNavigate('cards')}
      >
        <IconCard size={19} active={activePage === 'cards'} />
      </motion.button>

      {/* Profile & Settings Dropdown (opens when top-left Profile Icon is clicked) */}
      <AnimatePresence>
        {profileMenuOpen && (
          <motion.div
            className="cbm-profile-drop"
            role="menu"
            aria-label="Profile Settings"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={SWISS_SPRING}
            style={{ transformOrigin: 'top left' }}
          >
            <div className="cbm-profile-drop-head">
              <div className="cbm-profile-drop-avatar">
                {renderAvatarContent(20, true)}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 14.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {state.profile.fullName}
                </div>
                <div className="cbm-mono" style={{ fontSize: 11, color: 'var(--mute)' }}>
                  {state.profile.clientNumber || state.profile.email} · {state.kyc.status}
                </div>
              </div>
              <button
                type="button"
                className="cbm-back-btn"
                style={{ width: 30, height: 30 }}
                onClick={() => setProfileMenuOpen(false)}
                aria-label="Close profile menu"
              >
                <IconClose size={14} />
              </button>
            </div>

            {/* Swiss 4-Segment KYC Verification Progress Strip */}
            <button
              type="button"
              className="cbm-kyc-prog-strip"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('kyc');
              }}
              aria-label={`KYC Verification ${kycProgress.percent}% complete`}
            >
              <div className="cbm-kyc-prog-top">
                <span className="cbm-kyc-prog-title">KYC Verification</span>
                <span className={`cbm-kyc-prog-pct cbm-tnum is-${kycProgress.tone}`}>
                  {kycProgress.percent}%
                </span>
              </div>
              <div
                className="cbm-kyc-prog-track"
                role="progressbar"
                aria-valuenow={kycProgress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                {kycProgress.segments.map((fill, idx) => (
                  <span key={idx} className="cbm-kyc-prog-seg">
                    <span
                      className={`cbm-kyc-prog-fill is-${kycProgress.tone}`}
                      style={{ transform: `scaleX(${fill})` }}
                    />
                  </span>
                ))}
              </div>
              <div className="cbm-kyc-prog-foot">
                <span>
                  {kycProgress.completedSteps}/4 · {kycProgress.nextHint}
                </span>
                <IconChevronRight size={13} />
              </div>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                setProfileSubView('details');
                onNavigate('profile');
              }}
            >
              <IconProfile size={18} />
              <span>Profile &amp; Security</span>
              <span className="cbm-right">
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('accounts');
              }}
            >
              <IconVault size={18} />
              <span>My Accounts &amp; Bank Details</span>
              <span className="cbm-right">
                {orderedAccounts.length}
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                setDepositInitialTab('bank');
                onNavigate('deposit');
              }}
            >
              <IconWallet size={18} />
              <span>Deposit (Bank &amp; Crypto)</span>
              <span className="cbm-right">
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('kyc');
              }}
            >
              <IconShield size={18} />
              <span>KYC Verification</span>
              <span className="cbm-right">
                <span
                  className={`cbm-badge ${
                    state.kyc.status === 'Approved'
                      ? 'ok'
                      : state.kyc.status === 'Pending Review'
                        ? 'warn'
                        : 'pri'
                  }`}
                >
                  {state.kyc.status}
                </span>
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('pending-transactions');
              }}
            >
              <IconClock size={18} />
              <span>Pending Transactions</span>
              <span className="cbm-right">
                {pendingCount > 0 && <span className="cbm-badge warn">{pendingCount}</span>}
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('notifications');
              }}
            >
              <IconBell size={18} />
              <span>Notifications</span>
              <span className="cbm-right">
                {unreadNotifications > 0 && (
                  <span className="cbm-badge err">{unreadNotifications}</span>
                )}
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('support');
              }}
            >
              <IconHelp size={18} />
              <span>Help Centre &amp; Support</span>
              <span className="cbm-right">
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                setProfileSubView('preferences');
                onNavigate('profile');
              }}
            >
              <IconSettings size={18} />
              <span>Settings &amp; Language</span>
              <span className="cbm-right">
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={onToggleTheme}
            >
              {isDark ? <IconSun size={18} /> : <IconMoon size={18} />}
              <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
              <span className="cbm-right">{isDark ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('home');
              }}
            >
              <IconHome size={18} />
              <span>Website Home</span>
              <span className="cbm-right">
                <IconChevronRight size={15} />
              </span>
            </button>

            <button
              type="button"
              className="cbm-profile-drop-item"
              onClick={() => {
                setProfileMenuOpen(false);
                setSessionLocked(true);
              }}
            >
              <IconLock size={18} />
              <span>Lock Session</span>
              <span className="cbm-right">PIN</span>
            </button>

            <div style={{ borderTop: '1px solid var(--ln)', margin: '6px 0' }} />

            <button
              type="button"
              className="cbm-profile-drop-item"
              style={{ color: 'var(--red)' }}
              onClick={() => {
                setProfileMenuOpen(false);
                onLogout();
              }}
            >
              <IconSignOut size={18} style={{ color: 'var(--red)' }} />
              <span>Sign Out</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const scrollToPromo = (idx: number) => {
    setPromoIndex(idx);
    const el = promoTrackRef.current;
    if (el) {
      el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
    }
  };

  const primaryNavItems = [
    {
      key: 'home',
      label: 'Home',
      active: activePage === 'dashboard',
      icon: (on: boolean) => <IconHome size={20} active={on} />,
      onClick: () => onNavigate('dashboard'),
    },
    {
      key: 'activity',
      label: 'Activity',
      active: isTxArea,
      icon: (on: boolean) => <IconTrend size={20} active={on} />,
      onClick: () => onNavigate('transaction-history'),
    },
    {
      key: 'transfers',
      label: 'Transfers',
      active: isTransferArea,
      icon: (on: boolean) => <IconTransfer size={20} active={on} />,
      onClick: () => onNavigate('transfers'),
    },
    {
      key: 'crypto',
      label: 'Crypto',
      active: isDepositPage,
      icon: (on: boolean) => <IconCrypto size={20} active={on} />,
      onClick: () => {
        setDepositInitialTab('crypto');
        onNavigate('deposit');
      },
    },
    {
      key: 'cards',
      label: 'Cards',
      active: activePage === 'cards',
      icon: (on: boolean) => <IconCard size={20} active={on} />,
      onClick: () => onNavigate('cards'),
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="cbm-root" data-theme={isDark ? 'dark' : 'light'}>
      <div className="cbm-app-frame">
        {/* DESKTOP PRIVATE SWISS WEALTH SIDEBAR (>= 1100px) */}
        <aside className="cbm-sidebar" aria-label="Desktop Navigation">
          <button
            type="button"
            className="cbm-side-brand"
            onClick={() => onNavigate('dashboard')}
          >
            <span className="cbm-side-crest">
              <ValtierMonogram size={20} variant="solid" />
            </span>
            <div>
              <div className="cbm-side-title">Valtier</div>
              <div className="cbm-side-sub">PRIVATE BANKING</div>
            </div>
          </button>

          <div className="cbm-side-section-label">Portfolio</div>
          <nav className="cbm-side-nav">
            {primaryNavItems.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`cbm-side-item ${tab.active ? 'on' : ''}`}
                onClick={tab.onClick}
              >
                {tab.active && (
                  <motion.span
                    layoutId="cbmDesktopNavPill"
                    className="cbm-side-pill"
                    transition={SWISS_SPRING}
                  />
                )}
                <span className="cbm-side-item-inner">
                  {tab.icon(tab.active)}
                  <span>{tab.label}</span>
                </span>
              </button>
            ))}

            <button
              type="button"
              className={`cbm-side-item ${activePage === 'accounts' ? 'on' : ''}`}
              onClick={() => onNavigate('accounts')}
            >
              {activePage === 'accounts' && (
                <motion.span
                  layoutId="cbmDesktopNavPill"
                  className="cbm-side-pill"
                  transition={SWISS_SPRING}
                />
              )}
              <span className="cbm-side-item-inner">
                <IconVault size={20} active={activePage === 'accounts'} />
                <span>My Accounts</span>
                <span className="cbm-side-meta">{orderedAccounts.length}</span>
              </span>
            </button>
          </nav>

          <div className="cbm-side-section-label">Client Desk</div>
          <div className="cbm-side-nav">
            <button
              type="button"
              className={`cbm-side-item ${activePage === 'pending-transactions' ? 'on' : ''}`}
              onClick={() => onNavigate('pending-transactions')}
            >
              <span className="cbm-side-item-inner">
                <IconClock size={19} active={activePage === 'pending-transactions'} />
                <span>Pending</span>
                {pendingCount > 0 && <span className="cbm-badge warn">{pendingCount}</span>}
              </span>
            </button>

            <button
              type="button"
              className={`cbm-side-item ${activePage === 'kyc' ? 'on' : ''}`}
              onClick={() => onNavigate('kyc')}
            >
              <span className="cbm-side-item-inner">
                <IconShield size={19} active={activePage === 'kyc'} />
                <span>KYC Status</span>
                <span
                  className={`cbm-badge ${
                    state.kyc.status === 'Approved'
                      ? 'ok'
                      : state.kyc.status === 'Pending Review'
                        ? 'warn'
                        : 'pri'
                  }`}
                >
                  {state.kyc.status === 'Pending Review' ? 'Review' : state.kyc.status}
                </span>
              </span>
            </button>

            <button
              type="button"
              className={`cbm-side-item ${activePage === 'support' ? 'on' : ''}`}
              onClick={() => onNavigate('support')}
            >
              <span className="cbm-side-item-inner">
                <IconHelp size={19} active={activePage === 'support'} />
                <span>Help Centre</span>
              </span>
            </button>

            <button
              type="button"
              className="cbm-side-item"
              onClick={onToggleTheme}
            >
              <span className="cbm-side-item-inner">
                {isDark ? <IconSun size={19} /> : <IconMoon size={19} />}
                <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
              </span>
            </button>
          </div>

          <div className="cbm-side-foot">
            <button
              type="button"
              className="cbm-side-member"
              onClick={() => {
                setProfileSubView('details');
                onNavigate('profile');
              }}
            >
              <span className="cbm-profile-drop-avatar" style={{ width: 36, height: 36 }}>
                {renderAvatarContent(18, true)}
              </span>
              <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {state.profile.fullName}
                </div>
                <div className="cbm-mono" style={{ fontSize: 11, color: 'var(--mute)' }}>
                  {state.profile.clientNumber || 'Private Client'}
                </div>
              </div>
            </button>
            <button
              type="button"
              className="cbm-side-signout"
              aria-label="Sign Out"
              onClick={onLogout}
              title="Sign Out"
            >
              <IconSignOut size={18} />
            </button>
          </div>
        </aside>

        <div className="cbm-shell">
          {/* TABLET TOP NAVIGATION RAIL (768px – 1099px) */}
          <div className="cbm-tablet-bar">
            <button
              type="button"
              className="cbm-tablet-brand"
              onClick={() => onNavigate('dashboard')}
            >
              <span className="cbm-side-crest" style={{ width: 30, height: 30, borderRadius: 9 }}>
                <ValtierMonogram size={15} variant="solid" />
              </span>
              <span>Valtier</span>
            </button>

            <nav className="cbm-tablet-nav" aria-label="Tablet Navigation">
              {primaryNavItems.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={tab.active ? 'on' : ''}
                  onClick={tab.onClick}
                >
                  {tab.icon(tab.active)}
                  <span>{tab.label}</span>
                </button>
              ))}
              <button
                type="button"
                className={activePage === 'accounts' ? 'on' : ''}
                onClick={() => onNavigate('accounts')}
              >
                <IconVault size={18} active={activePage === 'accounts'} />
                <span>Accounts</span>
              </button>
            </nav>
          </div>

          {/* TOP AREA: Deep Blue Hero on Dashboard, Compact Header on Sub-Pages */}
          {activePage === 'dashboard' ? (
            <div className="cbm-hero">
              {renderHeaderRow()}

              <div className="cbm-hero-grid">
                {/* Centered on Mobile, Left-aligned Executive Block on Tablet/Desktop */}
                <div className="cbm-bal-center">
                  <div className="cbm-bal-label">
                    <ValtierMonogram size={14} variant="etched" style={{ opacity: 0.9 }} />
                    <span>
                      {primaryAccount?.name || 'Main'} · USD
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideBalances((h) => !h)}
                      aria-label={hideBalances ? 'Show balance' : 'Hide balance'}
                      style={{
                        color: 'rgba(255,255,255,0.88)',
                        display: 'grid',
                        placeItems: 'center',
                        padding: 4,
                      }}
                    >
                      {hideBalances ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                    </button>
                  </div>

                  <div className="cbm-bal-amount cbm-tnum">
                    <AnimatedBalance amount={primaryAccount?.balance ?? 0} hidden={hideBalances} />
                  </div>

                  {primaryAccount?.status === 'Frozen' && (
                    <div
                      style={{
                        maxWidth: 320,
                        margin: '0 auto 14px',
                        padding: '6px 12px',
                        borderRadius: 12,
                        background: 'rgba(197, 48, 48, 0.36)',
                        fontSize: 12,
                        color: '#fff',
                      }}
                    >
                      Account Frozen{primaryAccount.freezeReason ? `: ${primaryAccount.freezeReason}` : ''}
                    </div>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    className="cbm-accounts-pill"
                    onClick={() => setShowAccountsSheet(true)}
                  >
                    <span>Accounts</span>
                    <IconChevronRight size={13} style={{ opacity: 0.85 }} />
                  </motion.button>
                </div>

                {/* 4 Circular Quick Action Buttons (Add money | Transfer | Details | More) */}
                <div className="cbm-hero-actions">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    className="cbm-hero-act"
                    onClick={() => {
                      setDepositInitialTab('bank');
                      onNavigate('deposit');
                    }}
                  >
                    <span className="cbm-hero-act-circle">
                      <IconPlus size={22} />
                    </span>
                    <span>Add money</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    className="cbm-hero-act"
                    onClick={() => onNavigate('transfers')}
                  >
                    <span className="cbm-hero-act-circle">
                      <IconTransfer size={20} />
                    </span>
                    <span>Transfer</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    className="cbm-hero-act"
                    onClick={() => setShowDetailsModal(true)}
                  >
                    <span className="cbm-hero-act-circle">
                      <IconDetails size={20} />
                    </span>
                    <span>Details</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    className="cbm-hero-act"
                    onClick={() => setShowMoreSheet(true)}
                  >
                    <span className="cbm-hero-act-circle">
                      <IconMore size={20} />
                    </span>
                    <span>More</span>
                  </motion.button>
                </div>
              </div>
            </div>
          ) : (
            <div className="cbm-topbar-flat">{renderHeaderRow()}</div>
          )}

        {/* MAIN CONTENT */}
        <main>
          {/* SCREEN 0: DASHBOARD */}
          {activePage === 'dashboard' && (
            <section className="cbm-dash-body">
              {/* 1. Upgraded Swiss Glass-Framed Overlaying Banner Carousel */}
              {!promoDismissed && (
                <div className="cbm-banner-overlay-wrap">
                  <div
                    ref={promoTrackRef}
                    className="cbm-pb"
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      if (el.clientWidth > 0) {
                        const idx = Math.round(el.scrollLeft / el.clientWidth);
                        if (idx !== promoIndex && idx >= 0 && idx < promos.length) {
                          setPromoIndex(idx);
                        }
                      }
                    }}
                  >
                    {promos.map((item) => (
                      <motion.button
                        key={item.title}
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        className="cbm-pc"
                        onClick={item.onClick}
                      >
                        <img
                          className="cbm-pg"
                          src={item.image}
                          alt={item.alt}
                          referrerPolicy="no-referrer"
                        />
                        <span className="cbm-pc-scrim" aria-hidden="true" />
                        <span className="cbm-px">
                          <span className="cbm-pc-eyebrow">
                            <ValtierMonogram size={10} variant="solid" />
                            <span>VALTIER PRIVATE</span>
                          </span>
                          <b>{item.title}</b>
                          <small>{item.desc}</small>
                          <em style={{ color: item.accent }}>{item.cta}</em>
                        </span>
                      </motion.button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="cbm-promo-close"
                    aria-label="Dismiss announcement"
                    onClick={() => setPromoDismissed(true)}
                  >
                    <IconClose size={13} />
                  </button>

                  <div className="cbm-promo-dots">
                    {promos.map((p, idx) => (
                      <button
                        key={p.title}
                        type="button"
                        className={promoIndex === idx ? 'on' : ''}
                        aria-label={`Banner ${idx + 1}`}
                        onClick={() => scrollToPromo(idx)}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="cbm-dash-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* 2. Recent Transactions Card */}
                  <div className="cbm-card">
                    <div className="cbm-tx-head">
                      <span>Transaction</span>
                      <span>Amount</span>
                    </div>

                    {recentPreview.length === 0 ? (
                      <div style={{ padding: '20px 8px', textAlign: 'center', color: 'var(--mute)', fontSize: 13 }}>
                        <ValtierMonogram size={24} variant="crest" style={{ margin: '0 auto 8px', opacity: 0.45, color: 'var(--pri)' }} />
                        <div>No transactions yet. Tap Add money or Transfer to begin.</div>
                      </div>
                    ) : (
                      recentPreview.map(renderTransactionRow)
                    )}

                    <button
                      type="button"
                      className="cbm-see-all"
                      onClick={() => onNavigate('transaction-history')}
                    >
                      See all
                    </button>
                  </div>

                  {/* 3. Widgets 2x2 Section */}
                  <div className="cbm-sec-title">Widgets</div>
                  <div className="cbm-widgets">
                    {/* Widget 1: Interactive Spending Chart with Live Tooltips */}
                    <InteractiveSpendChart
                      transactions={state.transactions}
                      totalExpense={expenseTotal}
                      hideBalances={hideBalances}
                      onOpenHistory={() => {
                        setTxFilter('out');
                        onNavigate('transaction-history');
                      }}
                    />

                    {/* Widget 2: Total wealth + 3 overlapping executive discs */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      className="cbm-widget"
                      onClick={() => onNavigate('accounts')}
                    >
                      <div>
                        <div className="cbm-widget-kicker">Total wealth</div>
                        <div className="cbm-widget-val cbm-tnum">
                          {hideBalances ? '••••' : formatCurrency(combinedBalance)}
                        </div>
                        <div className="cbm-widget-delta" style={{ color: 'var(--pri)' }}>
                          +{hideBalances ? '••' : formatCurrency(incomeTotal)} inflow
                        </div>
                      </div>
                      <div className="cbm-wealth-dots" aria-hidden="true">
                        <span style={{ background: '#1e3a8a' }} />
                        <span style={{ background: '#334155' }} />
                        <span style={{ background: '#0f5c63' }} />
                      </div>
                    </motion.button>

                    {/* Widget 3: Mini Metallic Virtual Card */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      className="cbm-widget"
                      style={{ alignItems: 'center', textAlign: 'center' }}
                      onClick={() => onNavigate('cards')}
                    >
                      <div style={{ width: '100%' }}>
                        <MiniMetallicCard
                          last4={(activeCard?.cardNumber || '0000').slice(-4)}
                          network={activeCard?.network || 'VISA'}
                          frozen={activeCard?.status === 'frozen'}
                        />
                        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>
                          Virtual Card
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--mute)', marginTop: 2, textTransform: 'capitalize' }}>
                          {activeCard ? activeCard.status : 'Apply now'}
                        </div>
                      </div>
                      <span
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          background: 'var(--pri-soft)',
                          color: 'var(--pri)',
                          display: 'grid',
                          placeItems: 'center',
                          marginTop: 8,
                        }}
                      >
                        <IconEye size={19} active />
                      </span>
                    </motion.button>

                    {/* Widget 4: Quick Send / Member Card */}
                    {(() => {
                      const topPayee = recentPayees[0];
                      const quickAvatarUrl =
                        topPayee?.avatarUrl ||
                        (hasValidAvatar ? state.profile.avatarUrl || null : null);
                      return (
                        <div className="cbm-widget" style={{ alignItems: 'center', textAlign: 'center' }}>
                          <div>
                            <div className={`cbm-widget-av${quickAvatarUrl ? ' has-photo' : ''}`}>
                              {quickAvatarUrl ? (
                                <img
                                  src={quickAvatarUrl}
                                  alt={topPayee?.fullName || state.profile.fullName}
                                  className="cbm-avatar-img"
                                  onError={() => markAvatarUrlFailed(quickAvatarUrl)}
                                />
                              ) : (
                                <IconProfile size={20} active />
                              )}
                            </div>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: 14,
                                color: 'var(--ink)',
                                maxWidth: 130,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {topPayee?.name || state.profile.firstName || 'Quick Send'}
                            </div>
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 10,
                              marginTop: 10,
                            }}
                          >
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              aria-label="Wire transfer"
                              onClick={() => onNavigate('wire-transfer')}
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: '50%',
                                display: 'grid',
                                placeItems: 'center',
                                color: 'var(--sub)',
                              }}
                            >
                              <IconWire size={17} />
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              aria-label="Send money"
                              onClick={() => {
                                if (topPayee?.isInternal && topPayee.targetAccountId) {
                                  setSendMode('internal');
                                  setTargetAccountId(topPayee.targetAccountId);
                                } else if (topPayee) {
                                  setRecipientName(topPayee.fullName);
                                  setSendMode('local');
                                }
                                setTransferSubTab('send');
                                onNavigate('transfers');
                              }}
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: '50%',
                                background: 'var(--pri-soft)',
                                color: 'var(--pri)',
                                display: 'grid',
                                placeItems: 'center',
                              }}
                            >
                              <IconArrowUp size={20} />
                            </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          aria-label="Deposit money"
                          onClick={() => {
                            setDepositInitialTab('bank');
                            onNavigate('deposit');
                          }}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            display: 'grid',
                            placeItems: 'center',
                            color: 'var(--sub)',
                          }}
                        >
                              <IconArrowDown size={17} />
                            </motion.button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* 4. Pending Payments Card (Matches Upcoming payments in Screenshot 3) */}
                  <div className="cbm-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 8,
                      }}
                    >
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--mute)' }}>
                        Pending payments
                      </span>
                      {pendingCount > 0 && (
                        <button
                          type="button"
                          style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pri)' }}
                          onClick={() => onNavigate('pending-transactions')}
                        >
                          View all ({pendingCount})
                        </button>
                      )}
                    </div>

                    {pendingTransactions.length === 0 ? (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 0',
                          gap: 10,
                        }}
                      >
                        <span style={{ fontSize: 13, color: 'var(--mute)' }}>
                          No pending transfers or deposits right now.
                        </span>
                        <button
                          type="button"
                          className="cbm-copy-btn"
                          onClick={() => {
                            setTransferSubTab('bills');
                            onNavigate('transfers');
                          }}
                        >
                          Pay Bill
                        </button>
                      </div>
                    ) : (
                      pendingTransactions.slice(0, 3).map((tx) => {
                        const pendingAvatarUrl = resolveEntityAvatarUrl({
                          description: tx.description,
                          toAccount: tx.toAccount,
                          isInternal:
                            (tx.description || '').toLowerCase().includes('internal') ||
                            state.accounts.some(
                              (a) => tx.toAccount && tx.toAccount.includes(a.maskedNumber)
                            ),
                        });
                        return (
                        <button
                          key={tx.id}
                          type="button"
                          className="cbm-tx-row"
                          onClick={() => setReceiptTx(tx)}
                        >
                          <div
                            className={`cbm-tx-av${pendingAvatarUrl ? ' has-photo' : ''}`}
                            style={{ background: 'var(--pri)', color: '#fff' }}
                          >
                            {pendingAvatarUrl ? (
                              <img
                                src={pendingAvatarUrl}
                                alt={tx.description || 'Pending transfer'}
                                className="cbm-avatar-img"
                                onError={() => markAvatarUrlFailed(pendingAvatarUrl)}
                              />
                            ) : (
                              (tx.description || 'P')[0].toUpperCase()
                            )}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: 14,
                                color: 'var(--ink)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {tx.description}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                              Pending · {tx.dateShort || tx.date}
                            </div>
                          </div>
                          <div className="cbm-tnum" style={{ fontWeight: 700, fontSize: 14 }}>
                            {formatCurrency(Math.abs(tx.amount))}
                          </div>
                        </button>
                        );
                      })
                    )}
                  </div>

                  {/* 5. Total Wealth Breakdown Card (Matches Screenshots 3 & 4) */}
                  <div className="cbm-card">
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--mute)' }}>
                      Total Wealth
                    </div>
                    <div
                      className="cbm-tnum"
                      style={{
                        fontSize: 24,
                        fontWeight: 700,
                        letterSpacing: -0.5,
                        margin: '4px 0 12px',
                      }}
                    >
                      {hideBalances ? '$ ••••••' : formatCurrency(combinedBalance)}
                    </div>

                    <button
                      type="button"
                      className="cbm-wealth-row"
                      onClick={() => onNavigate('accounts')}
                    >
                      <span className="cbm-wealth-ico" style={{ background: '#0f5c63' }}>
                        <IconLink size={18} active />
                      </span>
                      <span style={{ fontWeight: 600, fontSize: 14.5 }}>Linked Accounts</span>
                      <span
                        className="cbm-tnum"
                        style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--sub)' }}
                      >
                        {hideBalances ? '••••' : formatCurrency(linkedBalance)}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="cbm-wealth-row"
                      onClick={() => onNavigate('accounts')}
                    >
                      <span className="cbm-wealth-ico" style={{ background: '#1e3a8a' }}>
                        <IconCoins size={18} active />
                      </span>
                      <span style={{ fontWeight: 600, fontSize: 14.5 }}>Cash Reserves</span>
                      <span
                        className="cbm-tnum"
                        style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--sub)' }}
                      >
                        {hideBalances ? '••••' : formatCurrency(cashBalance)}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="cbm-wealth-row"
                      onClick={() => onNavigate('wire-transfer')}
                    >
                      <span className="cbm-wealth-ico" style={{ background: '#334155' }}>
                        <IconWire size={18} active />
                      </span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14.5 }}>Wire Transfers</div>
                        <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                          Domestic &amp; international SWIFT settlement
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="cbm-wealth-row"
                      onClick={() => {
                        setDepositInitialTab('crypto');
                        onNavigate('deposit');
                      }}
                    >
                      <span
                        className="cbm-wealth-ico"
                        style={{ background: '#4c1d95' }}
                      >
                        <IconCrypto size={19} active />
                      </span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14.5 }}>Digital Assets</div>
                        <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                          Fund via verified institutional crypto wallets
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* 6. Recent Payees Card */}
                  <div className="cbm-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--mute)' }}>
                        Recent payees
                      </span>
                      <button
                        type="button"
                        style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--pri)' }}
                        onClick={() => onNavigate('transfers')}
                      >
                        Send new
                      </button>
                    </div>

                    <div className="cbm-payees">
                      {recentPayees.length === 0 ? (
                        <button
                          type="button"
                          className="cbm-payee-btn"
                          onClick={() => onNavigate('transfers')}
                        >
                          <span
                            className="cbm-payee-av"
                            style={{ background: 'var(--pri-soft)', color: 'var(--pri)' }}
                          >
                            <IconPlus size={22} />
                          </span>
                          <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}>
                            Add payee
                          </span>
                        </button>
                      ) : (
                        recentPayees.map((p) => (
                          <button
                            key={p.fullName}
                            type="button"
                            className="cbm-payee-btn"
                            onClick={() => {
                              if (p.isInternal && p.targetAccountId) {
                                setSendMode('internal');
                                setTargetAccountId(p.targetAccountId);
                              } else {
                                setRecipientName(p.fullName);
                                setSendMode('local');
                              }
                              setTransferSubTab('send');
                              onNavigate('transfers');
                            }}
                          >
                            <span
                              className={`cbm-payee-av${p.avatarUrl ? ' has-photo' : ''}`}
                              style={{ background: p.avatarUrl ? 'var(--pan)' : p.color }}
                            >
                              {p.avatarUrl ? (
                                <img
                                  src={p.avatarUrl}
                                  alt={p.fullName}
                                  className="cbm-avatar-img"
                                  onError={() => markAvatarUrlFailed(p.avatarUrl!)}
                                />
                              ) : (
                                p.initial
                              )}
                              <span className="cbm-payee-v">
                                <ValtierMonogram size={10} variant="solid" />
                              </span>
                            </span>
                            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}>
                              {p.name}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* SCREEN 1: TRANSFER & DEPOSIT HUB */}
          {(isTransferArea || isDepositPage) && (
            <section className="scr">
              <h1>
                {transferSubTab === 'deposit'
                  ? 'Deposit Funds'
                  : transferSubTab === 'wire'
                    ? 'Wire Transfer'
                    : transferSubTab === 'withdraw'
                      ? 'Withdraw'
                      : transferSubTab === 'bills'
                        ? 'Bills & Requests'
                        : 'Transfers'}
              </h1>

              <div className="flt">
                <button
                  type="button"
                  className={transferSubTab === 'send' ? 'on' : ''}
                  onClick={() => {
                    setTransferSubTab('send');
                    if (activePage !== 'transfers') onNavigate('transfers');
                  }}
                >
                  Send
                </button>
                <button
                  type="button"
                  className={transferSubTab === 'deposit' ? 'on' : ''}
                  onClick={() => {
                    setTransferSubTab('deposit');
                    if (activePage !== 'deposit') onNavigate('deposit');
                  }}
                >
                  Deposit
                </button>
                <button
                  type="button"
                  className={transferSubTab === 'wire' ? 'on' : ''}
                  onClick={() => {
                    setTransferSubTab('wire');
                    if (activePage !== 'wire-transfer') onNavigate('wire-transfer');
                  }}
                >
                  Wire
                </button>
                <button
                  type="button"
                  className={transferSubTab === 'withdraw' ? 'on' : ''}
                  onClick={() => setTransferSubTab('withdraw')}
                >
                  Withdraw
                </button>
                <button
                  type="button"
                  className={transferSubTab === 'bills' ? 'on' : ''}
                  onClick={() => setTransferSubTab('bills')}
                >
                  Bills
                </button>
              </div>

              {transferSubTab !== 'deposit' && (
                <div className="cbm-limit-strip" aria-label="Daily transfer allowance">
                  <div className="cbm-limit-top">
                    <span>Daily Outgoing Allowance</span>
                    <strong className="cbm-tnum">
                      {formatCurrency(remainingDailyAllowance)} remaining{' '}
                      <em>of {formatCurrency(dailyLimitValue)}</em>
                    </strong>
                  </div>
                  <div className="cbm-limit-bar">
                    <div
                      className="cbm-limit-fill"
                      style={{ width: `${dailyLimitPercent}%` }}
                    />
                  </div>
                  {state.kyc.status !== 'Approved' && (
                    <div className="cbm-limit-kyc-note">
                      <span>
                        Unverified cap: {formatCurrency(UNVERIFIED_KYC_SINGLE_CAP)}/tx ·
                        International &amp; SWIFT wires require KYC
                      </span>
                      <button
                        type="button"
                        className="cbm-exp-clear-btn"
                        onClick={() => onNavigate('kyc')}
                      >
                        Verify KYC
                      </button>
                    </div>
                  )}
                </div>
              )}

              {transferSubTab === 'deposit' && (
                <MobileDepositPanel
                  profile={state.profile}
                  accounts={orderedAccounts}
                  primaryAccountId={state.primaryAccountId}
                  cryptoAddresses={cryptoAddresses}
                  initialTab={depositInitialTab}
                  onRecordDeposit={onRecordDeposit}
                  onToast={onToast}
                />
              )}

              {transferSubTab === 'send' && (
                <form className="fm" onSubmit={handleSendSubmit}>
                  <label>Transfer Type</label>
                  <select
                    value={sendMode}
                    onChange={(e) => {
                      setSendMode(e.target.value as 'local' | 'internal' | 'international');
                      setTransferError(null);
                    }}
                  >
                    <option value="local">Local Bank Transfer</option>
                    <option value="internal">Between My Accounts (Instant)</option>
                    <option value="international">International Transfer</option>
                  </select>

                  <label>From account</label>
                  <select
                    value={sourceAccountId}
                    onChange={(e) => setSourceAccountId(e.target.value)}
                  >
                    {orderedAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.maskedNumber}) — {formatCurrency(acc.balance)}
                        {acc.status === 'Frozen' ? ' [Frozen]' : ''}
                      </option>
                    ))}
                  </select>

                  <div className="est">
                    Available <b>{formatCurrency(selectedSourceAccount?.balance ?? 0)}</b>
                  </div>

                  {sendMode === 'internal' ? (
                    <>
                      <label>To account</label>
                      <select
                        value={targetAccountId}
                        onChange={(e) => setTargetAccountId(e.target.value)}
                      >
                        {orderedAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({acc.maskedNumber}) — {formatCurrency(acc.balance)}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      {transferBeneficiaries.length > 0 && (
                        <div className="cbm-bene-wrap">
                          <div className="cbm-bene-title">Saved Beneficiaries</div>
                          <div className="cbm-bene-strip">
                            {transferBeneficiaries.map((b) => (
                              <div key={b.id} className="cbm-bene-item">
                                <button
                                  type="button"
                                  className="cbm-bene-fill"
                                  onClick={() => {
                                    setRecipientName(b.name);
                                    setRecipientBank(b.bankName);
                                    setRecipientAccount(b.accountNumber);
                                    setTransferError(null);
                                  }}
                                >
                                  <b>{b.name}</b>
                                  <span>{b.bankName} · ••••{b.accountNumber.slice(-4)}</span>
                                </button>
                                <button
                                  type="button"
                                  className="cbm-bene-del"
                                  aria-label={`Remove ${b.name}`}
                                  onClick={() => removeBeneficiaryItem(b.id)}
                                >
                                  <IconClose size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <label>Recipient name</label>
                      <input
                        type="text"
                        placeholder="Full name"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                      />
                      <label>Recipient bank</label>
                      <input
                        type="text"
                        placeholder="Bank name"
                        value={recipientBank}
                        onChange={(e) => setRecipientBank(e.target.value)}
                      />
                      <label>Account number / IBAN</label>
                      <input
                        type="text"
                        placeholder="Account number or IBAN"
                        value={recipientAccount}
                        onChange={(e) => setRecipientAccount(e.target.value)}
                      />
                    </>
                  )}

                  <label>Amount (USD)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    placeholder="0.00"
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                  />

                  <label>Note (optional)</label>
                  <input
                    type="text"
                    placeholder="What is this for?"
                    value={sendNote}
                    onChange={(e) => setSendNote(e.target.value)}
                  />

                  {sendMode !== 'internal' && (
                    <label className="cbm-check-row">
                      <input
                        type="checkbox"
                        checked={saveSendBeneficiary}
                        onChange={(e) => setSaveSendBeneficiary(e.target.checked)}
                      />
                      <span>Save beneficiary for future transfers</span>
                    </label>
                  )}

                  {transferError && (
                    <div className="est r" style={{ color: 'var(--red)' }}>
                      {transferError}
                    </div>
                  )}

                  <button type="submit" className="btn">
                    <IconLock size={15} /> Review &amp; Authorize with PIN
                  </button>
                </form>
              )}

              {transferSubTab === 'wire' && (
                <form className="fm" onSubmit={handleWireSubmit}>
                  <label>From account</label>
                  <select
                    value={sourceAccountId}
                    onChange={(e) => setSourceAccountId(e.target.value)}
                  >
                    {orderedAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.maskedNumber}) — {formatCurrency(acc.balance)}
                      </option>
                    ))}
                  </select>
                  <div className="est">
                    Available <b>{formatCurrency(selectedSourceAccount?.balance ?? 0)}</b>
                  </div>
                  {wireBeneficiaries.length > 0 && (
                    <div className="cbm-bene-wrap">
                      <div className="cbm-bene-title">Saved Wire Beneficiaries</div>
                      <div className="cbm-bene-strip">
                        {wireBeneficiaries.map((b) => (
                          <div key={b.id} className="cbm-bene-item">
                            <button
                              type="button"
                              className="cbm-bene-fill"
                              onClick={() => {
                                setWireBank(b.bankName);
                                setWireAccount(b.accountNumber);
                                if (b.sortCode) setWireSortCode(b.sortCode);
                                if (b.email) setWireEmail(b.email);
                                if (b.bankAddress) setWireBankAddress(b.bankAddress);
                                setWireError(null);
                              }}
                            >
                              <b>{b.bankName}</b>
                              <span>{b.sortCode || 'SWIFT'} · ••••{b.accountNumber.slice(-4)}</span>
                            </button>
                            <button
                              type="button"
                              className="cbm-bene-del"
                              aria-label={`Remove ${b.bankName}`}
                              onClick={() => removeBeneficiaryItem(b.id)}
                            >
                              <IconClose size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <label>Recipient Bank Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. JPMorgan Chase"
                    value={wireBank}
                    onChange={(e) => setWireBank(e.target.value)}
                  />
                  <label>SWIFT / Routing / Sort Code</label>
                  <input
                    type="text"
                    required
                    placeholder="SWIFT / BIC or ABA routing"
                    value={wireSortCode}
                    onChange={(e) => setWireSortCode(e.target.value)}
                  />
                  <label>Recipient Account / IBAN</label>
                  <input
                    type="text"
                    required
                    placeholder="Beneficiary account number"
                    value={wireAccount}
                    onChange={(e) => setWireAccount(e.target.value)}
                  />
                  <label>Beneficiary Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="beneficiary@example.com"
                    value={wireEmail}
                    onChange={(e) => setWireEmail(e.target.value)}
                  />
                  <label>Bank Address (Optional)</label>
                  <input
                    type="text"
                    placeholder="Bank branch city & country"
                    value={wireBankAddress}
                    onChange={(e) => setWireBankAddress(e.target.value)}
                  />
                  <label>Wire Amount (USD)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={wireAmount}
                    onChange={(e) => setWireAmount(e.target.value)}
                  />
                  <label>Reference / Purpose</label>
                  <input
                    type="text"
                    placeholder="Invoice or wire memo"
                    value={wireNote}
                    onChange={(e) => setWireNote(e.target.value)}
                  />
                  <label className="cbm-check-row">
                    <input
                      type="checkbox"
                      checked={saveWireBeneficiary}
                      onChange={(e) => setSaveWireBeneficiary(e.target.checked)}
                    />
                    <span>Save wire beneficiary for future transfers</span>
                  </label>
                  {wireError && (
                    <div className="est r" style={{ color: 'var(--red)' }}>
                      {wireError}
                    </div>
                  )}
                  <button type="submit" className="btn">
                    <IconLock size={15} /> Review &amp; Authorize Wire
                  </button>
                </form>
              )}

              {transferSubTab === 'withdraw' && (
                <form className="fm" onSubmit={handleWithdrawSubmit}>
                  <label>From account</label>
                  <select
                    value={sourceAccountId}
                    onChange={(e) => setSourceAccountId(e.target.value)}
                  >
                    {orderedAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.maskedNumber}) — {formatCurrency(acc.balance)}
                      </option>
                    ))}
                  </select>
                  <div className="est">
                    Available <b>{formatCurrency(selectedSourceAccount?.balance ?? 0)}</b>
                  </div>
                  <label>Destination Account / Wallet</label>
                  <input
                    type="text"
                    required
                    placeholder="Bank account or wallet address"
                    value={withdrawDest}
                    onChange={(e) => setWithdrawDest(e.target.value)}
                  />
                  <label>Destination Bank / Network</label>
                  <input
                    type="text"
                    placeholder="e.g. Bank of America / USDT TRC20"
                    value={withdrawBank}
                    onChange={(e) => setWithdrawBank(e.target.value)}
                  />
                  <label>Amount (USD)</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                  />
                  <label>Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="Payout memo"
                    value={withdrawNote}
                    onChange={(e) => setWithdrawNote(e.target.value)}
                  />
                  {withdrawError && (
                    <div className="est r" style={{ color: 'var(--red)' }}>
                      {withdrawError}
                    </div>
                  )}
                  <button type="submit" className="btn">
                    <IconLock size={15} /> Review &amp; Authorize Withdrawal
                  </button>
                </form>
              )}

              {transferSubTab === 'bills' && (
                <>
                  <form className="fm" onSubmit={handleBillSubmit}>
                    <div className="rh">
                      <span>Pay a Bill</span>
                    </div>
                    <label>From account</label>
                    <select
                      value={sourceAccountId}
                      onChange={(e) => setSourceAccountId(e.target.value)}
                    >
                      {orderedAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.maskedNumber}) — {formatCurrency(acc.balance)}
                        </option>
                      ))}
                    </select>
                    <label>Biller Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Metro Power Utility"
                      value={biller}
                      onChange={(e) => setBiller(e.target.value)}
                    />
                    <label>Amount (USD)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={billAmount}
                      onChange={(e) => setBillAmount(e.target.value)}
                    />
                    {billError && (
                      <div className="est r" style={{ color: 'var(--red)' }}>
                        {billError}
                      </div>
                    )}
                    <button type="submit" className="btn">
                      <IconLock size={15} /> Review &amp; Pay Bill
                    </button>
                  </form>

                  <form className="fm" onSubmit={handleRequestSubmit}>
                    <div className="rh">
                      <span>Request Payment</span>
                    </div>
                    <label>Payer Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                    />
                    <label>Payer Email</label>
                    <input
                      type="email"
                      required
                      placeholder="payer@example.com"
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                    />
                    <label>Amount (USD)</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={reqAmount}
                      onChange={(e) => setReqAmount(e.target.value)}
                    />
                    <label>Note</label>
                    <input
                      type="text"
                      placeholder="Invoice or reason"
                      value={reqNote}
                      onChange={(e) => setReqNote(e.target.value)}
                    />
                    <button type="submit" className="btn">
                      Send Request
                    </button>
                  </form>
                </>
              )}
            </section>
          )}

          {/* SCREEN 2: VIRTUAL CARDS */}
          {activePage === 'cards' && (
            <section className="scr">
              <h1>Virtual Card</h1>
              <div className="cw">
                <div className="rh">
                  <span>My Card</span>
                  <button type="button" onClick={() => setShowApplyCardModal(true)}>
                    + Add card
                  </button>
                </div>

                {activeCard ? (
                  <div className="cbm-cards-split">
                    <div className="cbm-cards-left">
                      <MetallicVirtualCard
                        card={activeCard}
                        holderFallback={state.profile.fullName}
                        revealed={showCardSecret}
                      />

                      {activeCard.status === 'declined' && activeCard.declineReason && (
                        <div
                          style={{
                            marginTop: 12,
                            padding: 10,
                            borderRadius: 12,
                            background: 'rgba(197,48,48,.12)',
                            color: 'var(--red)',
                            fontSize: 12,
                          }}
                        >
                          <strong>Declined:</strong> {activeCard.declineReason}
                        </div>
                      )}

                      <div className="act" style={{ marginTop: 16 }}>
                        <button type="button" onClick={() => setShowCardDetailsModal(true)}>
                          <span>
                            <IconDetails size={20} active />
                          </span>
                          Card details
                        </button>

                        <button type="button" onClick={() => setShowStatementModal(true)}>
                          <span>
                            <IconDocument size={20} active />
                          </span>
                          Statements
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (activeCard.status !== 'approved' && activeCard.status !== 'frozen') {
                              onToast(`Cannot change lock while card is ${activeCard.status}`);
                              return;
                            }
                            onToggleFreezeCard(activeCard.id);
                            onToast(activeCard.status === 'frozen' ? 'Card unblocked' : 'Card blocked');
                          }}
                        >
                          <span>
                            <IconShield size={20} active />
                          </span>
                          <em style={{ fontStyle: 'normal' }}>
                            {activeCard.status === 'frozen' ? 'Unblock Card' : 'Block Card'}
                          </em>
                        </button>
                      </div>
                    </div>

                    <div className="cbm-cards-right">
                      <div className="ci" style={{ marginTop: 0 }}>
                        <span>Card Information</span>
                        <button
                          type="button"
                          aria-label="Show or hide card details"
                          onClick={() => {
                            if (activeCard.status !== 'approved') {
                              onToast(`Card is currently ${activeCard.status}`);
                              return;
                            }
                            if (showCardSecret) {
                              setShowCardSecret(false);
                              return;
                            }
                            setPinRequest({
                              title: 'Reveal Card Credentials',
                              subtitle: 'Enter your 4-digit PIN to view card number & CVV',
                              rows: [
                                {
                                  label: 'Card',
                                  value: activeCard.label || `${activeCard.network} Card`,
                                },
                                {
                                  label: 'Ending In',
                                  value: `•••• ${(activeCard.cardNumber || '0000').slice(-4)}`,
                                  mono: true,
                                },
                              ],
                              confirmLabel: 'Reveal Credentials',
                              processingTitle: 'Unlocking Card Vault',
                              processingSteps: [
                                'Verifying 4-digit authorization PIN',
                                'Decrypting virtual card credentials',
                              ],
                              onAuthorized: () => setShowCardSecret(true),
                            });
                          }}
                        >
                          {showCardSecret && activeCard.status === 'approved' ? (
                            <IconEyeOff size={20} />
                          ) : (
                            <IconEye size={20} />
                          )}
                        </button>
                      </div>

                      <div className="info">
                        <div>
                          Card Name
                          <b>{activeCard.holderName}</b>
                        </div>
                        <div>
                          Card number
                          <b className="cbm-mono">
                            {formatCardNumberMasked(
                              activeCard.cardNumber,
                              showCardSecret && activeCard.status === 'approved'
                            )}
                          </b>
                        </div>
                        <div>
                          CVV
                          <b className="cbm-mono">{showCardSecret && activeCard.status === 'approved' ? activeCard.cvv : '***'}</b>
                        </div>
                        <div>
                          Exp date
                          <b className="cbm-mono">{activeCard.expiry}</b>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="all"
                        onClick={() => setShowAllCards((v) => !v)}
                      >
                        {showAllCards ? 'Hide All Cards' : `View All Cards (${state.cards.length})`}
                      </button>

                      {showAllCards && (
                        <div style={{ marginTop: 14, borderTop: '1px solid var(--ln)', paddingTop: 10 }}>
                          {state.cards.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              className="tx"
                              onClick={() => {
                                setSelectedCardId(c.id);
                                setShowCardSecret(false);
                              }}
                            >
                              <div className="lg" style={{ color: 'var(--pri)' }}>
                                <IconCard size={18} active={c.id === activeCard.id} />
                              </div>
                              <div className="tx-mid">
                                <b>
                                  {c.label || `${c.network} Card`} · •••• {(c.cardNumber || '0000').slice(-4)}
                                </b>
                                <small>
                                  {c.network} · Limit {formatCurrency(c.dailyLimit)}
                                </small>
                                {c.status === 'declined' && c.declineReason && (
                                  <small style={{ color: 'var(--red)' }}>Reason: {c.declineReason}</small>
                                )}
                              </div>
                              <span
                                className={`cbm-badge ${
                                  c.status === 'approved'
                                    ? 'ok'
                                    : c.status === 'pending'
                                      ? 'warn'
                                      : 'err'
                                }`}
                              >
                                {c.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px 10px' }}>
                    <p style={{ color: 'var(--mute)', marginBottom: 14 }}>
                      You do not have a virtual card yet.
                    </p>
                    <button type="button" className="btn" onClick={() => setShowApplyCardModal(true)}>
                      Apply for Virtual Card
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SCREEN 3: TRANSACTIONS / ACTIVITY + FULL SWISS EXPENSE ANALYTICS */}
          {isTxArea && (
            <section className="scr">
              <div className="cbm-tx-head-row">
                <h1>Transactions</h1>
                <div className="cbm-tx-export-group">
                  <button
                    type="button"
                    className="cbm-tx-export-btn"
                    onClick={() => {
                      exportTransactionsCsv(filteredTransactions, state.profile);
                      onToast('Transactions CSV downloaded');
                    }}
                  >
                    <IconDownload size={14} /> CSV
                  </button>
                  <button
                    type="button"
                    className="cbm-tx-export-btn"
                    onClick={() => {
                      exportAccountStatement(
                        filteredTransactions,
                        state.profile,
                        orderedAccounts
                      );
                      onToast('Account statement downloaded');
                    }}
                  >
                    <IconDocument size={14} /> Statement
                  </button>
                </div>
              </div>

              <SwissExpenseAnalytics
                transactions={state.transactions}
                hideBalances={hideBalances}
                selectedCategory={txCategoryFilter}
                onSelectCategory={(cat) => {
                  setTxCategoryFilter(cat);
                  if (cat && txFilter === 'in') {
                    setTxFilter('out');
                  }
                }}
                onStartTransfer={() => {
                  setTransferSubTab('send');
                  onNavigate('transfers');
                }}
              />

              <div className="flt" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className={txFilter === 'all' ? 'on' : ''}
                  onClick={() => {
                    setTxFilter('all');
                    setTxCategoryFilter(null);
                    if (activePage !== 'transaction-history') onNavigate('transaction-history');
                  }}
                >
                  All
                </button>
                <button
                  type="button"
                  className={txFilter === 'in' ? 'on' : ''}
                  onClick={() => {
                    setTxFilter('in');
                    setTxCategoryFilter(null);
                  }}
                >
                  Money in
                </button>
                <button
                  type="button"
                  className={txFilter === 'out' ? 'on' : ''}
                  onClick={() => setTxFilter('out')}
                >
                  Money out
                </button>
                <button
                  type="button"
                  className={txFilter === 'pending' ? 'on' : ''}
                  onClick={() => {
                    setTxFilter('pending');
                    setTxCategoryFilter(null);
                  }}
                >
                  Pending{pendingCount > 0 ? ` (${pendingCount})` : ''}
                </button>
              </div>

              {txCategoryFilter && (
                <div className="cbm-exp-active-filter">
                  <span>
                    Showing expenses in <b>{txCategoryFilter}</b> ({filteredTransactions.length})
                  </span>
                  <button
                    type="button"
                    className="cbm-exp-clear-btn"
                    onClick={() => setTxCategoryFilter(null)}
                  >
                    Show all
                  </button>
                </div>
              )}

              <div className="tl" style={{ marginTop: 12 }}>
                {filteredGroups.length === 0 ? (
                  <div style={{ padding: '28px 10px', textAlign: 'center', color: 'var(--mute)' }}>
                    No transactions match this filter.
                  </div>
                ) : (
                  filteredGroups.map((group) => (
                    <div key={group.label}>
                      <div className="dh">{group.label}</div>
                      {group.items.map(renderTransactionRow)}
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* SCREEN 4: PROFILE PAGE & ALL LINKED SUB-VIEWS */}
          {activePage === 'profile' && profileSubView === 'menu' && (
            <section className="scr">
              <h1>Profile Settings</h1>
              <div className="cbm-profile-hero-card">
                <div className="cbm-profile-drop-avatar" style={{ width: 54, height: 54 }}>
                  {renderAvatarContent(24, true)}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 16,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {state.profile.fullName}
                  </div>
                  <div className="cbm-mono" style={{ fontSize: 12, color: 'var(--mute)', marginTop: 2 }}>
                    {state.profile.clientNumber || state.profile.email}
                  </div>
                </div>
                <button
                  type="button"
                  className="cbm-avatar-btn"
                  onClick={() => setProfileSubView('details')}
                >
                  {hasValidAvatar ? 'Change Photo' : 'Add Photo'}
                </button>
              </div>
              <div className="tl" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="li"
                  onClick={() => setProfileSubView('details')}
                >
                  <IconProfile size={20} />
                  <span>Profile &amp; Security</span>
                  <i><IconChevronRight size={15} /></i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('accounts')}
                >
                  <IconVault size={20} />
                  <span>My Accounts &amp; Bank Details</span>
                  <i>
                    <span className="cbm-badge pri">{orderedAccounts.length}</span>
                    <IconChevronRight size={15} />
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => {
                    setDepositInitialTab('bank');
                    onNavigate('deposit');
                  }}
                >
                  <IconWallet size={20} />
                  <span>Deposit Funds (Bank &amp; Crypto)</span>
                  <i><IconChevronRight size={15} /></i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('kyc')}
                >
                  <IconShield size={20} />
                  <span>KYC Verification</span>
                  <i>
                    <span
                      className={`cbm-badge ${
                        state.kyc.status === 'Approved'
                          ? 'ok'
                          : state.kyc.status === 'Pending Review'
                            ? 'warn'
                            : 'pri'
                      }`}
                    >
                      {state.kyc.status}
                    </span>
                    <IconChevronRight size={15} />
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('pending-transactions')}
                >
                  <IconClock size={20} />
                  <span>Pending Transactions</span>
                  <i>
                    {pendingCount > 0 && <span className="cbm-badge warn">{pendingCount}</span>}
                    <IconChevronRight size={15} />
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('notifications')}
                >
                  <IconBell size={20} />
                  <span>Notifications</span>
                  <i>
                    {unreadNotifications > 0 && (
                      <span className="cbm-badge err">{unreadNotifications}</span>
                    )}
                    <IconChevronRight size={15} />
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('support')}
                >
                  <IconHelp size={20} />
                  <span>Help Centre</span>
                  <i><IconChevronRight size={15} /></i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => setProfileSubView('preferences')}
                >
                  <IconSettings size={20} />
                  <span>Settings &amp; Language</span>
                  <i><IconChevronRight size={15} /></i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={onLogout}
                  style={{ color: 'var(--red)' }}
                >
                  <IconSignOut size={20} style={{ color: 'var(--red)' }} />
                  <span>Sign Out</span>
                  <i><IconChevronRight size={15} /></i>
                </button>
              </div>
            </section>
          )}

          {activePage === 'profile' && profileSubView !== 'menu' && (
            <MobileProfileSecuritySubView
              profile={state.profile}
              language={language}
              isDark={isDark}
              mode={profileSubView}
              onBack={() => setProfileSubView('menu')}
              onUpdateProfile={onUpdateProfile}
              onUploadAvatar={onUploadAvatar}
              onRemoveAvatar={onRemoveAvatar}
              onUpdatePassword={onUpdatePassword}
              onLanguageChange={onLanguageChange}
              onToggleTheme={onToggleTheme}
              onNavigate={onNavigate}
              onToast={onToast}
            />
          )}

          {activePage === 'accounts' && (
            <MobileAccountsSubView
              accounts={orderedAccounts}
              onBack={() => onNavigate('dashboard')}
              onTransferFrom={(accountId) => {
                onTransferFromAccount(accountId);
                onNavigate('transfers');
              }}
              onAddAccount={onAddAccount}
              onToast={onToast}
            />
          )}

          {activePage === 'kyc' && (
            <MobileKycSubView
              kyc={state.kyc}
              profile={state.profile}
              onBack={() => onNavigate('dashboard')}
              onUpdateKyc={onUpdateKyc}
              onUploadKycDocument={onUploadKycDocument}
              onRemoveKycDocument={onRemoveKycDocument}
              onToast={onToast}
            />
          )}

          {activePage === 'notifications' && (
            <MobileNotificationsSubView
              notifications={state.notifications}
              onBack={() => onNavigate('dashboard')}
              onMarkRead={onMarkRead}
              onMarkAllRead={onMarkAllRead}
            />
          )}

          {activePage === 'support' && (
            <MobileHelpCenterSubView
              profile={state.profile}
              tickets={state.tickets}
              onBack={() => onNavigate('dashboard')}
              onNavigate={onNavigate}
              onSubmitTicket={onSubmitTicket}
            />
          )}
        </main>

          {/* MOBILE-ONLY FIXED FROSTED 5-TAB CURVED BOTTOM BAR (< 768px) */}
          <nav className="cbm-nav" aria-label="Member Portal Navigation">
            <div className="cbm-nav-inner">
              {primaryNavItems.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={tab.active ? 'on' : ''}
                  onClick={tab.onClick}
                >
                  {tab.active && (
                    <motion.span
                      layoutId="cbmNavPill"
                      className="cbm-nav-pill"
                      transition={SWISS_SPRING}
                    />
                  )}
                  <span className="cbm-nav-content">
                    {tab.icon(tab.active)}
                    <span>{tab.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      </div>

      {/* ACCOUNT SWITCHER — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={showAccountsSheet}
        onClose={() => setShowAccountsSheet(false)}
        ariaLabel="My Accounts"
      >
        <div className="cbm-modal-head">
          <div>
            <h3>My Accounts</h3>
            <div style={{ fontSize: 12, color: 'var(--mute)' }}>
              Select primary display account
            </div>
          </div>
          <button
            type="button"
            className="cbm-back-btn"
            onClick={() => setShowAccountsSheet(false)}
            aria-label="Close"
          >
            <IconClose size={16} />
          </button>
        </div>

        {orderedAccounts.map((acc) => {
          const isSelected = acc.id === primaryAccount?.id;
          return (
            <button
              key={acc.id}
              type="button"
              className="cbm-tx-row"
              onClick={() => {
                onSelectPrimaryAccount(acc.id);
                setShowAccountsSheet(false);
                onToast(`Switched to ${acc.name} account`);
              }}
            >
              <div
                className="cbm-tx-av"
                style={{
                  background: isSelected ? 'var(--pri)' : 'var(--pri-soft)',
                  color: isSelected ? '#fff' : 'var(--pri)',
                }}
              >
                <IconVault size={18} active={isSelected} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {acc.name} · {acc.type}
                </div>
                <div className="cbm-mono" style={{ fontSize: 11.5, color: 'var(--mute)' }}>
                  {acc.maskedNumber} · {acc.status}
                </div>
              </div>
              <div className="cbm-tnum" style={{ fontWeight: 700, fontSize: 14.5 }}>
                {formatCurrency(acc.balance)}
              </div>
            </button>
          );
        })}

        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setShowAccountsSheet(false);
              onNavigate('accounts');
            }}
          >
            Manage or Open New Account
          </button>
        </div>
      </AdaptiveSheetModal>

      {/* ACCOUNT DETAILS — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        ariaLabel="Account Details"
      >
        <div className="cbm-modal-head">
          <div>
            <h3>Account Details</h3>
            <div style={{ fontSize: 12, color: 'var(--mute)' }}>
              {primaryAccount?.name} · {VALTIER_BANK_NAME}
            </div>
          </div>
          <button
            type="button"
            className="cbm-back-btn"
            onClick={() => setShowDetailsModal(false)}
            aria-label="Close"
          >
            <IconClose size={16} />
          </button>
        </div>

        {liveBankDetails.map((row) => (
          <div key={row.label} className="cbm-row-kv">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>{row.label}</div>
              <div className="cbm-mono" style={{ fontWeight: 600, wordBreak: 'break-word' }}>{row.value}</div>
            </div>
            <button
              type="button"
              className="cbm-copy-btn"
              onClick={() => handleCopyDetail(row.label, row.value)}
            >
              {copiedField === row.label ? <IconCheck size={12} /> : <IconCopy size={12} />}
              {copiedField === row.label ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </AdaptiveSheetModal>

      {/* MORE SERVICES — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={showMoreSheet}
        onClose={() => setShowMoreSheet(false)}
        ariaLabel="More Services"
      >
        <div className="cbm-modal-head">
          <h3>More Services</h3>
          <button
            type="button"
            className="cbm-back-btn"
            onClick={() => setShowMoreSheet(false)}
            aria-label="Close"
          >
            <IconClose size={16} />
          </button>
        </div>

        {[
          {
            icon: <IconWire size={18} />,
            label: 'Wire Transfer',
            sub: 'Send domestic & SWIFT wires',
            run: () => onNavigate('wire-transfer'),
          },
          {
            icon: <IconArrowUpRight size={18} />,
            label: 'Withdraw Funds',
            sub: 'Payout to external bank or wallet',
            run: () => {
              setTransferSubTab('withdraw');
              onNavigate('transfers');
            },
          },
          {
            icon: <IconDocument size={18} />,
            label: 'Pay Bills & Requests',
            sub: 'Settle utility bills or request money',
            run: () => {
              setTransferSubTab('bills');
              onNavigate('transfers');
            },
          },
          {
            icon: <IconCard size={18} />,
            label: 'Virtual Cards',
            sub: 'View card numbers, limits & block',
            run: () => onNavigate('cards'),
          },
          {
            icon: <IconShield size={18} />,
            label: 'KYC Verification',
            sub: `Status: ${state.kyc.status}`,
            run: () => onNavigate('kyc'),
          },
          {
            icon: <IconDownload size={18} />,
            label: 'Account Statements',
            sub: 'View & print combined summary',
            run: () => setShowStatementModal(true),
          },
          {
            icon: <IconHelp size={18} />,
            label: 'Help Centre',
            sub: 'FAQs & 24/7 support tickets',
            run: () => onNavigate('support'),
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            className="cbm-profile-drop-item"
            onClick={() => {
              setShowMoreSheet(false);
              item.run();
            }}
          >
            {item.icon}
            <div>
              <div style={{ fontWeight: 600 }}>{item.label}</div>
              <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>{item.sub}</div>
            </div>
            <span className="cbm-right">
              <IconChevronRight size={15} />
            </span>
          </button>
        ))}
      </AdaptiveSheetModal>

      {/* TRANSACTION RECEIPT — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={Boolean(receiptTx)}
        onClose={() => setReceiptTx(null)}
        ariaLabel="Transaction Receipt"
      >
        {receiptTx && (
          <>
            <div className="cbm-modal-head">
              <div>
                <h3>Transaction Receipt</h3>
                <div className="cbm-mono" style={{ fontSize: 11.5, color: 'var(--mute)' }}>
                  {receiptTx.reference || receiptTx.id}
                </div>
              </div>
              <button type="button" className="cbm-back-btn" onClick={() => setReceiptTx(null)} aria-label="Close">
                <IconClose size={16} />
              </button>
            </div>

            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Transaction ID</span>
              <span className="cbm-mono" style={{ fontWeight: 600 }}>{receiptTx.id}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Type</span>
              <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{receiptTx.type}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Amount</span>
              <span
                className={`cbm-tnum ${receiptTx.amount >= 0 ? 'g' : 'r'}`}
                style={{ fontWeight: 700 }}
              >
                {receiptTx.amount >= 0 ? '+' : '-'}
                {formatCurrency(Math.abs(receiptTx.amount))}
              </span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Status</span>
              <span
                className={`cbm-badge ${
                  receiptTx.status === 'approved'
                    ? 'ok'
                    : receiptTx.status === 'pending'
                      ? 'warn'
                      : 'err'
                }`}
              >
                {receiptTx.status}
              </span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Category</span>
              <span style={{ fontWeight: 600 }}>{receiptTx.category}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Date</span>
              <span style={{ fontWeight: 600 }}>{receiptTx.date}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Description</span>
              <span style={{ fontWeight: 600, textAlign: 'right' }}>{receiptTx.description}</span>
            </div>

            {receiptTx.status === 'declined' && receiptTx.declineReason && (
              <div
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: 12,
                  background: 'rgba(197,48,48,.12)',
                  color: 'var(--red)',
                  fontSize: 12,
                }}
              >
                <strong>Decline Reason:</strong> {receiptTx.declineReason}
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn"
                onClick={() => handleDownloadReceipt(receiptTx)}
              >
                <IconDownload size={16} /> Download Receipt
              </button>
            </div>
          </>
        )}
      </AdaptiveSheetModal>

      {/* APPLY FOR VIRTUAL CARD — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={showApplyCardModal}
        onClose={() => setShowApplyCardModal(false)}
        ariaLabel="Apply for Virtual Card"
      >
        <div className="cbm-modal-head">
          <h3>Apply for Virtual Card</h3>
          <button
            type="button"
            className="cbm-back-btn"
            onClick={() => setShowApplyCardModal(false)}
            aria-label="Close"
          >
            <IconClose size={16} />
          </button>
        </div>
        <form
          onSubmit={handleApplyCardSubmit}
          className="fm"
          style={{ margin: 0, border: 0, padding: 0, boxShadow: 'none' }}
        >
          <label>Linked Account</label>
          <select
            value={applyCardAccountId}
            onChange={(e) => setApplyCardAccountId(e.target.value)}
          >
            {orderedAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.maskedNumber}) — {formatCurrency(a.balance)}
              </option>
            ))}
          </select>
          <label>Card Network</label>
          <select
            value={applyCardNetwork}
            onChange={(e) => setApplyCardNetwork(e.target.value as 'VISA' | 'MASTERCARD')}
          >
            <option value="VISA">VISA Virtual</option>
            <option value="MASTERCARD">Mastercard Virtual</option>
          </select>
          <label>Card Label</label>
          <input
            type="text"
            required
            value={applyCardLabel}
            onChange={(e) => setApplyCardLabel(e.target.value)}
          />
          <label>Daily Spending Limit (USD)</label>
          <input
            type="number"
            min="100"
            step="100"
            required
            value={applyCardLimit}
            onChange={(e) => setApplyCardLimit(e.target.value)}
          />
          <button type="submit" className="btn">
            Submit Card Application
          </button>
        </form>
      </AdaptiveSheetModal>

      {/* CARD FULL DETAILS — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={Boolean(showCardDetailsModal && activeCard)}
        onClose={() => setShowCardDetailsModal(false)}
        ariaLabel="Card Details"
      >
        {activeCard && (
          <>
            <div className="cbm-modal-head">
              <h3>Card Details</h3>
              <button
                type="button"
                className="cbm-back-btn"
                onClick={() => setShowCardDetailsModal(false)}
                aria-label="Close"
              >
                <IconClose size={16} />
              </button>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Label</span>
              <span style={{ fontWeight: 600 }}>{activeCard.label || 'Virtual Card'}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Network</span>
              <span style={{ fontWeight: 600 }}>{activeCard.network}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Status</span>
              <span
                className={`cbm-badge ${
                  activeCard.status === 'approved'
                    ? 'ok'
                    : activeCard.status === 'pending'
                      ? 'warn'
                      : 'err'
                }`}
              >
                {activeCard.status}
              </span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Daily Limit</span>
              <span className="cbm-tnum" style={{ fontWeight: 600 }}>{formatCurrency(activeCard.dailyLimit)}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Linked Account</span>
              <span className="cbm-mono" style={{ fontWeight: 600 }}>•••• {(activeCard.accountNumber || '0000').slice(-4)}</span>
            </div>
            {activeCard.status === 'approved' && (
              <div style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    navigator.clipboard?.writeText(activeCard.cardNumber).catch(() => {});
                    onToast('Card number copied');
                  }}
                >
                  <IconCopy size={15} /> Copy Card Number
                </button>
              </div>
            )}
          </>
        )}
      </AdaptiveSheetModal>

      {/* ACCOUNT STATEMENT SUMMARY — Bottom Sheet on Mobile, Centered Dialog on Tablet & Desktop */}
      <AdaptiveSheetModal
        open={showStatementModal}
        onClose={() => setShowStatementModal(false)}
        ariaLabel="Account Statement Summary"
      >
        <div className="cbm-modal-head">
          <div>
            <h3>Account Statement Summary</h3>
            <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>
              {VALTIER_BANK_NAME} · Client {state.profile.clientNumber}
            </div>
          </div>
          <button
            type="button"
            className="cbm-back-btn"
            onClick={() => setShowStatementModal(false)}
            aria-label="Close"
          >
            <IconClose size={16} />
          </button>
        </div>
        {orderedAccounts.map((acc) => (
          <div key={acc.id} className="cbm-row-kv">
            <div>
              <div style={{ fontWeight: 600 }}>{acc.name} Account</div>
              <div className="cbm-mono" style={{ fontSize: 11.5, color: 'var(--mute)' }}>{acc.maskedNumber}</div>
            </div>
            <div className="cbm-tnum" style={{ fontWeight: 700 }}>
              {formatCurrency(acc.balance)}
            </div>
          </div>
        ))}
        <div className="cbm-row-kv" style={{ fontWeight: 700, fontSize: 15 }}>
          <span>Combined Balance</span>
          <span className="cbm-tnum">{formatCurrency(combinedBalance)}</span>
        </div>
        <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className="btn-sec" onClick={() => window.print()}>
            Print Statement
          </button>
          <button type="button" className="btn" onClick={() => setShowStatementModal(false)}>
            Done
          </button>
        </div>
      </AdaptiveSheetModal>

      {/* SWISS PIN AUTHORIZATION SHEET / MODAL */}
      <SwissPinAuthModal
        request={pinRequest}
        expectedPin={expectedTransferPin}
        isDefaultPin={isDefaultTransferPin}
        failedAttempts={pinFailedAttempts}
        lockedUntil={pinLockedUntil}
        onRecordFailure={recordPinFailure}
        onClearFailures={clearPinFailures}
        onClose={() => setPinRequest(null)}
        onOpenSecurity={() => {
          setProfileSubView('details');
          onNavigate('profile');
        }}
      />

      {/* SWISS AUTHORIZED TRANSACTION CONFIRMATION SHEET */}
      <SwissConfirmationSheet
        receipt={confirmedReceipt}
        onClose={() => setConfirmedReceipt(null)}
        onViewHistory={() => onNavigate('transaction-history')}
        onDownloadReceipt={handleDownloadConfirmedReceipt}
      />

      {/* SWISS INACTIVITY / MANUAL SESSION LOCK OVERLAY */}
      <SwissSessionLockOverlay
        locked={sessionLocked}
        fullName={state.profile.fullName}
        clientNumber={state.profile.clientNumber || 'Private Client'}
        expectedPin={expectedTransferPin}
        failedAttempts={pinFailedAttempts}
        lockedUntil={pinLockedUntil}
        onRecordFailure={recordPinFailure}
        onClearFailures={clearPinFailures}
        onUnlock={() => setSessionLocked(false)}
        onSignOut={() => {
          setSessionLocked(false);
          onLogout();
        }}
      />
    </div>
    </MotionConfig>
  );
}
