import { FormEvent, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle,
  Clock,
  Copy,
  DollarSign,
  Edit,
  Eye,
  Lock,
  Mail,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { AdminEmailDesk, ComposePrefill } from './AdminEmailDesk';
import {
  BankAccount,
  BankTransaction,
  CryptoDepositAddress,
  KycInfo,
  MemberRecord,
  SupportTicket,
  TransactionStatus,
  TransactionType,
  VirtualCard,
  formatCurrency,
  formatKycDocumentLabel,
  isSafeDocumentUrl,
  isStoredKycObjectPath,
  toDateTimeLocalValue,
} from '../types/banking';
import { createKycDocumentSignedUrl } from '../lib/bankingService';

export interface BalanceAdjustRequest {
  memberId: string;
  accountId: string;
  mode: 'credit' | 'debit' | 'set';
  amount: number;
  description: string;
  recordTransaction: boolean;
  notifyMember: boolean;
}

export interface AdminActions {
  onOpenBalanceModal: (memberId: string, accountId?: string) => void;
  onAddAccount: (
    memberId: string,
    payload: {
      name: string;
      type: BankAccount['type'];
      balance: number;
    }
  ) => void;
  onToggleAccountFreeze: (memberId: string, accountId: string, reason: string) => void;
  onSetPrimaryAccount: (memberId: string, accountId: string) => void;
  onDeleteAccount: (memberId: string, accountId: string) => void;
  onUpdateTransactionStatus: (
    memberId: string,
    txId: string,
    status: TransactionStatus,
    declineReason?: string
  ) => void;
  onCreateTransaction: (
    memberId: string,
    payload: {
      accountId: string;
      type: TransactionType;
      direction: 'credit' | 'debit';
      amount: number;
      status: TransactionStatus;
      category: string;
      description: string;
      bankName?: string;
      counterparty?: string;
      dateInput?: string;
    }
  ) => void;
  onDeleteTransaction: (memberId: string, txId: string) => void;
  onClearMemberHistory: (memberId: string, includeNotifications: boolean) => void;
  onResetMemberAccount: (memberId: string) => void;
  onIssueCard: (
    memberId: string,
    payload: {
      accountId: string;
      network: VirtualCard['network'];
      label: string;
      dailyLimit: number;
      status: VirtualCard['status'];
    }
  ) => void;
  onUpdateCard: (
    memberId: string,
    cardId: string,
    updates: Partial<VirtualCard>
  ) => void;
  onDeleteCard: (memberId: string, cardId: string) => void;
  onUpdateKyc: (memberId: string, updates: Partial<KycInfo>) => void;
  onSendNotification: (payload: {
    targetMemberId: string | 'ALL';
    title: string;
    message: string;
  }) => void;
  onDeleteNotification: (memberId: string, notifId: string) => void;
  onReplyTicket: (
    memberId: string,
    ticketId: string,
    status: SupportTicket['status'],
    reply: string
  ) => void;
  onDeleteTicket: (memberId: string, ticketId: string) => void;
  onImpersonateMember: (memberId: string) => void;
}

const INPUT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const SELECT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';

/* -------------------------------------------------------------------------- */
/* 1. ACCOUNTS & BALANCES TAB                                                 */
/* -------------------------------------------------------------------------- */
export function AdminAccountsTab({
  members,
  actions,
}: {
  members: MemberRecord[];
  actions: AdminActions;
}) {
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [freezeModal, setFreezeModal] = useState<{
    member: MemberRecord;
    account: BankAccount;
  } | null>(null);
  const [freezeReasonInput, setFreezeReasonInput] = useState('');

  const [newMemberId, setNewMemberId] = useState(members[0]?.id ?? '');
  const [newType, setNewType] = useState<BankAccount['type']>('Savings');
  const [newName, setNewName] = useState('');
  const [newBalance, setNewBalance] = useState('5000');

  const rows = members.flatMap((m) =>
    m.accounts.map((acc) => ({
      member: m,
      account: acc,
      isPrimary: m.primaryAccountId === acc.id,
    }))
  );

  const filtered = rows.filter((r) => {
    if (memberFilter !== 'ALL' && r.member.id !== memberFilter) return false;
    if (statusFilter !== 'ALL' && r.account.status !== statusFilter) return false;
    return true;
  });

  const totalAssets = filtered.reduce((sum, r) => sum + r.account.balance, 0);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const targetId = newMemberId || members[0]?.id;
    if (!targetId) return;
    const numeric = Number(newBalance);
    actions.onAddAccount(targetId, {
      type: newType,
      name: newName.trim() || newType,
      balance: Number.isFinite(numeric) && numeric >= 0 ? numeric : 0,
    });
    setNewName('');
    setNewBalance('5000');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Accounts &amp; Balances</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage all member bank accounts, credit or deduct funds, freeze accounts, or open new ones.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNewMemberId(members[0]?.id ?? '');
            setShowAddModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 py-2"
        >
          <Plus className="h-4 w-4" />
          Open Member Account
        </button>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="ALL">All Members ({members.length})</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.profile.fullName} ({m.profile.email})
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Frozen">Frozen</option>
            </select>
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing <span className="font-semibold text-foreground">{filtered.length}</span> accounts · Combined:{' '}
            <span className="font-bold text-green-600 dark:text-green-400">
              {formatCurrency(totalAssets)}
            </span>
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
                  Account
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Number / IBAN
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                  Balance
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {filtered.map(({ member, account, isPrimary }) => (
                <tr key={`${member.id}-${account.id}`} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-medium">{member.profile.fullName}</p>
                    <p className="text-xs text-muted-foreground">{member.profile.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{account.name}</span>
                      {isPrimary && (
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          Primary
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{account.type} Account</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <p>{account.accountNumber}</p>
                    <p className="text-muted-foreground">{account.routingNumber} · {account.swift}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-base">
                    {formatCurrency(account.balance)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        account.status === 'Active'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                      }`}
                    >
                      {account.status}
                    </span>
                    {account.status === 'Frozen' && account.freezeReason && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1 max-w-xs">
                        Reason: {account.freezeReason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => actions.onOpenBalanceModal(member.id, account.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-2.5"
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                        Top Up / Edit
                      </button>
                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => actions.onSetPrimaryAccount(member.id, account.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                          title="Make primary account"
                        >
                          Primary
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setFreezeModal({ member, account });
                          setFreezeReasonInput('');
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                        title={
                          account.status === 'Active'
                            ? 'Freeze account with reason'
                            : 'Free / unfreeze account with reason'
                        }
                      >
                        {account.status === 'Active' ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            Freeze
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            Free Account
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={member.accounts.length <= 1}
                        onClick={() => actions.onDeleteAccount(member.id, account.id)}
                        className="inline-flex items-center justify-center rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 w-8 disabled:opacity-50"
                        title={
                          member.accounts.length <= 1
                            ? 'Member must have at least one account'
                            : 'Delete account'
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Open New Member Account</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Member</label>
                <select
                  value={newMemberId}
                  onChange={(e) => setNewMemberId(e.target.value)}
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
                <label className="text-sm font-medium block mb-1">Account Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as BankAccount['type'])}
                  className={SELECT_CLS}
                >
                  <option value="Savings">Savings</option>
                  <option value="Checking">Checking</option>
                  <option value="Business">Business</option>
                  <option value="Investment">Investment</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Account Display Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={`e.g. ${newType}`}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Opening Balance (USD)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={newBalance}
                  onChange={(e) => setNewBalance(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {freezeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setFreezeModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                {freezeModal.account.status === 'Active'
                  ? 'Freeze Bank Account'
                  : 'Free / Unfreeze Bank Account'}
              </h3>
              <button
                type="button"
                onClick={() => setFreezeModal(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {freezeModal.member.profile.fullName} —{' '}
              <strong className="text-foreground">
                {freezeModal.account.name} ({freezeModal.account.maskedNumber})
              </strong>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                actions.onToggleAccountFreeze(
                  freezeModal.member.id,
                  freezeModal.account.id,
                  freezeReasonInput.trim()
                );
                setFreezeModal(null);
                setFreezeReasonInput('');
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-sm font-medium block mb-1">
                  Reason{' '}
                  {freezeModal.account.status === 'Active'
                    ? '(shown to member)'
                    : '(logged & sent to member)'}
                </label>
                <textarea
                  rows={3}
                  required
                  value={freezeReasonInput}
                  onChange={(e) => setFreezeReasonInput(e.target.value)}
                  placeholder={
                    freezeModal.account.status === 'Active'
                      ? 'Enter reason for freezing this account...'
                      : 'Enter reason for freeing / reactivating this account...'
                  }
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFreezeModal(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`inline-flex items-center justify-center rounded-md text-white h-10 px-4 text-sm font-medium ${
                    freezeModal.account.status === 'Active'
                      ? 'bg-destructive hover:bg-destructive/90'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {freezeModal.account.status === 'Active'
                    ? 'Confirm Freeze'
                    : 'Confirm Free Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. TRANSACTIONS & PENDING TAB                                              */
/* -------------------------------------------------------------------------- */
export function AdminTransactionsTab({
  members,
  actions,
}: {
  members: MemberRecord[];
  actions: AdminActions;
}) {
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearMemberId, setClearMemberId] = useState(members[0]?.id ?? '');
  const [clearIncludeNotifs, setClearIncludeNotifs] = useState(false);
  const [declineTxModal, setDeclineTxModal] = useState<{
    member: MemberRecord;
    tx: BankTransaction;
  } | null>(null);
  const [declineReasonInput, setDeclineReasonInput] = useState('');

  const [txMemberId, setTxMemberId] = useState(members[0]?.id ?? '');
  const selectedMember = members.find((m) => m.id === txMemberId) ?? members[0];
  const [txAccountId, setTxAccountId] = useState(selectedMember?.accounts[0]?.id ?? '');
  const [txType, setTxType] = useState<TransactionType>('deposit');
  const [txDirection, setTxDirection] = useState<'credit' | 'debit'>('credit');
  const [txAmount, setTxAmount] = useState('2500');
  const [txStatus, setTxStatus] = useState<TransactionStatus>('approved');
  const [txCategory, setTxCategory] = useState('Income');
  const [txDescription, setTxDescription] = useState('Admin Credit Adjustment');
  const [txBankName, setTxBankName] = useState('');
  const [txCounterparty, setTxCounterparty] = useState('');
  const [txDate, setTxDate] = useState(() => toDateTimeLocalValue());

  const allTx = members.flatMap((m) =>
    m.transactions.map((tx) => ({
      member: m,
      tx,
      account: m.accounts.find((a) => a.id === tx.accountId),
    }))
  );

  const filtered = allTx.filter((row) => {
    if (memberFilter !== 'ALL' && row.member.id !== memberFilter) return false;
    if (statusFilter !== 'ALL' && row.tx.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && row.tx.type !== typeFilter) return false;
    return true;
  });

  const pendingCount = allTx.filter((r) => r.tx.status === 'pending').length;

  const handleMemberChange = (id: string) => {
    setTxMemberId(id);
    const m = members.find((x) => x.id === id);
    if (m?.accounts[0]) {
      setTxAccountId(m.accounts[0].id);
    }
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(txAmount);
    if (!selectedMember || !Number.isFinite(numeric) || numeric <= 0) return;
    const accountId =
      selectedMember.accounts.some((a) => a.id === txAccountId)
        ? txAccountId
        : selectedMember.accounts[0]?.id;
    if (!accountId) return;

    actions.onCreateTransaction(selectedMember.id, {
      accountId,
      type: txType,
      direction: txDirection,
      amount: numeric,
      status: txStatus,
      category: txCategory.trim() || 'Transfer',
      description: txDescription.trim() || 'Admin Transaction',
      bankName: txBankName.trim() || undefined,
      counterparty: txCounterparty.trim() || undefined,
      dateInput: txDate || undefined,
    });
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Transactions &amp; Approvals</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Approve or decline pending deposits, withdrawals, wires, and transfers, set custom deposit dates, or clear member history.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const target =
                memberFilter !== 'ALL' ? memberFilter : members[0]?.id ?? '';
              setClearMemberId(target);
              setClearIncludeNotifs(false);
              setShowClearModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-10 px-4 py-2"
          >
            <Trash2 className="h-4 w-4" />
            Clear History
          </button>
          <button
            type="button"
            onClick={() => {
              const first = members[0];
              if (first) {
                setTxMemberId(first.id);
                setTxAccountId(first.accounts[0]?.id ?? '');
              }
              setTxDate(toDateTimeLocalValue());
              setShowCreateModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 py-2"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="ALL">All Members</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.profile.fullName}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="ALL">All Statuses ({allTx.length})</option>
            <option value="pending">Pending ({pendingCount})</option>
            <option value="approved">Approved</option>
            <option value="declined">Declined</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="ALL">All Types</option>
            <option value="deposit">Deposit</option>
            <option value="transfer">Transfer</option>
            <option value="wire transfer">Wire Transfer</option>
            <option value="payment">Payment</option>
            <option value="withdrawal">Withdrawal</option>
          </select>
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'pending' ? 'ALL' : 'pending')}
            className={`inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium h-10 px-3 border ${
              statusFilter === 'pending'
                ? 'bg-amber-500/10 text-amber-600 border-amber-300 dark:text-amber-400'
                : 'border-input bg-background hover:bg-accent'
            }`}
          >
            <Clock className="h-4 w-4" />
            Pending Queue ({pendingCount})
          </button>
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
                  Description &amp; Ref
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Type / Account
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                  Amount
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map(({ member, tx, account }) => {
                  const isCredit = tx.amount >= 0;
                  return (
                    <tr key={`${member.id}-${tx.id}`} className="hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <p className="font-medium">{member.profile.fullName}</p>
                        <p className="text-xs text-muted-foreground">{tx.dateShort}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                              isCredit
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                                : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{tx.description}</p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {tx.reference || tx.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="capitalize font-medium">{tx.type}</p>
                        <p className="text-xs text-muted-foreground">
                          {account ? `${account.name} (${account.maskedNumber})` : tx.accountId}
                        </p>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold ${
                          isCredit
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatCurrency(Math.abs(tx.amount))}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            tx.status === 'approved'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : tx.status === 'pending'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          }`}
                        >
                          {tx.status}
                        </span>
                        {tx.status === 'declined' && tx.declineReason && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1 max-w-xs">
                            Reason: {tx.declineReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {tx.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() =>
                                actions.onUpdateTransactionStatus(member.id, tx.id, 'approved')
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-2.5"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}
                          {tx.status !== 'declined' && (
                            <button
                              type="button"
                              onClick={() => {
                                setDeclineTxModal({ member, tx });
                                setDeclineReasonInput(tx.declineReason || '');
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium h-8 px-2.5"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Decline
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => actions.onDeleteTransaction(member.id, tx.id)}
                            className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent text-muted-foreground h-8 w-8"
                            title="Delete transaction"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-lg border bg-card text-card-foreground p-6 shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Create Member Transaction</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Member</label>
                  <select
                    value={txMemberId}
                    onChange={(e) => handleMemberChange(e.target.value)}
                    className={SELECT_CLS}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.profile.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Account</label>
                  <select
                    value={txAccountId}
                    onChange={(e) => setTxAccountId(e.target.value)}
                    className={SELECT_CLS}
                  >
                    {(selectedMember?.accounts ?? []).map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.maskedNumber}) — {formatCurrency(a.balance)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Type</label>
                  <select
                    value={txType}
                    onChange={(e) => {
                      const next = e.target.value as TransactionType;
                      setTxType(next);
                      setTxDirection(next === 'deposit' ? 'credit' : 'debit');
                    }}
                    className={SELECT_CLS}
                  >
                    <option value="deposit">Deposit</option>
                    <option value="transfer">Transfer</option>
                    <option value="wire transfer">Wire Transfer</option>
                    <option value="payment">Payment</option>
                    <option value="withdrawal">Withdrawal</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Direction</label>
                  <select
                    value={txDirection}
                    onChange={(e) => setTxDirection(e.target.value as 'credit' | 'debit')}
                    className={SELECT_CLS}
                  >
                    <option value="credit">Credit (+)</option>
                    <option value="debit">Debit (-)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Status</label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value as TransactionStatus)}
                    className={SELECT_CLS}
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="declined">Declined</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Amount (USD)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Category</label>
                  <input
                    type="text"
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    placeholder="Income / Transfer / Bills"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">
                  Deposit / Transaction Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Counterparty (Optional)</label>
                  <input
                    type="text"
                    value={txCounterparty}
                    onChange={(e) => setTxCounterparty(e.target.value)}
                    placeholder="Beneficiary or Sender"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Bank Name (Optional)</label>
                  <input
                    type="text"
                    value={txBankName}
                    onChange={(e) => setTxBankName(e.target.value)}
                    placeholder="e.g. Valtier Treasury"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Post Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {declineTxModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setDeclineTxModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-red-600">Decline Transaction</h3>
              <button
                type="button"
                onClick={() => setDeclineTxModal(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {declineTxModal.member.profile.fullName} —{' '}
              <strong className="text-foreground">{declineTxModal.tx.description}</strong> (
              {formatCurrency(Math.abs(declineTxModal.tx.amount))})
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                actions.onUpdateTransactionStatus(
                  declineTxModal.member.id,
                  declineTxModal.tx.id,
                  'declined',
                  declineReasonInput.trim()
                );
                setDeclineTxModal(null);
                setDeclineReasonInput('');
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
                  value={declineReasonInput}
                  onChange={(e) => setDeclineReasonInput(e.target.value)}
                  placeholder="Enter reason for declining this transaction..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeclineTxModal(null)}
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

      {showClearModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowClearModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-red-600">Clear Member History</h3>
              <button
                type="button"
                onClick={() => setShowClearModal(false)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!clearMemberId) return;
                actions.onClearMemberHistory(clearMemberId, clearIncludeNotifs);
                setShowClearModal(false);
              }}
              className="space-y-4"
            >
              <div>
                <label className="text-sm font-medium block mb-1">Select Member</label>
                <select
                  value={clearMemberId}
                  onChange={(e) => setClearMemberId(e.target.value)}
                  className={SELECT_CLS}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.profile.fullName} ({m.transactions.length} transactions)
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-muted-foreground">
                This permanently deletes the member&apos;s entire transaction history while keeping their current account balances intact.
              </p>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={clearIncludeNotifs}
                  onChange={(e) => setClearIncludeNotifs(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                Also clear member notifications
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClearModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-destructive hover:bg-destructive/90 text-destructive-foreground h-10 px-4 text-sm font-medium"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear Entire History
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. VIRTUAL CARDS TAB                                                       */
/* -------------------------------------------------------------------------- */
export function AdminCardsTab({
  members,
  actions,
}: {
  members: MemberRecord[];
  actions: AdminActions;
}) {
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [editingCard, setEditingCard] = useState<{
    memberId: string;
    card: VirtualCard;
  } | null>(null);

  const [issueMemberId, setIssueMemberId] = useState(members[0]?.id ?? '');
  const issueMember = members.find((m) => m.id === issueMemberId) ?? members[0];
  const [issueAccountId, setIssueAccountId] = useState(issueMember?.accounts[0]?.id ?? '');
  const [issueNetwork, setIssueNetwork] = useState<VirtualCard['network']>('VISA');
  const [issueLabel, setIssueLabel] = useState('Executive Virtual Card');
  const [issueLimit, setIssueLimit] = useState('50000');
  const [issueStatus, setIssueStatus] = useState<VirtualCard['status']>('approved');

  const [editLimit, setEditLimit] = useState('');
  const [editLabel, setEditLabel] = useState('');
  const [declineCardModal, setDeclineCardModal] = useState<{
    member: MemberRecord;
    card: VirtualCard;
  } | null>(null);
  const [cardDeclineReason, setCardDeclineReason] = useState('');

  const allCards = members.flatMap((m) => m.cards.map((card) => ({ member: m, card })));
  const filtered = allCards.filter(
    (r) => memberFilter === 'ALL' || r.member.id === memberFilter
  );

  const handleIssueSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!issueMember) return;
    const accId = issueMember.accounts.some((a) => a.id === issueAccountId)
      ? issueAccountId
      : issueMember.accounts[0]?.id;
    if (!accId) return;
    actions.onIssueCard(issueMember.id, {
      accountId: accId,
      network: issueNetwork,
      label: issueLabel.trim() || `${issueNetwork} Virtual Card`,
      dailyLimit: Math.max(100, Number(issueLimit) || 25000),
      status: issueStatus,
    });
    setShowIssueModal(false);
  };

  const handleEditLimitSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingCard) return;
    actions.onUpdateCard(editingCard.memberId, editingCard.card.id, {
      dailyLimit: Math.max(100, Number(editLimit) || editingCard.card.dailyLimit),
      label: editLabel.trim() || editingCard.card.label,
    });
    setEditingCard(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Virtual Cards Control</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Issue new virtual Visa or Mastercard cards, approve requests, freeze cards, or adjust spending limits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const first = members[0];
            if (first) {
              setIssueMemberId(first.id);
              setIssueAccountId(first.accounts[0]?.id ?? '');
            }
            setShowIssueModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 py-2"
        >
          <Plus className="h-4 w-4" />
          Issue Virtual Card
        </button>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4 flex items-center justify-between gap-4">
        <div className="w-full max-w-xs">
          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="ALL">All Members ({allCards.length} cards)</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.profile.fullName} ({m.cards.length})
              </option>
            ))}
          </select>
        </div>
        <span className="text-sm text-muted-foreground">
          Pending approvals:{' '}
          <strong className="text-foreground">
            {allCards.filter((c) => c.card.status === 'pending').length}
          </strong>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(({ member, card }) => (
          <div
            key={`${member.id}-${card.id}`}
            className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden flex flex-col"
          >
            <div
              className={`p-5 text-white ${
                card.status === 'frozen' || card.status === 'declined'
                  ? 'bg-gradient-to-br from-slate-900 to-gray-900'
                  : card.network === 'MASTERCARD'
                    ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700'
                    : 'bg-gradient-to-br from-blue-600 to-blue-700'
              }`}
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs opacity-90">{card.label}</p>
                  <p className="font-bold text-sm">{member.profile.fullName}</p>
                </div>
                <span className="text-sm font-bold tracking-wider">{card.network}</span>
              </div>
              <p className="font-mono text-lg tracking-wider mb-4">
                {card.cardNumber.replace(/(\d{4})(?=\d)/g, '$1 ')}
              </p>
              <div className="flex items-center justify-between text-xs opacity-90">
                <span>EXP {card.expiry}</span>
                <span>CVV {card.cvv}</span>
                <span className="uppercase font-semibold px-2 py-0.5 rounded-full bg-white/20">
                  {card.status}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-md bg-muted/50">
                    <p className="text-muted-foreground">Daily Limit</p>
                    <p className="font-bold text-sm">{formatCurrency(card.dailyLimit)}</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/50">
                    <p className="text-muted-foreground">Linked Account</p>
                    <p className="font-mono font-semibold text-sm">
                      **** {card.accountNumber.slice(-4)}
                    </p>
                  </div>
                </div>
                {card.status === 'declined' && card.declineReason && (
                  <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    <strong>Decline Reason:</strong> {card.declineReason}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-border">
                {(card.status === 'pending' || card.status === 'declined') && (
                  <button
                    type="button"
                    onClick={() =>
                      actions.onUpdateCard(member.id, card.id, {
                        status: 'approved',
                        declineReason: undefined,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-2.5"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {card.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeclineCardModal({ member, card });
                      setCardDeclineReason(card.declineReason || '');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium h-8 px-2.5"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Decline
                  </button>
                )}
                {card.status !== 'pending' && card.status !== 'declined' && (
                  <button
                    type="button"
                    onClick={() =>
                      actions.onUpdateCard(member.id, card.id, {
                        status: card.status === 'frozen' ? 'approved' : 'frozen',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                  >
                    {card.status === 'frozen' ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        Unfreeze
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Freeze
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingCard({ memberId: member.id, card });
                    setEditLimit(String(card.dailyLimit));
                    setEditLabel(card.label);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                >
                  <Edit className="h-3.5 w-3.5" />
                  Limit
                </button>
                <button
                  type="button"
                  onClick={() => actions.onDeleteCard(member.id, card.id)}
                  className="inline-flex items-center justify-center rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 w-8 ml-auto"
                  title="Delete card"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showIssueModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowIssueModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Issue New Virtual Card</h3>
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleIssueSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Member</label>
                <select
                  value={issueMemberId}
                  onChange={(e) => {
                    setIssueMemberId(e.target.value);
                    const m = members.find((x) => x.id === e.target.value);
                    if (m?.accounts[0]) setIssueAccountId(m.accounts[0].id);
                  }}
                  className={SELECT_CLS}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.profile.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Linked Account</label>
                <select
                  value={issueAccountId}
                  onChange={(e) => setIssueAccountId(e.target.value)}
                  className={SELECT_CLS}
                >
                  {(issueMember?.accounts ?? []).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.maskedNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Network</label>
                  <select
                    value={issueNetwork}
                    onChange={(e) => setIssueNetwork(e.target.value as VirtualCard['network'])}
                    className={SELECT_CLS}
                  >
                    <option value="VISA">VISA</option>
                    <option value="MASTERCARD">MASTERCARD</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Initial Status</label>
                  <select
                    value={issueStatus}
                    onChange={(e) => setIssueStatus(e.target.value as VirtualCard['status'])}
                    className={SELECT_CLS}
                  >
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="frozen">Frozen</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Card Label</label>
                <input
                  type="text"
                  required
                  value={issueLabel}
                  onChange={(e) => setIssueLabel(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Daily Spending Limit (USD)</label>
                <input
                  type="number"
                  min="100"
                  step="100"
                  required
                  value={issueLimit}
                  onChange={(e) => setIssueLimit(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Issue Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setEditingCard(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Edit Card Settings</h3>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditLimitSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Card Label</label>
                <input
                  type="text"
                  required
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Daily Spending Limit (USD)</label>
                <input
                  type="number"
                  min="100"
                  step="100"
                  required
                  value={editLimit}
                  onChange={(e) => setEditLimit(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {declineCardModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setDeclineCardModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-red-600">Decline Virtual Card</h3>
              <button
                type="button"
                onClick={() => setDeclineCardModal(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              {declineCardModal.member.profile.fullName} —{' '}
              <strong className="text-foreground">
                {declineCardModal.card.network} · {declineCardModal.card.label}
              </strong>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                actions.onUpdateCard(declineCardModal.member.id, declineCardModal.card.id, {
                  status: 'declined',
                  declineReason: cardDeclineReason.trim(),
                });
                setDeclineCardModal(null);
                setCardDeclineReason('');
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
                  value={cardDeclineReason}
                  onChange={(e) => setCardDeclineReason(e.target.value)}
                  placeholder="Enter reason for declining this card application..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeclineCardModal(null)}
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
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. KYC VERIFICATION TAB                                                    */
/* -------------------------------------------------------------------------- */
export function AdminKycTab({
  members,
  actions,
}: {
  members: MemberRecord[];
  actions: AdminActions;
}) {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [editingMember, setEditingMember] = useState<MemberRecord | null>(null);
  const [kycStatus, setKycStatus] = useState<KycInfo['status']>('Approved');
  const [kycSsn, setKycSsn] = useState('');
  const [kycFront, setKycFront] = useState('');
  const [kycBack, setKycBack] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{
    memberName: string;
    label: string;
    url: string;
    isPdf: boolean;
  } | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loadingDocKey, setLoadingDocKey] = useState<string | null>(null);

  const canPreviewDoc = (val: string) =>
    isStoredKycObjectPath(val) || /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/i.test(val);

  const handleOpenKycDoc = async (memberName: string, label: string, storedValue: string, key: string) => {
    setPreviewError(null);
    setLoadingDocKey(key);
    try {
      const res = await createKycDocumentSignedUrl(storedValue, 120);
      if (res.error || !res.url || !isSafeDocumentUrl(res.url)) {
        setPreviewError(res.error || 'Unable to load KYC document.');
        return;
      }
      setPreviewDoc({ memberName, label, url: res.url, isPdf: res.isPdf });
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : 'Unable to load KYC document.');
    } finally {
      setLoadingDocKey(null);
    }
  };

  const filtered = members.filter(
    (m) => statusFilter === 'ALL' || m.kyc.status === statusFilter
  );

  const openEdit = (m: MemberRecord) => {
    setEditingMember(m);
    setKycStatus(m.kyc.status);
    setKycSsn(m.kyc.ssn);
    setKycFront(m.kyc.frontFileName);
    setKycBack(m.kyc.backFileName);
  };

  const handleSaveKyc = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    actions.onUpdateKyc(editingMember.id, {
      status: kycStatus,
      ssn: kycSsn.trim(),
      frontFileName: kycFront.trim(),
      backFileName: kycBack.trim(),
    });
    setEditingMember(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">KYC Compliance &amp; Verification</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Review member identity documents, approve or flag KYC submissions, and edit compliance records.
          </p>
        </div>
        <div className="w-full max-w-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={SELECT_CLS}
          >
            <option value="ALL">All KYC Statuses</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Approved">Approved</option>
            <option value="Action Required">Action Required</option>
          </select>
        </div>
      </div>

      {previewError && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-md px-3 py-2">
          {previewError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((m) => (
          <div
            key={m.id}
            className="rounded-lg border bg-card text-card-foreground shadow-sm p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-lg">{m.profile.fullName}</h3>
                <p className="text-xs text-muted-foreground">
                  {m.profile.email} · Client {m.profile.clientNumber}
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  m.kyc.status === 'Approved'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : m.kyc.status === 'Pending Review'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                }`}
              >
                {m.kyc.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md bg-muted/40">
                <p className="text-muted-foreground">SSN / Tax ID</p>
                <p className="font-mono font-semibold mt-0.5">{m.kyc.ssn || 'Not provided'}</p>
              </div>
              <div className="p-3 rounded-md bg-muted/40">
                <p className="text-muted-foreground">Approved Date</p>
                <p className="font-semibold mt-0.5">{m.kyc.approvedDate || 'Pending'}</p>
              </div>
              <div className="p-3 rounded-md bg-muted/40">
                <p className="text-muted-foreground">ID Front Document</p>
                <p className="font-medium mt-0.5 truncate">
                  {formatKycDocumentLabel(m.kyc.frontFileName) || 'None'}
                </p>
                {canPreviewDoc(m.kyc.frontFileName) && (
                  <button
                    type="button"
                    disabled={loadingDocKey === `${m.id}-front`}
                    onClick={() =>
                      handleOpenKycDoc(
                        m.profile.fullName,
                        'ID Front Document',
                        m.kyc.frontFileName,
                        `${m.id}-front`
                      )
                    }
                    className="mt-1.5 inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {loadingDocKey === `${m.id}-front` ? 'Loading...' : 'View Document'}
                  </button>
                )}
              </div>
              <div className="p-3 rounded-md bg-muted/40">
                <p className="text-muted-foreground">ID Back Document</p>
                <p className="font-medium mt-0.5 truncate">
                  {formatKycDocumentLabel(m.kyc.backFileName) || 'None'}
                </p>
                {canPreviewDoc(m.kyc.backFileName) && (
                  <button
                    type="button"
                    disabled={loadingDocKey === `${m.id}-back`}
                    onClick={() =>
                      handleOpenKycDoc(
                        m.profile.fullName,
                        'ID Back Document',
                        m.kyc.backFileName,
                        `${m.id}-back`
                      )
                    }
                    className="mt-1.5 inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {loadingDocKey === `${m.id}-back` ? 'Loading...' : 'View Document'}
                  </button>
                )}
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              Address: {m.profile.addressLine1}, {m.profile.city}, {m.profile.state}{' '}
              {m.profile.zipCode}, {m.profile.country}
            </div>

            <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => actions.onUpdateKyc(m.id, { status: 'Approved' })}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium h-8 px-3"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                onClick={() => actions.onUpdateKyc(m.id, { status: 'Pending Review' })}
                className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
              >
                <Clock className="h-3.5 w-3.5" />
                Set Pending
              </button>
              <button
                type="button"
                onClick={() => actions.onUpdateKyc(m.id, { status: 'Action Required' })}
                className="inline-flex items-center gap-1 rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium h-8 px-3"
              >
                <XCircle className="h-3.5 w-3.5" />
                Require Action
              </button>
              <button
                type="button"
                onClick={() => openEdit(m)}
                className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3 ml-auto"
              >
                <Edit className="h-3.5 w-3.5" />
                Edit Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {editingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setEditingMember(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                Edit KYC — {editingMember.profile.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveKyc} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Verification Status</label>
                <select
                  value={kycStatus}
                  onChange={(e) => setKycStatus(e.target.value as KycInfo['status'])}
                  className={SELECT_CLS}
                >
                  <option value="Approved">Approved</option>
                  <option value="Pending Review">Pending Review</option>
                  <option value="Action Required">Action Required</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">SSN / National ID</label>
                <input
                  type="text"
                  value={kycSsn}
                  onChange={(e) => setKycSsn(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Front ID File</label>
                <input
                  type="text"
                  value={kycFront}
                  onChange={(e) => setKycFront(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Back ID File</label>
                <input
                  type="text"
                  value={kycBack}
                  onChange={(e) => setKycBack(e.target.value)}
                  className={INPUT_CLS}
                />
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
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Save KYC
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewDoc && isSafeDocumentUrl(previewDoc.url) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-2xl rounded-lg border bg-card text-card-foreground p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">
                  {previewDoc.label} — {previewDoc.memberName}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Private signed link expires automatically in 2 minutes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-2 rounded-md hover:bg-muted"
                aria-label="Close document preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {previewDoc.isPdf ? (
              <div className="rounded-lg border border-border bg-muted/30 p-6 text-center space-y-3">
                <p className="text-sm font-medium">PDF identity document ready for review.</p>
                <a
                  href={previewDoc.url}
                  download={`${previewDoc.memberName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${previewDoc.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`}
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Download PDF Document
                </a>
              </div>
            ) : (
              <img
                src={previewDoc.url}
                alt={`${previewDoc.memberName} ${previewDoc.label}`}
                className="w-full max-h-[68vh] object-contain rounded-lg border border-border bg-muted/20"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. NOTIFICATIONS & BROADCAST TAB                                           */
/* -------------------------------------------------------------------------- */
export function AdminNotificationsTab({
  members,
  actions,
}: {
  members: MemberRecord[];
  actions: AdminActions;
}) {
  const [target, setTarget] = useState<string>('ALL');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [filterMember, setFilterMember] = useState<string>('ALL');

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    actions.onSendNotification({
      targetMemberId: target,
      title: title.trim(),
      message: message.trim(),
    });
    setTitle('');
    setMessage('');
  };

  const allNotifs = members.flatMap((m) =>
    m.notifications.map((n) => ({ member: m, notif: n }))
  );
  const filtered = allNotifs.filter(
    (r) => filterMember === 'ALL' || r.member.id === filterMember
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Notifications &amp; Member Broadcasts</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Send real-time dashboard alerts to an individual member or broadcast announcements to all members.
        </p>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Bell className="h-5 w-5 text-blue-600" />
          Dispatch Notification
        </h3>
        <form onSubmit={handleSend} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Recipient</label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className={SELECT_CLS}
              >
                <option value="ALL">All Members (Broadcast to {members.length} users)</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.profile.fullName} ({m.profile.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Notification Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Wire Transfer Approved"
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Message Body</label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the message that will appear inside the member's dashboard..."
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium h-10 px-5"
            >
              <Send className="h-4 w-4" />
              {target === 'ALL' ? 'Send Broadcast' : 'Send Notification'}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-semibold">Recent Member Notifications ({filtered.length})</h3>
          <div className="w-full max-w-xs">
            <select
              value={filterMember}
              onChange={(e) => setFilterMember(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="ALL">All Members</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.profile.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Member
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Title &amp; Message
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {filtered.map(({ member, notif }) => (
                <tr key={`${member.id}-${notif.id}`} className="hover:bg-muted/40">
                  <td className="px-4 py-3 font-medium whitespace-nowrap">
                    {member.profile.fullName}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{notif.title}</p>
                    <p className="text-xs text-muted-foreground">{notif.message}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {notif.date}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        notif.read
                          ? 'bg-secondary text-secondary-foreground'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                      }`}
                    >
                      {notif.read ? 'Read' : 'Unread'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => actions.onDeleteNotification(member.id, notif.id)}
                      className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent text-muted-foreground h-8 w-8"
                      title="Delete notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. SUPPORT TICKETS TAB                                                     */
/* -------------------------------------------------------------------------- */
export function AdminSupportTab({
  members,
  actions,
  adminEmail,
  onToast,
  onLogAdminAction,
}: {
  members: MemberRecord[];
  actions: AdminActions;
  adminEmail?: string;
  onToast?: (message: string) => void;
  onLogAdminAction?: (
    action: string,
    targetMemberId: string | null,
    details?: Record<string, unknown>
  ) => void;
}) {
  const [supportView, setSupportView] = useState<'tickets' | 'email'>('tickets');
  const [composePrefill, setComposePrefill] = useState<ComposePrefill | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeTicket, setActiveTicket] = useState<{
    member: MemberRecord;
    ticket: SupportTicket;
  } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<SupportTicket['status']>('Resolved');

  const allTickets = members.flatMap((m) =>
    m.tickets.map((ticket) => ({ member: m, ticket }))
  );
  const filtered = allTickets.filter(
    (r) => statusFilter === 'ALL' || r.ticket.status === statusFilter
  );

  const openReply = (member: MemberRecord, ticket: SupportTicket) => {
    setActiveTicket({ member, ticket });
    setReplyText(ticket.adminReply ?? '');
    setReplyStatus(ticket.status === 'Open' ? 'Resolved' : ticket.status);
  };

  const openEmailForTicket = (member: MemberRecord, ticket: SupportTicket) => {
    setComposePrefill({
      to: ticket.email || member.profile.email,
      toName: ticket.name || member.profile.fullName,
      subject: `Re: [${ticket.id}] ${ticket.subject}`,
      body: `Dear ${ticket.name || member.profile.fullName},\n\nRegarding your support ticket (${ticket.id} — "${ticket.subject}"):\n\n\n\nWarm regards,\nValtier Private Client Support`,
      nonce: Date.now(),
    });
    setSupportView('email');
  };

  const handleReplySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    actions.onReplyTicket(
      activeTicket.member.id,
      activeTicket.ticket.id,
      replyStatus,
      replyText.trim()
    );
    setActiveTicket(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Support Desk &amp; Client Email</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage in-app support tickets and receive or send external emails through Resend.
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg border bg-muted/50 p-1 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSupportView('tickets')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              supportView === 'tickets'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Support Tickets ({allTickets.length})
          </button>
          <button
            type="button"
            onClick={() => setSupportView('email')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              supportView === 'email'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Email Desk (Resend)
          </button>
        </div>
      </div>

      {supportView === 'email' ? (
        <AdminEmailDesk
          members={members}
          adminEmail={adminEmail}
          onToast={onToast}
          onLogAdminAction={onLogAdminAction}
          initialCompose={composePrefill}
        />
      ) : (
        <>
          <div className="flex justify-end">
            <div className="w-full max-w-xs">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={SELECT_CLS}
              >
                <option value="ALL">All Tickets ({allTickets.length})</option>
                <option value="Open">Open</option>
                <option value="In Review">In Review</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-8 text-center">
              <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-semibold">No support tickets found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Tickets submitted by members from the Help Center will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map(({ member, ticket }) => (
                <div
                  key={`${member.id}-${ticket.id}`}
                  className="rounded-lg border bg-card text-card-foreground shadow-sm p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-muted-foreground">{ticket.id}</span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                            ticket.priority === 'Urgent'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          }`}
                        >
                          {ticket.priority}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                            ticket.status === 'Resolved'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : ticket.status === 'In Review'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-secondary text-secondary-foreground'
                          }`}
                        >
                          {ticket.status}
                        </span>
                        <span className="text-xs text-muted-foreground">· {ticket.category}</span>
                      </div>
                      <h3 className="text-base font-bold mt-1">{ticket.subject}</h3>
                      <p className="text-xs text-muted-foreground">
                        From {ticket.name} ({ticket.email}) · Created {ticket.createdAt}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openReply(member, ticket)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium h-8 px-3"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Reply / Update
                      </button>
                      <button
                        type="button"
                        onClick={() => openEmailForTicket(member, ticket)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium h-8 px-3"
                        title="Send external email via Resend"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onImpersonateMember(member.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                        title="View member dashboard"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.onDeleteTicket(member.id, ticket.id)}
                        className="inline-flex items-center justify-center rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 w-8"
                        title="Delete ticket"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

              <p className="text-sm text-foreground bg-muted/40 rounded-md p-3">
                {ticket.message}
              </p>

              {ticket.adminReply && (
                <div className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Admin Response
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300">{ticket.adminReply}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
        </>
      )}

      {activeTicket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveTicket(null)}
        >
          <div
            className="w-full max-w-lg rounded-lg border bg-card text-card-foreground p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">Respond to Ticket {activeTicket.ticket.id}</h3>
                <p className="text-xs text-muted-foreground">{activeTicket.ticket.subject}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                className="p-2 rounded-md hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleReplySubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Ticket Status</label>
                <select
                  value={replyStatus}
                  onChange={(e) =>
                    setReplyStatus(e.target.value as SupportTicket['status'])
                  }
                  className={SELECT_CLS}
                >
                  <option value="Open">Open</option>
                  <option value="In Review">In Review</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Response Message</label>
                <textarea
                  rows={4}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your response to the member..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTicket(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-blue-600 hover:bg-blue-700 text-white h-10 px-4 text-sm font-medium"
                >
                  Send Reply &amp; Notify Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. CRYPTO DEPOSIT ADDRESSES TAB                                            */
/* -------------------------------------------------------------------------- */
const CRYPTO_PRESETS = [
  { name: 'Bitcoin', ticker: 'BTC', network: 'Bitcoin (BTC)' },
  { name: 'Tether', ticker: 'USDT', network: 'TRC-20 (Tron)' },
  { name: 'Tether', ticker: 'USDT', network: 'ERC-20 (Ethereum)' },
  { name: 'Ethereum', ticker: 'ETH', network: 'ERC-20 (Ethereum)' },
  { name: 'USD Coin', ticker: 'USDC', network: 'ERC-20 (Ethereum)' },
  { name: 'Solana', ticker: 'SOL', network: 'Solana (SOL)' },
];

export function AdminCryptoDepositsTab({
  addresses,
  onSaveAddress,
  onToggleActive,
  onDeleteAddress,
}: {
  addresses: CryptoDepositAddress[];
  onSaveAddress: (payload: Omit<CryptoDepositAddress, 'updatedAt'>) => void;
  onToggleActive: (id: string) => void;
  onDeleteAddress: (id: string) => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [name, setName] = useState('Bitcoin');
  const [ticker, setTicker] = useState('BTC');
  const [network, setNetwork] = useState('Bitcoin (BTC)');
  const [address, setAddress] = useState('');
  const [memoTag, setMemoTag] = useState('');
  const [minDeposit, setMinDeposit] = useState('50');
  const [instructions, setInstructions] = useState('');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingId(null);
    setName('Bitcoin');
    setTicker('BTC');
    setNetwork('Bitcoin (BTC)');
    setAddress('');
    setMemoTag('');
    setMinDeposit('50');
    setInstructions('');
    setActive(true);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (item: CryptoDepositAddress) => {
    setEditingId(item.id);
    setName(item.name);
    setTicker(item.ticker);
    setNetwork(item.network);
    setAddress(item.address);
    setMemoTag(item.memoTag ?? '');
    setMinDeposit(String(item.minDeposit ?? 0));
    setInstructions(item.instructions ?? '');
    setActive(item.active);
    setFormError(null);
    setShowModal(true);
  };

  const handleCopy = (id: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanName = name.trim();
    const cleanTicker = ticker.trim().toUpperCase();
    const cleanNetwork = network.trim();
    const cleanAddress = address.trim();
    if (!cleanName || !cleanTicker || !cleanNetwork || !cleanAddress) {
      setFormError('Coin name, ticker, network, and wallet address are required.');
      return;
    }
    const minVal = Math.max(0, Number(minDeposit) || 0);
    onSaveAddress({
      id: editingId ?? `crypto-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
      name: cleanName,
      ticker: cleanTicker,
      network: cleanNetwork,
      address: cleanAddress,
      memoTag: memoTag.trim() || undefined,
      minDeposit: minVal,
      instructions: instructions.trim() || undefined,
      active,
    });
    setShowModal(false);
  };

  const activeCount = addresses.filter((a) => a.active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-6 w-6 text-emerald-600" />
            Crypto Deposit Wallets
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Configure the live cryptocurrency deposit addresses displayed to members on the Deposit page.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-4"
        >
          <Plus className="h-4 w-4" />
          Add Crypto Address
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Total Wallets</p>
          <p className="text-2xl font-bold mt-1">{addresses.length}</p>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Active on Deposit Page</p>
          <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
            {activeCount}
          </p>
        </div>
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-4">
          <p className="text-xs font-medium text-muted-foreground uppercase">Hidden / Paused</p>
          <p className="text-2xl font-bold mt-1 text-gray-500 dark:text-gray-400">
            {addresses.length - activeCount}
          </p>
        </div>
      </div>

      {addresses.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card text-card-foreground p-8 text-center space-y-3">
          <Wallet className="h-10 w-10 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold">No Crypto Deposit Addresses Configured</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Add your live BTC, USDT, ETH, USDC, or SOL deposit wallet addresses here. Active addresses appear immediately on every member&apos;s Deposit page.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-4"
          >
            <Plus className="h-4 w-4" />
            Add First Crypto Address
          </button>
        </div>
      ) : (
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Asset / Network
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Wallet Address
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Min Deposit
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {addresses.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                          {item.ticker.slice(0, 4)}
                        </div>
                        <div>
                          <p className="font-semibold">
                            {item.name} ({item.ticker})
                          </p>
                          <p className="text-xs text-muted-foreground">{item.network}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 max-w-xs">
                        <span className="font-mono text-xs break-all">{item.address}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, item.address)}
                          className="shrink-0 rounded-md border border-input bg-background hover:bg-accent p-1 text-xs"
                          title="Copy wallet address"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      {item.memoTag && (
                        <p className="text-xs text-muted-foreground font-mono mt-1">
                          Memo/Tag: {item.memoTag}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      {item.minDeposit > 0 ? formatCurrency(item.minDeposit) : 'No minimum'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.active
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {item.active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleActive(item.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                        >
                          {item.active ? (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              Enable
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAddress(item.id)}
                          className="inline-flex items-center justify-center rounded-md border border-red-200 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 w-8"
                          title="Delete crypto address"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {editingId ? 'Edit Crypto Deposit Address' : 'Add Crypto Deposit Address'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!editingId && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Quick Asset Presets</p>
                <div className="flex flex-wrap gap-1.5">
                  {CRYPTO_PRESETS.map((preset) => (
                    <button
                      key={`${preset.ticker}-${preset.network}`}
                      type="button"
                      onClick={() => {
                        setName(preset.name);
                        setTicker(preset.ticker);
                        setNetwork(preset.network);
                      }}
                      className="rounded-full border border-input bg-background hover:bg-accent px-2.5 py-1 text-xs font-medium"
                    >
                      {preset.ticker} · {preset.network.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium block mb-1">Coin Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Bitcoin"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Ticker Symbol *</label>
                  <input
                    type="text"
                    required
                    value={ticker}
                    onChange={(e) => setTicker(e.target.value.toUpperCase())}
                    placeholder="e.g. BTC, USDT"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium block mb-1">Network *</label>
                  <input
                    type="text"
                    required
                    value={network}
                    onChange={(e) => setNetwork(e.target.value)}
                    placeholder="e.g. TRC-20, ERC-20, Bitcoin"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Minimum Deposit (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={minDeposit}
                    onChange={(e) => setMinDeposit(e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">Deposit Wallet Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Paste your live wallet address"
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">
                  Memo / Destination Tag (Optional)
                </label>
                <input
                  type="text"
                  value={memoTag}
                  onChange={(e) => setMemoTag(e.target.value)}
                  placeholder="Required for XRP, XLM, BNB if applicable"
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>

              <div>
                <label className="text-sm font-medium block mb-1">
                  Deposit Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Send only USDT on the TRC-20 network. Credited after 2 confirmations."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                />
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                <span>Active (visible to members on the Deposit page)</span>
              </label>

              {formError && (
                <div className="rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-4 text-sm font-medium"
                >
                  {editingId ? 'Save Changes' : 'Save Crypto Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

