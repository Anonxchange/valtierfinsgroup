import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  Check,
  CreditCard,
  Download,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { BankAccount, BankTransaction, formatCurrency } from '../types/banking';

interface AccountsViewProps {
  accounts: BankAccount[];
  transactions: BankTransaction[];
  onTransferFrom: (accountId: string) => void;
  onAddAccount: (payload: {
    name: string;
    type: BankAccount['type'];
    initialDeposit: number;
  }) => void;
}

export function AccountsView({
  accounts,
  transactions,
  onTransferFrom,
  onAddAccount,
}: AccountsViewProps) {
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<BankAccount['type']>('Savings');
  const [initialDeposit, setInitialDeposit] = useState('0');

  const recentTxs = transactions.slice(0, 5);

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleCreateAccount = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim() || `${newType} Account`;
    const deposit = Math.max(0, Number(initialDeposit) || 0);
    onAddAccount({ name: trimmed, type: newType, initialDeposit: deposit });
    setNewName('');
    setInitialDeposit('0');
    setShowAddModal(false);
  };

  const formatCompactAmount = (n: number) =>
    Number.isInteger(n) ? String(n) : n.toFixed(2);

  return (
    <div className="space-y-6 pt-14 md:pt-0 min-w-0 max-w-full">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-lg transition-shadow"
          >
            <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="tracking-tight text-sm font-medium">{acc.name}</div>
              <div className="flex items-center gap-2">
                {acc.status === 'Frozen' && (
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                    Frozen
                  </span>
                )}
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
            <div className="p-6 pt-0">
              <div className="text-2xl font-bold">${formatCompactAmount(acc.balance)}</div>
              <p className="text-xs text-muted-foreground">{acc.maskedNumber}</p>
              {acc.status === 'Frozen' && acc.freezeReason && (
                <div className="mt-2 rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-2.5 py-1.5 text-xs text-red-700 dark:text-red-300">
                  Reason: {acc.freezeReason}
                </div>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  disabled={acc.status === 'Frozen'}
                  onClick={() => onTransferFrom(acc.id)}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 flex-1"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Transfer
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAccount(acc)}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3 flex-1"
                >
                  <ArrowUpRight className="h-4 w-4 mr-2" />
                  Details
                </button>
              </div>
            </div>
          </div>
        ))}

        <div className="rounded-lg border bg-card text-card-foreground shadow-sm border-dashed hover:border-primary transition-colors">
          <div className="p-6 pt-0 flex flex-col items-center justify-center h-full min-h-[200px]">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-accent hover:text-accent-foreground px-4 py-2 h-16 w-16 rounded-full mb-2"
              aria-label="Add New Account"
            >
              <Plus className="h-8 w-8" />
            </button>
            <p className="text-sm font-medium">Add New Account</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col space-y-1.5 p-6">
          <div className="text-2xl font-semibold leading-none tracking-tight">
            Recent Transactions
          </div>
        </div>
        <div className="p-6 pt-0">
          <div className="space-y-4">
            {recentTxs.map((tx) => {
              const isCredit = tx.amount >= 0;
              return (
                <div key={tx.id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-emerald-100 dark:bg-emerald-900/30'
                          : 'bg-red-100 dark:bg-red-900/30'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ArrowUpRight className="h-5 w-5 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">
                        {tx.description}
                        {tx.senderEmail ? ` · ${tx.senderEmail}` : ''}
                      </p>
                      <p className="text-xs sm:text-sm text-muted-foreground truncate">{tx.date}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-medium whitespace-nowrap ${
                        isCredit
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {isCredit ? '+' : '-'}${formatCompactAmount(Math.abs(tx.amount))}
                    </p>
                    <p className="text-xs sm:text-sm text-muted-foreground">{tx.category}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedAccount(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">{selectedAccount.name} Account</h3>
                <p className="text-xs text-muted-foreground">
                  Opened {selectedAccount.openedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAccount(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              {[
                { label: 'Balance', value: formatCurrency(selectedAccount.balance) },
                { label: 'Account Number', value: selectedAccount.accountNumber },
                { label: 'Routing Number', value: selectedAccount.routingNumber },
                { label: 'IBAN', value: selectedAccount.iban },
                { label: 'SWIFT / BIC', value: selectedAccount.swift },
                { label: 'Status', value: selectedAccount.status },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div>
                    <p className="text-xs text-muted-foreground">{row.label}</p>
                    <p className="font-mono text-sm font-medium">{row.value}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(row.label, row.value)}
                    className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-2 py-1 text-xs hover:bg-accent"
                  >
                    {copiedField === row.label ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              ))}
              {selectedAccount.status === 'Frozen' && selectedAccount.freezeReason && (
                <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-3 text-xs text-red-700 dark:text-red-300">
                  <p className="font-semibold mb-1">Freeze Reason</p>
                  <p>{selectedAccount.freezeReason}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedAccount(null)}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedAccount.id;
                  setSelectedAccount(null);
                  onTransferFrom(id);
                }}
                className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-sm font-medium"
              >
                Transfer Funds
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Add New Account</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="text-sm font-medium leading-none" htmlFor="new-acct-name">
                  Account Name
                </label>
                <input
                  id="new-acct-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Emergency Savings"
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div>
                <label className="text-sm font-medium leading-none" htmlFor="new-acct-type">
                  Account Type
                </label>
                <select
                  id="new-acct-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as BankAccount['type'])}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="Savings">Savings</option>
                  <option value="Checking">Checking</option>
                  <option value="Business">Business</option>
                  <option value="Investment">Investment</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium leading-none" htmlFor="new-acct-deposit">
                  Opening Deposit (USD)
                </label>
                <input
                  id="new-acct-deposit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={initialDeposit}
                  onChange={(e) => setInitialDeposit(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                  className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-sm font-medium"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface TransactionHistoryViewProps {
  transactions: BankTransaction[];
}

const PAGE_SIZE = 10;

export function TransactionHistoryView({ transactions }: TransactionHistoryViewProps) {
  const [filterType, setFilterType] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [receiptTx, setReceiptTx] = useState<BankTransaction | null>(null);

  const filtered = useMemo(() => {
    if (filterType === 'all') return transactions;
    return transactions.filter((t) => t.type === filterType);
  }, [transactions, filterType]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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
  };

  return (
    <div className="w-full min-w-0 max-w-full pt-14 md:pt-0">
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm max-w-5xl mx-auto border-green-500 shadow-green-100 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 md:p-6 bg-green-100/70">
          <div className="min-w-0">
            <div className="text-xl font-semibold leading-none tracking-tight text-green-800">
              Transaction History
            </div>
            <p className="text-xs text-green-700 mt-1">
              {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'}
            </p>
          </div>
          <div className="w-full md:w-auto">
            <select
              aria-label="Filter transactions"
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setPage(1);
              }}
              className="flex h-9 w-full items-center justify-between rounded-md border bg-background px-3 py-1 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 border-green-500 focus:ring-green-500"
            >
              <option value="all">All Transactions</option>
              <option value="deposit">Deposit</option>
              <option value="payment">Payment</option>
              <option value="transfer">Transfer</option>
              <option value="withdrawal">Withdrawal</option>
              <option value="wire transfer">Wire Transfer</option>
            </select>
          </div>
        </div>

        <div className="p-3 md:p-6 space-y-4">
          {/* Compact mobile card list */}
          <div className="md:hidden space-y-2">
            {pageItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground rounded-md border">
                No transactions match this filter.
              </div>
            ) : (
              pageItems.map((tx) => {
                const isCredit = tx.amount >= 0;
                const isPending = tx.status === 'pending';
                const emailHint = tx.recipientEmail || tx.senderEmail;
                return (
                  <div
                    key={tx.id}
                    className="rounded-lg border border-border bg-background p-3 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold break-words">{tx.description}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold border-transparent capitalize text-[11px] ${
                              tx.status === 'declined'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                : isPending
                                  ? 'bg-secondary text-secondary-foreground'
                                  : 'bg-primary text-primary-foreground'
                            }`}
                          >
                            {tx.status}
                          </span>
                          <span className="text-xs text-muted-foreground capitalize">
                            {tx.type} · {tx.category}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-sm font-bold whitespace-nowrap ${
                            isCredit ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {isCredit ? '+' : '-'}${Math.abs(tx.amount).toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground whitespace-nowrap mt-1">
                          {tx.dateShort}
                        </p>
                      </div>
                    </div>

                    {tx.status === 'declined' && tx.declineReason && (
                      <p className="mt-2 text-xs text-red-600 dark:text-red-400 font-medium break-words">
                        Reason: {tx.declineReason}
                      </p>
                    )}
                    {emailHint && (
                      <p className="mt-1 text-xs text-muted-foreground truncate">
                        Email: {emailHint}
                      </p>
                    )}

                    <div className="mt-2 pt-2 border-t border-border flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground truncate min-w-0">
                        {tx.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReceiptTx(tx)}
                        className="shrink-0 justify-center whitespace-nowrap transition-colors border bg-background rounded-md h-8 px-2.5 text-xs font-medium border-green-600 text-green-700 hover:bg-green-100 hover:text-green-900 dark:border-green-500 dark:text-green-400 dark:hover:bg-green-950 inline-flex items-center gap-1.5"
                        title={`Download receipt for transaction ${tx.id}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Receipt</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop 8-column table */}
          <div className="hidden md:block overflow-x-auto rounded-md border">
            <div className="relative w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted bg-green-100/60">
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      ID
                    </th>
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      Type
                    </th>
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      Amount
                    </th>
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      Status
                    </th>
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      Category
                    </th>
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      Date
                    </th>
                    <th className="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold">
                      Description
                    </th>
                    <th className="h-12 px-4 align-middle [&:has([role=checkbox])]:pr-0 text-green-800 font-semibold text-right">
                      Receipt
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {pageItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="p-8 text-center text-sm text-muted-foreground"
                      >
                        No transactions match this filter.
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((tx) => {
                      const isCredit = tx.amount >= 0;
                      const isPending = tx.status === 'pending';
                      const emailHint = tx.recipientEmail || tx.senderEmail;
                      return (
                        <tr
                          key={tx.id}
                          className="border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/40"
                        >
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-mono text-xs">
                            {tx.id}
                          </td>
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 capitalize whitespace-nowrap">
                            {tx.type}
                          </td>
                          <td
                            className={`p-4 align-middle [&:has([role=checkbox])]:pr-0 font-semibold whitespace-nowrap ${
                              isCredit ? 'text-green-600' : 'text-red-600'
                            }`}
                          >
                            {isCredit ? '+' : '-'}${Math.abs(tx.amount).toFixed(2)}
                          </td>
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                            <div
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent capitalize text-[11px] ${
                                tx.status === 'declined'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                  : isPending
                                    ? 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                                    : 'bg-primary text-primary-foreground hover:bg-primary/80'
                              }`}
                            >
                              {tx.status}
                            </div>
                          </td>
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 whitespace-nowrap">
                            {tx.category}
                          </td>
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 whitespace-nowrap text-xs text-muted-foreground">
                            {tx.dateShort}
                          </td>
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 max-w-[200px]">
                            <div className="space-y-0.5">
                              <div className="truncate text-xs font-medium" title={tx.description}>
                                {tx.description}
                              </div>
                              {tx.status === 'declined' && tx.declineReason && (
                                <div
                                  className="text-[11px] text-red-600 dark:text-red-400 font-medium"
                                  title={tx.declineReason}
                                >
                                  Reason: {tx.declineReason}
                                </div>
                              )}
                              {emailHint && (
                                <div
                                  className="text-[11px] text-muted-foreground truncate"
                                  title={emailHint}
                                >
                                  Email: {emailHint}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setReceiptTx(tx)}
                              className="justify-center whitespace-nowrap ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border bg-background rounded-md h-8 px-2.5 text-xs font-medium border-green-600 text-green-700 hover:bg-green-100 hover:text-green-900 dark:border-green-500 dark:text-green-400 dark:hover:bg-green-950 inline-flex items-center gap-1.5 shadow-sm"
                              title={`Download receipt for transaction ${tx.id}`}
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Receipt</span>
                            </button>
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

        <div className="items-center px-3 md:px-6 py-3 flex justify-between gap-2 border-t">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border bg-background hover:text-accent-foreground h-9 px-3 border-green-600 text-green-700 hover:bg-green-100"
          >
            Previous
          </button>
          <span className="text-xs sm:text-sm font-medium text-green-800 self-center whitespace-nowrap">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border bg-background hover:text-accent-foreground h-9 px-3 border-green-600 text-green-700 hover:bg-green-100"
          >
            Next
          </button>
        </div>
      </div>

      {receiptTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setReceiptTx(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-semibold">Transaction Receipt</h3>
                <p className="text-xs text-muted-foreground font-mono">
                  {receiptTx.reference ?? receiptTx.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transaction ID</span>
                <span className="font-mono">{receiptTx.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <span className="capitalize">{receiptTx.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-semibold">
                  {receiptTx.amount >= 0 ? '+' : '-'}${Math.abs(receiptTx.amount).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="capitalize">{receiptTx.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Category</span>
                <span>{receiptTx.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span>{receiptTx.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Description</span>
                <span className="text-right">{receiptTx.description}</span>
              </div>
              {receiptTx.status === 'declined' && receiptTx.declineReason && (
                <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-3 text-xs text-red-700 dark:text-red-300 mt-2">
                  <p className="font-semibold mb-1">Decline Reason</p>
                  <p>{receiptTx.declineReason}</p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceipt(receiptTx)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 h-10 px-4 text-sm font-medium"
              >
                <Download className="h-4 w-4" />
                Download Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
