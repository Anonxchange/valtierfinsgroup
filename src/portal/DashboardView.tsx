import { FormEvent, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Building,
  CreditCard,
  FileText,
  Moon,
  PieChart,
  Plus,
  Send,
  Shield,
  Sun,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  BankAccount,
  BankingPortalState,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  deriveDeterministicAccountNumber,
  formatCurrency,
  formatIbanFromAccount,
} from '../types/banking';
import { PageId } from '../types/routes';
import { DEFAULT_AVATAR_SRC } from './PortalLayout';

interface DashboardViewProps {
  state: BankingPortalState;
  unreadNotifications: number;
  isAdmin?: boolean;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
  onSelectPrimaryAccount: (accountId: string) => void;
  onQuickPayBill: (payload: {
    accountId: string;
    biller: string;
    amount: number;
  }) => string | null;
  onRequestPayment: (payload: {
    fromName: string;
    email: string;
    amount: number;
    note: string;
  }) => void;
}

export function DashboardView({
  state,
  unreadNotifications,
  isAdmin = false,
  onToggleTheme,
  onNavigate,
  onSelectPrimaryAccount,
  onQuickPayBill,
  onRequestPayment,
}: DashboardViewProps) {
  const [activeModal, setActiveModal] = useState<'pay-bills' | 'request' | 'statement' | null>(null);
  const [biller, setBiller] = useState('Metro Power Utility');
  const [billAmount, setBillAmount] = useState('145.00');
  const [billAccountId, setBillAccountId] = useState(
    state.accounts[1]?.id ?? state.accounts[0]?.id ?? 'a1'
  );
  const [billError, setBillError] = useState<string | null>(null);

  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqAmount, setReqAmount] = useState('');
  const [reqNote, setReqNote] = useState('');

  const fallbackAccNum = deriveDeterministicAccountNumber(
    state.profile.clientNumber || state.profile.email || 'valtier'
  );
  const primaryAccount: BankAccount =
    state.accounts.find((a) => a.id === state.primaryAccountId) ??
    state.accounts[0] ?? {
      id: 'default-savings',
      name: 'Savings',
      type: 'Savings',
      accountNumber: fallbackAccNum,
      maskedNumber: `**** ${fallbackAccNum.slice(-4)}`,
      routingNumber: VALTIER_ROUTING_NUMBER,
      iban: formatIbanFromAccount(fallbackAccNum),
      swift: VALTIER_SWIFT,
      balance: 0,
      status: 'Active',
      openedAt: new Date().toISOString().slice(0, 10),
    };

  const currentMonthPrefix = new Date().toLocaleString('en-US', { month: 'short' });
  const monthlyDeposits = state.transactions
    .filter((t) => t.amount > 0 && t.status === 'approved' && t.date.startsWith(currentMonthPrefix))
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyExpenses = state.transactions
    .filter((t) => t.amount < 0 && t.status === 'approved' && t.date.startsWith(currentMonthPrefix))
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const totalVolume = state.transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const pendingTotal = state.transactions
    .filter((t) => t.status === 'pending')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const pendingWireCount = state.transactions.filter((t) => t.status === 'pending').length;

  // Match exact order shown in p-dashboard: Savings, Business, Checking (+ any newly opened)
  const orderedAccounts = [...state.accounts].sort((a, b) => {
    const rank = (name: string) =>
      name === 'Savings' ? 0 : name === 'Business' ? 1 : name === 'Checking' ? 2 : 3;
    return rank(a.name) - rank(b.name);
  });

  const handlePayBillSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(billAmount);
    if (!biller.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      setBillError('Please enter a valid biller and amount.');
      return;
    }
    const err = onQuickPayBill({
      accountId: billAccountId,
      biller: biller.trim(),
      amount: numeric,
    });
    if (err) {
      setBillError(err);
      return;
    }
    setBillError(null);
    setActiveModal(null);
  };

  const handleRequestSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(reqAmount);
    if (!reqName.trim() || !reqEmail.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      return;
    }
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
    setActiveModal(null);
  };

  return (
    <div className="w-full">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center">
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
            </div>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Welcome back, {state.profile.fullName}
            </p>
          </div>

          <div className="flex items-center space-x-4">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                title="Admin Control Center"
                aria-label="Admin Control Center"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 relative"
              >
                <Shield className="h-5 w-5" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 relative"
            >
              <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              aria-label="Notifications"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-10 w-10 relative"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex items-center space-x-3 text-left"
            >
              <img
                alt={state.profile.fullName}
                loading="lazy"
                width={40}
                height={40}
                decoding="async"
                className="h-10 w-10 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                src={DEFAULT_AVATAR_SRC}
              />
              <div className="hidden sm:block">
                <p className="text-sm font-medium">{state.profile.fullName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{state.profile.email}</p>
              </div>
            </button>
          </div>
        </div>
      </header>

      <div className="space-y-6">
        {/* Top 4 Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Account Limit</p>
                  <p className="text-xl font-bold">{formatCurrency(state.dailyLimit)}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <CreditCard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Monthly Deposits</p>
                  <p className="text-xl font-bold">{formatCurrency(monthlyDeposits)}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <TrendingDown className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Monthly Expenses</p>
                  <p className="text-xl font-bold">{formatCurrency(monthlyExpenses)}</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Volume</p>
                  <p className="text-xl font-bold">{formatCurrency(totalVolume)}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">All Time</p>
                </div>
                <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <PieChart className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Account Gradient Card */}
        <div className="rounded-lg bg-card shadow-sm mb-6 bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
          <div className="p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-blue-100 text-sm mb-1">{primaryAccount.name} Account</p>
                <p className="text-xl font-semibold">Primary Account</p>
              </div>
              <div className="flex gap-2">
                <div
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                    primaryAccount.status === 'Frozen'
                      ? 'bg-destructive text-destructive-foreground border-transparent'
                      : 'bg-green-500/20 text-green-100 border-green-300/30'
                  }`}
                >
                  Account {primaryAccount.status}
                </div>
                <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors bg-white/20 text-white border-white/30">
                  Verified &amp; Secured
                </div>
              </div>
            </div>
            {primaryAccount.status === 'Frozen' && primaryAccount.freezeReason && (
              <div className="mb-4 rounded-lg bg-white/20 border border-white/30 px-3 py-2 text-xs text-white">
                Account Frozen — {primaryAccount.freezeReason}
              </div>
            )}

            <div className="mb-6">
              <p className="text-blue-100 text-sm mb-2">
                Account Holder: {state.profile.fullName}
              </p>
              <p className="text-4xl font-bold mb-2">{formatCurrency(primaryAccount.balance)}</p>
              <p className="text-blue-100 text-sm">Fiat Balance (USD)</p>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-blue-100 text-sm mb-1">Account Number</p>
                <p className="font-mono text-lg">****** {primaryAccount.accountNumber.slice(-4)}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => onNavigate('transfers')}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 flex-1 bg-white text-blue-600 hover:bg-blue-50"
              >
                <Send className="mr-2 h-4 w-4" />
                Send Money
              </button>
              <button
                type="button"
                onClick={() => onNavigate('deposit')}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 flex-1 bg-white/20 text-white hover:bg-white/30 border border-white/30"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Money
              </button>
            </div>
          </div>
        </div>

        {/* All Accounts */}
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-4">All Accounts</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orderedAccounts.map((acc) => (
              <div
                key={acc.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPrimaryAccount(acc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectPrimaryAccount(acc.id);
                }}
                className="rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{acc.name}</p>
                      <p className="text-2xl font-bold">{formatCurrency(acc.balance)}</p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <CreditCard className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <p className="text-gray-500 dark:text-gray-400">{acc.maskedNumber}</p>
                    <div
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-transparent ${
                        acc.status === 'Frozen'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-primary text-primary-foreground hover:bg-primary/80'
                      }`}
                    >
                      {acc.status}
                    </div>
                  </div>
                  {acc.status === 'Frozen' && acc.freezeReason && (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400 truncate" title={acc.freezeReason}>
                      Reason: {acc.freezeReason}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions (1 col) + Recent Transactions (2 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
              <div className="flex flex-col space-y-1.5 p-6">
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  Quick Actions
                </div>
              </div>
              <div className="p-6 pt-0">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('transfers')}
                    className="gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 py-2 h-24 flex flex-col items-center justify-center"
                  >
                    <Send className="h-6 w-6 mb-2" />
                    Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBillError(null);
                      setActiveModal('pay-bills');
                    }}
                    className="gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 py-2 h-24 flex flex-col items-center justify-center"
                  >
                    <FileText className="h-6 w-6 mb-2" />
                    Pay Bills
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('request')}
                    className="gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 py-2 h-24 flex flex-col items-center justify-center"
                  >
                    <ArrowDownLeft className="h-6 w-6 mb-2" />
                    Request
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('deposit')}
                    className="gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 py-2 h-24 flex flex-col items-center justify-center"
                  >
                    <Building className="h-6 w-6 mb-2" />
                    Bank Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal('statement')}
                    className="gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 py-2 h-24 flex flex-col items-center justify-center"
                  >
                    <FileText className="h-6 w-6 mb-2" />
                    Statement
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('support')}
                    className="gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground px-4 py-2 h-24 flex flex-col items-center justify-center"
                  >
                    <Shield className="h-6 w-6 mb-2" />
                    Help Center
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
              <div className="space-y-1.5 p-6 flex flex-row items-center justify-between">
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  Recent Transactions
                </div>
                <a
                  href="/transaction-history"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('transaction-history');
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  View All
                </a>
              </div>
              <div className="p-6 pt-0">
                <div className="space-y-4">
                  {state.transactions.slice(0, 3).map((tx) => {
                    const isCredit = tx.amount >= 0;
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        <div className="flex items-center">
                          <div
                            className={`h-10 w-10 rounded-full flex items-center justify-center mr-3 ${
                              isCredit
                                ? 'bg-green-100 dark:bg-green-900/30'
                                : 'bg-red-100 dark:bg-red-900/30'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-5 w-5 text-green-600 dark:text-green-400" />
                            ) : (
                              <ArrowUpRight className="h-5 w-5 text-red-600 dark:text-red-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{tx.description}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{tx.date}</p>
                            {tx.status === 'declined' && tx.declineReason && (
                              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
                                Reason: {tx.declineReason}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-bold ${
                              isCredit
                                ? 'text-green-600 dark:text-green-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(Math.abs(tx.amount))}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {tx.category}
                          </p>
                          <div
                            className={`items-center rounded-full border font-semibold transition-colors border-transparent mt-2 text-[10px] h-4 py-0 px-2 capitalize inline-flex ${
                              tx.status === 'approved'
                                ? 'bg-primary text-primary-foreground hover:bg-primary/80'
                                : tx.status === 'declined'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                            }`}
                          >
                            {tx.status}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Account Statistics */}
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm mt-6">
          <div className="flex flex-col space-y-1.5 p-6">
            <div className="text-2xl font-semibold leading-none tracking-tight">
              Account Statistics
            </div>
          </div>
          <div className="p-6 pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">TRANSACTION LIMIT</p>
                <p className="text-2xl font-bold">{formatCurrency(state.dailyLimit)}</p>
                <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                  Daily limit available
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  PENDING TRANSACTIONS
                </p>
                <p className="text-2xl font-bold">{formatCurrency(pendingTotal)}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {pendingWireCount === 0
                    ? 'No pending transactions'
                    : `${pendingWireCount} pending transaction${pendingWireCount > 1 ? 's' : ''}`}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">TOTAL VOLUME</p>
                <p className="text-2xl font-bold">{formatCurrency(totalVolume)}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  All-time transactions
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">Updated in real-time</p>
          </div>
        </div>
      </div>

      {/* Pay Bills Modal */}
      {activeModal === 'pay-bills' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Pay a Bill</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handlePayBillSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Pay From Account</label>
                <select
                  value={billAccountId}
                  onChange={(e) => setBillAccountId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {state.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.maskedNumber}) — {formatCurrency(a.balance)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Biller Name</label>
                <input
                  type="text"
                  required
                  value={biller}
                  onChange={(e) => setBiller(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Amount (USD)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              {billError && <p className="text-xs text-red-600">{billError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                >
                  Pay Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Payment Modal */}
      {activeModal === 'request' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Request Payment</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Payer Name</label>
                <input
                  type="text"
                  required
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  placeholder="Alex Carter"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Payer Email</label>
                <input
                  type="email"
                  required
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Amount (USD)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={reqAmount}
                  onChange={(e) => setReqAmount(e.target.value)}
                  placeholder="250.00"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Note</label>
                <input
                  type="text"
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  placeholder="Invoice #2048"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                >
                  Send Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Statement Modal */}
      {activeModal === 'statement' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-lg border bg-card text-card-foreground p-6 shadow-lg print:border-none print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">Account Statement Summary</h3>
                <p className="text-xs text-muted-foreground">
                  Valtier Financial Group · Client {state.profile.clientNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-md hover:bg-muted print:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 mb-6">
              {state.accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border text-sm"
                >
                  <div>
                    <p className="font-medium">{acc.name} Account</p>
                    <p className="text-xs text-muted-foreground font-mono">{acc.maskedNumber}</p>
                  </div>
                  <p className="font-bold">{formatCurrency(acc.balance)}</p>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3 border-t font-bold">
                <span>Combined Balance</span>
                <span>{formatCurrency(state.accounts.reduce((s, a) => s + a.balance, 0))}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
              >
                Print Statement
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
