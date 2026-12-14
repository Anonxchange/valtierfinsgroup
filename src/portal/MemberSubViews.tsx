import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  IconArrowLeft,
  IconBell,
  IconCard,
  IconCheck,
  IconCheckDouble,
  IconChevronDown,
  IconClose,
  IconCopy,
  IconDocument,
  IconGlobe,
  IconHeadset,
  IconHome,
  IconKey,
  IconLock,
  IconMail,
  IconPlus,
  IconProfile,
  IconSearch,
  IconSend,
  IconShield,
  IconVault,
  IconWallet,
} from './ValtierIcons';
import { AdaptiveSheetModal } from './SwissPortalCraft';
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
  formatKycDocumentLabel,
  isSafeAvatarUrl,
  isSafeDocumentUrl,
  isStoredKycObjectPath,
} from '../types/banking';
import { createKycDocumentSignedUrl } from '../lib/bankingService';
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
          <IconArrowLeft size={18} />
        </button>
        <h1>My Accounts</h1>
      </div>

      <div className="cw">
        <div className="rh">
          <span>Active Accounts ({accounts.length})</span>
          <button type="button" onClick={() => setShowAdd(true)}>
            <IconPlus size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 3 }} /> Open account
          </button>
        </div>

        <div className="cbm-accounts-grid">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              style={{
                border: '1px solid var(--ln)',
                borderRadius: 16,
                padding: 15,
                background: 'var(--pan)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                    {acc.name} · {acc.type}
                  </div>
                  <div className="cbm-tnum" style={{ fontSize: 22, fontWeight: 700, marginTop: 2, letterSpacing: '-0.02em' }}>
                    {formatCurrency(acc.balance)}
                  </div>
                  <div className="cbm-mono" style={{ fontSize: 11, color: 'var(--mute)', marginTop: 2 }}>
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
                    background: 'rgba(197,48,48,.12)',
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
                  <IconSend size={14} /> Transfer
                </button>
                <button
                  type="button"
                  className="btn-sec"
                  style={{ background: 'var(--card)', color: 'var(--pri)' }}
                  onClick={() => setSelected(acc)}
                >
                  <IconCard size={14} /> Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AdaptiveSheetModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        ariaLabel="Account Details"
      >
        {selected && (
          <>
            <div className="cbm-modal-head">
              <div>
                <h3>{selected.name} Account</h3>
                <div style={{ fontSize: 11.5, color: 'var(--mute)' }}>Opened {selected.openedAt}</div>
              </div>
              <button type="button" className="cbm-back-btn" onClick={() => setSelected(null)} aria-label="Close">
                <IconClose size={16} />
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
                  <div className="cbm-mono" style={{ fontWeight: 600, wordBreak: 'break-all' }}>{row.value}</div>
                </div>
                <button
                  type="button"
                  className="cbm-copy-btn"
                  onClick={() => handleCopy(row.label, row.value)}
                >
                  {copied === row.label ? <IconCheck size={12} /> : <IconCopy size={12} />}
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
                  background: 'rgba(197,48,48,.12)',
                  color: 'var(--red)',
                  fontSize: 12,
                }}
              >
                <strong>Freeze Reason:</strong> {selected.freezeReason}
              </div>
            )}
          </>
        )}
      </AdaptiveSheetModal>

      <AdaptiveSheetModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        ariaLabel="Open New Account"
      >
        <div className="cbm-modal-head">
          <h3>Open New Account</h3>
          <button type="button" className="cbm-back-btn" onClick={() => setShowAdd(false)} aria-label="Close">
            <IconClose size={16} />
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
      </AdaptiveSheetModal>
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
  initialTab = 'bank',
  onRecordDeposit,
  onToast,
}: {
  profile: MemberProfile;
  accounts: BankAccount[];
  primaryAccountId?: string;
  cryptoAddresses: CryptoDepositAddress[];
  initialTab?: 'bank' | 'crypto';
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
  const [tab, setTab] = useState<'bank' | 'crypto'>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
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
            <IconVault size={15} active={tab === 'bank'} /> Bank Transfer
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
            <IconWallet size={15} active={tab === 'crypto'} /> Crypto Wallet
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
                    <b className="cbm-mono" style={{ marginTop: 2 }}>{row.value}</b>
                  </div>
                  <button
                    type="button"
                    className="cbm-copy-btn"
                    style={{ background: 'var(--card)' }}
                    onClick={() => handleCopy(row.label, row.value)}
                  >
                    {copiedKey === row.label ? <IconCheck size={12} /> : <IconCopy size={12} />}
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
                    <b className="cbm-mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>{activeCrypto.address}</b>
                  </div>
                  <button
                    type="button"
                    className="cbm-copy-btn"
                    style={{ background: 'var(--card)' }}
                    onClick={() => handleCopy(`${activeCrypto.ticker} Address`, activeCrypto.address)}
                  >
                    {copiedKey === `${activeCrypto.ticker} Address` ? (
                      <IconCheck size={12} />
                    ) : (
                      <IconCopy size={12} />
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

/* -------------------------------------------------------------------------- */
/* 3. KYC VERIFICATION SUB-VIEW                                               */
/* -------------------------------------------------------------------------- */
export function MobileKycSubView({
  kyc,
  profile,
  onBack,
  onUpdateKyc,
  onUploadKycDocument,
  onRemoveKycDocument,
  onToast,
}: {
  kyc: KycInfo;
  profile: MemberProfile;
  onBack: () => void;
  onUpdateKyc: (payload: { kyc: Partial<KycInfo>; profile: Partial<MemberProfile> }) => void;
  onUploadKycDocument?: (
    side: 'front' | 'back',
    file: File
  ) => Promise<{ path: string | null; previewUrl: string | null; error: string | null }>;
  onRemoveKycDocument?: (side: 'front' | 'back') => Promise<string | null>;
  onToast?: (msg: string) => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [dob, setDob] = useState(profile.dateOfBirth || '');
  const [country, setCountry] = useState(profile.country || 'United States');
  const [addressLine1, setAddressLine1] = useState(profile.addressLine1 || '');
  const [ssn, setSsn] = useState(kyc.ssn || '');
  const [frontFile, setFrontFile] = useState(kyc.frontFileName || '');
  const [backFile, setBackFile] = useState(kyc.backFileName || '');

  const frontInputRef = useRef<HTMLInputElement | null>(null);
  const backInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingSide, setUploadingSide] = useState<'front' | 'back' | null>(null);
  const [removingSide, setRemovingSide] = useState<'front' | 'back' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
    isPdf: boolean;
  } | null>(null);
  const [loadingPreviewSide, setLoadingPreviewSide] = useState<'front' | 'back' | null>(null);

  useEffect(() => {
    setFrontFile(kyc.frontFileName || '');
  }, [kyc.frontFileName]);

  useEffect(() => {
    setBackFile(kyc.backFileName || '');
  }, [kyc.backFileName]);

  const handleFilePick = async (side: 'front' | 'back', e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!onUploadKycDocument) {
      if (side === 'front') setFrontFile(file.name);
      else setBackFile(file.name);
      return;
    }
    setUploadError(null);
    setUploadingSide(side);
    try {
      const res = await onUploadKycDocument(side, file);
      if (res.error) {
        setUploadError(res.error);
      } else if (res.path) {
        if (side === 'front') setFrontFile(res.path);
        else setBackFile(res.path);
        onToast?.(`ID ${side === 'front' ? 'Front' : 'Back'} uploaded securely`);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload KYC document.');
    } finally {
      setUploadingSide(null);
    }
  };

  const handleRemoveDoc = async (side: 'front' | 'back') => {
    if (!onRemoveKycDocument) return;
    setUploadError(null);
    setRemovingSide(side);
    try {
      const err = await onRemoveKycDocument(side);
      if (err) {
        setUploadError(err);
      } else {
        if (side === 'front') setFrontFile('');
        else setBackFile('');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to remove KYC document.');
    } finally {
      setRemovingSide(null);
    }
  };

  const handlePreviewDoc = async (side: 'front' | 'back', storedValue: string) => {
    setUploadError(null);
    setLoadingPreviewSide(side);
    try {
      const res = await createKycDocumentSignedUrl(storedValue, 120);
      if (res.error || !res.url || !isSafeDocumentUrl(res.url)) {
        setUploadError(res.error || 'Unable to load secure document preview.');
        return;
      }
      setPreviewDoc({
        title: side === 'front' ? 'ID Document (Front)' : 'ID Document (Back)',
        url: res.url,
        isPdf: res.isPdf,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to open document preview.');
    } finally {
      setLoadingPreviewSide(null);
    }
  };

  const canPreviewDoc = (val: string) =>
    isStoredKycObjectPath(val) || /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/i.test(val);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!frontFile || !backFile) {
      setUploadError('Please upload both the front and back of your identity document before submitting.');
      return;
    }
    setUploadError(null);
    onUpdateKyc({
      profile: {
        fullName: fullName.trim() || profile.fullName,
        dateOfBirth: dob,
        country: country.trim() || profile.country,
        addressLine1: addressLine1.trim(),
      },
      kyc: {
        status: 'Pending Review',
        ssn: ssn.trim(),
        frontFileName: frontFile,
        backFileName: backFile,
      },
    });
  };

  const renderDocSlot = (side: 'front' | 'back', label: string, storedValue: string) => {
    const inputRef = side === 'front' ? frontInputRef : backInputRef;
    const isUploading = uploadingSide === side;
    const isRemoving = removingSide === side;
    const isPreviewing = loadingPreviewSide === side;
    const displayLabel = formatKycDocumentLabel(storedValue);
    const hasFile = Boolean(storedValue.trim());
    const previewable = canPreviewDoc(storedValue);

    return (
      <div className="cbm-kyc-doc-card">
        <div className="cbm-kyc-doc-head">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>{label}</div>
            <div className="cbm-avatar-hint" style={{ marginTop: 2 }}>
              {hasFile ? displayLabel : 'JPG, PNG, WebP, or PDF · Max 10 MB'}
            </div>
          </div>
          {hasFile && (
            <span className={`cbm-badge ${previewable ? 'ok' : 'pri'}`}>
              {previewable ? 'Uploaded' : 'On File'}
            </span>
          )}
        </div>
        <div className="cbm-avatar-actions" style={{ marginTop: 10 }}>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            style={{ display: 'none' }}
            aria-label={label}
            onChange={(e) => handleFilePick(side, e)}
          />
          <button
            type="button"
            className="cbm-avatar-btn"
            disabled={isUploading || isRemoving}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? 'Uploading...' : hasFile ? 'Replace File' : 'Upload File'}
          </button>
          {previewable && (
            <button
              type="button"
              className="cbm-avatar-btn"
              disabled={isUploading || isRemoving || isPreviewing}
              onClick={() => handlePreviewDoc(side, storedValue)}
            >
              {isPreviewing ? 'Loading...' : 'View'}
            </button>
          )}
          {hasFile && onRemoveKycDocument && (
            <button
              type="button"
              className="cbm-avatar-btn cbm-avatar-btn-danger"
              disabled={isUploading || isRemoving}
              onClick={() => handleRemoveDoc(side)}
            >
              {isRemoving ? 'Removing...' : 'Remove'}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="scr">
      <div className="cbm-back-row">
        <button type="button" className="cbm-back-btn" onClick={onBack} aria-label="Back">
          <IconArrowLeft size={18} />
        </button>
        <h1>KYC Verification</h1>
      </div>

      <div className="cw">
        <div className="rh">
          <span>Verification Status</span>
          <span
            className={`cbm-badge ${
              kyc.status === 'Approved'
                ? 'ok'
                : kyc.status === 'Pending Review'
                  ? 'warn'
                  : 'pri'
            }`}
          >
            {kyc.status}
          </span>
        </div>
        <p style={{ fontSize: 13, color: 'var(--mute)', margin: 0 }}>
          Identity documents are stored in a private encrypted Supabase vault accessible only to you and compliance reviewers.
        </p>
      </div>

      <form className="fm" onSubmit={handleSubmit}>
        <label>Legal Full Name</label>
        <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <label>Date of Birth</label>
        <input type="date" required value={dob} onChange={(e) => setDob(e.target.value)} />
        <label>Country of Residence</label>
        <input type="text" required value={country} onChange={(e) => setCountry(e.target.value)} />
        <label>Residential Address</label>
        <input
          type="text"
          required
          value={addressLine1}
          onChange={(e) => setAddressLine1(e.target.value)}
        />
        <label>SSN / National Tax ID</label>
        <input
          type="text"
          required
          placeholder="XXX-XX-XXXX or National ID"
          value={ssn}
          onChange={(e) => setSsn(e.target.value)}
        />

        <label>Government Identity Documents</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
          {renderDocSlot('front', 'ID Document (Front)', frontFile)}
          {renderDocSlot('back', 'ID Document (Back)', backFile)}
        </div>

        {uploadError && (
          <div className="est r" style={{ color: 'var(--red)', marginBottom: 10 }}>
            {uploadError}
          </div>
        )}

        <button
          type="submit"
          className="btn"
          disabled={uploadingSide !== null || removingSide !== null}
        >
          <IconShield size={16} /> Submit Verification
        </button>
      </form>

      <AdaptiveSheetModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        ariaLabel={previewDoc?.title || 'KYC Document'}
      >
        {previewDoc && isSafeDocumentUrl(previewDoc.url) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{previewDoc.title}</h3>
              <button
                type="button"
                className="cbm-back-btn"
                style={{ width: 32, height: 32 }}
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
              >
                <IconClose size={15} />
              </button>
            </div>
            {previewDoc.isPdf ? (
              <div
                style={{
                  padding: '22px 16px',
                  borderRadius: 14,
                  background: 'var(--pan)',
                  border: '1px solid var(--ln)',
                  textAlign: 'center',
                }}
              >
                <IconDocument size={28} color="var(--pri)" active style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 600, fontSize: 14 }}>PDF Document Ready</div>
                <div className="cbm-avatar-hint" style={{ marginTop: 4 }}>
                  Secure link expires in 2 minutes.
                </div>
                <a
                  href={previewDoc.url}
                  download={`${previewDoc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`}
                  className="btn"
                  style={{ marginTop: 14, textDecoration: 'none' }}
                >
                  Download PDF
                </a>
              </div>
            ) : (
              <img
                src={previewDoc.url}
                alt={previewDoc.title}
                className="cbm-kyc-doc-preview-img"
              />
            )}
          </div>
        )}
      </AdaptiveSheetModal>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. NOTIFICATIONS SUB-VIEW                                                  */
/* -------------------------------------------------------------------------- */
export function MobileNotificationsSubView({
  notifications,
  onBack,
  onMarkRead,
  onMarkAllRead,
}: {
  notifications: PortalNotification[];
  onBack: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <section className="scr">
      <div className="cbm-back-row">
        <button type="button" className="cbm-back-btn" onClick={onBack} aria-label="Back">
          <IconArrowLeft size={18} />
        </button>
        <h1>Notifications</h1>
      </div>

      <div className="sh" style={{ paddingTop: 10 }}>
        <b style={{ fontSize: 14, color: 'var(--mute)' }}>
          {unread} unread {unread === 1 ? 'alert' : 'alerts'}
        </b>
        {unread > 0 && (
          <button type="button" onClick={onMarkAllRead}>
            <IconCheckDouble size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
            Mark all read
          </button>
        )}
      </div>

      <div className="tl">
        {notifications.length === 0 ? (
          <div style={{ padding: '28px 10px', textAlign: 'center', color: 'var(--mute)' }}>
            <IconBell size={24} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
            <div>You have no notifications yet.</div>
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className="tx" style={{ alignItems: 'flex-start' }}>
              <div
                className="lg"
                style={{
                  color: n.read ? 'var(--mute)' : 'var(--pri)',
                }}
              >
                {n.read ? <IconCheckDouble size={18} /> : <IconBell size={18} active />}
              </div>
              <div className="tx-mid">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <b style={{ whiteSpace: 'normal' }}>{n.title}</b>
                  {!n.read && <span className="cbm-badge pri">New</span>}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--sub)', marginTop: 3, wordBreak: 'break-word' }}>
                  {n.message}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
                  <small>{n.date}</small>
                  {!n.read && (
                    <button
                      type="button"
                      className="cbm-copy-btn"
                      onClick={() => onMarkRead(n.id)}
                    >
                      <IconCheck size={12} /> Mark Read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. HELP CENTER & SUPPORT SUB-VIEW                                          */
/* -------------------------------------------------------------------------- */
const HELP_FAQS = [
  {
    q: 'Why is my deposit or withdrawal showing as Pending?',
    a: 'All external deposits, withdrawals, wire transfers, and new card applications go through standard settlement and compliance review before posting to your available balance.',
  },
  {
    q: 'How do I find my account number, IBAN, and SWIFT code?',
    a: 'Open Transfer → Deposit or Profile → My Accounts to view and copy your live Valtier account number, ABA routing number, IBAN, and SWIFT/BIC.',
  },
  {
    q: 'How do I set or change my 4-digit Wire Transfer PIN?',
    a: 'Go to Profile → Profile & Security to set or update your 4-digit Transfer PIN used to authorize outgoing wire transfers.',
  },
  {
    q: 'What should I do if my account is frozen or I suspect fraud?',
    a: 'Submit an Urgent support case below or call our 24/7 Private Client Security Desk immediately. You can also freeze your virtual card directly from the Cards tab.',
  },
];

export function MobileHelpCenterSubView({
  profile,
  tickets,
  onBack,
  onNavigate,
  onSubmitTicket,
}: {
  profile: MemberProfile;
  tickets: SupportTicket[];
  onBack: () => void;
  onNavigate: (page: PageId) => void;
  onSubmitTicket: (payload: {
    name: string;
    email: string;
    phone: string;
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => string;
}) {
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [category, setCategory] = useState('Account & Transfers');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_FAQS;
    return HELP_FAQS.filter(
      (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const id = onSubmitTicket({
      name: profile.fullName,
      email: profile.email,
      phone: profile.phone || '',
      category,
      priority,
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubmittedId(id);
    setSubject('');
    setMessage('');
  };

  return (
    <section className="scr">
      <div className="cbm-back-row">
        <button type="button" className="cbm-back-btn" onClick={onBack} aria-label="Back">
          <IconArrowLeft size={18} />
        </button>
        <h1>Help Centre</h1>
      </div>

      {/* Quick Contact & Urgent Actions */}
      <div className="cw">
        <div className="rh">
          <span>24/7 Client Concierge</span>
          <IconHeadset size={18} color="var(--pri)" active />
        </div>
        <div className="info" style={{ marginBottom: 12 }}>
          <div>
            <span>24/7 Hotline</span>
            <b className="cbm-tnum">+1 (800) 555-0194</b>
          </div>
          <div>
            <span>Concierge Email</span>
            <b>support@valtierfinsgroup.com</b>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className="btn-sec" onClick={() => onNavigate('cards')}>
            <IconLock size={14} /> Freeze Card
          </button>
          <button
            type="button"
            className="btn-sec"
            onClick={() => onNavigate('pending-transactions')}
          >
            <IconDocument size={14} /> Pending Items
          </button>
        </div>
      </div>

      {/* Searchable FAQs */}
      <div className="fm">
        <label>Search Help Topics</label>
        <div style={{ position: 'relative' }}>
          <IconSearch
            size={15}
            style={{ position: 'absolute', left: 12, top: 14, color: 'var(--mute)' }}
          />
          <input
            type="text"
            placeholder="Search transfers, cards, PIN, deposits..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 36, marginBottom: 8 }}
          />
        </div>

        <div>
          {filteredFaqs.map((item, idx) => (
            <div key={item.q} style={{ borderBottom: '1px solid var(--ln)', padding: '10px 0' }}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                style={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  textAlign: 'left',
                  fontWeight: 600,
                  fontSize: 13.5,
                }}
              >
                <span>{item.q}</span>
                <IconChevronDown
                  size={16}
                  style={{
                    flex: 'none',
                    transform: openFaq === idx ? 'rotate(180deg)' : 'none',
                    transition: '0.2s',
                  }}
                />
              </button>
              {openFaq === idx && (
                <p style={{ fontSize: 12.5, color: 'var(--sub)', marginTop: 8 }}>{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Submit Support Case */}
      <form className="fm" onSubmit={handleSubmit}>
        <div className="rh">
          <span>Open a Support Case</span>
          <IconMail size={16} color="var(--pri)" active />
        </div>
        {submittedId && (
          <div
            style={{
              marginBottom: 12,
              padding: 10,
              borderRadius: 12,
              background: 'rgba(47,191,113,.14)',
              color: 'var(--green)',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            Case {submittedId} created and routed to our team.
          </div>
        )}
        <label>Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>Account &amp; Transfers</option>
          <option>Deposits &amp; Crypto</option>
          <option>Virtual Cards</option>
          <option>Account Security / Fraud</option>
          <option>KYC &amp; Limits</option>
        </select>
        <label>Priority</label>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as 'Normal' | 'Urgent')}
        >
          <option value="Normal">Normal</option>
          <option value="Urgent">Urgent</option>
        </select>
        <label>Subject</label>
        <input
          type="text"
          required
          placeholder="Briefly describe your request"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
        <label>Message</label>
        <textarea
          rows={3}
          required
          placeholder="Include any transaction ID or details..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button type="submit" className="btn">
          Submit Support Case
        </button>
      </form>

      {tickets.length > 0 && (
        <div className="tl" style={{ marginTop: 16 }}>
          <div className="dh">My Support Cases ({tickets.length})</div>
          {tickets.map((t) => (
            <div key={t.id} className="tx">
              <div className="tx-mid">
                <b>{t.subject}</b>
                <small>
                  {t.id} · {t.category} · {t.createdAt}
                </small>
              </div>
              <span className={`cbm-badge ${t.status === 'Resolved' ? 'ok' : 'warn'}`}>
                {t.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. PROFILE DETAILS, SECURITY (PIN + PASSWORD) & PREFERENCES SUB-VIEW       */
/* -------------------------------------------------------------------------- */
export function MobileProfileSecuritySubView({
  profile,
  language,
  isDark,
  mode,
  onBack,
  onUpdateProfile,
  onUploadAvatar,
  onRemoveAvatar,
  onUpdatePassword,
  onLanguageChange,
  onToggleTheme,
  onNavigate,
  onToast,
}: {
  profile: MemberProfile;
  language: string;
  isDark: boolean;
  mode: 'details' | 'preferences';
  onBack: () => void;
  onUpdateProfile: (updates: Partial<MemberProfile>) => void;
  onUploadAvatar?: (file: File) => Promise<{ url: string | null; error: string | null }>;
  onRemoveAvatar?: () => Promise<string | null>;
  onUpdatePassword?: (newPassword: string) => Promise<string | null>;
  onLanguageChange: (lang: string) => void;
  onToggleTheme: () => void;
  onNavigate: (page: PageId) => void;
  onToast: (msg: string) => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone || '');
  const [addressLine1, setAddressLine1] = useState(profile.addressLine1 || '');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarRemoving, setAvatarRemoving] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);

  useEffect(() => {
    setAvatarImgFailed(false);
  }, [profile.avatarUrl]);

  const hasValidAvatar = !avatarImgFailed && isSafeAvatarUrl(profile.avatarUrl);

  const handleAvatarFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadAvatar) return;
    setAvatarError(null);
    setAvatarUploading(true);
    try {
      const result = await onUploadAvatar(file);
      if (result.error) {
        setAvatarError(result.error);
      } else {
        setAvatarImgFailed(false);
        onToast('Profile photo updated');
      }
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to upload profile photo.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (!onRemoveAvatar) return;
    setAvatarError(null);
    setAvatarRemoving(true);
    try {
      const err = await onRemoveAvatar();
      if (err) {
        setAvatarError(err);
      } else {
        onToast('Profile photo removed');
      }
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to remove profile photo.');
    } finally {
      setAvatarRemoving(false);
    }
  };

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const handleProfileSave = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName: fullName.trim() || profile.fullName,
      phone: phone.trim(),
      addressLine1: addressLine1.trim(),
    });
    onToast('Profile details saved');
  };

  const handlePinSave = (e: FormEvent) => {
    e.preventDefault();
    const expectedCurrent = profile.transferPin || '1234';
    if (currentPin.trim() !== expectedCurrent) {
      setPinError('Current 4-digit PIN is incorrect.');
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinError('New Transfer PIN must be exactly 4 digits.');
      return;
    }
    if (newPin === expectedCurrent) {
      setPinError('New PIN must be different from your current PIN.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('PIN confirmation does not match.');
      return;
    }
    setPinError(null);
    onUpdateProfile({ transferPin: newPin });
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    onToast('Transaction Authorization PIN updated');
  };

  const handlePasswordSave = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setPwError(null);
    if (!onUpdatePassword) {
      onToast('Password updated');
      setNewPassword('');
      setConfirmPassword('');
      return;
    }
    setPwSaving(true);
    const err = await onUpdatePassword(newPassword);
    setPwSaving(false);
    if (err) {
      setPwError(err);
    } else {
      setNewPassword('');
      setConfirmPassword('');
      onToast('Account password updated');
    }
  };

  return (
    <section className="scr">
      <div className="cbm-back-row">
        <button type="button" className="cbm-back-btn" onClick={onBack} aria-label="Back">
          <IconArrowLeft size={18} />
        </button>
        <h1>{mode === 'details' ? 'Profile & Security' : 'Settings & Preferences'}</h1>
      </div>

      {mode === 'details' ? (
        <>
          <div className="fm">
            <div className="rh">
              <span>Profile Photo</span>
              <IconProfile size={17} color="var(--pri)" active />
            </div>
            <div className="cbm-avatar-row">
              <div className="cbm-avatar-preview">
                {hasValidAvatar ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="cbm-avatar-img"
                    onError={() => setAvatarImgFailed(true)}
                  />
                ) : (
                  <IconProfile size={30} active />
                )}
              </div>
              <div className="cbm-avatar-meta">
                <div className="cbm-avatar-actions">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarFileChange}
                    style={{ display: 'none' }}
                    aria-label="Choose profile photo"
                  />
                  <button
                    type="button"
                    className="cbm-avatar-btn"
                    disabled={avatarUploading || avatarRemoving || !onUploadAvatar}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {avatarUploading
                      ? 'Uploading...'
                      : hasValidAvatar
                        ? 'Change Photo'
                        : 'Upload Photo'}
                  </button>
                  {hasValidAvatar && onRemoveAvatar && (
                    <button
                      type="button"
                      className="cbm-avatar-btn cbm-avatar-btn-danger"
                      disabled={avatarUploading || avatarRemoving}
                      onClick={handleAvatarRemove}
                    >
                      {avatarRemoving ? 'Removing...' : 'Remove'}
                    </button>
                  )}
                </div>
                <div className="cbm-avatar-hint">
                  JPG, PNG, or WebP · Max 5 MB · Automatically optimized
                </div>
              </div>
            </div>
            {avatarError && (
              <div className="est r" style={{ color: 'var(--red)', marginTop: 10 }}>
                {avatarError}
              </div>
            )}
          </div>

          <form className="fm" onSubmit={handleProfileSave}>
            <div className="rh">
              <span>Personal Information</span>
              <IconProfile size={17} color="var(--pri)" active />
            </div>
            <label>Client Number</label>
            <input className="cbm-mono" type="text" value={profile.clientNumber || 'C-482910'} disabled />
            <label>Email Address</label>
            <input type="email" value={profile.email} disabled />
            <label>Full Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <label>Phone Number</label>
            <input
              type="tel"
              placeholder="+1 (555) 010-2030"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <label>Residential Address</label>
            <input
              type="text"
              placeholder="Street, City, Country"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
            />
            <button type="submit" className="btn">
              Save Profile
            </button>
          </form>

          <form className="fm" onSubmit={handlePinSave}>
            <div className="rh">
              <span>Transaction Authorization PIN</span>
              <IconKey size={17} color="var(--pri)" active />
            </div>
            <div className="est">
              Used to authorize Send, Withdraw, Wire, Bill Pay &amp; Card Reveal:{' '}
              <b>
                {profile.transferPin && profile.transferPin !== '1234'
                  ? 'Custom 4-Digit PIN Active'
                  : 'Default PIN (1234) — update recommended'}
              </b>
            </div>
            <label>Current 4-Digit PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              placeholder="••••"
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
            <label>New 4-Digit PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              placeholder="••••"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
            <label>Confirm 4-Digit PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              placeholder="••••"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
            {pinError && (
              <div className="est r" style={{ color: 'var(--red)' }}>
                {pinError}
              </div>
            )}
            <button type="submit" className="btn">
              Update Authorization PIN
            </button>
          </form>

          <form className="fm" onSubmit={handlePasswordSave}>
            <div className="rh">
              <span>Change Login Password</span>
              <IconLock size={17} color="var(--pri)" active />
            </div>
            <label>New Password</label>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <label>Confirm New Password</label>
            <input
              type="password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {pwError && (
              <div className="est r" style={{ color: 'var(--red)' }}>
                {pwError}
              </div>
            )}
            <button type="submit" className="btn" disabled={pwSaving}>
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </>
      ) : (
        <div className="fm">
          <div className="rh">
            <span>Display &amp; Regional</span>
            <IconGlobe size={17} color="var(--pri)" active />
          </div>
          <label>Preferred Language</label>
          <select value={language} onChange={(e) => onLanguageChange(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.flag} {l.label}
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn-sec" onClick={onToggleTheme}>
              Switch to {isDark ? 'Light' : 'Dark'} Theme
            </button>
            <button type="button" className="btn-sec" onClick={() => onNavigate('home')}>
              <IconHome size={15} /> Return to Website Home (Session Stays Active)
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
