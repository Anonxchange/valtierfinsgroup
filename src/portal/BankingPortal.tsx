import { useState } from 'react';
import {
  BankAccount,
  BankingPortalState,
  BankTransaction,
  CryptoDepositAddress,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  formatCurrency,
  formatIbanFromAccount,
  formatNow,
  generateUniqueAccountNumber,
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
  cryptoAddresses: CryptoDepositAddress[];
  isAdmin?: boolean;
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
  cryptoAddresses,
  isAdmin = false,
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

  const nextTxId = (_txs: BankTransaction[]) =>
    `#tx-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;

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
    if (account.status === 'Frozen') {
      return account.freezeReason
        ? `This account is frozen: ${account.freezeReason}`
        : 'This account is currently frozen.';
    }
    if (account.balance < amount) return 'Insufficient balance in selected account.';

    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'payment',
          amount: -amount,
          status: 'pending',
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
          title: 'Bill Payment Pending',
          message: `Your payment of ${formatCurrency(amount)} to ${biller} is pending.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Bill payment of ${formatCurrency(amount)} submitted (Pending).`);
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
    const prefixMap: Record<BankAccount['type'], string> = {
      Savings: '40',
      Checking: '41',
      Business: '42',
      Investment: '43',
    };
    const acctNum = generateUniqueAccountNumber(prefixMap[type] || '40');
    const last4 = acctNum.slice(-4);
    const newAccount: BankAccount = {
      id: `acc-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
      name,
      type,
      accountNumber: acctNum,
      maskedNumber: `**** ${last4}`,
      routingNumber: VALTIER_ROUTING_NUMBER,
      iban: formatIbanFromAccount(acctNum),
      swift: VALTIER_SWIFT,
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
      status: 'pending',
      requestedAt: now.short,
      label,
    };

    onChangeState((prev) => ({
      ...prev,
      cards: [newCard, ...prev.cards],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Virtual Card Application Submitted',
          message: `Your ${network} virtual card application (${label}) is pending.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`${network} virtual card application submitted (Pending).`);
  };

  const handleToggleFreezeCard = (cardId: string) => {
    onChangeState((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => {
        if (c.id !== cardId) return c;
        if (c.status !== 'approved' && c.status !== 'frozen') return c;
        return { ...c, status: c.status === 'frozen' ? 'approved' : 'frozen' };
      }),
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
    reference,
  }: {
    accountId: string;
    amount: number;
    method: string;
    reference?: string;
    status?: 'approved' | 'pending';
  }) => {
    const target = state.accounts.find((a) => a.id === accountId);
    if (!target) return;
    if (target.status === 'Frozen') {
      onToast(
        target.freezeReason
          ? `Account frozen: ${target.freezeReason}`
          : 'This account is currently frozen.'
      );
      return;
    }
    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'deposit',
          amount,
          status: 'pending',
          category: 'Income',
          date: now.full,
          dateShort: now.short,
          description: method,
          accountId,
          toAccount: `${target.name} (${target.maskedNumber})`,
          reference: reference || `VFG-DEP-${Date.now().toString().slice(-6)}`,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: 'Deposit Pending',
          message: `Your ${method} of ${formatCurrency(amount)} for ${target.name} is pending.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Deposit of ${formatCurrency(amount)} submitted (Pending).`);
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
    mode: 'internal' | 'local' | 'international' | 'withdrawal';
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
    if (source.status === 'Frozen') {
      return source.freezeReason
        ? `This account is frozen: ${source.freezeReason}`
        : 'This account is currently frozen.';
    }
    if (source.balance < amount) return 'Insufficient balance in source account.';

    const target = targetAccountId
      ? state.accounts.find((a) => a.id === targetAccountId)
      : undefined;

    if (mode === 'internal' && target?.status === 'Frozen') {
      return target.freezeReason
        ? `Destination account is frozen: ${target.freezeReason}`
        : 'Destination account is currently frozen.';
    }

    const now = formatNow();
    const isInternal = mode === 'internal';
    const isWithdrawal = mode === 'withdrawal';

    onChangeState((prev) => ({
      ...prev,
      accounts: isInternal
        ? prev.accounts.map((a) => {
            if (a.id === sourceAccountId) {
              return { ...a, balance: Number((a.balance - amount).toFixed(2)) };
            }
            if (target && a.id === target.id) {
              return { ...a, balance: Number((a.balance + amount).toFixed(2)) };
            }
            return a;
          })
        : prev.accounts,
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: isWithdrawal ? 'withdrawal' : 'transfer',
          amount: -amount,
          status: isInternal ? 'approved' : 'pending',
          category,
          date: now.full,
          dateShort: now.short,
          description,
          accountId: sourceAccountId,
          fromAccount: `${source.name} (${source.maskedNumber})`,
          toAccount: target
            ? `${target.name} (${target.maskedNumber})`
            : `${recipientName ?? (isWithdrawal ? 'External Payout' : 'External')}${bankName ? ` · ${bankName}` : ''}`,
          bankName,
          reference: `${isWithdrawal ? 'VFG-WDR' : 'VFG-TRF'}-${Date.now().toString().slice(-6)}`,
        },
        ...prev.transactions,
      ],
      notifications: [
        {
          id: `n-${Date.now()}`,
          title: isInternal
            ? 'Transfer Completed'
            : isWithdrawal
              ? 'Withdrawal Pending'
              : 'Transfer Pending',
          message: isInternal
            ? `Transferred ${formatCurrency(amount)} from ${source.name} to ${target?.name ?? 'destination account'}.`
            : isWithdrawal
              ? `Your withdrawal of ${formatCurrency(amount)} from ${source.name} is pending.`
              : `Your transfer of ${formatCurrency(amount)} from ${source.name} to ${recipientName ?? 'beneficiary'} is pending.`,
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
    if (source.status === 'Frozen') {
      return source.freezeReason
        ? `This account is frozen: ${source.freezeReason}`
        : 'This account is currently frozen.';
    }
    if (source.balance < amount) return 'Insufficient balance in selected account.';

    const now = formatNow();
    onChangeState((prev) => ({
      ...prev,
      transactions: [
        {
          id: nextTxId(prev.transactions),
          type: 'wire transfer',
          amount: -amount,
          status: 'pending',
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
          title: 'Wire Transfer Pending',
          message: `Your wire transfer of ${formatCurrency(amount)} to ${bankName} is pending.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Wire transfer of ${formatCurrency(amount)} submitted (Pending).`);
    return null;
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
  }): string => {
    const now = formatNow();
    const ticketId = `TKT-${Date.now().toString().slice(-5)}`;
    onChangeState((prev) => ({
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
          title: `Support Case Created (${ticketId})`,
          message: `Your inquiry "${payload.subject}" (${payload.priority}) has been routed to Valtier Client Concierge.`,
          date: now.locale,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    onToast(`Support case ${ticketId} submitted.`);
    return ticketId;
  };

  return (
    <PortalLayout
      activePage={activePage}
      userName={state.profile.fullName}
      userEmail={state.profile.email}
      unreadNotifications={unreadNotifications}
      pendingCount={pendingCount}
      isAdmin={isAdmin}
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
          isAdmin={isAdmin}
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
          primaryAccountId={state.primaryAccountId}
          cryptoAddresses={cryptoAddresses}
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
        <PendingTransactionsView transactions={state.transactions} />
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
          accounts={state.accounts}
          transactions={state.transactions}
          tickets={state.tickets}
          onNavigate={onNavigate}
          onSubmitTicket={handleSubmitTicket}
        />
      )}
    </PortalLayout>
  );
}
