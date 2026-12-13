import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  Building,
  Check,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  GitBranch,
  HelpCircle,
  Home,
  Link2,
  List,
  LogOut,
  Moon,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sun,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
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

export interface MemberMobilePortalProps {
  activePage: PortalPageId;
  state: BankingPortalState;
  cryptoAddresses: CryptoDepositAddress[];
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

function splitBalanceParts(amount: number): { whole: string; cents: string } {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const [intPart, decPart] = abs.toFixed(2).split('.');
  const formattedInt = Number(intPart).toLocaleString('en-US');
  return {
    whole: `${safe < 0 ? '-' : ''}$${formattedInt}`,
    cents: `.${decPart}`,
  };
}

const PAYEE_COLORS = ['#1e3a8a', '#0f5c63', '#334155', '#5b3a8c', '#8a5a2b'];

export function MemberMobilePortal({
  activePage,
  state,
  cryptoAddresses,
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
  onUpdatePassword,
  onSubmitTicket,
  onTransferFromAccount,
}: MemberMobilePortalProps) {
  /* Header dropdown & search */
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const profileDropRef = useRef<HTMLDivElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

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
  const [wirePin, setWirePin] = useState('');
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
  const primaryParts = splitBalanceParts(primaryAccount?.balance ?? 0);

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

  const recentPreview = useMemo(() => state.transactions.slice(0, 3), [state.transactions]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'in') return state.transactions.filter((t) => t.amount >= 0);
    if (txFilter === 'out') return state.transactions.filter((t) => t.amount < 0);
    if (txFilter === 'pending') return state.transactions.filter((t) => t.status === 'pending');
    return state.transactions;
  }, [state.transactions, txFilter]);

  const filteredGroups = useMemo(
    () => groupTransactions(filteredTransactions),
    [filteredTransactions]
  );

  /* Recent payees extracted from real outgoing transactions */
  const recentPayees = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; initial: string; color: string }[] = [];
    for (const tx of state.transactions ?? []) {
      if (tx.amount < 0) {
        const cleaned = (tx.description || '')
          .replace(/^(Transfer to|Wire to|Withdrawal to|Bill Payment —|Payment to)\s+/i, '')
          .trim();
        const label = cleaned.split(/[·—(]/)[0].trim();
        if (label && label.length >= 2 && !seen.has(label.toLowerCase())) {
          seen.add(label.toLowerCase());
          list.push({
            name: label.length > 12 ? `${label.slice(0, 11)}…` : label,
            initial: label[0].toUpperCase(),
            color: PAYEE_COLORS[list.length % PAYEE_COLORS.length],
          });
        }
      }
      if (list.length >= 5) break;
    }
    return list;
  }, [state.transactions]);

  /* Spend sparkline SVG path built from live expenses */
  const spendSparkPath = useMemo(() => {
    const outTxs = state.transactions
      .filter((t) => t.amount < 0)
      .slice(0, 6)
      .reverse();
    if (outTxs.length < 2) {
      return {
        line: 'M 4 38 C 28 34, 48 28, 72 24 C 86 21, 98 15, 114 10',
        area: 'M 4 38 C 28 34, 48 28, 72 24 C 86 21, 98 15, 114 10 L 114 44 L 4 44 Z',
      };
    }
    let running = 0;
    const vals = outTxs.map((t) => {
      running += Math.abs(t.amount);
      return running;
    });
    const maxVal = Math.max(...vals, 1);
    const pts = vals.map((v, i) => {
      const x = 4 + (i / (vals.length - 1)) * 110;
      const y = 38 - (v / maxVal) * 28;
      return `${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    const line = `M ${pts.join(' L ')}`;
    return {
      line,
      area: `${line} L 114 44 L 4 44 Z`,
    };
  }, [state.transactions]);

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

  const handleSendSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(sendAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setTransferError('Enter an amount greater than 0.');
      return;
    }
    if (sendMode === 'internal') {
      if (!targetAccountId || targetAccountId === sourceAccountId) {
        setTransferError('Choose a different destination account.');
        return;
      }
      const err = onExecuteTransfer({
        mode: 'internal',
        sourceAccountId,
        targetAccountId,
        amount: numeric,
        description: sendNote.trim() || 'Internal Account Transfer',
        category: 'Transfer',
      });
      if (err) {
        setTransferError(err);
        return;
      }
      setTransferError(null);
      setSendAmount('');
      setSendNote('');
      onToast(`Transferred ${formatCurrency(numeric)}`);
      onNavigate('transaction-history');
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
    const err = onExecuteTransfer({
      mode: sendMode,
      sourceAccountId,
      recipientName: recipientName.trim(),
      bankName:
        recipientBank.trim() ||
        (sendMode === 'international' ? 'International Bank' : 'External Bank'),
      amount: numeric,
      description: sendNote.trim() || `Transfer to ${recipientName.trim()}`,
      category: 'Transfer',
    });
    if (err) {
      setTransferError(err);
      return;
    }
    setTransferError(null);
    setRecipientName('');
    setRecipientAccount('');
    setRecipientBank('');
    setSendAmount('');
    setSendNote('');
    onToast(`Transfer of ${formatCurrency(numeric)} submitted (Pending)`);
    onNavigate('transaction-history');
  };

  const handleWireSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(wireAmount);
    const expectedPin = state.profile.transferPin || '1234';
    if (!wireBank.trim() || !wireAccount.trim()) {
      setWireError('Enter recipient bank name and account/IBAN.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setWireError('Enter a wire amount greater than 0.');
      return;
    }
    if (wirePin.trim() !== expectedPin) {
      setWireError(
        'Invalid 4-digit Transfer PIN. Manage your PIN in Profile → Profile & Security.'
      );
      return;
    }
    const err = onCreateWireTransfer({
      accountId: sourceAccountId,
      recipientAccount: wireAccount.trim(),
      recipientEmail: wireEmail.trim(),
      bankName: wireBank.trim(),
      bankAddress: wireBankAddress.trim() || 'International Wire',
      sortCode: wireSortCode.trim() || VALTIER_SWIFT,
      amount: numeric,
      description: wireNote.trim() || `Wire to ${wireBank.trim()}`,
      category: 'Wire Transfer',
      authorized: true,
    });
    if (err) {
      setWireError(err);
      return;
    }
    setWireError(null);
    setWireBank('');
    setWireBankAddress('');
    setWireSortCode('');
    setWireAccount('');
    setWireEmail('');
    setWireAmount('');
    setWireNote('');
    setWirePin('');
    onNavigate('transaction-history');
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
    const err = onExecuteTransfer({
      mode: 'withdrawal',
      sourceAccountId,
      recipientName: withdrawDest.trim(),
      bankName: withdrawBank.trim() || 'External Payout',
      amount: numeric,
      description: withdrawNote.trim() || `Withdrawal to ${withdrawDest.trim()}`,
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
    onToast(`Withdrawal of ${formatCurrency(numeric)} submitted (Pending)`);
    onNavigate('transaction-history');
  };

  const handleBillSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(billAmount);
    if (!biller.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      setBillError('Enter a valid biller name and amount.');
      return;
    }
    const err = onQuickPayBill({
      accountId: sourceAccountId,
      biller: biller.trim(),
      amount: numeric,
    });
    if (err) {
      setBillError(err);
      return;
    }
    setBillError(null);
    setBiller('');
    setBillAmount('');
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
    return (
      <button
        key={tx.id}
        type="button"
        className="cbm-tx-row"
        onClick={() => setReceiptTx(tx)}
      >
        <div
          className="cbm-tx-av"
          style={{
            background: isCredit ? 'rgba(13, 138, 95, 0.12)' : 'var(--pri-soft)',
            color: isCredit ? 'var(--green)' : 'var(--pri)',
          }}
        >
          {(tx.description || 'V')[0].toUpperCase()}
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
            {isCredit ? <ArrowDownLeft size={10} /> : <ArrowUpRight size={10} />}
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
      <button
        type="button"
        className="cbm-icon-btn"
        aria-label="Profile and Settings menu"
        aria-expanded={profileMenuOpen}
        onClick={() => setProfileMenuOpen((v) => !v)}
      >
        <User size={20} />
      </button>

      {/* Center: Live Search bar */}
      <div className="cbm-search-wrap" ref={searchWrapRef}>
        <div className="cbm-search">
          <Search size={16} style={{ opacity: 0.85, flex: 'none' }} />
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
              <X size={14} />
            </button>
          )}
        </div>

        {searchFocused && searchResults && (
          <div className="cbm-search-pop">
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
                          <ChevronRight size={15} />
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
          </div>
        )}
      </div>

      {/* Right: 2 Circular Action Buttons (Notifications + Cards) */}
      <button
        type="button"
        className="cbm-icon-btn"
        aria-label="Notifications"
        onClick={() => onNavigate('notifications')}
      >
        <Bell size={19} />
        {unreadNotifications > 0 && <span className="cbm-dot" />}
      </button>

      <button
        type="button"
        className="cbm-icon-btn"
        aria-label="Virtual Cards"
        onClick={() => onNavigate('cards')}
      >
        <CreditCard size={19} />
      </button>

      {/* Profile & Settings Dropdown (opens when top-left Profile Icon is clicked) */}
      {profileMenuOpen && (
        <div className="cbm-profile-drop" role="menu" aria-label="Profile Settings">
          <div className="cbm-profile-drop-head">
            <div className="cbm-profile-drop-avatar">
              <User size={20} />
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
              <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>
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
              <X size={14} />
            </button>
          </div>

          <button
            type="button"
            className="cbm-profile-drop-item"
            onClick={() => {
              setProfileMenuOpen(false);
              setProfileSubView('details');
              onNavigate('profile');
            }}
          >
            <User size={18} />
            <span>Profile &amp; Security</span>
            <span className="cbm-right">
              <ChevronRight size={15} />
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
            <Building size={18} />
            <span>My Accounts &amp; Bank Details</span>
            <span className="cbm-right">
              {orderedAccounts.length}
              <ChevronRight size={15} />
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
            <Wallet size={18} />
            <span>Deposit (Bank &amp; Crypto)</span>
            <span className="cbm-right">
              <ChevronRight size={15} />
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
            <ShieldCheck size={18} />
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
            <Clock size={18} />
            <span>Pending Transactions</span>
            <span className="cbm-right">
              {pendingCount > 0 && <span className="cbm-badge warn">{pendingCount}</span>}
              <ChevronRight size={15} />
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
            <Bell size={18} />
            <span>Notifications</span>
            <span className="cbm-right">
              {unreadNotifications > 0 && (
                <span className="cbm-badge err">{unreadNotifications}</span>
              )}
              <ChevronRight size={15} />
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
            <HelpCircle size={18} />
            <span>Help Centre &amp; Support</span>
            <span className="cbm-right">
              <ChevronRight size={15} />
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
            <Settings size={18} />
            <span>Settings &amp; Language</span>
            <span className="cbm-right">
              <ChevronRight size={15} />
            </span>
          </button>

          <button
            type="button"
            className="cbm-profile-drop-item"
            onClick={onToggleTheme}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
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
            <Home size={18} />
            <span>Website Home</span>
            <span className="cbm-right">
              <ChevronRight size={15} />
            </span>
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
            <LogOut size={18} style={{ color: 'var(--red)' }} />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );

  const scrollToPromo = (idx: number) => {
    setPromoIndex(idx);
    const el = promoTrackRef.current;
    if (el) {
      el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
    }
  };

  return (
    <div className="cbm-root" data-theme={isDark ? 'dark' : 'light'}>
      <div className="cbm-shell">
        {/* TOP AREA: Deep Blue Hero on Dashboard, Compact Header on Sub-Pages */}
        {activePage === 'dashboard' ? (
          <div className="cbm-hero">
            {renderHeaderRow()}

            {/* Centered Hero Balance */}
            <div className="cbm-bal-center">
              <div className="cbm-bal-label">
                <span>
                  {primaryAccount?.name || 'Main'} - USD
                </span>
                <button
                  type="button"
                  onClick={() => setHideBalances((h) => !h)}
                  aria-label={hideBalances ? 'Show balance' : 'Hide balance'}
                  style={{
                    color: 'rgba(255,255,255,0.85)',
                    display: 'grid',
                    placeItems: 'center',
                    padding: 4,
                  }}
                >
                  {hideBalances ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <div className="cbm-bal-amount cbm-tnum">
                {hideBalances ? (
                  <span className="cbm-bal-major">$ ••••••</span>
                ) : (
                  <>
                    <span className="cbm-bal-major">{primaryParts.whole}</span>
                    <span className="cbm-bal-minor">{primaryParts.cents}</span>
                  </>
                )}
              </div>

              {primaryAccount?.status === 'Frozen' && (
                <div
                  style={{
                    maxWidth: 320,
                    margin: '0 auto 14px',
                    padding: '6px 12px',
                    borderRadius: 12,
                    background: 'rgba(229, 72, 77, 0.34)',
                    fontSize: 12,
                    color: '#fff',
                  }}
                >
                  Account Frozen{primaryAccount.freezeReason ? `: ${primaryAccount.freezeReason}` : ''}
                </div>
              )}

              <button
                type="button"
                className="cbm-accounts-pill"
                onClick={() => setShowAccountsSheet(true)}
              >
                Accounts
              </button>
            </div>

            {/* 4 Circular Quick Action Buttons (Add money | Transfer | Details | More) */}
            <div className="cbm-hero-actions">
              <button
                type="button"
                className="cbm-hero-act"
                onClick={() => {
                  setDepositInitialTab('bank');
                  onNavigate('deposit');
                }}
              >
                <span className="cbm-hero-act-circle">
                  <Plus size={22} />
                </span>
                <span>Add money</span>
              </button>

              <button
                type="button"
                className="cbm-hero-act"
                onClick={() => onNavigate('transfers')}
              >
                <span className="cbm-hero-act-circle">
                  <ArrowLeftRight size={20} />
                </span>
                <span>Transfer</span>
              </button>

              <button
                type="button"
                className="cbm-hero-act"
                onClick={() => setShowDetailsModal(true)}
              >
                <span className="cbm-hero-act-circle">
                  <List size={20} />
                </span>
                <span>Details</span>
              </button>

              <button
                type="button"
                className="cbm-hero-act"
                onClick={() => setShowMoreSheet(true)}
              >
                <span className="cbm-hero-act-circle">
                  <MoreHorizontal size={22} />
                </span>
                <span>More</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="cbm-topbar-flat">{renderHeaderRow()}</div>
        )}

        {/* MAIN CONTENT */}
        <main>
          {/* SCREEN 0: DASHBOARD (EXACT 4-SCREENSHOT ARCHITECTURE) */}
          {activePage === 'dashboard' && (
            <section className="cbm-dash-body">
              {/* 1. Previous Illustrated Banner Carousel overlaying bottom edge of hero */}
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
                      <button
                        key={item.title}
                        type="button"
                        className="cbm-pc"
                        onClick={item.onClick}
                      >
                        <img
                          className="cbm-pg"
                          src={item.image}
                          alt={item.alt}
                          referrerPolicy="no-referrer"
                        />
                        <span className="cbm-px">
                          <b>{item.title}</b>
                          <small>{item.desc}</small>
                          <em style={{ color: item.accent }}>{item.cta}</em>
                        </span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="cbm-promo-close"
                    aria-label="Dismiss announcement"
                    onClick={() => setPromoDismissed(true)}
                  >
                    <X size={14} />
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
                  {/* 2. Recent Transactions Card (Screenshot 2) */}
                  <div className="cbm-card">
                    <div className="cbm-tx-head">
                      <span>Transaction</span>
                      <span>Amount</span>
                    </div>

                    {recentPreview.length === 0 ? (
                      <div style={{ padding: '18px 6px', textAlign: 'center', color: 'var(--mute)', fontSize: 13 }}>
                        No transactions yet. Tap Add money or Transfer to begin.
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

                  {/* 3. Widgets 2x2 Section (Screenshots 2 & 3) */}
                  <div className="cbm-sec-title">Widgets</div>
                  <div className="cbm-widgets">
                    {/* Widget 1: Spend this month + SVG area sparkline */}
                    <button
                      type="button"
                      className="cbm-widget"
                      onClick={() => {
                        setTxFilter('out');
                        onNavigate('transaction-history');
                      }}
                    >
                      <div>
                        <div className="cbm-widget-kicker">Monthly spend</div>
                        <div className="cbm-widget-val cbm-tnum">
                          {hideBalances ? '••••' : formatCurrency(expenseTotal)}
                        </div>
                        <div className="cbm-widget-delta" style={{ color: 'var(--red)' }}>
                          Outflow
                        </div>
                      </div>
                      <svg
                        viewBox="0 0 120 46"
                        style={{ width: '100%', height: 46, marginTop: 6 }}
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="valtierSpendGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <path d={spendSparkPath.area} fill="url(#valtierSpendGrad)" />
                        <path
                          d={spendSparkPath.line}
                          fill="none"
                          stroke="#1e3a8a"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>

                    {/* Widget 2: Total wealth + 3 overlapping executive discs */}
                    <button
                      type="button"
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
                    </button>

                    {/* Widget 3: Virtual Card (Matches Disposable Card widget in Screenshot 3) */}
                    <button
                      type="button"
                      className="cbm-widget"
                      style={{ alignItems: 'center', textAlign: 'center' }}
                      onClick={() => onNavigate('cards')}
                    >
                      <div style={{ width: '100%' }}>
                        <div className="cbm-mini-card">
                          <div style={{ fontSize: 6.5, opacity: 0.75, textAlign: 'left' }}>
                            Valtier
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 7.5 }}>
                            <span>•••• {(activeCard?.cardNumber || '0000').slice(-4)}</span>
                            <span style={{ fontWeight: 700 }}>{activeCard?.network || 'VISA'}</span>
                          </div>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>
                          Virtual Card
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--mute)', marginTop: 2 }}>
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
                        <Eye size={19} />
                      </span>
                    </button>

                    {/* Widget 4: Quick Send / Member Card (Matches Screenshot 3 right widget) */}
                    <div className="cbm-widget" style={{ alignItems: 'center', textAlign: 'center' }}>
                      <div>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            background: 'var(--pri-soft)',
                            color: 'var(--pri)',
                            display: 'grid',
                            placeItems: 'center',
                            margin: '0 auto 6px',
                          }}
                        >
                          <User size={20} />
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
                          {recentPayees[0]?.name || state.profile.firstName || 'Quick Send'}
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
                        <button
                          type="button"
                          aria-label="Wire transfer"
                          onClick={() => onNavigate('wire-transfer')}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            display: 'grid',
                            placeItems: 'center',
                            color: 'var(--sub)',
                          }}
                        >
                          <GitBranch size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label="Send money"
                          onClick={() => onNavigate('transfers')}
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
                          <ArrowUp size={20} />
                        </button>
                        <button
                          type="button"
                          aria-label="Deposit money"
                          onClick={() => {
                            setDepositInitialTab('bank');
                            onNavigate('deposit');
                          }}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            display: 'grid',
                            placeItems: 'center',
                            color: 'var(--sub)',
                          }}
                        >
                          <ArrowDown size={16} />
                        </button>
                      </div>
                    </div>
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
                      pendingTransactions.slice(0, 3).map((tx) => (
                        <button
                          key={tx.id}
                          type="button"
                          className="cbm-tx-row"
                          onClick={() => setReceiptTx(tx)}
                        >
                          <div
                            className="cbm-tx-av"
                            style={{ background: 'var(--pri)', color: '#fff' }}
                          >
                            {(tx.description || 'P')[0].toUpperCase()}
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
                      ))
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
                        <Link2 size={18} />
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
                        <Coins size={18} />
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
                        <TrendingUp size={18} />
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
                        style={{ background: '#4c1d95', fontWeight: 800, fontSize: 16 }}
                      >
                        ₿
                      </span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14.5 }}>Digital Assets</div>
                        <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                          Fund via verified institutional crypto wallets
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* 6. Recent Payees Card (Matches Screenshot 4) */}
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
                            <Plus size={22} />
                          </span>
                          <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}>
                            Add payee
                          </span>
                        </button>
                      ) : (
                        recentPayees.map((p) => (
                          <button
                            key={p.name}
                            type="button"
                            className="cbm-payee-btn"
                            onClick={() => {
                              setRecipientName(p.name.replace('…', ''));
                              setSendMode('local');
                              setTransferSubTab('send');
                              onNavigate('transfers');
                            }}
                          >
                            <span className="cbm-payee-av" style={{ background: p.color }}>
                              {p.initial}
                              <span className="cbm-payee-v">V</span>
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

                  {transferError && (
                    <div className="est r" style={{ color: 'var(--red)' }}>
                      {transferError}
                    </div>
                  )}

                  <button type="submit" className="btn">
                    <Send size={15} /> Send money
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
                  <label>4-Digit Transfer PIN</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    placeholder="Enter 4-digit PIN"
                    value={wirePin}
                    onChange={(e) => setWirePin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  />
                  {wireError && (
                    <div className="est r" style={{ color: 'var(--red)' }}>
                      {wireError}
                    </div>
                  )}
                  <button type="submit" className="btn">
                    Submit Wire Transfer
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
                    Submit Withdrawal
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
                      Pay Bill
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
                  <>
                    <div className="cd">
                      <svg className="bgw" viewBox="0 0 510 300" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor="#0f1b3d" />
                            <stop offset="1" stopColor="#070d1f" />
                          </linearGradient>
                        </defs>
                        <rect width="510" height="300" fill="url(#cg)" />
                        <circle cx="25" cy="115" r="130" fill="#1e3a8a" opacity=".42" />
                        <path
                          d="M165 300C225 225 295 135 510 95V178C410 182 335 225 262 300Z"
                          fill="#274690"
                          opacity=".48"
                        />
                      </svg>
                      <div className="gl" />
                      <div className="ct">
                        <div>
                          <small>
                            Card Balance{' '}
                            {activeCard.status !== 'approved' && (
                              <span
                                style={{
                                  marginLeft: 6,
                                  padding: '2px 7px',
                                  borderRadius: 10,
                                  background:
                                    activeCard.status === 'declined' || activeCard.status === 'frozen'
                                      ? 'rgba(229,72,77,.85)'
                                      : 'rgba(255,255,255,.22)',
                                  fontSize: 10,
                                  textTransform: 'capitalize',
                                }}
                              >
                                {activeCard.status}
                              </span>
                            )}
                          </small>
                          <div className="n">{formatCurrency(activeCard.balance)}</div>
                        </div>
                        <svg className="cl" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
                          <path d="M8 7.5a7 7 0 0 1 0 9M11.5 5a11 11 0 0 1 0 14M15 2.5a15 15 0 0 1 0 19" opacity=".9" />
                        </svg>
                      </div>

                      <svg className="chip" viewBox="0 0 50 38" width="46" height="35">
                        <defs>
                          <linearGradient id="gd" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stopColor="#f6dc8c" />
                            <stop offset=".5" stopColor="#d9b052" />
                            <stop offset="1" stopColor="#f0cf78" />
                          </linearGradient>
                        </defs>
                        <rect x="1" y="1" width="48" height="36" rx="6" fill="url(#gd)" stroke="#b8923a" strokeWidth="1" />
                        <path d="M1 13h14M1 25h14M35 13h14M35 25h14M15 1v36M35 1v36M15 13h20M15 25h20" stroke="#a9812c" strokeWidth="1" fill="none" />
                        <rect x="19" y="13" width="12" height="12" rx="3" fill="none" stroke="#a9812c" strokeWidth="1" />
                      </svg>

                      <div className="num">
                        {formatCardNumberMasked(
                          activeCard.cardNumber,
                          showCardSecret && activeCard.status === 'approved'
                        )}
                      </div>

                      <div className="cb">
                        <div className="nm">
                          <small>Card holder</small>
                          {(activeCard.holderName || state.profile.fullName || 'VALTIER MEMBER').toUpperCase()}
                        </div>
                        <div className="nm">
                          <small>Valid thru</small>
                          {activeCard.expiry}
                        </div>
                        <span style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 16 }}>
                          {activeCard.network}
                        </span>
                      </div>
                    </div>

                    {activeCard.status === 'declined' && activeCard.declineReason && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: 10,
                          borderRadius: 12,
                          background: 'rgba(229,72,77,.12)',
                          color: 'var(--red)',
                          fontSize: 12,
                        }}
                      >
                        <strong>Declined:</strong> {activeCard.declineReason}
                      </div>
                    )}

                    <div className="ci">
                      <span>Card Information</span>
                      <button
                        type="button"
                        aria-label="Show or hide card details"
                        onClick={() => {
                          if (activeCard.status !== 'approved') {
                            onToast(`Card is currently ${activeCard.status}`);
                            return;
                          }
                          setShowCardSecret((s) => !s);
                        }}
                      >
                        {showCardSecret && activeCard.status === 'approved' ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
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
                        <b>
                          {formatCardNumberMasked(
                            activeCard.cardNumber,
                            showCardSecret && activeCard.status === 'approved'
                          )}
                        </b>
                      </div>
                      <div>
                        CVV
                        <b>{showCardSecret && activeCard.status === 'approved' ? activeCard.cvv : '***'}</b>
                      </div>
                      <div>
                        Exp date
                        <b>{activeCard.expiry}</b>
                      </div>
                    </div>

                    <div className="act">
                      <button type="button" onClick={() => setShowCardDetailsModal(true)}>
                        <span>
                          <List size={20} />
                        </span>
                        Card details
                      </button>

                      <button type="button" onClick={() => setShowStatementModal(true)}>
                        <span>
                          <FileText size={20} />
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
                          <ShieldCheck size={20} />
                        </span>
                        <em style={{ fontStyle: 'normal' }}>
                          {activeCard.status === 'frozen' ? 'Unblock Card' : 'Block Card'}
                        </em>
                      </button>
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
                              <CreditCard size={18} />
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
                  </>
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

          {/* SCREEN 3: TRANSACTIONS / ACTIVITY */}
          {isTxArea && (
            <section className="scr">
              <h1>Transactions</h1>
              <div className="flt">
                <button
                  type="button"
                  className={txFilter === 'all' ? 'on' : ''}
                  onClick={() => {
                    setTxFilter('all');
                    if (activePage !== 'transaction-history') onNavigate('transaction-history');
                  }}
                >
                  All
                </button>
                <button
                  type="button"
                  className={txFilter === 'in' ? 'on' : ''}
                  onClick={() => setTxFilter('in')}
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
                  onClick={() => setTxFilter('pending')}
                >
                  Pending{pendingCount > 0 ? ` (${pendingCount})` : ''}
                </button>
              </div>

              <div className="tl" style={{ marginTop: 14 }}>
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
              <div className="tl" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="li"
                  onClick={() => setProfileSubView('details')}
                >
                  <User size={20} />
                  <span>Profile &amp; Security</span>
                  <i>&#8250;</i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('accounts')}
                >
                  <Building size={20} />
                  <span>My Accounts &amp; Bank Details</span>
                  <i>
                    <span className="cbm-badge pri">{orderedAccounts.length}</span>
                    &#8250;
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
                  <Wallet size={20} />
                  <span>Deposit Funds (Bank &amp; Crypto)</span>
                  <i>&#8250;</i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('kyc')}
                >
                  <ShieldCheck size={20} />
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
                    &#8250;
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('pending-transactions')}
                >
                  <Clock size={20} />
                  <span>Pending Transactions</span>
                  <i>
                    {pendingCount > 0 && <span className="cbm-badge warn">{pendingCount}</span>}
                    &#8250;
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('notifications')}
                >
                  <Bell size={20} />
                  <span>Notifications</span>
                  <i>
                    {unreadNotifications > 0 && (
                      <span className="cbm-badge err">{unreadNotifications}</span>
                    )}
                    &#8250;
                  </i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('support')}
                >
                  <HelpCircle size={20} />
                  <span>Help Centre</span>
                  <i>&#8250;</i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={() => setProfileSubView('preferences')}
                >
                  <Settings size={20} />
                  <span>Settings &amp; Language</span>
                  <i>&#8250;</i>
                </button>
                <button
                  type="button"
                  className="li"
                  onClick={onLogout}
                  style={{ color: 'var(--red)' }}
                >
                  <LogOut size={20} style={{ color: 'var(--red)' }} />
                  <span>Sign Out</span>
                  <i>&#8250;</i>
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

        {/* FIXED FROSTED 5-TAB BOTTOM BAR (MATCHES SCREENSHOT 4) */}
        <nav className="cbm-nav" aria-label="Member Portal Navigation">
          <div className="cbm-nav-inner">
            <button
              type="button"
              className={activePage === 'dashboard' ? 'on' : ''}
              onClick={() => onNavigate('dashboard')}
            >
              <Home size={21} />
              <span>Home</span>
            </button>

            <button
              type="button"
              className={isTxArea ? 'on' : ''}
              onClick={() => onNavigate('transaction-history')}
            >
              <TrendingUp size={21} />
              <span>Activity</span>
            </button>

            <button
              type="button"
              className={isTransferArea ? 'on' : ''}
              onClick={() => onNavigate('transfers')}
            >
              <ArrowLeftRight size={21} />
              <span>Transfers</span>
            </button>

            <button
              type="button"
              className={isDepositPage ? 'on' : ''}
              onClick={() => {
                setDepositInitialTab('crypto');
                onNavigate('deposit');
              }}
            >
              <span style={{ fontSize: 20, fontWeight: 800, lineHeight: '21px' }}>₿</span>
              <span>Crypto</span>
            </button>

            <button
              type="button"
              className={activePage === 'cards' ? 'on' : ''}
              onClick={() => onNavigate('cards')}
            >
              <CreditCard size={21} />
              <span>Cards</span>
            </button>
          </div>
        </nav>
      </div>

      {/* ACCOUNT SWITCHER SHEET (opened by hero "Accounts" pill) */}
      {showAccountsSheet && (
        <div className="cbm-modal-backdrop" onClick={() => setShowAccountsSheet(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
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
              >
                <X size={16} />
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
                    <Building size={18} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {acc.name} · {acc.type}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--mute)' }}>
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
          </div>
        </div>
      )}

      {/* ACCOUNT DETAILS MODAL (opened by hero "Details" button) */}
      {showDetailsModal && (
        <div className="cbm-modal-backdrop" onClick={() => setShowDetailsModal(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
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
              >
                <X size={16} />
              </button>
            </div>

            {liveBankDetails.map((row) => (
              <div key={row.label} className="cbm-row-kv">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>{row.label}</div>
                  <div style={{ fontWeight: 600, wordBreak: 'break-word' }}>{row.value}</div>
                </div>
                <button
                  type="button"
                  className="cbm-copy-btn"
                  onClick={() => handleCopyDetail(row.label, row.value)}
                >
                  {copiedField === row.label ? <Check size={12} /> : <Copy size={12} />}
                  {copiedField === row.label ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MORE ACTIONS SHEET (opened by hero "More" button) */}
      {showMoreSheet && (
        <div className="cbm-modal-backdrop" onClick={() => setShowMoreSheet(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <h3>More Services</h3>
              <button
                type="button"
                className="cbm-back-btn"
                onClick={() => setShowMoreSheet(false)}
              >
                <X size={16} />
              </button>
            </div>

            {[
              {
                icon: <Building size={18} />,
                label: 'Wire Transfer',
                sub: 'Send domestic & SWIFT wires',
                run: () => onNavigate('wire-transfer'),
              },
              {
                icon: <ArrowUpRight size={18} />,
                label: 'Withdraw Funds',
                sub: 'Payout to external bank or wallet',
                run: () => {
                  setTransferSubTab('withdraw');
                  onNavigate('transfers');
                },
              },
              {
                icon: <FileText size={18} />,
                label: 'Pay Bills & Requests',
                sub: 'Settle utility bills or request money',
                run: () => {
                  setTransferSubTab('bills');
                  onNavigate('transfers');
                },
              },
              {
                icon: <CreditCard size={18} />,
                label: 'Virtual Cards',
                sub: 'View card numbers, limits & block',
                run: () => onNavigate('cards'),
              },
              {
                icon: <ShieldCheck size={18} />,
                label: 'KYC Verification',
                sub: `Status: ${state.kyc.status}`,
                run: () => onNavigate('kyc'),
              },
              {
                icon: <Download size={18} />,
                label: 'Account Statements',
                sub: 'View & print combined summary',
                run: () => setShowStatementModal(true),
              },
              {
                icon: <HelpCircle size={18} />,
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
                  <ChevronRight size={15} />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TRANSACTION RECEIPT MODAL */}
      {receiptTx && (
        <div className="cbm-modal-backdrop" onClick={() => setReceiptTx(null)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <div>
                <h3>Transaction Receipt</h3>
                <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>
                  {receiptTx.reference || receiptTx.id}
                </div>
              </div>
              <button type="button" className="cbm-back-btn" onClick={() => setReceiptTx(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Transaction ID</span>
              <span style={{ fontWeight: 600 }}>{receiptTx.id}</span>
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
                  background: 'rgba(229,72,77,.12)',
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
                <Download size={16} /> Download Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* APPLY FOR VIRTUAL CARD MODAL */}
      {showApplyCardModal && (
        <div className="cbm-modal-backdrop" onClick={() => setShowApplyCardModal(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <h3>Apply for Virtual Card</h3>
              <button
                type="button"
                className="cbm-back-btn"
                onClick={() => setShowApplyCardModal(false)}
              >
                <X size={16} />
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
          </div>
        </div>
      )}

      {/* CARD FULL DETAILS MODAL */}
      {showCardDetailsModal && activeCard && (
        <div className="cbm-modal-backdrop" onClick={() => setShowCardDetailsModal(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <h3>Card Details</h3>
              <button
                type="button"
                className="cbm-back-btn"
                onClick={() => setShowCardDetailsModal(false)}
              >
                <X size={16} />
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
              <span style={{ fontWeight: 600 }}>{formatCurrency(activeCard.dailyLimit)}</span>
            </div>
            <div className="cbm-row-kv">
              <span style={{ color: 'var(--mute)' }}>Linked Account</span>
              <span style={{ fontWeight: 600 }}>•••• {(activeCard.accountNumber || '0000').slice(-4)}</span>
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
                  Copy Card Number
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACCOUNT STATEMENT SUMMARY MODAL */}
      {showStatementModal && (
        <div className="cbm-modal-backdrop" onClick={() => setShowStatementModal(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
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
              >
                <X size={16} />
              </button>
            </div>
            {orderedAccounts.map((acc) => (
              <div key={acc.id} className="cbm-row-kv">
                <div>
                  <div style={{ fontWeight: 600 }}>{acc.name} Account</div>
                  <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>{acc.maskedNumber}</div>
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
          </div>
        </div>
      )}
    </div>
  );
}
