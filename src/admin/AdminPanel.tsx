import { FormEvent, useState } from 'react';
import {
  Bell,
  CheckCircle,
  Clock,
  CreditCard,
  DollarSign,
  Edit,
  Eye,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { DEFAULT_AVATAR_SRC } from '../types/banking';
import {
  AdminAuditLog,
  BankAccount,
  BankTransaction,
  CryptoDepositAddress,
  KycInfo,
  MemberAccountStatus,
  MemberRecord,
  PlatformState,
  TransactionStatus,
  TransactionType,
  UserRole,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  VirtualCard,
  formatCurrency,
  formatDateLabel,
  formatIbanFromAccount,
  formatNow,
  generateUniqueAccountNumber,
  toDateTimeLocalValue,
} from '../types/banking';
import { PageId } from '../types/routes';
import {
  AdminAccountsTab,
  AdminActions,
  AdminCardsTab,
  AdminCryptoDepositsTab,
  AdminKycTab,
  AdminNotificationsTab,
  AdminSupportTab,
  AdminTransactionsTab,
} from './AdminModules';

type AdminTabId =
  | 'overview'
  | 'users'
  | 'accounts'
  | 'transactions'
  | 'crypto'
  | 'cards'
  | 'kyc'
  | 'notifications'
  | 'support'
  | 'audit';

interface AdminPanelProps {
  platform: PlatformState;
  onChangePlatform: (updater: (prev: PlatformState) => PlatformState) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (message: string) => void;
  adminEmail?: string;
  auditLogs: AdminAuditLog[];
  onAdminLogout: () => void;
  onLogAdminAction?: (
    action: string,
    targetMemberId: string | null,
    details?: Record<string, unknown>
  ) => void;
}

const INPUT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const SELECT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';

function randomDigits(len: number): string {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += Math.floor(Math.random() * 10);
  }
  return out;
}

export function AdminPanel({
  platform,
  onChangePlatform,
  isDark,
  onToggleTheme,
  onNavigate,
  onToast,
  adminEmail,
  auditLogs,
  onAdminLogout,
  onLogAdminAction,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // User search & filter
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<string>('ALL');

  // Modals
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberRecord | null>(null);
  const [deletingMember, setDeletingMember] = useState<MemberRecord | null>(null);
  const [clearingMember, setClearingMember] = useState<MemberRecord | null>(null);
  const [clearIncludeNotifs, setClearIncludeNotifs] = useState(false);
  const [resettingMember, setResettingMember] = useState<MemberRecord | null>(null);
  const [overviewDeclineTx, setOverviewDeclineTx] = useState<{
    member: MemberRecord;
    tx: BankTransaction;
  } | null>(null);
  const [overviewDeclineReason, setOverviewDeclineReason] = useState('');
  const [balanceModal, setBalanceModal] = useState<{
    memberId: string;
    accountId: string;
  } | null>(null);

  // Add User Form
  const [addFirstName, setAddFirstName] = useState('');
  const [addLastName, setAddLastName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addUsername, setAddUsername] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addCity, setAddCity] = useState('New York');
  const [addCountry, setAddCountry] = useState('United States');
  const [addSavingsBalance, setAddSavingsBalance] = useState('10000');
  const [addCheckingBalance, setAddCheckingBalance] = useState('2500');
  const [addDailyLimit, setAddDailyLimit] = useState('250000');
  const [addPin, setAddPin] = useState('1234');
  const [addKycStatus, setAddKycStatus] = useState<KycInfo['status']>('Approved');
  const [addMemberStatus, setAddMemberStatus] = useState<MemberAccountStatus>('Active');

  // Edit User Form
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editClientNumber, setEditClientNumber] = useState('');
  const [editPin, setEditPin] = useState('');
  const [editDailyLimit, setEditDailyLimit] = useState('');
  const [editMemberStatus, setEditMemberStatus] = useState<MemberAccountStatus>('Active');
  const [editKycStatus, setEditKycStatus] = useState<KycInfo['status']>('Approved');
  const [editRole, setEditRole] = useState<UserRole>('member');

  // Balance Top Up / Adjust Form
  const [balMemberId, setBalMemberId] = useState(platform.members[0]?.id ?? '');
  const [balAccountId, setBalAccountId] = useState(
    platform.members[0]?.accounts[0]?.id ?? ''
  );
  const [balMode, setBalMode] = useState<'credit' | 'debit' | 'set'>('credit');
  const [balAmount, setBalAmount] = useState('5000');
  const [balDesc, setBalDesc] = useState('Admin Balance Top-Up');
  const [balDate, setBalDate] = useState(() => toDateTimeLocalValue());
  const [balRecordTx, setBalRecordTx] = useState(true);
  const [balNotify, setBalNotify] = useState(true);

  const members = platform.members;
  const activeMember =
    members.find((m) => m.id === platform.activeMemberId) ?? members[0];

  // Aggregated stats
  const totalMembers = members.length;
  const totalPlatformAssets = members.reduce(
    (sum, m) => sum + m.accounts.reduce((s, a) => s + a.balance, 0),
    0
  );
  const pendingTransactions = members.flatMap((m) =>
    m.transactions
      .filter((t) => t.status === 'pending')
      .map((tx) => ({ member: m, tx }))
  );
  const pendingKycCount = members.filter((m) => m.kyc.status !== 'Approved').length;
  const pendingCardsCount = members.reduce(
    (sum, m) => sum + m.cards.filter((c) => c.status === 'pending').length,
    0
  );
  const openTicketsCount = members.reduce(
    (sum, m) => sum + m.tickets.filter((t) => t.status !== 'Resolved').length,
    0
  );

  const updateMember = (
    memberId: string,
    updater: (member: MemberRecord) => MemberRecord
  ) => {
    onChangePlatform((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? updater(m) : m)),
    }));
  };

  const openBalanceModal = (memberId: string, accountId?: string) => {
    const m = members.find((x) => x.id === memberId) ?? members[0];
    if (!m) return;
    const accId = accountId || m.primaryAccountId || m.accounts[0]?.id || '';
    setBalMemberId(m.id);
    setBalAccountId(accId);
    setBalMode('credit');
    setBalAmount('5000');
    setBalDesc('Admin Balance Top-Up');
    setBalDate(toDateTimeLocalValue());
    setBalRecordTx(true);
    setBalNotify(true);
    setBalanceModal({ memberId: m.id, accountId: accId });
  };

  const handleBalanceSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(balAmount);
    if (!Number.isFinite(numeric) || numeric < 0) return;
    if (balMode !== 'set' && numeric <= 0) return;

    const targetMember = members.find((m) => m.id === balMemberId);
    if (!targetMember) return;
    const targetAcc =
      targetMember.accounts.find((a) => a.id === balAccountId) ??
      targetMember.accounts[0];
    if (!targetAcc) return;

    const chosenDate = formatDateLabel(balDate || undefined);
    const delta =
      balMode === 'credit'
        ? numeric
        : balMode === 'debit'
          ? -numeric
          : numeric - targetAcc.balance;
    const nextBalance =
      balMode === 'set' ? numeric : Math.max(0, targetAcc.balance + delta);

    updateMember(targetMember.id, (m) => {
      const updatedAccounts = m.accounts.map((a) =>
        a.id === targetAcc.id ? { ...a, balance: nextBalance } : a
      );
      const updatedCards = m.cards.map((c) =>
        c.accountId === targetAcc.id ? { ...c, balance: nextBalance } : c
      );

      const nextTransactions = balRecordTx
        ? [
            {
              id: `#adm-${Date.now().toString().slice(-5)}`,
              type: (delta >= 0 ? 'deposit' : 'withdrawal') as TransactionType,
              amount: delta,
              status: 'approved' as TransactionStatus,
              category: delta >= 0 ? 'Income' : 'Adjustment',
              date: chosenDate.full,
              dateShort: chosenDate.short,
              description:
                balDesc.trim() ||
                (balMode === 'set'
                  ? 'Account Balance Adjustment'
                  : delta >= 0
                    ? 'Admin Balance Top-Up'
                    : 'Admin Balance Deduction'),
              accountId: targetAcc.id,
              toAccount:
                delta >= 0 ? `${targetAcc.name} (${targetAcc.maskedNumber})` : undefined,
              fromAccount:
                delta < 0 ? `${targetAcc.name} (${targetAcc.maskedNumber})` : undefined,
              reference: `VFG-ADM-${Date.now().toString().slice(-6)}`,
            },
            ...m.transactions,
          ]
        : m.transactions;

      const nextNotifications = balNotify
        ? [
            {
              id: `n-adm-${Date.now()}`,
              title:
                delta >= 0 ? 'Account Credited' : 'Account Balance Adjusted',
              message: `${targetAcc.name} (${targetAcc.maskedNumber}) balance updated to ${formatCurrency(nextBalance)}${balDesc.trim() ? ` — ${balDesc.trim()}` : ''}.`,
              date: chosenDate.locale,
              read: false,
            },
            ...m.notifications,
          ]
        : m.notifications;

      return {
        ...m,
        accounts: updatedAccounts,
        cards: updatedCards,
        transactions: nextTransactions,
        notifications: nextNotifications,
      };
    });

    setBalanceModal(null);
    onLogAdminAction?.('ADJUST_BALANCE', targetMember.id, {
      account: targetAcc.name,
      mode: balMode,
      newBalance: nextBalance,
      date: chosenDate.full,
    });
    onToast(
      `Updated ${targetMember.profile.fullName}'s ${targetAcc.name} balance to ${formatCurrency(nextBalance)}.`
    );
  };

  const handleAddUserSubmit = (e: FormEvent) => {
    e.preventDefault();
    const first = addFirstName.trim();
    const last = addLastName.trim();
    const email = addEmail.trim();
    if (!first || !last || !email) return;

    const fullName = `${first} ${last}`;
    const username =
      addUsername.trim() ||
      `${first}${last}`.toLowerCase().replace(/[^a-z0-9]/g, '');
    const now = formatNow();
    const id = `mem-${Date.now()}`;
    const accNum1 = generateUniqueAccountNumber('40');
    const accNum2 = generateUniqueAccountNumber('41');
    const savBal = Math.max(0, Number(addSavingsBalance) || 0);
    const chkBal = Math.max(0, Number(addCheckingBalance) || 0);
    const todayIso = new Date().toISOString().slice(0, 10);

    const newMember: MemberRecord = {
      id,
      memberStatus: addMemberStatus,
      createdAt: todayIso,
      isAuthenticated: false,
      dailyLimit: Math.max(1000, Number(addDailyLimit) || 250000),
      primaryAccountId: `${id}-a1`,
      profile: {
        firstName: first,
        lastName: last,
        fullName,
        username,
        email,
        phone: addPhone.trim(),
        addressLine1: '',
        addressLine2: '',
        city: addCity.trim() || 'New York',
        state: 'NY',
        zipCode: '10005',
        country: addCountry.trim() || 'United States',
        dateOfBirth: '1992-01-01',
        clientNumber: `C-${randomDigits(6)}`,
        transferPin: addPin.trim() || '1234',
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
          balance: savBal,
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
          balance: chkBal,
          status: 'Active',
          openedAt: todayIso,
        },
      ],
      transactions:
        savBal > 0
          ? [
              {
                id: `#tx-${Date.now().toString(36).toUpperCase()}-${randomDigits(3)}`,
                type: 'deposit',
                amount: savBal,
                status: 'approved',
                category: 'Income',
                date: now.full,
                dateShort: now.short,
                description: 'Opening deposit',
                accountId: `${id}-a1`,
                toAccount: `Savings (**** ${accNum1.slice(-4)})`,
                reference: `VFG-OPEN-${randomDigits(6)}`,
              },
            ]
          : [],
      cards: [
        {
          id: `card-${id}-1`,
          network: 'VISA',
          cardNumber: `4000${randomDigits(12)}`,
          expiry: '12/30',
          cvv: randomDigits(3),
          accountNumber: accNum1,
          accountId: `${id}-a1`,
          holderName: fullName,
          dailyLimit: 50000,
          balance: savBal,
          status: 'approved',
          requestedAt: now.short,
          label: 'Primary Virtual Visa',
        },
      ],
      notifications: [
        {
          id: `n-${id}-welcome`,
          title: 'Welcome to Valtier Financial Group',
          message: `Your membership profile and accounts have been provisioned by our operations team.`,
          date: now.locale,
          read: false,
        },
      ],
      tickets: [],
      kyc: {
        status: addKycStatus,
        approvedDate: addKycStatus === 'Approved' ? now.short : '',
        ssn: `***-**-${randomDigits(4)}`,
        frontFileName: 'id_front_verified.jpg',
        backFileName: 'id_back_verified.jpg',
      },
    };

    onChangePlatform((prev) => ({
      ...prev,
      members: [newMember, ...prev.members],
    }));

    setAddFirstName('');
    setAddLastName('');
    setAddEmail('');
    setAddUsername('');
    setAddPhone('');
    setShowAddUserModal(false);
    onLogAdminAction?.('CREATE_MEMBER', newMember.id, {
      email,
      fullName,
    });
    onToast(`Added new member ${fullName} (${email}).`);
  };

  const openEditMemberModal = (m: MemberRecord) => {
    setEditingMember(m);
    setEditFullName(m.profile.fullName);
    setEditEmail(m.profile.email);
    setEditUsername(m.profile.username);
    setEditPhone(m.profile.phone);
    setEditAddress(m.profile.addressLine1);
    setEditCity(m.profile.city);
    setEditCountry(m.profile.country);
    setEditClientNumber(m.profile.clientNumber);
    setEditPin(m.profile.transferPin);
    setEditDailyLimit(String(m.dailyLimit));
    setEditMemberStatus(m.memberStatus);
    setEditKycStatus(m.kyc.status);
    setEditRole(m.role ?? 'member');
  };

  const handleEditUserSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    const trimmedName = editFullName.trim() || editingMember.profile.fullName;
    const parts = trimmedName.split(' ');
    const now = formatNow();

    updateMember(editingMember.id, (m) => ({
      ...m,
      role: editRole,
      memberStatus: editMemberStatus,
      dailyLimit: Math.max(1000, Number(editDailyLimit) || m.dailyLimit),
      profile: {
        ...m.profile,
        firstName: parts[0] || m.profile.firstName,
        lastName: parts.slice(1).join(' ') || m.profile.lastName,
        fullName: trimmedName,
        email: editEmail.trim() || m.profile.email,
        username: editUsername.trim() || m.profile.username,
        phone: editPhone.trim(),
        addressLine1: editAddress.trim(),
        city: editCity.trim(),
        country: editCountry.trim(),
        clientNumber: editClientNumber.trim() || m.profile.clientNumber,
        transferPin: editPin.trim() || m.profile.transferPin,
      },
      cards: m.cards.map((c) => ({ ...c, holderName: trimmedName })),
      kyc: {
        ...m.kyc,
        status: editKycStatus,
        approvedDate:
          editKycStatus === 'Approved' ? m.kyc.approvedDate || now.short : '',
      },
    }));

    onLogAdminAction?.('UPDATE_MEMBER', editingMember.id, {
      fullName: trimmedName,
      role: editRole,
      status: editMemberStatus,
      kyc: editKycStatus,
    });
    setEditingMember(null);
    onToast(`Saved changes for ${trimmedName}.`);
  };

  const handleConfirmDeleteMember = () => {
    if (!deletingMember) return;
    if (members.length <= 1) {
      onToast('At least one member account must remain on the platform.');
      setDeletingMember(null);
      return;
    }
    const targetName = deletingMember.profile.fullName;
    const targetId = deletingMember.id;
    onChangePlatform((prev) => {
      const remaining = prev.members.filter((m) => m.id !== targetId);
      const nextActive =
        prev.activeMemberId === targetId ? remaining[0].id : prev.activeMemberId;
      return {
        ...prev,
        members: remaining,
        activeMemberId: nextActive,
      };
    });
    onLogAdminAction?.('DELETE_MEMBER', targetId, {
      fullName: targetName,
      email: deletingMember.profile.email,
    });
    setDeletingMember(null);
    onToast(`Deleted member ${targetName} and all associated records.`);
  };

  const handleSaveCryptoAddress = (payload: Omit<CryptoDepositAddress, 'updatedAt'>) => {
    const nowIso = new Date().toISOString();
    const record: CryptoDepositAddress = {
      ...payload,
      updatedAt: nowIso,
    };
    const exists = platform.cryptoAddresses.some((c) => c.id === payload.id);
    onChangePlatform((prev) => ({
      ...prev,
      cryptoAddresses: exists
        ? prev.cryptoAddresses.map((c) => (c.id === payload.id ? record : c))
        : [record, ...prev.cryptoAddresses],
    }));
    onLogAdminAction?.(exists ? 'UPDATE_CRYPTO_ADDRESS' : 'ADD_CRYPTO_ADDRESS', null, {
      ticker: payload.ticker,
      network: payload.network,
      active: payload.active,
    });
    onToast(
      exists
        ? `Updated ${payload.name} (${payload.ticker}) deposit wallet.`
        : `Added ${payload.name} (${payload.ticker}) deposit wallet.`
    );
  };

  const handleToggleCryptoAddress = (id: string) => {
    const target = platform.cryptoAddresses.find((c) => c.id === id);
    if (!target) return;
    const nextActive = !target.active;
    onChangePlatform((prev) => ({
      ...prev,
      cryptoAddresses: prev.cryptoAddresses.map((c) =>
        c.id === id ? { ...c, active: nextActive, updatedAt: new Date().toISOString() } : c
      ),
    }));
    onLogAdminAction?.('TOGGLE_CRYPTO_ADDRESS', null, {
      ticker: target.ticker,
      network: target.network,
      active: nextActive,
    });
    onToast(
      `${target.name} (${target.ticker}) deposit wallet is now ${nextActive ? 'active' : 'hidden'}.`
    );
  };

  const handleDeleteCryptoAddress = (id: string) => {
    const target = platform.cryptoAddresses.find((c) => c.id === id);
    onChangePlatform((prev) => ({
      ...prev,
      cryptoAddresses: prev.cryptoAddresses.filter((c) => c.id !== id),
    }));
    onLogAdminAction?.('DELETE_CRYPTO_ADDRESS', null, {
      ticker: target?.ticker ?? id,
      network: target?.network ?? '',
    });
    onToast('Removed crypto deposit wallet address.');
  };

  const impersonateMember = (memberId: string) => {
    const m = members.find((x) => x.id === memberId);
    if (!m) return;
    onChangePlatform((prev) => ({
      ...prev,
      activeMemberId: memberId,
      members: prev.members.map((x) =>
        x.id === memberId ? { ...x, isAuthenticated: true } : x
      ),
    }));
    onNavigate('dashboard');
    onToast(`Now viewing Member Dashboard as ${m.profile.fullName}.`);
  };

  // Actions passed into AdminModules
  const adminActions: AdminActions = {
    onOpenBalanceModal: openBalanceModal,
    onAddAccount: (memberId, payload) => {
      const prefixMap: Record<BankAccount['type'], string> = {
        Savings: '40',
        Checking: '41',
        Business: '42',
        Investment: '43',
      };
      const accNum = generateUniqueAccountNumber(prefixMap[payload.type] || '40');
      const todayIso = new Date().toISOString().slice(0, 10);
      const now = formatNow();
      const newAcc: BankAccount = {
        id: `acc-${Date.now()}-${randomDigits(3)}`,
        name: payload.name,
        type: payload.type,
        accountNumber: accNum,
        maskedNumber: `**** ${accNum.slice(-4)}`,
        routingNumber: VALTIER_ROUTING_NUMBER,
        iban: formatIbanFromAccount(accNum),
        swift: VALTIER_SWIFT,
        balance: payload.balance,
        status: 'Active',
        openedAt: todayIso,
      };
      updateMember(memberId, (m) => ({
        ...m,
        accounts: [...m.accounts, newAcc],
        notifications: [
          {
            id: `n-acc-${Date.now()}`,
            title: 'New Account Opened',
            message: `Your new ${newAcc.name} account (${newAcc.maskedNumber}) is active with ${formatCurrency(newAcc.balance)}.`,
            date: now.locale,
            read: false,
          },
          ...m.notifications,
        ],
      }));
      onToast(`Opened new ${payload.name} account (${newAcc.maskedNumber}).`);
    },
    onToggleAccountFreeze: (memberId, accountId, reason) => {
      const now = formatNow();
      const trimmedReason = reason.trim();
      const targetMember = members.find((m) => m.id === memberId);
      const targetAcc = targetMember?.accounts.find((a) => a.id === accountId);
      const nextStatus: BankAccount['status'] =
        targetAcc?.status === 'Active' ? 'Frozen' : 'Active';

      updateMember(memberId, (m) => {
        const target = m.accounts.find((a) => a.id === accountId);
        if (!target) return m;
        const statusNext: BankAccount['status'] =
          target.status === 'Active' ? 'Frozen' : 'Active';
        return {
          ...m,
          accounts: m.accounts.map((a) =>
            a.id === accountId
              ? {
                  ...a,
                  status: statusNext,
                  freezeReason:
                    statusNext === 'Frozen' ? trimmedReason || undefined : undefined,
                }
              : a
          ),
          notifications: [
            {
              id: `n-frz-${Date.now()}`,
              title:
                statusNext === 'Frozen' ? 'Account Frozen' : 'Account Reactivated',
              message:
                statusNext === 'Frozen'
                  ? `Your ${target.name} account (${target.maskedNumber}) has been frozen.${trimmedReason ? ` Reason: ${trimmedReason}` : ''}`
                  : `Your ${target.name} account (${target.maskedNumber}) is now active.${trimmedReason ? ` Reason: ${trimmedReason}` : ''}`,
              date: now.locale,
              read: false,
            },
            ...m.notifications,
          ],
        };
      });
      onLogAdminAction?.(
        nextStatus === 'Frozen' ? 'FREEZE_ACCOUNT' : 'FREE_ACCOUNT',
        memberId,
        {
          account: targetAcc?.name ?? accountId,
          status: nextStatus,
          ...(trimmedReason ? { reason: trimmedReason } : {}),
        }
      );
      onToast(
        nextStatus === 'Frozen'
          ? 'Account frozen with reason recorded.'
          : 'Account freed / reactivated with reason recorded.'
      );
    },
    onSetPrimaryAccount: (memberId, accountId) => {
      updateMember(memberId, (m) => ({ ...m, primaryAccountId: accountId }));
      onToast('Updated member primary account.');
    },
    onDeleteAccount: (memberId, accountId) => {
      updateMember(memberId, (m) => {
        if (m.accounts.length <= 1) return m;
        const remaining = m.accounts.filter((a) => a.id !== accountId);
        const nextPrimary =
          m.primaryAccountId === accountId ? remaining[0].id : m.primaryAccountId;
        return {
          ...m,
          accounts: remaining,
          primaryAccountId: nextPrimary,
        };
      });
      onToast('Account removed.');
    },
    onUpdateTransactionStatus: (memberId, txId, nextStatus, declineReason) => {
      const now = formatNow();
      const trimmedReason = declineReason?.trim() || '';
      updateMember(memberId, (m) => {
        const tx = m.transactions.find((t) => t.id === txId);
        if (!tx || tx.status === nextStatus) return m;

        // Adjust balance when transitioning to/from approved
        let balanceDelta = 0;
        if (tx.status !== 'approved' && nextStatus === 'approved') {
          balanceDelta = tx.amount;
        } else if (tx.status === 'approved' && nextStatus !== 'approved') {
          balanceDelta = -tx.amount;
        }

        const nextAccounts = m.accounts.map((a) =>
          a.id === tx.accountId
            ? { ...a, balance: Math.max(0, a.balance + balanceDelta) }
            : a
        );
        const updatedAcc = nextAccounts.find((a) => a.id === tx.accountId);
        const nextCards = updatedAcc
          ? m.cards.map((c) =>
              c.accountId === updatedAcc.id
                ? { ...c, balance: updatedAcc.balance }
                : c
            )
          : m.cards;

        return {
          ...m,
          accounts: nextAccounts,
          cards: nextCards,
          transactions: m.transactions.map((t) =>
            t.id === txId
              ? {
                  ...t,
                  status: nextStatus,
                  declineReason:
                    nextStatus === 'declined' ? trimmedReason || undefined : undefined,
                }
              : t
          ),
          notifications: [
            {
              id: `n-tx-${Date.now()}`,
              title: `Transaction ${nextStatus === 'approved' ? 'Approved' : 'Declined'}`,
              message:
                nextStatus === 'declined'
                  ? `${tx.description} (${formatCurrency(Math.abs(tx.amount))}) was declined.${trimmedReason ? ` Reason: ${trimmedReason}` : ''}`
                  : `${tx.description} (${formatCurrency(Math.abs(tx.amount))}) has been approved.`,
              date: now.locale,
              read: false,
            },
            ...m.notifications,
          ],
        };
      });
      onLogAdminAction?.('SET_TRANSACTION_STATUS', memberId, {
        txId,
        status: nextStatus,
        ...(nextStatus === 'declined' && trimmedReason ? { reason: trimmedReason } : {}),
      });
      onToast(`Transaction marked ${nextStatus}.`);
    },
    onCreateTransaction: (memberId, payload) => {
      const txTime = formatDateLabel(payload.dateInput || undefined);
      const signedAmount =
        payload.direction === 'credit'
          ? Math.abs(payload.amount)
          : -Math.abs(payload.amount);

      updateMember(memberId, (m) => {
        const acc = m.accounts.find((a) => a.id === payload.accountId);
        const nextAccounts =
          payload.status === 'approved'
            ? m.accounts.map((a) =>
                a.id === payload.accountId
                  ? { ...a, balance: Math.max(0, a.balance + signedAmount) }
                  : a
              )
            : m.accounts;
        const updatedAcc = nextAccounts.find((a) => a.id === payload.accountId);
        const nextCards = updatedAcc
          ? m.cards.map((c) =>
              c.accountId === updatedAcc.id
                ? { ...c, balance: updatedAcc.balance }
                : c
            )
          : m.cards;

        const newTx: BankTransaction = {
          id: `#tx-${Date.now().toString(36).toUpperCase()}-${randomDigits(3)}`,
          type: payload.type,
          amount: signedAmount,
          status: payload.status,
          category: payload.category,
          date: txTime.full,
          dateShort: txTime.short,
          description: payload.description,
          accountId: payload.accountId,
          fromAccount:
            signedAmount < 0 && acc
              ? `${acc.name} (${acc.maskedNumber})`
              : payload.counterparty,
          toAccount:
            signedAmount >= 0 && acc
              ? `${acc.name} (${acc.maskedNumber})`
              : payload.counterparty,
          bankName: payload.bankName,
          reference: `VFG-ADM-${randomDigits(6)}`,
        };

        return {
          ...m,
          accounts: nextAccounts,
          cards: nextCards,
          transactions: [newTx, ...m.transactions],
          notifications: [
            {
              id: `n-newtx-${Date.now()}`,
              title: 'New Account Activity',
              message: `${payload.description} (${signedAmount >= 0 ? '+' : '-'}${formatCurrency(Math.abs(signedAmount))}) — ${payload.status}.`,
              date: txTime.locale,
              read: false,
            },
            ...m.notifications,
          ],
        };
      });
      onLogAdminAction?.('CREATE_TRANSACTION', memberId, {
        type: payload.type,
        amount: signedAmount,
        status: payload.status,
        date: txTime.full,
      });
      onToast('Transaction created and synced with member dashboard.');
    },
    onDeleteTransaction: (memberId, txId) => {
      updateMember(memberId, (m) => ({
        ...m,
        transactions: m.transactions.filter((t) => t.id !== txId),
      }));
      onToast('Transaction deleted.');
    },
    onClearMemberHistory: (memberId, includeNotifications) => {
      const target = members.find((m) => m.id === memberId);
      const txCount = target?.transactions.length ?? 0;
      updateMember(memberId, (m) => ({
        ...m,
        transactions: [],
        notifications: includeNotifications ? [] : m.notifications,
      }));
      onLogAdminAction?.('CLEAR_MEMBER_HISTORY', memberId, {
        clearedTransactions: txCount,
        clearedNotifications: includeNotifications,
      });
      onToast(
        `Cleared entire history (${txCount} transactions) for ${target?.profile.fullName ?? 'member'}.`
      );
    },
    onResetMemberAccount: (memberId) => {
      const target = members.find((m) => m.id === memberId);
      updateMember(memberId, (m) => ({
        ...m,
        accounts: m.accounts.map((a) => ({
          ...a,
          balance: 0,
          status: 'Active',
          freezeReason: undefined,
        })),
        transactions: [],
        cards: [],
        notifications: [],
        tickets: [],
      }));
      onLogAdminAction?.('RESET_MEMBER_ACCOUNT', memberId, {
        fullName: target?.profile.fullName ?? memberId,
      });
      onToast(
        `Completely reset ${target?.profile.fullName ?? 'member'}'s accounts, balances, cards, and history.`
      );
    },
    onIssueCard: (memberId, payload) => {
      const now = formatNow();
      const prefix = payload.network === 'VISA' ? '4532' : '5425';
      updateMember(memberId, (m) => {
        const acc = m.accounts.find((a) => a.id === payload.accountId) ?? m.accounts[0];
        if (!acc) return m;
        const newCard: VirtualCard = {
          id: `card-${Date.now()}`,
          network: payload.network,
          cardNumber: `${prefix}${randomDigits(12)}`,
          expiry: '11/30',
          cvv: randomDigits(3),
          accountNumber: acc.accountNumber,
          accountId: acc.id,
          holderName: m.profile.fullName,
          dailyLimit: payload.dailyLimit,
          balance: acc.balance,
          status: payload.status,
          requestedAt: now.short,
          label: payload.label,
        };
        return {
          ...m,
          cards: [newCard, ...m.cards],
          notifications: [
            {
              id: `n-card-${Date.now()}`,
              title: 'Virtual Card Issued',
              message: `A new ${payload.network} card (${payload.label}) has been issued to your account.`,
              date: now.locale,
              read: false,
            },
            ...m.notifications,
          ],
        };
      });
      onToast(`Issued new ${payload.network} virtual card.`);
    },
    onUpdateCard: (memberId, cardId, updates) => {
      const now = formatNow();
      const reasonText = updates.declineReason?.trim() || '';
      updateMember(memberId, (m) => ({
        ...m,
        cards: m.cards.map((c) => (c.id === cardId ? { ...c, ...updates } : c)),
        notifications: updates.status
          ? [
              {
                id: `n-cardupd-${Date.now()}`,
                title:
                  updates.status === 'approved'
                    ? 'Virtual Card Approved'
                    : updates.status === 'declined'
                      ? 'Virtual Card Declined'
                      : 'Virtual Card Updated',
                message:
                  updates.status === 'declined'
                    ? `Your virtual card application was declined.${reasonText ? ` Reason: ${reasonText}` : ''}`
                    : `Your virtual card status is now ${updates.status}.`,
                date: now.locale,
                read: false,
              },
              ...m.notifications,
            ]
          : m.notifications,
      }));
      onLogAdminAction?.('UPDATE_CARD', memberId, {
        cardId,
        status: updates.status ?? 'updated',
        ...(reasonText ? { reason: reasonText } : {}),
      });
      onToast('Virtual card updated.');
    },
    onDeleteCard: (memberId, cardId) => {
      updateMember(memberId, (m) => ({
        ...m,
        cards: m.cards.filter((c) => c.id !== cardId),
      }));
      onToast('Virtual card removed.');
    },
    onUpdateKyc: (memberId, updates) => {
      const now = formatNow();
      updateMember(memberId, (m) => {
        const nextStatus = updates.status ?? m.kyc.status;
        return {
          ...m,
          kyc: {
            ...m.kyc,
            ...updates,
            approvedDate:
              nextStatus === 'Approved'
                ? m.kyc.approvedDate || now.short
                : nextStatus === 'Pending Review'
                  ? ''
                  : '',
          },
          notifications: updates.status
            ? [
                {
                  id: `n-kyc-${Date.now()}`,
                  title: `KYC Status: ${nextStatus}`,
                  message: `Your identity verification status has been updated to ${nextStatus}.`,
                  date: now.locale,
                  read: false,
                },
                ...m.notifications,
              ]
            : m.notifications,
        };
      });
      onLogAdminAction?.('UPDATE_KYC', memberId, {
        status: updates.status ?? 'Updated',
      });
      onToast('KYC verification record updated.');
    },
    onSendNotification: ({ targetMemberId, title, message }) => {
      const now = formatNow();
      onChangePlatform((prev) => ({
        ...prev,
        members: prev.members.map((m) => {
          if (targetMemberId !== 'ALL' && m.id !== targetMemberId) return m;
          return {
            ...m,
            notifications: [
              {
                id: `n-adm-${Date.now()}-${m.id}`,
                title,
                message,
                date: now.locale,
                read: false,
              },
              ...m.notifications,
            ],
          };
        }),
      }));
      onLogAdminAction?.(
        'BROADCAST_NOTIFICATION',
        targetMemberId === 'ALL' ? null : targetMemberId,
        { title }
      );
      onToast(
        targetMemberId === 'ALL'
          ? `Broadcast sent to all ${members.length} members.`
          : 'Notification sent to member.'
      );
    },
    onDeleteNotification: (memberId, notifId) => {
      updateMember(memberId, (m) => ({
        ...m,
        notifications: m.notifications.filter((n) => n.id !== notifId),
      }));
      onToast('Notification deleted.');
    },
    onReplyTicket: (memberId, ticketId, status, reply) => {
      const now = formatNow();
      updateMember(memberId, (m) => ({
        ...m,
        tickets: m.tickets.map((t) =>
          t.id === ticketId ? { ...t, status, adminReply: reply } : t
        ),
        notifications: [
          {
            id: `n-tkt-${Date.now()}`,
            title: `Support Reply (${ticketId})`,
            message: `${reply} [Status: ${status}]`,
            date: now.locale,
            read: false,
          },
          ...m.notifications,
        ],
      }));
      onToast(`Sent reply for ticket ${ticketId} and notified member.`);
    },
    onDeleteTicket: (memberId, ticketId) => {
      updateMember(memberId, (m) => ({
        ...m,
        tickets: m.tickets.filter((t) => t.id !== ticketId),
      }));
      onToast('Support ticket deleted.');
    },
    onImpersonateMember: impersonateMember,
  };

  // Filtered users list
  const filteredMembers = members.filter((m) => {
    if (userStatusFilter !== 'ALL' && m.memberStatus !== userStatusFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      m.profile.fullName.toLowerCase().includes(q) ||
      m.profile.email.toLowerCase().includes(q) ||
      m.profile.username.toLowerCase().includes(q) ||
      m.profile.clientNumber.toLowerCase().includes(q)
    );
  });

  const MANAGEMENT_NAV: {
    id: AdminTabId;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users & Members', icon: Users, badge: totalMembers },
    { id: 'accounts', label: 'Accounts & Balances', icon: Wallet },
    {
      id: 'transactions',
      label: 'Transactions',
      icon: TrendingUp,
      badge: pendingTransactions.length > 0 ? pendingTransactions.length : undefined,
    },
  ];

  const activeCryptoCount = platform.cryptoAddresses.filter((c) => c.active).length;

  const OPERATIONS_NAV: {
    id: AdminTabId;
    label: string;
    icon: typeof CreditCard;
    badge?: number;
  }[] = [
    {
      id: 'crypto',
      label: 'Deposit Wallets',
      icon: Wallet,
      badge: activeCryptoCount > 0 ? activeCryptoCount : undefined,
    },
    {
      id: 'cards',
      label: 'Virtual Cards',
      icon: CreditCard,
      badge: pendingCardsCount > 0 ? pendingCardsCount : undefined,
    },
    {
      id: 'kyc',
      label: 'KYC Verification',
      icon: ShieldCheck,
      badge: pendingKycCount > 0 ? pendingKycCount : undefined,
    },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    {
      id: 'support',
      label: 'Support Tickets',
      icon: MessageSquare,
      badge: openTicketsCount > 0 ? openTicketsCount : undefined,
    },
    {
      id: 'audit',
      label: 'Audit Logs',
      icon: FileText,
    },
  ];

  const renderSidebarInner = () => (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="flex items-center"
            title="Valtier Financial Group"
          >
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
          </a>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 text-xs font-semibold">
            <Shield className="h-3.5 w-3.5" />
            Admin Control Center
          </div>
        </div>

        <nav className="space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              MANAGEMENT
            </h3>
            <div className="space-y-1">
              {MANAGEMENT_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.label}
                    {item.badge !== undefined && (
                      <span
                        className={`ml-auto inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                          item.id === 'transactions'
                            ? 'bg-destructive text-destructive-foreground'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              OPERATIONS
            </h3>
            <div className="space-y-1">
              {OPERATIONS_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.label}
                    {item.badge !== undefined && (
                      <span className="ml-auto inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-destructive text-destructive-foreground">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
        <div className="flex items-center">
          <img
            alt="Administrator"
            width={32}
            height={32}
            className="h-8 w-8 rounded-full mr-3 object-cover border border-gray-200 dark:border-gray-700"
            src={DEFAULT_AVATAR_SRC}
          />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">Valtier Admin</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {adminEmail || 'admin@valtierfingroup.com'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white h-9 px-3 w-full"
        >
          <Eye className="h-4 w-4" />
          Member Dashboard
        </button>

        <button
          type="button"
          onClick={onAdminLogout}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-full"
        >
          <LogOut className="h-4 w-4" />
          Admin Sign Out
        </button>
      </div>
    </div>
  );

  const selectedBalMember =
    members.find((m) => m.id === balMemberId) ?? members[0];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 h-screen sticky top-0">
        {renderSidebarInner()}
      </aside>

      {/* Mobile Drawer Trigger */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open admin menu"
          className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 w-10"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/80"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-72 max-w-full h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarInner()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="p-4 md:p-6 lg:p-8">
          <div className="pt-14 md:pt-0">
          {/* Top Header matching DashboardView */}
          <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 mb-6 rounded-lg shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <div className="relative flex shrink-0 items-center h-9">
                    <img
                      alt="Valtier Financial Group"
                      width={135}
                      height={36}
                      decoding="async"
                      className="object-contain"
                      src="/images/valtier/valtier-dd7340bf.png"
                    />
                  </div>
                  <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    Super Admin
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-400">
                  Active Member Session:{' '}
                  <strong className="text-foreground">
                    {activeMember?.profile.fullName}
                  </strong>{' '}
                  ({activeMember?.profile.email})
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium h-9 px-3"
                >
                  <UserPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add User</span>
                </button>
                <button
                  type="button"
                  onClick={() => openBalanceModal(activeMember?.id ?? members[0]?.id)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium h-9 px-3"
                >
                  <DollarSign className="h-4 w-4" />
                  <span className="hidden sm:inline">Top Up</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground h-10 w-10 relative"
                  aria-label="Toggle theme"
                >
                  <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                </button>
              </div>
            </div>
          </header>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Top 4 KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Total Members
                      </p>
                      <p className="text-2xl font-bold">{totalMembers}</p>
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                        {members.filter((m) => m.memberStatus === 'Active').length} Active
                      </p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                      <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Platform Assets
                      </p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(totalPlatformAssets)}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Across {members.reduce((s, m) => s + m.accounts.length, 0)} accounts
                      </p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Pending Approvals
                      </p>
                      <p className="text-2xl font-bold">
                        {pendingTransactions.length}
                      </p>
                      <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                        {pendingCardsCount} card req · {pendingKycCount} KYC
                      </p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Open Support Tickets
                      </p>
                      <p className="text-2xl font-bold">{openTicketsCount}</p>
                      <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                        Live member help desk
                      </p>
                    </div>
                    <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                      <MessageSquare className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Admin Command Card (matching Primary Account gradient) */}
              <div className="rounded-lg shadow-sm bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6">
                <div className="flex flex-col lg:flex-row md:items-center justify-between gap-6">
                  <div>
                    <p className="text-blue-100 text-sm mb-1">
                      Valtier Financial Group · Master Operations
                    </p>
                    <h1 className="text-2xl font-bold mb-2">
                      Full Membership Dashboard Control
                    </h1>
                    <p className="text-blue-100 text-sm max-w-2xl">
                      Create or remove users, top up or deduct any account balance, approve wire transfers, issue virtual cards, verify KYC, and reply to support tickets — all changes sync instantaneously with the member portal.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setShowAddUserModal(true)}
                      className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium h-10 px-4 bg-white text-blue-600 hover:bg-blue-50"
                    >
                      <UserPlus className="h-4 w-4" />
                      Add Member
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openBalanceModal(activeMember?.id ?? members[0]?.id)
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium h-10 px-4 bg-white/20 text-white hover:bg-white/30 border border-white/30"
                    >
                      <DollarSign className="h-4 w-4" />
                      Top Up Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notifications')}
                      className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium h-10 px-4 bg-white/20 text-white hover:bg-white/30 border border-white/30"
                    >
                      <Send className="h-4 w-4" />
                      Broadcast
                    </button>
                  </div>
                </div>
              </div>

              {/* Member Directory Quick Table + Pending Queue */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
                  <div className="p-6 flex items-center justify-between border-b border-border">
                    <h2 className="text-xl font-semibold">Members Quick Control</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('users')}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Manage All
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                            Member
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                            Total Balance
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                            KYC
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                            Quick Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-card">
                        {members.map((m) => {
                          const totalBal = m.accounts.reduce(
                            (s, a) => s + a.balance,
                            0
                          );
                          return (
                            <tr key={m.id} className="hover:bg-muted/40">
                              <td className="px-4 py-3">
                                <p className="font-semibold">{m.profile.fullName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {m.profile.email}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-right font-bold">
                                {formatCurrency(totalBal)}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                    m.kyc.status === 'Approved'
                                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {m.kyc.status}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openBalanceModal(m.id)}
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-2.5"
                                  >
                                    <DollarSign className="h-3.5 w-3.5" />
                                    Top Up
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => impersonateMember(m.id)}
                                    className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                                    title="Open Member Dashboard as this user"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pending Transactions Queue */}
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">Pending Queue</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('transactions')}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                    >
                      View All
                    </button>
                  </div>
                  {pendingTransactions.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      <CheckCircle className="h-8 w-8 mx-auto text-emerald-600 mb-2" />
                      All transactions are settled.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingTransactions.slice(0, 5).map(({ member, tx }) => (
                        <div
                          key={`${member.id}-${tx.id}`}
                          className="p-3 rounded-lg border border-border bg-muted/30 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold">{tx.description}</p>
                              <p className="text-xs text-muted-foreground">
                                {member.profile.fullName} · {tx.dateShort}
                              </p>
                            </div>
                            <span
                              className={`text-sm font-bold ${
                                tx.amount >= 0
                                  ? 'text-green-600 dark:text-green-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {tx.amount >= 0 ? '+' : '-'}
                              {formatCurrency(Math.abs(tx.amount))}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                adminActions.onUpdateTransactionStatus(
                                  member.id,
                                  tx.id,
                                  'approved'
                                )
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-2"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOverviewDeclineTx({ member, tx });
                                setOverviewDeclineReason(tx.declineReason || '');
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium h-8 px-2"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* USERS & MEMBERS TAB */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">Users &amp; Members Directory</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Add new members, edit profiles &amp; transfer PINs, top up balances, impersonate dashboard sessions, or delete users.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white h-10 px-4"
                >
                  <UserPlus className="h-4 w-4" />
                  Add New Member
                </button>
              </div>

              <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search by name, email, username, or client number..."
                      className={`${INPUT_CLS} pl-9`}
                    />
                  </div>
                  <div className="w-full max-w-xs">
                    <select
                      value={userStatusFilter}
                      onChange={(e) => setUserStatusFilter(e.target.value)}
                      className={SELECT_CLS}
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="Active">Active</option>
                      <option value="Pending">Pending</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Member
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Client ID / PIN
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                          Total Balance
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Status &amp; KYC
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {filteredMembers.map((m) => {
                        const totalBal = m.accounts.reduce(
                          (s, a) => s + a.balance,
                          0
                        );
                        const isActiveSession = m.id === platform.activeMemberId;
                        return (
                          <tr key={m.id} className="hover:bg-muted/40">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={DEFAULT_AVATAR_SRC}
                                  alt={m.profile.fullName}
                                  className="h-9 w-9 rounded-full object-cover border border-border"
                                />
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-semibold">{m.profile.fullName}</p>
                                    {m.role === 'admin' && (
                                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                        Admin
                                      </span>
                                    )}
                                    {isActiveSession && (
                                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                        Active Portal
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    {m.profile.email} · @{m.profile.username}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs">
                              <p>{m.profile.clientNumber}</p>
                              <p className="text-muted-foreground">
                                PIN: {m.profile.transferPin} · Limit:{' '}
                                {formatCurrency(m.dailyLimit)}
                              </p>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <p className="font-bold text-base">
                                {formatCurrency(totalBal)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {m.accounts.length} accounts · {m.cards.length} cards
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-1 items-start">
                                <span
                                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                                    m.memberStatus === 'Active'
                                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                      : m.memberStatus === 'Suspended'
                                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {m.memberStatus}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  KYC: {m.kyc.status}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => openBalanceModal(m.id)}
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-2.5"
                                >
                                  <DollarSign className="h-3.5 w-3.5" />
                                  Top Up
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditMemberModal(m)}
                                  className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => impersonateMember(m.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-gray-700 text-xs font-medium h-8 px-2.5"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View Portal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setClearingMember(m);
                                    setClearIncludeNotifs(false);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                                  title="Clear entire transaction history"
                                >
                                  Clear History
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setResettingMember(m)}
                                  className="inline-flex items-center gap-1 rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium h-8 px-2.5"
                                  title="Reset account completely"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Reset
                                </button>
                                <button
                                  type="button"
                                  disabled={members.length <= 1}
                                  onClick={() => setDeletingMember(m)}
                                  className="inline-flex items-center justify-center rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 w-8 disabled:opacity-50"
                                  title="Delete member"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* OTHER TABS */}
          {activeTab === 'accounts' && (
            <AdminAccountsTab members={members} actions={adminActions} />
          )}
          {activeTab === 'transactions' && (
            <AdminTransactionsTab members={members} actions={adminActions} />
          )}
          {activeTab === 'crypto' && (
            <AdminCryptoDepositsTab
              addresses={platform.cryptoAddresses}
              onSaveAddress={handleSaveCryptoAddress}
              onToggleActive={handleToggleCryptoAddress}
              onDeleteAddress={handleDeleteCryptoAddress}
            />
          )}
          {activeTab === 'cards' && (
            <AdminCardsTab members={members} actions={adminActions} />
          )}
          {activeTab === 'kyc' && (
            <AdminKycTab members={members} actions={adminActions} />
          )}
          {activeTab === 'notifications' && (
            <AdminNotificationsTab members={members} actions={adminActions} />
          )}
          {activeTab === 'support' && (
            <AdminSupportTab
              members={members}
              actions={adminActions}
              adminEmail={adminEmail}
              onToast={onToast}
              onLogAdminAction={onLogAdminAction}
            />
          )}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <FileText className="h-6 w-6 text-blue-600" />
                    Administrator Audit Logs
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Chronological log of admin logins, balance adjustments, role changes, and member operations.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Timestamp
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Admin
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Action
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Target Member
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                          Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-8 text-center text-sm text-muted-foreground"
                          >
                            No administrator actions recorded yet.
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => {
                          const target = log.targetMemberId
                            ? members.find((m) => m.id === log.targetMemberId)
                            : null;
                          const detailEntries = Object.entries(log.details || {});
                          return (
                            <tr key={log.id} className="hover:bg-muted/40">
                              <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground font-mono">
                                {new Date(log.createdAt).toLocaleString()}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap font-medium">
                                {log.adminEmail}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                  {log.action}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs">
                                {target
                                  ? `${target.profile.fullName} (${target.profile.email})`
                                  : log.targetMemberId || 'Platform-wide'}
                              </td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">
                                {detailEntries.length > 0
                                  ? detailEntries
                                      .map(([k, v]) => `${k}: ${String(v)}`)
                                      .join(' · ')
                                  : '—'}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      </main>

      {/* ADD USER MODAL */}
      {showAddUserModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowAddUserModal(false)}
        >
          <div
            className="w-full max-w-xl rounded-lg border bg-card text-card-foreground p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-blue-600" />
                Add New Member
              </h3>
              <button
                type="button"
                onClick={() => setShowAddUserModal(false)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddUserSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={addFirstName}
                    onChange={(e) => setAddFirstName(e.target.value)}
                    placeholder="Elena"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={addLastName}
                    onChange={(e) => setAddLastName(e.target.value)}
                    placeholder="Rostova"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="elena@example.com"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Username</label>
                  <input
                    type="text"
                    value={addUsername}
                    onChange={(e) => setAddUsername(e.target.value)}
                    placeholder="auto-generated if blank"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={addPhone}
                    onChange={(e) => setAddPhone(e.target.value)}
                    placeholder="+1 (555) 010-2000"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">City</label>
                  <input
                    type="text"
                    value={addCity}
                    onChange={(e) => setAddCity(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Country</label>
                  <input
                    type="text"
                    value={addCountry}
                    onChange={(e) => setAddCountry(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">
                    Initial Savings Balance (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={addSavingsBalance}
                    onChange={(e) => setAddSavingsBalance(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">
                    Initial Checking Balance (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={addCheckingBalance}
                    onChange={(e) => setAddCheckingBalance(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Daily Limit</label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={addDailyLimit}
                    onChange={(e) => setAddDailyLimit(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Transfer PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={addPin}
                    onChange={(e) => setAddPin(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Account Status</label>
                  <select
                    value={addMemberStatus}
                    onChange={(e) =>
                      setAddMemberStatus(e.target.value as MemberAccountStatus)
                    }
                    className={SELECT_CLS}
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">KYC Status</label>
                  <select
                    value={addKycStatus}
                    onChange={(e) =>
                      setAddKycStatus(e.target.value as KycInfo['status'])
                    }
                    className={SELECT_CLS}
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Action Required">Action Required</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-5 text-sm font-medium"
                >
                  Create Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setEditingMember(null)}
        >
          <div
            className="w-full max-w-xl rounded-lg border bg-card text-card-foreground p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                Edit Member — {editingMember.profile.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditUserSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Username</label>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Phone</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Client Number</label>
                  <input
                    type="text"
                    value={editClientNumber}
                    onChange={(e) => setEditClientNumber(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Address</label>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">City</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Country</label>
                  <input
                    type="text"
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Platform Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className={SELECT_CLS}
                  >
                    <option value="member">Member (Standard)</option>
                    <option value="admin">Administrator (Full Access)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Daily Limit (USD)</label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={editDailyLimit}
                    onChange={(e) => setEditDailyLimit(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Transfer PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={editPin}
                    onChange={(e) => setEditPin(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Account Status</label>
                  <select
                    value={editMemberStatus}
                    onChange={(e) =>
                      setEditMemberStatus(e.target.value as MemberAccountStatus)
                    }
                    className={SELECT_CLS}
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">KYC Status</label>
                  <select
                    value={editKycStatus}
                    onChange={(e) =>
                      setEditKycStatus(e.target.value as KycInfo['status'])
                    }
                    className={SELECT_CLS}
                  >
                    <option value="Approved">Approved</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Action Required">Action Required</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-5 text-sm font-medium"
                >
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOP UP / BALANCE ADJUSTMENT MODAL */}
      {balanceModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setBalanceModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                Top Up / Adjust User Balance
              </h3>
              <button
                type="button"
                onClick={() => setBalanceModal(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleBalanceSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Select Member</label>
                <select
                  value={balMemberId}
                  onChange={(e) => {
                    setBalMemberId(e.target.value);
                    const m = members.find((x) => x.id === e.target.value);
                    if (m?.accounts[0]) {
                      setBalAccountId(m.primaryAccountId || m.accounts[0].id);
                    }
                  }}
                  className={SELECT_CLS}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.profile.fullName} ({m.profile.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">Target Account</label>
                <select
                  value={balAccountId}
                  onChange={(e) => setBalAccountId(e.target.value)}
                  className={SELECT_CLS}
                >
                  {(selectedBalMember?.accounts ?? []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.maskedNumber}) — {formatCurrency(a.balance)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">Adjustment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBalMode('credit');
                      setBalDesc('Admin Balance Top-Up');
                    }}
                    className={`h-9 rounded-md text-xs font-semibold border ${
                      balMode === 'credit'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'border-input bg-background hover:bg-accent'
                    }`}
                  >
                    + Top Up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBalMode('debit');
                      setBalDesc('Admin Balance Deduction');
                    }}
                    className={`h-9 rounded-md text-xs font-semibold border ${
                      balMode === 'debit'
                        ? 'bg-destructive text-destructive-foreground border-transparent'
                        : 'border-input bg-background hover:bg-accent'
                    }`}
                  >
                    - Deduct
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBalMode('set');
                      setBalDesc('Balance Override');
                    }}
                    className={`h-9 rounded-md text-xs font-semibold border ${
                      balMode === 'set'
                        ? 'bg-blue-600 text-white border-transparent'
                        : 'border-input bg-background hover:bg-accent'
                    }`}
                  >
                    Set Exact
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">
                  {balMode === 'set' ? 'New Exact Balance (USD)' : 'Amount (USD)'}
                </label>
                <input
                  type="number"
                  min={balMode === 'set' ? '0' : '0.01'}
                  step="0.01"
                  required
                  value={balAmount}
                  onChange={(e) => setBalAmount(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">
                  Deposit / Transaction Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={balDate}
                  onChange={(e) => setBalDate(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">
                  Ledger Note / Description
                </label>
                <input
                  type="text"
                  value={balDesc}
                  onChange={(e) => setBalDesc(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={balRecordTx}
                    onChange={(e) => setBalRecordTx(e.target.checked)}
                    className="h-4 w-4 rounded border-input"
                  />
                  Record entry in member transaction history
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={balNotify}
                    onChange={(e) => setBalNotify(e.target.checked)}
                    className="h-4 w-4 rounded border-input"
                  />
                  Send real-time notification to member
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBalanceModal(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-5 text-sm font-medium"
                >
                  Apply Balance Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE USER CONFIRMATION MODAL */}
      {deletingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setDeletingMember(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-red-600">Delete Member Account</h3>
              <button
                type="button"
                onClick={() => setDeletingMember(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              Are you sure you want to permanently delete{' '}
              <strong className="text-foreground">
                {deletingMember.profile.fullName}
              </strong>{' '}
              ({deletingMember.profile.email}) along with their{' '}
              {deletingMember.accounts.length} bank accounts,{' '}
              {deletingMember.transactions.length} transactions, and{' '}
              {deletingMember.cards.length} virtual cards?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingMember(null)}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteMember}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-destructive hover:bg-destructive/90 text-destructive-foreground h-10 px-4 text-sm font-medium"
              >
                <Trash2 className="h-4 w-4" />
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVERVIEW DECLINE TRANSACTION MODAL */}
      {overviewDeclineTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOverviewDeclineTx(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-red-600">Decline Transaction</h3>
              <button
                type="button"
                onClick={() => setOverviewDeclineTx(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {overviewDeclineTx.member.profile.fullName} —{' '}
              <strong className="text-foreground">{overviewDeclineTx.tx.description}</strong> (
              {formatCurrency(Math.abs(overviewDeclineTx.tx.amount))})
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                adminActions.onUpdateTransactionStatus(
                  overviewDeclineTx.member.id,
                  overviewDeclineTx.tx.id,
                  'declined',
                  overviewDeclineReason.trim()
                );
                setOverviewDeclineTx(null);
                setOverviewDeclineReason('');
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-sm font-medium block mb-1">
                  Reason for Decline (shown to member)
                </label>
                <textarea
                  rows={3}
                  required
                  value={overviewDeclineReason}
                  onChange={(e) => setOverviewDeclineReason(e.target.value)}
                  placeholder="Enter reason for declining this transaction..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOverviewDeclineTx(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-destructive hover:bg-destructive/90 text-destructive-foreground h-10 px-4 text-sm font-medium"
                >
                  Confirm Decline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLEAR ENTIRE HISTORY MODAL */}
      {clearingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setClearingMember(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-red-600">Clear Entire History</h3>
              <button
                type="button"
                onClick={() => setClearingMember(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              Permanently remove all{' '}
              <strong className="text-foreground">
                {clearingMember.transactions.length} transactions
              </strong>{' '}
              for{' '}
              <strong className="text-foreground">
                {clearingMember.profile.fullName}
              </strong>
              ? Their current account balances will remain unchanged.
            </p>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={clearIncludeNotifs}
                onChange={(e) => setClearIncludeNotifs(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              Also clear all member notifications ({clearingMember.notifications.length})
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClearingMember(null)}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  adminActions.onClearMemberHistory(clearingMember.id, clearIncludeNotifs);
                  setClearingMember(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-destructive hover:bg-destructive/90 text-destructive-foreground h-10 px-4 text-sm font-medium"
              >
                <Trash2 className="h-4 w-4" />
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET ACCOUNT COMPLETELY MODAL */}
      {resettingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setResettingMember(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-red-600">Reset Account Completely</h3>
              <button
                type="button"
                onClick={() => setResettingMember(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              This will completely reset{' '}
              <strong className="text-foreground">
                {resettingMember.profile.fullName}
              </strong>{' '}
              ({resettingMember.profile.email}):
            </p>
            <ul className="text-xs text-muted-foreground space-y-1.5 pl-4">
              <li>• Set all {resettingMember.accounts.length} account balances to $0.00 and status to Active</li>
              <li>• Delete all {resettingMember.transactions.length} transactions</li>
              <li>• Remove all {resettingMember.cards.length} virtual cards</li>
              <li>• Clear all {resettingMember.notifications.length} notifications &amp; {resettingMember.tickets.length} support tickets</li>
            </ul>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResettingMember(null)}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  adminActions.onResetMemberAccount(resettingMember.id);
                  setResettingMember(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-destructive hover:bg-destructive/90 text-destructive-foreground h-10 px-4 text-sm font-medium"
              >
                <RotateCcw className="h-4 w-4" />
                Confirm Full Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
