import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Building,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  CreditCard,
  FileText,
  Headphones,
  Home,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { LANGUAGES } from '../components/AuthHeader';
import {
  BankAccount,
  CryptoDepositAddress,
  KycInfo,
  MemberProfile,
  PortalNotification,
  SupportTicket,
  VALTIER_BANK_ADDRESS,
  VALTIER_BANK_NAME,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  deriveDeterministicAccountNumber,
  formatAccountNumber,
  formatCurrency,
  formatIbanFromAccount,
} from '../types/banking';
import { PageId } from '../types/routes';

/* -------------------------------------------------------------------------- */
/* 1. ACCOUNTS SUB-VIEW                                                       */
/* -------------------------------------------------------------------------- */
export function MobileAccountsSubView({
  accounts,
  onBack,
  onTransferFrom,
  onAddAccount,
  onToast,
}: {
  accounts: BankAccount[];
  onBack: () => void;
  onTransferFrom: (accountId: string) => void;
  onAddAccount: (payload: {
    name: string;
    type: BankAccount['type'];
    initialDeposit: number;
  }) => void;
  onToast: (msg: string) => void;
}) {
  const [selected, setSelected] = useState<BankAccount | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<BankAccount['type']>('Savings');
  const [initialDeposit, setInitialDeposit] = useState('0');
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (label: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopied(label);
    onToast(`${label} copied`);
    setTimeout(() => setCopied(null), 1600);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    onAddAccount({
      name: name.trim() || `${type} Account`,
      type,
      initialDeposit: Math.max(0, Number(initialDeposit) || 0),
    });
    setName('');
    setInitialDeposit('0');
    setShowAdd(false);
  };

  return (
    <section className="scr">
      <div className="cbm-back-row">
        <button type="button" className="cbm-back-btn" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <h1>My Accounts</h1>
      </div>

      <div className="cw">
        <div className="rh">
          <span>Active Accounts ({accounts.length})</span>
          <button type="button" onClick={() => setShowAdd(true)}>
            <Plus size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Open account
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {accounts.map((acc) => (
            <div
              key={acc.id}
              style={{
                border: '1px solid var(--ln)',
                borderRadius: 18,
                padding: 14,
                background: 'var(--pan)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                    {acc.name} · {acc.type}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>
                    {formatCurrency(acc.balance)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--mute)', marginTop: 2 }}>
                    {acc.maskedNumber}
                  </div>
                </div>
                <span className={`cbm-badge ${acc.status === 'Frozen' ? 'err' : 'ok'}`}>
                  {acc.status}
                </span>
              </div>

              {acc.status === 'Frozen' && acc.freezeReason && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(224,82,79,.12)',
                    color: 'var(--red)',
                    fontSize: 11.5,
                  }}
                >
                  Frozen: {acc.freezeReason}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  disabled={acc.status === 'Frozen'}
                  className="btn-sec"
                  style={{ background: 'var(--card)' }}
                  onClick={() => onTransferFrom(acc.id)}
                >
                  <Send size={14} /> Transfer
                </button>
                <button
                  type="button"
                  className="btn-sec"
                  style={{ background: 'var(--card)', color: 'var(--pri)' }}
                  onClick={() => setSelected(acc)}
                >
                  <CreditCard size={14} /> Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div className="cbm-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <div>
                <h3>{selected.name} Account</h3>
                <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>Opened {selected.openedAt}</div>
              </div>
              <button type="button" className="cbm-back-btn" onClick={() => setSelected(null)}>
                <X size={16} />
              </button>
            </div>
            {[
              { label: 'Balance', value: formatCurrency(selected.balance) },
              { label: 'Account Number', value: formatAccountNumber(selected.accountNumber) },
              { label: 'Routing Number', value: selected.routingNumber || VALTIER_ROUTING_NUMBER },
              { label: 'IBAN', value: selected.iban },
              { label: 'SWIFT / BIC', value: selected.swift || VALTIER_SWIFT },
              { label: 'Status', value: selected.status },
            ].map((row) => (
              <div key={row.label} className="cbm-row-kv">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: 'var(--mute)' }}>{row.label}</div>
                  <div style={{ fontWeight: 600, wordBreak: 'break-all' }}>{row.value}</div>
                </div>
                <button
                  type="button"
                  className="cbm-copy-btn"
                  onClick={() => handleCopy(row.label, row.value)}
                >
                  {copied === row.label ? <Check size={12} /> : <Copy size={12} />}
                  {copied === row.label ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
            {selected.status === 'Frozen' && selected.freezeReason && (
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
                <strong>Freeze Reason:</strong> {selected.freezeReason}
              </div>
            )}
          </div>
        </div>
      )}

      {showAdd && (
        <div className="cbm-modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="cbm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cbm-modal-head">
              <h3>Open New Account</h3>
              <button type="button" className="cbm-back-btn" onClick={() => setShowAdd(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="fm" style={{ margin: 0, border: 0, padding: 0, boxShadow: 'none' }}>
              <label>Account Name</label>
              <input
                type="text"
                placeholder="e.g. Travel Savings"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <label>Account Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as BankAccount['type'])}>
                <option value="Savings">Savings</option>
                <option value="Checking">Checking</option>
                <option value="Business">Business</option>
                <option value="Investment">Investment</option>
              </select>
              <label>Initial Opening Amount (USD)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={initialDeposit}
                onChange={(e) => setInitialDeposit(e.target.value)}
              />
              <button type="submit" className="btn">
                Create Account
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. DEPOSIT SUB-VIEW (BANK DETAILS + ADMIN CRYPTO WALLETS)                  */
/* -------------------------------------------------------------------------- */
export function MobileDepositPanel({
  profile,
  accounts,
  primaryAccountId,
  cryptoAddresses,
  onRecordDeposit,
  onToast,
}: {
  profile: MemberProfile;
  accounts: BankAccount[];
  primaryAccountId?: string;
  cryptoAddresses: CryptoDepositAddress[];
  onRecordDeposit: (payload: {
    accountId: string;
    amount: number;
    method: string;
    reference?: string;
  }) => void;
  onToast: (msg: string) => void;
}) {
  const [selectedAccountId, setSelectedAccountId] = useState(
    primaryAccountId || accounts[0]?.id || ''
  );
  const [tab, setTab] = useState<'bank' | 'crypto'>('bank');
  const [bankAmount, setBankAmount] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [selectedCryptoId, setSelectedCryptoId] = useState<string>(
    cryptoAddresses.find((c) => c.active && c.address.trim())?.id ?? ''
  );
  const [cryptoAmount, setCryptoAmount] = useState('');
  const [cryptoHash, setCryptoHash] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedAccount =
    accounts.find((a) => a.id === selectedAccountId) ?? accounts[0];
  const fallbackRaw = deriveDeterministicAccountNumber(
    profile.clientNumber || profile.email || 'valtier'
  );
  const rawAcct =
    !selectedAccount?.accountNumber ||
    selectedAccount.accountNumber.startsWith('0000') ||
    selectedAccount.accountNumber === '1000000000'
      ? fallbackRaw
      : selectedAccount.accountNumber;
  const formattedAcct = formatAccountNumber(rawAcct);
  const routing = selectedAccount?.routingNumber || VALTIER_ROUTING_NUMBER;
  const iban =
    !selectedAccount?.iban || selectedAccount.iban.toUpperCase().includes('XX00')
      ? formatIbanFromAccount(rawAcct)
      : selectedAccount.iban;
  const swift =
    !selectedAccount?.swift || selectedAccount.swift.toUpperCase().includes('SAMPLE')
      ? VALTIER_SWIFT
      : selectedAccount.swift;

  const activeCryptos = cryptoAddresses.filter((c) => c.active && c.address.trim().length > 0);
  const activeCrypto =
    activeCryptos.find((c) => c.id === selectedCryptoId) ?? activeCryptos[0] ?? null;

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(label);
    onToast(`${label} copied`);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleBankDeposit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(bankAmount);
    if (!selectedAccount) return;
    if (selectedAccount.status === 'Frozen') {
      setError(selectedAccount.freezeReason || 'This account is currently frozen.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a deposit amount greater than 0.');
      return;
    }
    setError(null);
    onRecordDeposit({
      accountId: selectedAccount.id,
      amount: numeric,
      method: `Bank Transfer Deposit (${selectedAccount.name})`,
      reference: bankRef.trim() || undefined,
    });
    setBankAmount('');
    setBankRef('');
  };

  const handleCryptoDeposit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(cryptoAmount);
    if (!selectedAccount || !activeCrypto) return;
    if (selectedAccount.status === 'Frozen') {
      setError(selectedAccount.freezeReason || 'This account is currently frozen.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a crypto deposit amount (USD equivalent) greater than 0.');
      return;
    }
    setError(null);
    onRecordDeposit({
      accountId: selectedAccount.id,
      amount: numeric,
      method: `Crypto Deposit (${activeCrypto.ticker} · ${activeCrypto.network})`,
      reference: cryptoHash.trim() || undefined,
    });
    setCryptoAmount('');
    setCryptoHash('');
  };

  return (
    <div>
      <div className="fm">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={tab === 'bank' ? 'btn' : 'btn-sec'}
            style={{ padding: '10px 12px', fontSize: 13 }}
            onClick={() => {
              setTab('bank');
              setError(null);
            }}
          >
            <Building size={15} /> Bank Transfer
          </button>
          <button
            type="button"
            className={tab === 'crypto' ? 'btn' : 'btn-sec'}
            style={{ padding: '10px 12px', fontSize: 13 }}
            onClick={() => {
              setTab('crypto');
              setError(null);
            }}
          >
            <Wallet size={15} /> Crypto Wallet
          </button>
        </div>

        <label>Deposit Into Account</label>
        <select
          value={selectedAccount?.id ?? ''}
          onChange={(e) => setSelectedAccountId(e.target.value)}
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.maskedNumber}) — {formatCurrency(a.balance)}
              {a.status === 'Frozen' ? ' [Frozen]' : ''}
            </option>
          ))}
        </select>

        {tab === 'bank' ? (
          <>
            <div className="info" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pri)', textTransform: 'uppercase' }}>
                {VALTIER_BANK_NAME} — Official Client Details
              </div>
              {[
                { label: 'Account Holder', value: profile.fullName },
                { label: 'Account No.', value: formattedAcct },
                { label: 'Routing (ABA)', value: routing },
                { label: 'IBAN', value: iban },
                { label: 'SWIFT / BIC', value: swift },
                { label: 'Client No.', value: profile.clientNumber || 'C-482910' },
                { label: 'Bank Address', value: VALTIER_BANK_ADDRESS },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    borderBottom: '1px solid var(--ln)',
                    paddingBottom: 8,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <span>{row.label}</span>
                    <b style={{ marginTop: 2 }}>{row.value}</b>
                  </div>
                  <button
                    type="button"
                    className="cbm-copy-btn"
                    style={{ background: 'var(--card)' }}
                    onClick={() => handleCopy(row.label, row.value)}
                  >
                    {copiedKey === row.label ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKey === row.label ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleBankDeposit}>
              <label>Deposit Amount (USD)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder="0.00"
                value={bankAmount}
                onChange={(e) => setBankAmount(e.target.value)}
              />
              <label>Transfer Reference (Optional)</label>
              <input
                type="text"
                placeholder="Wire / ACH reference code"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
              />
              {error && (
                <div className="est r" style={{ color: 'var(--red)' }}>
                  {error}
                </div>
              )}
              <button type="submit" className="btn">
                Submit Deposit
              </button>
            </form>
          </>
        ) : activeCryptos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '18px 8px', color: 'var(--mute)', fontSize: 13 }}>
            No crypto deposit wallets are currently configured. Please use Bank Transfer or contact Support.
          </div>
        ) : (
          <>
            <label>Select Asset &amp; Network</label>
            <select
              value={activeCrypto?.id ?? ''}
              onChange={(e) => setSelectedCryptoId(e.target.value)}
            >
              {activeCryptos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.ticker}) — {c.network}
                </option>
              ))}
            </select>

            {activeCrypto && (
              <div className="info" style={{ gridTemplateColumns: '1fr', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <span>
                      {activeCrypto.name} Wallet Address ({activeCrypto.network})
                    </span>
                    <b style={{ fontSize: 12.5, wordBreak: 'break-all' }}>{activeCrypto.address}</b>
                  </div>
                  <button
                    type="button"
                    className="cbm-copy-btn"
                    style={{ background: 'var(--card)' }}
                    onClick={() => handleCopy(`${activeCrypto.ticker} Address`, activeCrypto.address)}
                  >
                    {copiedKey === `${activeCrypto.ticker} Address` ? (
                      <Check size={12} />
                    ) : (
                      <Copy size={12} />
                    )}
                    Copy
                  </button>
                </div>
                {activeCrypto.memoTag && (
                  <div>
                    <span>Memo / Tag</span>
                    <b>{activeCrypto.memoTag}</b>
                  </div>
                )}
                {activeCrypto.minDeposit > 0 && (
                  <div>
                    <span>Minimum Deposit</span>
                    <b>{formatCurrency(activeCrypto.minDeposit)}</b>
                  </div>
                )}
                {activeCrypto.instructions && (
                  <div>
                    <span>Deposit Instructions</span>
                    <b style={{ fontWeight: 500, fontSize: 12 }}>{activeCrypto.instructions}</b>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleCryptoDeposit}>
              <label>Amount Sent (USD Equivalent)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder="0.00"
                value={cryptoAmount}
                onChange={(e) => setCryptoAmount(e.target.value)}
              />
              <label>Transaction Hash / Reference</label>
              <input
                type="text"
                placeholder="Paste blockchain TxID"
                value={cryptoHash}
                onChange={(e) => setCryptoHash(e.target.value)}
              />
              {error && (
                <div className="est r" style={{ color: 'var(--red)' }}>
                  {error}
                </div>
              )}
              <button type="submit" className="btn">
                Submit Crypto Deposit
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
