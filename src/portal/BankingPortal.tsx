import { useState } from 'react';
import {
  BankAccount,
  BankingPortalState,
  BankTransaction,
  formatCurrency,
  formatNow,
  KycInfo,
  MemberProfile,
  VirtualCard,
} from '../types/banking';
import { PageId, PortalPageId } from '../types/routes';
import { AccountsView, TransactionHistoryView } from './AccountsAndHistoryViews';
import { CardsView, KycView } from './CardsAndKycViews';
import { DashboardView } from './DashboardView';
import {
  DepositView,
  PendingTransactionsView,
  TransfersView,
  WireTransferView,
} from './DepositAndTransfersViews';
import {
  NotificationsView,
  ProfileView,
  SupportView,
} from './NotificationsProfileSupportViews';
import { PortalLayout } from './PortalLayout';

interface BankingPortalProps {
  activePage: PortalPageId;
  state: BankingPortalState;
  onChangeState: (updater: (prev: BankingPortalState) => BankingPortalState) => void;
  isDark: boolean;
  language: string;
  onToggleTheme: () => void;
  onLanguageChange: (lang: string) => void;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  onToast: (message: string) => void;
  onUpdatePassword?: (newPassword: string) => Promise<string | null>;
}

export function BankingPortal({
  activePage,
  state,
  onChangeState,
  isDark,
  language,
  onToggleTheme,
  onLanguageChange,
  onNavigate,
  onLogout,
  onToast,
  onUpdatePassword,
}: BankingPortalProps) {
  const [preselectedTransferSource, setPreselectedTransferSource] = useState<string | undefined>(
    undefined
  );

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const pendingCount = state.transactions.filter((t) => t.status === 'pending').length;

  const nextTxId = (txs: BankTransaction[]) => `#x${txs.length + 1}`;

  const handleSelectPrimaryAccount = (accountId: string) => {
    onChangeState((prev) => ({ ...prev, primaryAccountId: accountId }));
  };

  const handleQuickPayBill = ({
    accountId,
    biller,
    amount,
  }: {
    accountId: string;
    biller: string;
    amount: number;
  }): string | null => {
    const account = state.accounts.find((a) => a.id === accountId);
    if (!account) return 'Selected account not found.';
    if (account.balance < amount) return 'Insufficient balance in selected account.';

    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId ? { ...a, balance: Number((a.balance - amount).toFixed(2)) } : a
      ),
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'payment',
          amount: -amount,
          status: 'approved',
          category: 'Bills',
          date: now.full,
          dateShort: now.short,
          description: biller,
          accountId,
          fromAccount: `${account.name} (${account.maskedNumber})`,
          toAccount: biller,
          reference: `VFG-PAY-${Date.now().toString().slice(-6)}`,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Bill payment sent',
          message: `Paid ${formatCurrency(amount)} to ${biller}.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Paid ${formatCurrency(amount)} to ${biller}.`);
    return null;
  };

  const handleRequestPayment = ({
    fromName,
    email,
    amount,
    note,
  }: {
    fromName: string;
    email: string;
    amount: number;
    note: string;
  }) => {
    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Payment request sent',
          message: `Requested ${formatCurrency(amount)} from ${fromName} (${email}) — ${note}.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Payment request for ${formatCurrency(amount)} sent to ${fromName}.`);
  };

  const handleAddAccount = ({
    name,
    type,
    initialDeposit,
  }: {
    name: string;
    type: BankAccount['type'];
    initialDeposit: number;
  }) => {
    const now = formatNow();
    const suffix = String(Math.floor(3000 + Math.random() * 6999));
    const acctNum = `100000${suffix}`;
    const newAccount: BankAccount = {
      id: `a${state.accounts.length + 1}`,
      name,
      type,
      accountNumber: acctNum,
      maskedNumber: `**** ${suffix}`,
      routingNumber: '251480576',
      iban: `US89 VALT 2514 8057 6000 ${suffix}`,
      swift: 'VALTUS33',
      balance: initialDeposit,
      status: 'Active',
      openedAt: new Date().toISOString().slice(0, 10),
    };

    onChangeState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAccount],
      transactions:
        initialDeposit > 0
          ? [
              {
                id: nextTxId(prev.transactions),
                type: 'deposit',
                amount: initialDeposit,
                status: 'approved',
                category: 'Income',
                date: now.full,
                dateShort: now.short,
                description: `Opening deposit — ${name}`,
                accountId: newAccount.id,
                toAccount: `${name} (${newAccount.maskedNumber})`,
                reference: `VFG-OPN-${Date.now().toString().slice(-6)}`,
              },
              ...prev.transactions,
            ]
          : prev.transactions,
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'New account opened',
          message: `Your ${name} (${type}) account ${newAccount.maskedNumber} is now active.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`${name} account opened and ready to use.`);
  };

  const handleApplyCard = ({
    accountId,
    network,
    dailyLimit,
    label,
  }: {
    accountId: string;
    network: 'VISA' | 'MASTERCARD';
    dailyLimit: number;
    label: string;
  }) => {
    const linked = state.accounts.find((a) => a.id === accountId) ?? state.accounts[0];
    const now = formatNow();
    const prefix = network === 'VISA' ? '4532' : '5425';
    const rand12 = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('');
    const newCard: VirtualCard = {
      id: `card-${Date.now()}`,
      network,
      cardNumber: `${prefix}${rand12}`,
      expiry: '12/30',
      cvv: String(Math.floor(100 + Math.random() * 899)),
      accountNumber: linked.accountNumber,
      accountId: linked.id,
      holderName: state.profile.fullName,
      dailyLimit,
      balance: linked.balance,
      status: 'approved',
      requestedAt: now.short,
      label,
    };

    onChangeState((prev) => ({
      ...prev,
      cards: [newCard, ...prev.cards],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Virtual card issued',
          message: `Your ${network} virtual card ending in ${newCard.cardNumber.slice(-4)} is active.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`${network} virtual card issued immediately.`);
  };

  const handleToggleFreezeCard = (cardId: string) => {
    onChangeState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === cardId
          ? { ...c, status: c.status === 'frozen' ? 'approved' : 'frozen' }
          : c
      ),
    }));
  };

  const handleUpdateKyc = ({
    kyc,
    profile,
  }: {
    kyc: Partial<KycInfo>;
    profile: Partial<MemberProfile>;
  }) => {
    onChangeState((prev) => ({
      ...prev,
      kyc: { ...prev.kyc, ...kyc },
      profile: { ...prev.profile, ...profile },
    }));
    onToast('KYC verification profile updated.');
  };

  const handleRecordDeposit = ({
    accountId,
    amount,
    method,
  }: {
    accountId: string;
    amount: number;
    method: string;
  }) => {
    const target = state.accounts.find((a) => a.id === accountId);
    if (!target) return;
    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId ? { ...a, balance: Number((a.balance + amount).toFixed(2)) } : a
      ),
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'deposit',
          amount,
          status: 'approved',
          category: 'Income',
          date: now.full,
          dateShort: now.short,
          description: method,
          accountId,
          toAccount: `${target.name} (${target.maskedNumber})`,
          reference: `VFG-DEP-${Date.now().toString().slice(-6)}`,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Deposit received',
          message: `Your ${method.toLowerCase()} of ${formatCurrency(amount)} was credited to ${target.name}.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Credited ${formatCurrency(amount)} to ${target.name}.`);
  };

  const handleExecuteTransfer = ({
    mode,
    sourceAccountId,
    targetAccountId,
    recipientName,
    bankName,
    amount,
    description,
    category,
  }: {
    mode: 'internal' | 'local' | 'international';
    sourceAccountId: string;
    targetAccountId?: string;
    recipientName?: string;
    bankName?: string;
    amount: number;
    description: string;
    category: string;
  }): string | null => {
    const source = state.accounts.find((a) => a.id === sourceAccountId);
    if (!source) return 'Source account not found.';
    if (source.balance < amount) return 'Insufficient balance in source account.';

    const target = targetAccountId
      ? state.accounts.find((a) => a.id === targetAccountId)
      : undefined;

    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id === sourceAccountId) {
          return { ...a, balance: Number((a.balance - amount).toFixed(2)) };
        }
        if (mode === 'internal' && target && a.id === target.id) {
          return { ...a, balance: Number((a.balance + amount).toFixed(2)) };
        }
        return a;
      }),
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'transfer',
          amount: -amount,
          status: 'approved',
          category,
          date: now.full,
          dateShort: now.short,
          description,
          accountId: sourceAccountId,
          fromAccount: `${source.name} (${source.maskedNumber})`,
          toAccount: target
            ? `${target.name} (${target.maskedNumber})`
            : `${recipientName ?? 'External'}${bankName ? ` · ${bankName}` : ''}`,
          bankName,
          reference: `VFG-TRF-${Date.now().toString().slice(-6)}`,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Transfer completed',
          message: `Transferred ${formatCurrency(amount)} from ${source.name}${
            target ? ` to ${target.name}` : ` to ${recipientName ?? 'beneficiary'}`
          }.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));

    return null;
  };

  const handleCreateWireTransfer = ({
    accountId,
    recipientAccount,
    recipientEmail,
    bankName,
    amount,
    description,
    category,
    authorized,
  }: {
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
  }): string | null => {
    const source = state.accounts.find((a) => a.id === accountId);
    if (!source) return 'Source account not found.';
    if (source.balance < amount) return 'Insufficient balance in selected account.';

    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      accounts: authorized
        ? prev.accounts.map((a) =>
            a.id === accountId ? { ...a, balance: Number((a.balance - amount).toFixed(2)) } : a
          )
        : prev.accounts,
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'wire transfer',
          amount: -amount,
          status: authorized ? 'approved' : 'pending',
          category,
          date: now.full,
          dateShort: now.short,
          description,
          accountId,
          fromAccount: `${source.name} (${source.maskedNumber})`,
          toAccount: `${bankName} (${recipientAccount})`,
          recipientEmail,
          bankName,
          reference: `VFG-WIR-${Date.now().toString().slice(-6)}`,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: authorized ? 'Wire transfer dispatched' : 'Wire transfer pending PIN',
          message: authorized
            ? `Wire transfer of ${formatCurrency(amount)} to ${bankName} was authorized.`
            : `Wire transfer of ${formatCurrency(amount)} to ${bankName} is awaiting PIN verification.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    return null;
  };

  const handleAuthorizePending = (txId: string) => {
    const targetTx = state.transactions.find((t) => t.id === txId);
    if (!targetTx) return;
    const now = formatNow();
    const debitAmount = Math.abs(targetTx.amount);

    onChangeState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === targetTx.accountId
          ? { ...a, balance: Number(Math.max(0, a.balance - debitAmount).toFixed(2)) }
          : a
      ),
      transactions: prev.transactions.map((t) =>
        t.id === txId ? { ...t, status: 'approved' } : t
      ),
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Pending transfer authorized',
          message: `Transaction ${txId} (${formatCurrency(debitAmount)}) has been verified and completed.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Transaction ${txId} authorized successfully.`);
  };

  const handleMarkRead = (id: string) => {
    onChangeState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const handleMarkAllRead = () => {
    onChangeState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleUpdateProfile = (updates: Partial<MemberProfile>) => {
    onChangeState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...updates },
    }));
  };

  const handleSubmitTicket = (payload: {
    name: string;
    email: string;
    phone: string;
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => {
    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      tickets: [
        {
          id: `TKT-${Date.now().toString().slice(-5)}`,
          ...payload,
          status: 'Open',
          createdAt: now.short,
        },
        ...prev.tickets,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Support ticket created',
          message: `Your inquiry "${payload.subject}" (${payload.priority}) has been routed to concierge support.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast('Support inquiry submitted.');
  };

  return (
    <PortalLayout
      activePage={activePage}
      userName={state.profile.fullName}
      userEmail={state.profile.email}
      unreadNotifications={unreadNotifications}
      pendingCount={pendingCount}
      isDark={isDark}
      language={language}
      onToggleTheme={onToggleTheme}
      onLanguageChange={onLanguageChange}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      {activePage === 'dashboard' && (
        <DashboardView
          state={state}
          unreadNotifications={unreadNotifications}
          onToggleTheme={onToggleTheme}
          onNavigate={onNavigate}
          onSelectPrimaryAccount={handleSelectPrimaryAccount}
          onQuickPayBill={handleQuickPayBill}
          onRequestPayment={handleRequestPayment}
        />
      )}
      {activePage === 'accounts' && (
        <AccountsView
          accounts={state.accounts}
          transactions={state.transactions}
          onTransferFrom={(accountId) => {
            setPreselectedTransferSource(accountId);
            onNavigate('transfers');
          }}
          onAddAccount={handleAddAccount}
        />
      )}
      {activePage === 'transaction-history' && (
        <TransactionHistoryView transactions={state.transactions} />
      )}
      {activePage === 'cards' && (
        <CardsView
          cards={state.cards}
          accounts={state.accounts}
          onApplyCard={handleApplyCard}
          onToggleFreezeCard={handleToggleFreezeCard}
        />
      )}
      {activePage === 'kyc' && (
        <KycView
          kyc={state.kyc}
          profile={state.profile}
          onUpdateKyc={handleUpdateKyc}
        />
      )}
      {activePage === 'deposit' && (
        <DepositView
          profile={state.profile}
          accounts={state.accounts}
          onRecordDeposit={handleRecordDeposit}
        />
      )}
      {activePage === 'transfers' && (
        <TransfersView
          accounts={state.accounts}
          initialSourceAccountId={preselectedTransferSource}
          onExecuteTransfer={handleExecuteTransfer}
        />
      )}
      {activePage === 'wire-transfer' && (
        <WireTransferView
          accounts={state.accounts}
          expectedPin={state.profile.transferPin}
          onCreateWireTransfer={handleCreateWireTransfer}
        />
      )}
      {activePage === 'pending-transactions' && (
        <PendingTransactionsView
          transactions={state.transactions}
          expectedPin={state.profile.transferPin}
          onAuthorizePending={handleAuthorizePending}
        />
      )}
      {activePage === 'notifications' && (
        <NotificationsView
          notifications={state.notifications}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        />
      )}
      {activePage === 'profile' && (
        <ProfileView
          profile={state.profile}
          accounts={state.accounts}
          onUpdateProfile={handleUpdateProfile}
          onUpdatePassword={onUpdatePassword}
          onLogout={onLogout}
        />
      )}
      {activePage === 'support' && (
        <SupportView
          profile={state.profile}
          tickets={state.tickets}
          onSubmitTicket={handleSubmitTicket}
        />
      )}
    </PortalLayout>
  );
}
