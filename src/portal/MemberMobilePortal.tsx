import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Building,
  Clock,
  CreditCard,
  Download,
  HelpCircle,
  LogOut,
  Settings,
  ShieldCheck,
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
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  VirtualCard,
  deriveDeterministicAccountNumber,
  formatCurrency,
  formatIbanFromAccount,
} from '../types/banking';
import { PageId, PortalPageId } from '../types/routes';
import {
  DEFAULT_MEMBER_AVATAR,
  HERO_BG_URI,
  PROMO_BONUS_URI,
  PROMO_CARD_URI,
  PROMO_TRANSFER_URI,
} from './mobileThemeAssets';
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

function formatCardNumberMasked(num: string, revealed: boolean): string {
  const digits = num.replace(/\D/g, '').padEnd(16, '0').slice(0, 16);
  if (revealed) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`;
  }
  return `•••• •••• •••• ${digits.slice(-4)}`;
}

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
  /* Balance carousel & visibility */
  const [hideBalances, setHideBalances] = useState(false);
  const [carIndex, setCarIndex] = useState(0);
  const [promoIndex, setPromoIndex] = useState(0);
  const carRef = useRef<HTMLDivElement | null>(null);
  const promoRef = useRef<HTMLDivElement | null>(null);
  const promoPausedRef = useRef(false);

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
  const [applyCardLabel, setApplyCardLabel] = useState('Online Spending Card');

  /* Transactions filter & receipt modal */
  const [txFilter, setTxFilter] = useState<'all' | 'in' | 'out' | 'pending'>(
    activePage === 'pending-transactions' ? 'pending' : 'all'
  );
  const [receiptTx, setReceiptTx] = useState<BankTransaction | null>(null);

  /* Transfer Hub mode */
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

  /* Sync route-driven sub-tabs */
  useEffect(() => {
    if (activePage === 'deposit') setTransferSubTab('deposit');
    else if (activePage === 'wire-transfer') setTransferSubTab('wire');
    else if (activePage === 'transfers') setTransferSubTab('send');

    if (activePage === 'pending-transactions') setTxFilter('pending');
    else if (activePage === 'transaction-history' && txFilter === 'pending') setTxFilter('all');

    if (activePage !== 'profile') setProfileSubView('menu');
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

  /* Auto-advance Promo Carousel on Dashboard (exact behavior from HTML) */
  useEffect(() => {
    if (activePage !== 'dashboard') return;
    const timer = window.setInterval(() => {
      const el = promoRef.current;
      if (!el || promoPausedRef.current) return;
      const slides = el.children;
      if (slides.length < 2) return;
      setPromoIndex((prev) => {
        const next = (prev + 1) % slides.length;
        const card = slides[next] as HTMLElement | undefined;
        if (card) {
          el.scrollTo({
            left: Math.max(0, card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2),
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activePage]);

  /* Computed live financial metrics from Supabase state */
  const orderedAccounts: BankAccount[] = useMemo(() => {
    if (state.accounts.length === 0) {
      const fallbackNum = deriveDeterministicAccountNumber(
        state.profile.clientNumber || state.profile.email || 'valtier'
      );
      return [
        {
          id: 'default-savings',
          name: 'Fiat',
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
  const pendingCount = state.transactions.filter((t) => t.status === 'pending').length;

  const recentGroups = useMemo(
    () => groupTransactions(state.transactions.slice(0, 6)),
    [state.transactions]
  );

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

  const activeCard: VirtualCard | null =
    state.cards.find((c) => c.id === selectedCardId) ?? state.cards[0] ?? null;

  const selectedSourceAccount =
    state.accounts.find((a) => a.id === sourceAccountId) ?? orderedAccounts[0];

  /* Bottom Nav highlight logic */
  const isTransferArea =
    activePage === 'transfers' || activePage === 'deposit' || activePage === 'wire-transfer';
  const isTxArea =
    activePage === 'transaction-history' || activePage === 'pending-transactions';
  const isProfileArea =
    activePage === 'profile' ||
    activePage === 'accounts' ||
    activePage === 'kyc' ||
    activePage === 'notifications' ||
    activePage === 'support';

  /* Handlers */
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
      bankName: recipientBank.trim() || (sendMode === 'international' ? 'International Bank' : 'External Bank'),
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
      setWireError('Invalid 4-digit Transfer PIN. Manage your PIN in Profile → Profile & Security.');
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
    return (
      <button
        key={tx.id}
        type="button"
        className="tx"
        onClick={() => setReceiptTx(tx)}
      >
        <div
          className="lg"
          style={{
            color: isCredit ? 'var(--green)' : 'var(--pri)',
          }}
        >
          {isCredit ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
        </div>
        <div className="tx-mid">
          <b>{tx.description}</b>
          <small>
            {tx.date}
            {tx.status !== 'approved' ? ` · ${tx.status}` : ''}
          </small>
          {tx.status === 'declined' && tx.declineReason && (
            <small style={{ color: 'var(--red)' }}>Reason: {tx.declineReason}</small>
          )}
        </div>
        <span className={`a ${isCredit ? 'g' : 'r'}`}>
          {isCredit ? '+' : '-'}
          {formatCurrency(Math.abs(tx.amount))}
        </span>
      </button>
    );
  }; 
  return (
    <div className="cbm-root" data-theme={isDark ? 'dark' : 'light'}>
      {/* Exact decorative geometric SVG background */}
      <div className="bgd" aria-hidden="true">
        <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="400" cy="90" r="120" />
          <circle cx="400" cy="90" r="85" />
          <circle cx="400" cy="90" r="50" />
          <circle cx="-10" cy="640" r="140" />
          <circle cx="-10" cy="640" r="100" />
          <circle cx="-10" cy="640" r="60" />
          <path d="M0 470C90 430 150 520 250 480S360 400 400 430" />
          <path d="M0 500C90 460 150 550 250 510S360 430 400 460" />
          <g fill="currentColor" stroke="none">
            <circle cx="40" cy="250" r="2" />
            <circle cx="60" cy="250" r="2" />
            <circle cx="80" cy="250" r="2" />
            <circle cx="40" cy="270" r="2" />
            <circle cx="60" cy="270" r="2" />
            <circle cx="80" cy="270" r="2" />
            <circle cx="330" cy="560" r="2" />
            <circle cx="350" cy="560" r="2" />
            <circle cx="370" cy="560" r="2" />
            <circle cx="330" cy="580" r="2" />
            <circle cx="350" cy="580" r="2" />
            <circle cx="370" cy="580" r="2" />
          </g>
        </svg>
      </div>

      <div className="cbm-shell">
        {/* Exact Top Bar + Hero Balance Carousel (when on Dashboard) */}
        <div
          id="top"
          className={activePage === 'dashboard' ? 'hero' : ''}
          style={
            activePage === 'dashboard'
              ? {
                  backgroundImage: `linear-gradient(180deg,rgba(10,40,170,.22),rgba(10,35,150,.5)),url("${HERO_BG_URI}")`,
                }
              : undefined
          }
        >
          <header>
            <button
              type="button"
              className="u"
              onClick={() => {
                setProfileSubView('menu');
                onNavigate('profile');
              }}
            >
              <img src={DEFAULT_MEMBER_AVATAR} alt={state.profile.fullName} />
              <div>
                <small>Welcome back</small>
                <b>{state.profile.fullName}</b>
              </div>
            </button>

            <div className="hr">
              <button
                type="button"
                className="bell"
                onClick={onToggleTheme}
                aria-label="Switch light or dark mode"
              >
                {isDark ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                className="bell"
                onClick={() => onNavigate('notifications')}
                aria-label="Notifications"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unreadNotifications > 0 && <i />}
              </button>
            </div>
          </header>

          {activePage === 'dashboard' && (
            <div className="hc">
              <div
                className="car"
                ref={carRef}
                onScroll={() => {
                  const el = carRef.current;
                  if (!el || el.clientWidth === 0) return;
                  const idx = Math.min(
                    orderedAccounts.length - 1,
                    Math.max(0, Math.round(el.scrollLeft / el.clientWidth))
                  );
                  if (idx !== carIndex) {
                    setCarIndex(idx);
                    const acc = orderedAccounts[idx];
                    if (acc) onSelectPrimaryAccount(acc.id);
                  }
                }}
              >
                {orderedAccounts.map((acc, idx) => (
                  <div key={acc.id} className={idx % 2 === 1 ? 'bc cr' : 'bc'}>
                    <div className="bh">
                      <span>
                        {acc.name} Balance{' '}
                        <span style={{ opacity: 0.78, fontSize: 12 }}>({acc.maskedNumber})</span>
                      </span>
                      <button
                        type="button"
                        className={`pill ${acc.status === 'Frozen' ? 'frozen' : ''}`}
                        onClick={() => onNavigate('accounts')}
                      >
                        {acc.status === 'Frozen' ? 'Frozen' : 'USD ⌄'}
                      </button>
                    </div>

                    <div className="am">
                      <span className="v">
                        {hideBalances ? '$ ••••••' : formatCurrency(acc.balance)}
                      </span>
                      <button
                        type="button"
                        className="eye"
                        aria-label={hideBalances ? 'Show balance' : 'Hide balance'}
                        onClick={() => setHideBalances((h) => !h)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>
                    </div>

                    {acc.status === 'Frozen' && acc.freezeReason && (
                      <div
                        style={{
                          marginBottom: 10,
                          padding: '6px 10px',
                          borderRadius: 10,
                          background: 'rgba(224,82,79,.32)',
                          fontSize: 11.5,
                          color: '#fff',
                        }}
                      >
                        Frozen: {acc.freezeReason}
                      </div>
                    )}

                    <div className="ie">
                      <div className="in">
                        Income
                        <b>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 7 7 17M17 17H7V7" />
                          </svg>
                          {hideBalances ? '••••' : formatCurrency(incomeTotal)}
                        </b>
                      </div>
                      <div className="ex">
                        Expenditure
                        <b>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M7 17 17 7M7 7h10v10" />
                          </svg>
                          {hideBalances ? '••••' : formatCurrency(expenseTotal)}
                        </b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="dots">
                {orderedAccounts.map((acc, idx) => (
                  <i key={acc.id} className={idx === carIndex ? 'on' : ''} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Main Screen Content */}
        <main>
          {/* SCREEN 0: DASHBOARD — 100% EXACT HTML STRUCTURE */}
          {activePage === 'dashboard' && (
            <section className="scr">
              <div
                className="pb"
                ref={promoRef}
                onPointerDown={() => {
                  promoPausedRef.current = true;
                  window.setTimeout(() => {
                    promoPausedRef.current = false;
                  }, 6000);
                }}
                onScroll={() => {
                  const el = promoRef.current;
                  if (!el) return;
                  const maxScroll = el.scrollWidth - el.clientWidth;
                  if (maxScroll <= 0) return;
                  const idx = Math.round((el.scrollLeft / maxScroll) * 2);
                  setPromoIndex(Math.min(2, Math.max(0, idx)));
                }}
              >
                <button
                  type="button"
                  className="pc"
                  style={{ ['--t' as string]: '#4a3fc8' }}
                  onClick={() => onNavigate('transfers')}
                >
                  <img className="pg" src={PROMO_TRANSFER_URI} alt="Paper plane illustration" />
                  <span className="px">
                    <b>Zero-fee transfers this month</b>
                    <small>Send money with no charges until month end</small>
                    <em>Send now &#8250;</em>
                  </span>
                </button>

                <button
                  type="button"
                  className="pc"
                  style={{ ['--t' as string]: '#18784c' }}
                  onClick={() => onNavigate('cards')}
                >
                  <img className="pg" src={PROMO_CARD_URI} alt="Virtual cards illustration" />
                  <span className="px">
                    <b>Your virtual card is ready</b>
                    <small>View card details and manage security</small>
                    <em>View card &#8250;</em>
                  </span>
                </button>

                <button
                  type="button"
                  className="pc"
                  style={{ ['--t' as string]: '#b4531a' }}
                  onClick={() => onNavigate('deposit')}
                >
                  <img className="pg" src={PROMO_BONUS_URI} alt="Deposit illustration" />
                  <span className="px">
                    <b>Deposit via Bank or Crypto</b>
                    <small>View your IBAN, SWIFT &amp; live crypto addresses</small>
                    <em>Deposit now &#8250;</em>
                  </span>
                </button>
              </div>

              <div className="pdots">
                {[0, 1, 2].map((i) => (
                  <i key={i} className={promoIndex === i ? 'on' : ''} />
                ))}
              </div>

              <div className="sh">
                <b>Recent Transactions</b>
                <a
                  href="/transaction-history"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('transaction-history');
                  }}
                >
                  View all
                </a>
              </div>

              <div className="tl">
                {recentGroups.length === 0 ? (
                  <div style={{ padding: '24px 8px', textAlign: 'center', color: 'var(--mute)' }}>
                    No transactions yet. Submit a deposit or transfer to get started.
                  </div>
                ) : (
                  recentGroups.map((group) => (
                    <div key={group.label}>
                      <div className="dh">{group.label}</div>
                      {group.items.map(renderTransactionRow)}
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* SCREEN 1: TRANSFER HUB (Send / Deposit / Wire / Withdraw / Bills) */}
          {isTransferArea && (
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
                        : 'Transfer'}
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
                    Send money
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
          {/* SCREEN 2: VIRTUAL CARD — 100% EXACT HTML STRUCTURE */}
          {activePage === 'cards' && (
            <section className="scr">
              <h1>Virtual Card</h1>
              <div className="cw">
                <div className="rh">
                  <span>My Card</span>
                  <button type="button" onClick={() => setShowApplyCardModal(true)}>
                    Add card &#8862;
                  </button>
                </div>

                {activeCard ? (
                  <>
                    <div className="cd">
                      <svg className="bgw" viewBox="0 0 510 300" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor="#4640c9" />
                            <stop offset="1" stopColor="#37319a" />
                          </linearGradient>
                        </defs>
                        <rect width="510" height="300" fill="url(#cg)" />
                        <circle cx="25" cy="115" r="130" fill="#5048d8" opacity=".35" />
                        <path
                          d="M165 300C225 225 295 135 510 95V178C410 182 335 225 262 300Z"
                          fill="#5149e8"
                          opacity=".75"
                        />
                        <path
                          d="M262 300C335 225 410 182 510 178V300Z"
                          fill="#332d8c"
                          opacity=".55"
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
                                      ? 'rgba(224,82,79,.85)'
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
                          {activeCard.holderName.toUpperCase()}
                        </div>
                        <div className="nm">
                          <small>Valid thru</small>
                          {activeCard.expiry}
                        </div>
                        {activeCard.network === 'VISA' ? (
                          <svg className="vz" viewBox="-6 -6 1012 336" width="62" style={{ overflow: 'visible' }}>
                            <path
                              fill="#fff"
                              d="M651.19.5c-70.93 0-134.32 36.77-134.32 104.69 0 77.89 112.42 83.27 112.42 122.41 0 16.48-18.88 31.23-51.14 31.23-45.77 0-79.98-20.61-79.98-20.61l-14.64 68.55s39.41 17.41 91.73 17.41c77.55 0 138.58-38.57 138.58-107.66 0-82.32-112.89-87.54-112.89-123.86 0-12.91 15.5-27.05 47.66-27.05 36.29 0 65.89 14.99 65.89 14.99l14.33-66.2S696.61.5 651.18.5zM2.22 5.5L.5 15.49s29.84 5.46 56.72 16.36c34.61 12.5 37.07 19.78 42.9 42.35l63.51 244.83h85.14L379.93 5.5h-84.94L210.73 218.67l-34.4-180.7c-3.15-20.68-19.13-32.48-38.68-32.48H2.22zm411.87 0L347.1 318.01h80.99L495.04 5.5h-80.95zM910.62 5.5c-19.57 0-29.94 10.48-37.55 28.8L754.63 318.01h84.94l16.43-47.47h103.48l9.99 47.47h74.95L976.31 5.5h-65.7zm11.04 84.26l25.17 117.65h-67.45l42.28-117.65z"
                            />
                          </svg>
                        ) : (
                          <span style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 16 }}>
                            MASTERCARD
                          </span>
                        )}
                      </div>
                    </div>

                    {activeCard.status === 'declined' && activeCard.declineReason && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: 10,
                          borderRadius: 12,
                          background: 'rgba(224,82,79,.12)',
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
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9.9 4.2A10 10 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20" />
                            <path d="M14.1 14.1a3 3 0 1 1-4.2-4.2" />
                          </svg>
                        ) : (
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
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
                          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 16v-4M12 8h.01" />
                          </svg>
                        </span>
                        Card details
                      </button>

                      <button type="button" onClick={() => setShowStatementModal(true)}>
                        <span>
                          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                          </svg>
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
                          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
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
                                {c.label || `${c.network} Card`} · •••• {c.cardNumber.slice(-4)}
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

          {/* SCREEN 3: TRANSACTIONS — 100% EXACT HTML STRUCTURE */}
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

          {/* SCREEN 4: PROFILE SETTINGS & ALL LINKED SUB-VIEWS */}
          {activePage === 'profile' && profileSubView === 'menu' && (
            <section className="scr">
              <h1>Profile Settings</h1>
              <div className="tl" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="li"
                  onClick={() => setProfileSubView('details')}
                >
                  <User size={22} />
                  <span>Profile &amp; Security</span>
                  <i>&#8250;</i>
                </button>

                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('accounts')}
                >
                  <Building size={22} />
                  <span>My Accounts &amp; Bank Details</span>
                  <i>
                    <span className="cbm-badge pri">{orderedAccounts.length}</span>
                    &#8250;
                  </i>
                </button>

                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('deposit')}
                >
                  <Wallet size={22} />
                  <span>Deposit Funds (Bank &amp; Crypto)</span>
                  <i>&#8250;</i>
                </button>

                <button
                  type="button"
                  className="li"
                  onClick={() => onNavigate('kyc')}
                >
                  <ShieldCheck size={22} />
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
                  <Clock size={22} />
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
                  <Bell size={22} />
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
                  <HelpCircle size={22} />
                  <span>Help Centre</span>
                  <i>&#8250;</i>
                </button>

                <button
                  type="button"
                  className="li"
                  onClick={() => setProfileSubView('preferences')}
                >
                  <Settings size={22} />
                  <span>Settings &amp; Language</span>
                  <i>&#8250;</i>
                </button>

                <button
                  type="button"
                  className="li"
                  onClick={onLogout}
                  style={{ color: 'var(--red)' }}
                >
                  <LogOut size={22} style={{ color: 'var(--red)' }} />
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
              onBack={() => onNavigate('profile')}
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
              onBack={() => onNavigate('profile')}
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
              onBack={() => onNavigate('profile')}
              onNavigate={onNavigate}
              onSubmitTicket={onSubmitTicket}
            />
          )}
        </main>

        {/* Exact Fixed Bottom Navigation Bar (5 Tabs) */}
        <nav className="cbm-nav" aria-label="Member Portal Navigation">
          <button
            type="button"
            className={activePage === 'dashboard' ? 'on' : ''}
            onClick={() => onNavigate('dashboard')}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            Dashboard
          </button>

          <button
            type="button"
            className={isTransferArea ? 'on' : ''}
            onClick={() => onNavigate('transfers')}
          >
            <svg width="22" height="20" viewBox="0 0 24 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
            Transfer
          </button>

          <button
            type="button"
            className={activePage === 'cards' ? 'on' : ''}
            onClick={() => onNavigate('cards')}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20" />
            </svg>
            Cards
          </button>

          <button
            type="button"
            className={isTxArea ? 'on' : ''}
            onClick={() => onNavigate('transaction-history')}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21 16-4 4-4-4M17 20V4M3 8l4-4 4 4M7 4v16" />
            </svg>
            Transactions
          </button>

          <button
            type="button"
            className={isProfileArea ? 'on' : ''}
            onClick={() => {
              setProfileSubView('menu');
              onNavigate('profile');
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            Profile
          </button>
        </nav>
      </div>

      {/* Transaction Receipt Modal */}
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
                className={receiptTx.amount >= 0 ? 'g' : 'r'}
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
                  background: 'rgba(224,82,79,.12)',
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

      {/* Apply for New Virtual Card Modal */}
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

      {/* Card Full Details Modal */}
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
              <span style={{ fontWeight: 600 }}>•••• {activeCard.accountNumber.slice(-4)}</span>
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

      {/* Account Statement Modal */}
      {showStatementModal && (
        <div className="cbm-modal-backdrop" onClick={() => setShowStatementModal(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <div>
                <h3>Account Statement Summary</h3>
                <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>
                  Valtier Financial Group · Client {state.profile.clientNumber}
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
                <div style={{ fontWeight: 700 }}>{formatCurrency(acc.balance)}</div>
              </div>
            ))}
            <div className="cbm-row-kv" style={{ fontWeight: 700, fontSize: 15 }}>
              <span>Combined Balance</span>
              <span>
                {formatCurrency(orderedAccounts.reduce((sum, a) => sum + a.balance, 0))}
              </span>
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
  
