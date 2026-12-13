import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BankAccount, BankTransaction, MemberProfile, formatCurrency } from '../types/banking';
import { AdaptiveSheetModal } from './SwissPortalCraft';
import {
  IconCheck,
  IconClose,
  IconDownload,
  IconLock,
  IconShield,
  IconSignOut,
  ValtierMonogram,
} from './ValtierIcons';

export interface SavedBeneficiary {
  id: string;
  name: string;
  bankName: string;
  accountNumber: string;
  sortCode?: string;
  email?: string;
  bankAddress?: string;
  kind: 'transfer' | 'wire';
}

export interface PinAuthSummaryRow {
  label: string;
  value: string;
  mono?: boolean;
}

export interface PinAuthRequest {
  title: string;
  subtitle: string;
  amount?: number;
  rows: PinAuthSummaryRow[];
  confirmLabel: string;
  processingTitle?: string;
  processingSteps?: string[];
  onAuthorized: () => void;
}

export interface ConfirmedTransferReceipt {
  title: string;
  statusLabel: string;
  amount: number;
  reference: string;
  timestamp: string;
  fromAccount: string;
  recipient: string;
  category: string;
  note?: string;
}

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

/* -------------------------------------------------------------------------- */
/* SAVED BENEFICIARIES (PER-MEMBER ADDRESS BOOK)                              */
/* -------------------------------------------------------------------------- */
function beneficiaryKey(memberKey: string): string {
  const safe = memberKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'member';
  return `valtier_beneficiaries_${safe}`;
}

export function loadSavedBeneficiaries(memberKey: string): SavedBeneficiary[] {
  try {
    const raw = localStorage.getItem(beneficiaryKey(memberKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (b): b is SavedBeneficiary =>
          Boolean(b) &&
          typeof b.id === 'string' &&
          typeof b.name === 'string' &&
          typeof b.accountNumber === 'string'
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function saveSavedBeneficiaries(memberKey: string, list: SavedBeneficiary[]): void {
  try {
    localStorage.setItem(beneficiaryKey(memberKey), JSON.stringify(list.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

/* -------------------------------------------------------------------------- */
/* SAFE CSV & STATEMENT EXPORT (WITH FORMULA-INJECTION NEUTRALIZATION)        */
/* -------------------------------------------------------------------------- */
function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = String(value ?? '');
  // Neutralize spreadsheet formula injection characters in text fields
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportTransactionsCsv(
  transactions: BankTransaction[],
  profile: MemberProfile
): void {
  const headers = [
    'Date',
    'Transaction ID',
    'Reference',
    'Type',
    'Category',
    'Description',
    'From Account',
    'To Account',
    'Status',
    'Amount (USD)',
  ];
  const rows = transactions.map((tx) => [
    escapeCsvCell(tx.date),
    escapeCsvCell(tx.id),
    escapeCsvCell(tx.reference || tx.id),
    escapeCsvCell(tx.type),
    escapeCsvCell(tx.category),
    escapeCsvCell(tx.description),
    escapeCsvCell(tx.fromAccount || ''),
    escapeCsvCell(tx.toAccount || ''),
    escapeCsvCell(tx.status),
    tx.amount.toFixed(2),
  ]);

  const csv = ['\uFEFF' + headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (profile.clientNumber || 'valtier').replace(/[^a-zA-Z0-9_-]/g, '');
  a.href = url;
  a.download = `valtier-transactions-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportAccountStatement(
  transactions: BankTransaction[],
  profile: MemberProfile,
  accounts: BankAccount[]
): void {
  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const totalIn = transactions
    .filter((t) => t.amount > 0 && t.status !== 'declined')
    .reduce((s, t) => s + t.amount, 0);
  const totalOut = transactions
    .filter((t) => t.amount < 0 && t.status !== 'declined')
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const lines = [
    'VALTIER FINANCIAL GROUP — OFFICIAL ACCOUNT STATEMENT',
    '====================================================================',
    `Account Holder   : ${profile.fullName}`,
    `Client Number    : ${profile.clientNumber || 'Private Client'}`,
    `Email            : ${profile.email}`,
    `Statement Date   : ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`,
    '',
    'ACCOUNT SUMMARY',
    '--------------------------------------------------------------------',
    ...accounts.map(
      (a) =>
        `${a.name.padEnd(20)} ${a.maskedNumber.padEnd(14)} ${a.status.padEnd(10)} ${formatCurrency(a.balance)}`
    ),
    `Combined Balance : ${formatCurrency(totalBalance)}`,
    `Total Inflows    : ${formatCurrency(totalIn)}`,
    `Total Outflows   : ${formatCurrency(totalOut)}`,
    '',
    'TRANSACTION LEDGER',
    '--------------------------------------------------------------------',
    ...(transactions.length === 0
      ? ['No transactions recorded in this statement period.']
      : transactions.map(
          (tx) =>
            `${tx.dateShort.padEnd(14)} | ${tx.status.toUpperCase().padEnd(8)} | ${(tx.amount >= 0 ? '+' : '-') + formatCurrency(Math.abs(tx.amount)).padStart(12)} | ${tx.description} (${tx.reference || tx.id})`
        )),
    '====================================================================',
    'Valtier Financial Group · 350 Fifth Avenue, Suite 4200, New York, NY',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (profile.clientNumber || 'valtier').replace(/[^a-zA-Z0-9_-]/g, '');
  a.href = url;
  a.download = `valtier-statement-${slug}-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* 1. SWISS PIN AUTHORIZATION SHEET / MODAL                                   */
/* -------------------------------------------------------------------------- */
export function SwissPinAuthModal({
  request,
  expectedPin,
  isDefaultPin,
  failedAttempts,
  lockedUntil,
  onRecordFailure,
  onClearFailures,
  onClose,
  onOpenSecurity,
}: {
  request: PinAuthRequest | null;
  expectedPin: string;
  isDefaultPin: boolean;
  failedAttempts: number;
  lockedUntil: number | null;
  onRecordFailure: () => void;
  onClearFailures: () => void;
  onClose: () => void;
  onOpenSecurity: () => void;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    setIsProcessing(false);
    setActiveStepIndex(0);
    setProgressPct(0);
    if (request) {
      setPin('');
      setError(null);
      setNowTs(Date.now());
      const t = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => {
        window.clearTimeout(t);
        clearTimers();
      };
    }
    return () => clearTimers();
  }, [request]);

  const remainingLockSec =
    lockedUntil && lockedUntil > nowTs ? Math.ceil((lockedUntil - nowTs) / 1000) : 0;

  useEffect(() => {
    if (!lockedUntil || lockedUntil <= Date.now()) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const processingSteps =
    request?.processingSteps && request.processingSteps.length > 0
      ? request.processingSteps
      : [
          'Verifying authorization PIN',
          'Validating account liquidity & limits',
          'Executing instruction on Valtier ledger',
        ];

  const verifyPin = (candidate: string) => {
    if (!request || isProcessing) return;
    if (remainingLockSec > 0) {
      setError(`PIN entry temporarily locked. Try again in ${remainingLockSec}s.`);
      return;
    }
    if (!/^\d{4}$/.test(candidate)) {
      setError('Enter your 4-digit Authorization PIN.');
      return;
    }
    if (candidate !== expectedPin) {
      const nextFails = failedAttempts + 1;
      onRecordFailure();
      setPin('');
      if (nextFails >= MAX_PIN_ATTEMPTS) {
        setError('Too many incorrect PIN attempts. Locked for 60 seconds.');
      } else {
        const left = MAX_PIN_ATTEMPTS - nextFails;
        setError(`Incorrect PIN. ${left} ${left === 1 ? 'attempt' : 'attempts'} remaining.`);
      }
      inputRef.current?.focus();
      return;
    }
    onClearFailures();
    setError(null);
    setPin('');

    const run = request.onAuthorized;
    const totalSteps = processingSteps.length;
    const stepDurationMs = totalSteps <= 2 ? 480 : 620;

    setIsProcessing(true);
    setActiveStepIndex(0);
    setProgressPct(Math.round(100 / (totalSteps + 1)));

    clearTimers();
    for (let i = 1; i < totalSteps; i += 1) {
      const id = window.setTimeout(() => {
        setActiveStepIndex(i);
        setProgressPct(Math.round(((i + 1) / (totalSteps + 0.35)) * 100));
      }, i * stepDurationMs);
      timersRef.current.push(id);
    }

    const doneMarkId = window.setTimeout(() => {
      setActiveStepIndex(totalSteps);
      setProgressPct(100);
    }, totalSteps * stepDurationMs);
    timersRef.current.push(doneMarkId);

    const finalizeId = window.setTimeout(() => {
      setIsProcessing(false);
      onClose();
      run();
    }, totalSteps * stepDurationMs + 280);
    timersRef.current.push(finalizeId);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    verifyPin(pin);
  };

  const handleDigitClick = (digit: string) => {
    if (remainingLockSec > 0 || isProcessing) return;
    setError(null);
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      return `${prev}${digit}`;
    });
  };

  return (
    <AdaptiveSheetModal
      open={Boolean(request)}
      onClose={() => {
        if (!isProcessing) onClose();
      }}
      ariaLabel={
        isProcessing
          ? request?.processingTitle || 'Processing Transaction'
          : request?.title || 'PIN Authorization'
      }
    >
      {request && isProcessing && (
        <div className="cbm-proc-view" role="status" aria-live="polite">
          <div className={`cbm-proc-orbital${activeStepIndex >= processingSteps.length ? ' is-done' : ''}`}>
            <span className="cbm-proc-ring" aria-hidden="true" />
            <span className="cbm-proc-core">
              {activeStepIndex >= processingSteps.length ? (
                <IconCheck size={22} />
              ) : (
                <ValtierMonogram size={20} variant="solid" />
              )}
            </span>
          </div>

          <div className="cbm-proc-kicker">Valtier Settlement Engine</div>
          <h3 className="cbm-proc-title">
            {activeStepIndex >= processingSteps.length
              ? 'Instruction Authorized'
              : request.processingTitle || 'Processing Instruction'}
          </h3>

          {request.amount !== undefined && (
            <div className="cbm-proc-amt cbm-tnum">{formatCurrency(request.amount)}</div>
          )}

          <div className="cbm-proc-bar" aria-hidden="true">
            <motion.div
              className="cbm-proc-bar-fill"
              initial={{ width: '8%' }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
            />
          </div>

          <div className="cbm-proc-steps">
            {processingSteps.map((label, idx) => {
              const done = idx < activeStepIndex;
              const active = idx === activeStepIndex;
              return (
                <div
                  key={label}
                  className={`cbm-proc-step${done ? ' is-done' : ''}${active ? ' is-active' : ''}`}
                >
                  <span className="cbm-proc-dot" aria-hidden="true">
                    {done ? <IconCheck size={11} /> : active ? <i /> : null}
                  </span>
                  <span className="cbm-proc-step-label">{label}</span>
                  <span className="cbm-proc-step-state">
                    {done ? 'Verified' : active ? 'Processing' : 'Queued'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="cbm-proc-foot">
            <IconLock size={12} />
            <span>Encrypted instruction · Do not close this window</span>
          </div>
        </div>
      )}

      {request && !isProcessing && (
        <form onSubmit={handleSubmit} className="cbm-pin-sheet">
          <div className="cbm-modal-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span className="cbm-pin-crest">
                <IconLock size={17} active />
              </span>
              <div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>{request.title}</h3>
                <div style={{ fontSize: 12, color: 'var(--mute)' }}>{request.subtitle}</div>
              </div>
            </div>
            <button
              type="button"
              className="cbm-back-btn"
              style={{ width: 32, height: 32 }}
              onClick={onClose}
              aria-label="Cancel authorization"
            >
              <IconClose size={15} />
            </button>
          </div>

          {/* Crisp Swiss Transaction Review Summary */}
          {(request.amount !== undefined || request.rows.length > 0) && (
            <div className="cbm-pin-summary">
              {request.amount !== undefined && (
                <div className="cbm-pin-amount-row">
                  <span>Authorization Amount</span>
                  <strong className="cbm-tnum">{formatCurrency(request.amount)}</strong>
                </div>
              )}
              {request.rows.map((row) => (
                <div key={row.label} className="cbm-pin-meta-row">
                  <span>{row.label}</span>
                  <b className={row.mono ? 'cbm-mono' : ''}>{row.value}</b>
                </div>
              ))}
            </div>
          )}

          {/* 4-Box Segmented PIN Entry */}
          <div className="cbm-pin-entry-block">
            <label htmlFor="cbm-auth-pin-input" className="cbm-pin-label">
              Enter 4-Digit Transfer PIN
            </label>
            <div
              className="cbm-pin-boxes"
              onClick={() => inputRef.current?.focus()}
            >
              <input
                ref={inputRef}
                id="cbm-auth-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={4}
                value={pin}
                disabled={remainingLockSec > 0}
                onChange={(e) => {
                  const next = e.target.value.replace(/\D/g, '').slice(0, 4);
                  setPin(next);
                  setError(null);
                }}
                className="cbm-pin-hidden-input"
                aria-label="4-digit Transfer PIN"
              />
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                const active = idx === pin.length && remainingLockSec === 0;
                return (
                  <span
                    key={idx}
                    className={`cbm-pin-box${filled ? ' is-filled' : ''}${active ? ' is-active' : ''}`}
                    aria-hidden="true"
                  >
                    {filled ? '•' : ''}
                  </span>
                );
              })}
            </div>

            {/* Tactile Swiss Keypad */}
            <div className="cbm-pin-keypad" aria-label="Numeric keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={remainingLockSec > 0}
                  onClick={() => handleDigitClick(d)}
                  className="cbm-pin-key cbm-tnum"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                disabled={remainingLockSec > 0 || pin.length === 0}
                onClick={() => setPin('')}
                className="cbm-pin-key is-util"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={remainingLockSec > 0}
                onClick={() => handleDigitClick('0')}
                className="cbm-pin-key cbm-tnum"
              >
                0
              </button>
              <button
                type="button"
                disabled={remainingLockSec > 0 || pin.length === 0}
                onClick={() => setPin((p) => p.slice(0, -1))}
                className="cbm-pin-key is-util"
              >
                ⌫
              </button>
            </div>
          </div>

          {remainingLockSec > 0 ? (
            <div className="est r" style={{ color: 'var(--red)', marginBottom: 10 }}>
              PIN locked for {remainingLockSec}s after multiple failed attempts.
            </div>
          ) : (
            error && (
              <div className="est r" style={{ color: 'var(--red)', marginBottom: 10 }}>
                {error}
              </div>
            )
          )}

          {isDefaultPin && (
            <div className="cbm-pin-default-hint">
              <span>Using default PIN. Update it in Security for stronger protection.</span>
              <button
                type="button"
                className="cbm-exp-clear-btn"
                onClick={() => {
                  onClose();
                  onOpenSecurity();
                }}
              >
                Change PIN
              </button>
            </div>
          )}

          <div className="cbm-pin-actions">
            <button type="button" className="btn-sec" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn"
              disabled={pin.length !== 4 || remainingLockSec > 0}
            >
              <IconShield size={15} /> {request.confirmLabel}
            </button>
          </div>
        </form>
      )}
    </AdaptiveSheetModal>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. SWISS TRANSACTION CONFIRMATION RECEIPT SHEET                            */
/* -------------------------------------------------------------------------- */
export function SwissConfirmationSheet({
  receipt,
  onClose,
  onViewHistory,
  onDownloadReceipt,
}: {
  receipt: ConfirmedTransferReceipt | null;
  onClose: () => void;
  onViewHistory: () => void;
  onDownloadReceipt: (r: ConfirmedTransferReceipt) => void;
}) {
  return (
    <AdaptiveSheetModal
      open={Boolean(receipt)}
      onClose={onClose}
      ariaLabel="Transaction Confirmation Receipt"
    >
      {receipt && (
        <div className="cbm-confirm-sheet">
          <div className="cbm-confirm-hero">
            <span className="cbm-confirm-icon">
              <IconCheck size={24} />
            </span>
            <div className="cbm-confirm-kicker">{receipt.statusLabel}</div>
            <div className="cbm-confirm-amt cbm-tnum">{formatCurrency(receipt.amount)}</div>
            <div className="cbm-confirm-sub">{receipt.title}</div>
          </div>

          <div className="cbm-pin-summary" style={{ marginTop: 14 }}>
            <div className="cbm-pin-meta-row">
              <span>Reference</span>
              <b className="cbm-mono">{receipt.reference}</b>
            </div>
            <div className="cbm-pin-meta-row">
              <span>From Account</span>
              <b>{receipt.fromAccount}</b>
            </div>
            <div className="cbm-pin-meta-row">
              <span>Recipient / Biller</span>
              <b>{receipt.recipient}</b>
            </div>
            <div className="cbm-pin-meta-row">
              <span>Category</span>
              <b>{receipt.category}</b>
            </div>
            {receipt.note && (
              <div className="cbm-pin-meta-row">
                <span>Memo</span>
                <b>{receipt.note}</b>
              </div>
            )}
            <div className="cbm-pin-meta-row">
              <span>Date &amp; Time</span>
              <b className="cbm-tnum">{receipt.timestamp}</b>
            </div>
          </div>

          <div className="cbm-pin-actions" style={{ marginTop: 16 }}>
            <button
              type="button"
              className="btn-sec"
              onClick={() => onDownloadReceipt(receipt)}
            >
              <IconDownload size={15} /> Receipt
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                onClose();
                onViewHistory();
              }}
            >
              View Activity
            </button>
          </div>
        </div>
      )}
    </AdaptiveSheetModal>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. SWISS SESSION INACTIVITY LOCK OVERLAY                                   */
/* -------------------------------------------------------------------------- */
export function SwissSessionLockOverlay({
  locked,
  fullName,
  clientNumber,
  expectedPin,
  failedAttempts,
  lockedUntil,
  onRecordFailure,
  onClearFailures,
  onUnlock,
  onSignOut,
}: {
  locked: boolean;
  fullName: string;
  clientNumber: string;
  expectedPin: string;
  failedAttempts: number;
  lockedUntil: number | null;
  onRecordFailure: () => void;
  onClearFailures: () => void;
  onUnlock: () => void;
  onSignOut: () => void;
}) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    if (locked) {
      setPin('');
      setError(null);
      setNowTs(Date.now());
    }
  }, [locked]);

  const remainingLockSec =
    lockedUntil && lockedUntil > nowTs ? Math.ceil((lockedUntil - nowTs) / 1000) : 0;

  useEffect(() => {
    if (!lockedUntil || lockedUntil <= Date.now()) return;
    const id = window.setInterval(() => setNowTs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const attemptUnlock = (candidate: string) => {
    if (remainingLockSec > 0) return;
    if (candidate !== expectedPin) {
      const nextFails = failedAttempts + 1;
      onRecordFailure();
      setPin('');
      if (nextFails >= MAX_PIN_ATTEMPTS) {
        setError('Too many failed attempts. Locked for 60 seconds.');
      } else {
        setError(`Incorrect PIN · ${MAX_PIN_ATTEMPTS - nextFails} attempts left`);
      }
      return;
    }
    onClearFailures();
    setPin('');
    setError(null);
    onUnlock();
  };

  const pushDigit = (d: string) => {
    if (remainingLockSec > 0) return;
    setError(null);
    const next = `${pin}${d}`.slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      window.setTimeout(() => attemptUnlock(next), 90);
    }
  };

  return (
    <AnimatePresence>
      {locked && (
        <motion.div
          className="cbm-lock-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label="Session locked"
        >
          <motion.div
            className="cbm-lock-card"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
          >
            <div className="cbm-lock-crest">
              <ValtierMonogram size={22} variant="solid" />
            </div>
            <h2 style={{ margin: '12px 0 2px', fontSize: 19, fontWeight: 700 }}>
              Session Locked
            </h2>
            <div style={{ fontSize: 13, color: 'var(--mute)' }}>
              {fullName} · <span className="cbm-mono">{clientNumber || 'Private Client'}</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--sub)', marginTop: 10 }}>
              Enter your 4-digit PIN to resume
            </div>

            <div className="cbm-pin-boxes" style={{ marginTop: 14 }}>
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`cbm-pin-box${idx < pin.length ? ' is-filled' : ''}${idx === pin.length && remainingLockSec === 0 ? ' is-active' : ''}`}
                >
                  {idx < pin.length ? '•' : ''}
                </span>
              ))}
            </div>

            {remainingLockSec > 0 ? (
              <div style={{ color: 'var(--red)', fontSize: 12.5, marginTop: 10 }}>
                Locked for {remainingLockSec}s due to failed attempts
              </div>
            ) : (
              error && (
                <div style={{ color: 'var(--red)', fontSize: 12.5, marginTop: 10 }}>
                  {error}
                </div>
              )
            )}

            <div className="cbm-pin-keypad" style={{ marginTop: 14 }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={remainingLockSec > 0}
                  onClick={() => pushDigit(d)}
                  className="cbm-pin-key cbm-tnum"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                disabled={remainingLockSec > 0 || pin.length === 0}
                onClick={() => setPin('')}
                className="cbm-pin-key is-util"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={remainingLockSec > 0}
                onClick={() => pushDigit('0')}
                className="cbm-pin-key cbm-tnum"
              >
                0
              </button>
              <button
                type="button"
                disabled={remainingLockSec > 0 || pin.length === 0}
                onClick={() => setPin((p) => p.slice(0, -1))}
                className="cbm-pin-key is-util"
              >
                ⌫
              </button>
            </div>

            <button
              type="button"
              className="cbm-lock-signout"
              onClick={onSignOut}
            >
              <IconSignOut size={15} /> Sign Out Instead
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { MAX_PIN_ATTEMPTS, LOCKOUT_MS };
