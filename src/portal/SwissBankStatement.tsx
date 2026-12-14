import { useMemo, useState } from 'react';
import {
  BankAccount,
  BankTransaction,
  KycInfo,
  MemberProfile,
  VALTIER_BANK_ADDRESS,
  VALTIER_BANK_NAME,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  deriveDeterministicAccountNumber,
  formatAccountNumber,
  formatCurrency,
  formatIbanFromAccount,
} from '../types/banking';
import { AdaptiveSheetModal } from './SwissPortalCraft';
import {
  IconClose,
  IconDocument,
  IconDownload,
  IconShield,
  ValtierMonogram,
} from './ValtierIcons';

export type StatementPeriod = '30d' | '90d' | 'ytd' | 'all';

export interface StatementLedgerRow {
  tx: BankTransaction;
  postingDate: string;
  valueDate: string;
  accountLabel: string;
  debit: number | null;
  credit: number | null;
  runningBalance: number;
}

export interface ComputedStatementData {
  statementNumber: string;
  issueDate: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  scopeLabel: string;
  selectedAccounts: BankAccount[];
  primaryDisplayAccount: {
    name: string;
    accountNumber: string;
    iban: string;
    routing: string;
    swift: string;
    status: string;
  };
  openingBalance: number;
  totalCredits: number;
  totalDebits: number;
  pendingOutflows: number;
  closingBalance: number;
  rows: StatementLedgerRow[];
}

function parseTxDate(tx: BankTransaction): Date {
  const candidates = [tx.date, tx.dateShort].filter(Boolean);
  for (const raw of candidates) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function formatShortIso(d: Date): string {
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

function formatCsvDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function escapeHtml(raw: string | number | undefined | null): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = String(value ?? '');
  // Neutralize spreadsheet formula injection characters in text fields
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

function formatSignedCsvNumber(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '';
  return n.toFixed(2);
}

export function buildStatementData({
  transactions,
  accounts,
  profile,
  accountId = 'all',
  period = 'all',
}: {
  transactions: BankTransaction[];
  accounts: BankAccount[];
  profile: MemberProfile;
  accountId?: string;
  period?: StatementPeriod;
}): ComputedStatementData {
  const now = new Date();
  const selectedAccounts =
    accountId === 'all'
      ? accounts
      : accounts.filter((a) => a.id === accountId);

  const effectiveAccounts = selectedAccounts.length > 0 ? selectedAccounts : accounts;
  const targetAcc = effectiveAccounts[0];

  const fallbackRaw = deriveDeterministicAccountNumber(
    profile.clientNumber || profile.email || 'valtier'
  );
  const rawAcct =
    !targetAcc?.accountNumber ||
    targetAcc.accountNumber.startsWith('0000') ||
    targetAcc.accountNumber === '1000000000'
      ? fallbackRaw
      : targetAcc.accountNumber;
  const iban =
    !targetAcc?.iban || targetAcc.iban.toUpperCase().includes('XX00')
      ? formatIbanFromAccount(rawAcct)
      : targetAcc.iban;
  const swift =
    !targetAcc?.swift || targetAcc.swift.toUpperCase().includes('SAMPLE')
      ? VALTIER_SWIFT
      : targetAcc.swift;

  let cutoffDate: Date | null = null;
  let periodLabel = 'All Account Activity';
  if (period === '30d') {
    cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    periodLabel = 'Last 30 Days';
  } else if (period === '90d') {
    cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    periodLabel = 'Last 90 Days';
  } else if (period === 'ytd') {
    cutoffDate = new Date(now.getFullYear(), 0, 1);
    periodLabel = `Year to Date (${now.getFullYear()})`;
  }

  const scopedTxs = (transactions ?? []).filter((tx) => {
    if (accountId !== 'all' && targetAcc) {
      const byId = tx.accountId === targetAcc.id;
      const byText =
        (tx.fromAccount || '').includes(targetAcc.maskedNumber) ||
        (tx.toAccount || '').includes(targetAcc.maskedNumber) ||
        (tx.fromAccount || '').toLowerCase().includes(targetAcc.name.toLowerCase());
      if (!byId && !byText) return false;
    }
    if (cutoffDate) {
      const dt = parseTxDate(tx);
      if (dt.getTime() < cutoffDate.getTime()) return false;
    }
    return true;
  });

  const closingBalance = effectiveAccounts.reduce((s, a) => s + a.balance, 0);

  let totalCredits = 0;
  let totalDebits = 0;
  let pendingOutflows = 0;

  for (const tx of scopedTxs) {
    if (tx.status === 'declined') continue;
    if (tx.status === 'pending') {
      if (tx.amount < 0) pendingOutflows += Math.abs(tx.amount);
      continue;
    }
    if (tx.amount >= 0) totalCredits += tx.amount;
    else totalDebits += Math.abs(tx.amount);
  }

  const netPosted = totalCredits - totalDebits;
  const openingBalance = Number((closingBalance - netPosted).toFixed(2));

  // Build running balance working backward from closingBalance (scopedTxs is newest-first)
  let cursor = closingBalance;
  const rows: StatementLedgerRow[] = scopedTxs.map((tx) => {
    const dt = parseTxDate(tx);
    const balanceAtRow = Number(cursor.toFixed(2));
    if (tx.status === 'approved') {
      cursor = Number((cursor - tx.amount).toFixed(2));
    }
    const matchedAcc =
      accounts.find((a) => a.id === tx.accountId) ||
      accounts.find(
        (a) =>
          (tx.fromAccount || '').includes(a.maskedNumber) ||
          (tx.toAccount || '').includes(a.maskedNumber)
      );
    return {
      tx,
      postingDate: formatShortIso(dt),
      valueDate: formatCsvDate(dt),
      accountLabel: matchedAcc
        ? `${matchedAcc.name} (${matchedAcc.maskedNumber})`
        : tx.fromAccount || tx.toAccount || targetAcc?.name || 'Primary Account',
      debit: tx.amount < 0 ? Math.abs(tx.amount) : null,
      credit: tx.amount >= 0 ? tx.amount : null,
      runningBalance: balanceAtRow,
    };
  });

  const oldestDate =
    scopedTxs.length > 0
      ? parseTxDate(scopedTxs[scopedTxs.length - 1])
      : cutoffDate || new Date(now.getFullYear(), now.getMonth(), 1);
  const newestDate = scopedTxs.length > 0 ? parseTxDate(scopedTxs[0]) : now;

  const clientSlug = (profile.clientNumber || 'VLT').replace(/[^a-zA-Z0-9]/g, '').slice(-6) || '000001';
  const statementNumber = `STMT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${clientSlug}`;

  return {
    statementNumber,
    issueDate: formatShortIso(now),
    periodLabel,
    periodStart: formatShortIso(oldestDate),
    periodEnd: formatShortIso(newestDate),
    scopeLabel:
      accountId === 'all'
        ? `Consolidated Portfolio (${effectiveAccounts.length} ${effectiveAccounts.length === 1 ? 'Account' : 'Accounts'})`
        : `${targetAcc?.name || 'Account'} (${targetAcc?.maskedNumber || ''})`,
    selectedAccounts: effectiveAccounts,
    primaryDisplayAccount: {
      name: accountId === 'all' ? 'Consolidated Private Portfolio' : targetAcc?.name || 'Primary Account',
      accountNumber: formatAccountNumber(rawAcct),
      iban,
      routing: targetAcc?.routingNumber || VALTIER_ROUTING_NUMBER,
      swift,
      status: targetAcc?.status || 'Active',
    },
    openingBalance,
    totalCredits: Number(totalCredits.toFixed(2)),
    totalDebits: Number(totalDebits.toFixed(2)),
    pendingOutflows: Number(pendingOutflows.toFixed(2)),
    closingBalance: Number(closingBalance.toFixed(2)),
    rows,
  };
}

/* -------------------------------------------------------------------------- */
/* INSTITUTIONAL BANK-GRADE CSV EXPORT                                        */
/* -------------------------------------------------------------------------- */
export function downloadBankGradeCsv({
  transactions,
  accounts,
  profile,
  accountId = 'all',
  period = 'all',
}: {
  transactions: BankTransaction[];
  accounts: BankAccount[];
  profile: MemberProfile;
  accountId?: string;
  period?: StatementPeriod;
}): void {
  const data = buildStatementData({ transactions, accounts, profile, accountId, period });

  const metaRows: string[][] = [
    ['Institution', VALTIER_BANK_NAME],
    ['Document', 'Official Bank Transaction Ledger Export'],
    ['Statement Reference', data.statementNumber],
    ['Account Holder', profile.fullName],
    ['Client Number', profile.clientNumber || 'Private Client'],
    ['Account Scope', data.scopeLabel],
    ['IBAN', data.primaryDisplayAccount.iban],
    ['SWIFT / BIC', data.primaryDisplayAccount.swift],
    ['Statement Period', `${data.periodStart} to ${data.periodEnd} (${data.periodLabel})`],
    ['Generated (UTC)', new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC'],
    ['Currency', 'USD'],
    ['Opening Balance (USD)', data.openingBalance.toFixed(2)],
    ['Total Credits (USD)', data.totalCredits.toFixed(2)],
    ['Total Debits (USD)', data.totalDebits.toFixed(2)],
    ['Closing Balance (USD)', data.closingBalance.toFixed(2)],
  ];

  const ledgerHeaders = [
    'Posting Date',
    'Value Date',
    'Reference Number',
    'Transaction ID',
    'Account',
    'Description / Counterparty',
    'Category',
    'Transaction Type',
    'Status',
    'Debit (USD)',
    'Credit (USD)',
    'Net Amount (USD)',
    'Running Balance (USD)',
  ];

  const ledgerRows = data.rows.map((row) => [
    escapeCsvCell(row.valueDate),
    escapeCsvCell(row.valueDate),
    escapeCsvCell(row.tx.reference || row.tx.id),
    escapeCsvCell(row.tx.id),
    escapeCsvCell(row.accountLabel),
    escapeCsvCell(row.tx.description),
    escapeCsvCell(row.tx.category),
    escapeCsvCell(row.tx.type),
    escapeCsvCell(row.tx.status.toUpperCase()),
    formatSignedCsvNumber(row.debit),
    formatSignedCsvNumber(row.credit),
    row.tx.amount.toFixed(2),
    row.runningBalance.toFixed(2),
  ]);

  const lines = [
    ...metaRows.map(([k, v]) => `${escapeCsvCell(k)},${escapeCsvCell(v)}`),
    '',
    ledgerHeaders.join(','),
    ...ledgerRows.map((r) => r.join(',')),
  ];

  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (profile.clientNumber || 'valtier').replace(/[^a-zA-Z0-9_-]/g, '');
  a.href = url;
  a.download = `valtier-statement-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* DOWNLOADABLE OFFICIAL PRINT-READY BANK STATEMENT (SELF-CONTAINED HTML)     */
/* -------------------------------------------------------------------------- */
export function downloadOfficialBankStatementHtml({
  transactions,
  accounts,
  profile,
  kyc,
  accountId = 'all',
  period = 'all',
}: {
  transactions: BankTransaction[];
  accounts: BankAccount[];
  profile: MemberProfile;
  kyc?: KycInfo;
  accountId?: string;
  period?: StatementPeriod;
}): void {
  const data = buildStatementData({ transactions, accounts, profile, accountId, period });

  const accountRowsHtml = data.selectedAccounts
    .map(
      (a) => `
      <tr>
        <td><strong>${escapeHtml(a.name)} Account</strong><div class="sub">${escapeHtml(a.type)}</div></td>
        <td class="mono">${escapeHtml(a.maskedNumber)}</td>
        <td>${escapeHtml(a.status)}</td>
        <td class="num"><strong>${escapeHtml(formatCurrency(a.balance))}</strong></td>
      </tr>`
    )
    .join('');

  const ledgerRowsHtml =
    data.rows.length === 0
      ? `<tr><td colspan="6" class="empty">No transactions recorded during this statement period.</td></tr>`
      : data.rows
          .map((row) => {
            const statusSuffix =
              row.tx.status === 'pending'
                ? ' <span class="st-pending">PENDING</span>'
                : row.tx.status === 'declined'
                  ? ' <span class="st-declined">DECLINED</span>'
                  : '';
            return `
            <tr>
              <td class="mono nowrap">${escapeHtml(row.postingDate)}</td>
              <td>
                <div class="desc">${escapeHtml(row.tx.description)}${statusSuffix}</div>
                <div class="sub mono">${escapeHtml(row.tx.reference || row.tx.id)} &middot; ${escapeHtml(row.accountLabel)}</div>
              </td>
              <td class="cap">${escapeHtml(row.tx.category || row.tx.type)}</td>
              <td class="num debit">${row.debit !== null ? escapeHtml(formatCurrency(row.debit)) : '&mdash;'}</td>
              <td class="num credit">${row.credit !== null ? escapeHtml(formatCurrency(row.credit)) : '&mdash;'}</td>
              <td class="num bal">${escapeHtml(formatCurrency(row.runningBalance))}</td>
            </tr>`;
          })
          .join('');

  const addressLine = [
    profile.addressLine1,
    profile.city,
    profile.state,
    profile.zipCode,
    profile.country,
  ]
    .filter(Boolean)
    .join(', ');
  const kycLabel =
    kyc?.status === 'Approved'
      ? 'Verified Private Client'
      : kyc?.status || 'Standard Client';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(VALTIER_BANK_NAME)} — Official Statement (${escapeHtml(data.statementNumber)})</title>
<style>
  @page { size: A4; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 28px 16px;
    background: #eef1f6;
    color: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .sheet {
    max-width: 820px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #d9e0ea;
    box-shadow: 0 18px 44px rgba(15, 23, 42, 0.08);
    padding: 36px 40px 32px;
  }
  .top-rule {
    height: 4px;
    background: linear-gradient(90deg, #0d2154 0%, #1d40a8 70%, #b69454 100%);
    margin: -36px -40px 26px;
  }
  .letterhead {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 24px;
    padding-bottom: 20px;
    border-bottom: 1px solid #dfe5ef;
  }
  .brand { display: flex; align-items: flex-start; gap: 12px; }
  .crest {
    width: 40px; height: 40px; border-radius: 9px;
    background: linear-gradient(145deg, #0d2154, #1d40a8);
    display: grid; place-items: center; flex: none;
  }
  .brand-name { font-size: 19px; font-weight: 800; letter-spacing: -0.02em; color: #0b1634; }
  .brand-sub { font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; color: #64748b; text-transform: uppercase; margin-top: 2px; }
  .brand-addr { font-size: 11px; color: #64748b; margin-top: 6px; line-height: 1.45; }
  .doc-meta { text-align: right; }
  .doc-title { font-size: 13px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #0d2154; }
  .doc-table { margin-top: 8px; margin-left: auto; border-collapse: collapse; font-size: 11.5px; }
  .doc-table td { padding: 2px 0 2px 14px; }
  .doc-table td:first-child { color: #64748b; text-align: left; padding-left: 0; }
  .doc-table td:last-child { font-weight: 600; color: #0f172a; text-align: right; }
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin-top: 20px;
    padding: 16px 18px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
  }
  .info-col h4 {
    margin: 0 0 8px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #64748b;
  }
  .holder { font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
  .kv { display: flex; justify-content: space-between; gap: 10px; font-size: 11.5px; padding: 2.5px 0; }
  .kv span { color: #64748b; }
  .kv strong { color: #0f172a; font-weight: 600; text-align: right; }
  .kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    margin-top: 20px;
    border: 1px solid #d9e0ea;
  }
  .kpi { padding: 13px 14px; border-right: 1px solid #e2e8f0; }
  .kpi:last-child { border-right: 0; background: #f8fafc; }
  .kpi-lbl { font-size: 10px; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: #64748b; }
  .kpi-val { font-size: 17px; font-weight: 800; color: #0f172a; margin-top: 5px; font-variant-numeric: tabular-nums; }
  .kpi-val.cr { color: #146c43; }
  .kpi-val.dr { color: #0f172a; }
  .sec-hd {
    margin: 24px 0 8px;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #0d2154;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  table.ledger {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
    border-top: 1.5px solid #0d2154;
    border-bottom: 1.5px solid #0d2154;
  }
  table.ledger thead th {
    text-align: left;
    padding: 9px 8px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #475569;
    background: #f8fafc;
    border-bottom: 1px solid #cbd5e1;
  }
  table.ledger thead th.num, table.ledger td.num { text-align: right; font-variant-numeric: tabular-nums; }
  table.ledger tbody td { padding: 9px 8px; border-bottom: 1px solid #edf2f7; vertical-align: top; }
  table.ledger tbody tr:nth-child(even) { background: #fcfdff; }
  table.ledger tfoot td { padding: 10px 8px; font-weight: 700; background: #f8fafc; border-top: 1px solid #cbd5e1; }
  .desc { font-weight: 600; color: #0f172a; }
  .sub { font-size: 10.5px; color: #64748b; margin-top: 2px; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 10.5px; }
  .nowrap { white-space: nowrap; }
  .cap { text-transform: capitalize; color: #475569; }
  .credit { color: #146c43; font-weight: 600; }
  .debit { color: #0f172a; font-weight: 600; }
  .bal { color: #0f172a; font-weight: 700; }
  .empty { text-align: center; color: #64748b; padding: 20px !important; }
  .st-pending { font-size: 9px; font-weight: 700; letter-spacing: 0.06em; color: #b45309; background: #fef3c7; padding: 1px 5px; border-radius: 3px; margin-left: 4px; }
  .st-declined { font-size: 9px; font-weight: 700; letter-spacing: 0.06em; color: #b91c1c; background: #fee2e2; padding: 1px 5px; border-radius: 3px; margin-left: 4px; }
  .footer {
    margin-top: 26px;
    padding-top: 14px;
    border-top: 1px solid #dfe5ef;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 20px;
    font-size: 10px;
    color: #64748b;
    line-height: 1.5;
  }
  .seal {
    border: 1px solid #cbd5e1;
    padding: 7px 11px;
    text-align: right;
    flex: none;
    background: #f8fafc;
  }
  .seal strong { display: block; font-size: 10px; letter-spacing: 0.1em; color: #0d2154; text-transform: uppercase; }
  @media print {
    body { background: #ffffff; padding: 0; }
    .sheet { border: 0; box-shadow: none; padding: 0; max-width: none; }
    .top-rule { margin: 0 0 20px; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="top-rule"></div>
    <div class="letterhead">
      <div class="brand">
        <div class="crest">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M4.5 5.5L12 19L19.5 5.5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M8.5 5.5L12 11.8L15.5 5.5" stroke="#b69454" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div>
          <div class="brand-name">${escapeHtml(VALTIER_BANK_NAME)}</div>
          <div class="brand-sub">Private Wealth &amp; Institutional Banking</div>
          <div class="brand-addr">
            ${escapeHtml(VALTIER_BANK_ADDRESS)}<br/>
            SWIFT / BIC: ${escapeHtml(data.primaryDisplayAccount.swift)} &middot; ABA Routing: ${escapeHtml(data.primaryDisplayAccount.routing)}
          </div>
        </div>
      </div>
      <div class="doc-meta">
        <div class="doc-title">Official Account Statement</div>
        <table class="doc-table">
          <tr><td>Statement No.</td><td class="mono">${escapeHtml(data.statementNumber)}</td></tr>
          <tr><td>Period</td><td>${escapeHtml(data.periodStart)} &ndash; ${escapeHtml(data.periodEnd)}</td></tr>
          <tr><td>Issue Date</td><td>${escapeHtml(data.issueDate)}</td></tr>
          <tr><td>Currency</td><td>USD ($)</td></tr>
        </table>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-col">
        <h4>Account Holder</h4>
        <div class="holder">${escapeHtml(profile.fullName)}</div>
        <div class="kv"><span>Client Number</span><strong class="mono">${escapeHtml(profile.clientNumber || 'Private Client')}</strong></div>
        <div class="kv"><span>Email</span><strong>${escapeHtml(profile.email)}</strong></div>
        ${addressLine ? `<div class="kv"><span>Registered Address</span><strong>${escapeHtml(addressLine)}</strong></div>` : ''}
        <div class="kv"><span>Compliance Status</span><strong>${escapeHtml(kycLabel)}</strong></div>
      </div>
      <div class="info-col">
        <h4>Account Coordinates</h4>
        <div class="kv"><span>Scope</span><strong>${escapeHtml(data.scopeLabel)}</strong></div>
        <div class="kv"><span>Account Number</span><strong class="mono">${escapeHtml(data.primaryDisplayAccount.accountNumber)}</strong></div>
        <div class="kv"><span>IBAN</span><strong class="mono">${escapeHtml(data.primaryDisplayAccount.iban)}</strong></div>
        <div class="kv"><span>ABA Routing</span><strong class="mono">${escapeHtml(data.primaryDisplayAccount.routing)}</strong></div>
        <div class="kv"><span>SWIFT / BIC</span><strong class="mono">${escapeHtml(data.primaryDisplayAccount.swift)}</strong></div>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <div class="kpi-lbl">Opening Balance</div>
        <div class="kpi-val">${escapeHtml(formatCurrency(data.openingBalance))}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">Total Credits (+)</div>
        <div class="kpi-val cr">+${escapeHtml(formatCurrency(data.totalCredits))}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">Total Debits (&minus;)</div>
        <div class="kpi-val dr">&minus;${escapeHtml(formatCurrency(data.totalDebits))}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">Closing Balance</div>
        <div class="kpi-val">${escapeHtml(formatCurrency(data.closingBalance))}</div>
      </div>
    </div>

    <div class="sec-hd">
      <span>Account Summary</span>
      <span class="sub">${data.selectedAccounts.length} ${data.selectedAccounts.length === 1 ? 'Account' : 'Accounts'}</span>
    </div>
    <table class="ledger">
      <thead>
        <tr>
          <th>Account</th>
          <th>Account Number</th>
          <th>Status</th>
          <th class="num">Current Balance</th>
        </tr>
      </thead>
      <tbody>${accountRowsHtml}</tbody>
      <tfoot>
        <tr>
          <td colspan="3">Combined Closing Balance (USD)</td>
          <td class="num">${escapeHtml(formatCurrency(data.closingBalance))}</td>
        </tr>
      </tfoot>
    </table>

    <div class="sec-hd">
      <span>Itemized Transaction Ledger</span>
      <span class="sub">${data.rows.length} ${data.rows.length === 1 ? 'Entry' : 'Entries'} &middot; ${escapeHtml(data.periodLabel)}</span>
    </div>
    <table class="ledger">
      <thead>
        <tr>
          <th>Date</th>
          <th>Description &amp; Reference</th>
          <th>Category</th>
          <th class="num">Debit</th>
          <th class="num">Credit</th>
          <th class="num">Balance</th>
        </tr>
      </thead>
      <tbody>${ledgerRowsHtml}</tbody>
    </table>

    <div class="footer">
      <div>
        <strong>Important Notice:</strong> Please examine this statement promptly and notify Valtier Client Concierge within 30 calendar days of any unauthorized entry or discrepancy. Pending items reflect authorized instructions awaiting final interbank clearing and are excluded from posted closing balances until settled.
      </div>
      <div class="seal">
        <strong>Verified Electronic Statement</strong>
        <span class="mono">${escapeHtml(data.statementNumber)}</span>
      </div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (profile.clientNumber || 'valtier').replace(/[^a-zA-Z0-9_-]/g, '');
  a.href = url;
  a.download = `valtier-official-statement-${slug}-${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* REAL BANK STATEMENT INTERACTIVE PREVIEW MODAL (PRINT/PDF + HTML + CSV)     */
/* -------------------------------------------------------------------------- */
export function SwissBankStatementModal({
  open,
  onClose,
  profile,
  kyc,
  accounts,
  transactions,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  profile: MemberProfile;
  kyc: KycInfo;
  accounts: BankAccount[];
  transactions: BankTransaction[];
  onToast: (msg: string) => void;
}) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [period, setPeriod] = useState<StatementPeriod>('all');

  const data = useMemo(
    () =>
      buildStatementData({
        transactions,
        accounts,
        profile,
        accountId: selectedAccountId,
        period,
      }),
    [transactions, accounts, profile, selectedAccountId, period]
  );

  const addressLine = [
    profile.addressLine1,
    profile.city,
    profile.state,
    profile.zipCode,
    profile.country,
  ]
    .filter(Boolean)
    .join(', ');
  const kycLabel =
    kyc.status === 'Approved' ? 'Verified Private Client' : kyc.status || 'Standard Client';

  return (
    <AdaptiveSheetModal
      open={open}
      onClose={onClose}
      ariaLabel="Official Bank Account Statement"
    >
      <div className="cbm-stmt-modal">
        {/* Top Controls Bar (excluded in @media print) */}
        <div className="cbm-stmt-controls no-print">
          <div className="cbm-modal-head" style={{ marginBottom: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
                Official Bank Statement
              </h3>
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>
                Print / Save as PDF, download statement, or export bank-grade CSV
              </div>
            </div>
            <button
              type="button"
              className="cbm-back-btn"
              style={{ width: 32, height: 32 }}
              onClick={onClose}
              aria-label="Close statement"
            >
              <IconClose size={15} />
            </button>
          </div>

          <div className="cbm-stmt-filter-row">
            <select
              aria-label="Statement account scope"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
            >
              <option value="all">All Accounts (Consolidated)</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.maskedNumber})
                </option>
              ))}
            </select>

            <select
              aria-label="Statement period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as StatementPeriod)}
            >
              <option value="all">All History</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="ytd">Year to Date</option>
            </select>
          </div>

          <div className="cbm-stmt-action-row">
            <button
              type="button"
              className="cbm-stmt-act-btn is-primary"
              onClick={() => window.print()}
            >
              <IconDocument size={14} /> Print / Save PDF
            </button>
            <button
              type="button"
              className="cbm-stmt-act-btn"
              onClick={() => {
                downloadOfficialBankStatementHtml({
                  transactions,
                  accounts,
                  profile,
                  kyc,
                  accountId: selectedAccountId,
                  period,
                });
                onToast('Official statement downloaded');
              }}
            >
              <IconDownload size={14} /> Statement (.html)
            </button>
            <button
              type="button"
              className="cbm-stmt-act-btn"
              onClick={() => {
                downloadBankGradeCsv({
                  transactions,
                  accounts,
                  profile,
                  accountId: selectedAccountId,
                  period,
                });
                onToast('Bank-grade CSV exported');
              }}
            >
              <IconDownload size={14} /> Export CSV
            </button>
          </div>
        </div>

        {/* Paper-Authentic Official Swiss Bank Statement Document */}
        <div className="cbm-stmt-paper-wrap">
          <article className="cbm-stmt-paper" id="valtier-printable-statement">
            <div className="cbm-stmt-accent-rule" aria-hidden="true" />

            {/* Letterhead */}
            <header className="cbm-stmt-letterhead">
              <div className="cbm-stmt-brand">
                <span className="cbm-stmt-crest">
                  <ValtierMonogram size={19} variant="solid" />
                </span>
                <div>
                  <div className="cbm-stmt-bank-name">{VALTIER_BANK_NAME}</div>
                  <div className="cbm-stmt-bank-sub">
                    Private Wealth &amp; Institutional Banking
                  </div>
                  <div className="cbm-stmt-bank-addr">
                    {VALTIER_BANK_ADDRESS}
                    <br />
                    SWIFT: {data.primaryDisplayAccount.swift} · ABA:{' '}
                    {data.primaryDisplayAccount.routing}
                  </div>
                </div>
              </div>

              <div className="cbm-stmt-doc-meta">
                <div className="cbm-stmt-doc-title">Official Account Statement</div>
                <div className="cbm-stmt-doc-kv">
                  <span>Statement No.</span>
                  <b className="cbm-mono">{data.statementNumber}</b>
                </div>
                <div className="cbm-stmt-doc-kv">
                  <span>Period</span>
                  <b>
                    {data.periodStart} – {data.periodEnd}
                  </b>
                </div>
                <div className="cbm-stmt-doc-kv">
                  <span>Issue Date</span>
                  <b>{data.issueDate}</b>
                </div>
                <div className="cbm-stmt-doc-kv">
                  <span>Currency</span>
                  <b>USD ($)</b>
                </div>
              </div>
            </header>

            {/* Account Holder & Coordinates */}
            <section className="cbm-stmt-info-grid">
              <div className="cbm-stmt-info-col">
                <div className="cbm-stmt-col-kicker">Account Holder</div>
                <div className="cbm-stmt-holder">{profile.fullName}</div>
                <div className="cbm-stmt-kv">
                  <span>Client Number</span>
                  <b className="cbm-mono">{profile.clientNumber || 'Private Client'}</b>
                </div>
                <div className="cbm-stmt-kv">
                  <span>Email</span>
                  <b>{profile.email}</b>
                </div>
                {addressLine && (
                  <div className="cbm-stmt-kv">
                    <span>Address</span>
                    <b>{addressLine}</b>
                  </div>
                )}
                <div className="cbm-stmt-kv">
                  <span>Compliance</span>
                  <b>{kycLabel}</b>
                </div>
              </div>

              <div className="cbm-stmt-info-col">
                <div className="cbm-stmt-col-kicker">Account Coordinates</div>
                <div className="cbm-stmt-kv">
                  <span>Scope</span>
                  <b>{data.scopeLabel}</b>
                </div>
                <div className="cbm-stmt-kv">
                  <span>Account Number</span>
                  <b className="cbm-mono">{data.primaryDisplayAccount.accountNumber}</b>
                </div>
                <div className="cbm-stmt-kv">
                  <span>IBAN</span>
                  <b className="cbm-mono">{data.primaryDisplayAccount.iban}</b>
                </div>
                <div className="cbm-stmt-kv">
                  <span>ABA Routing</span>
                  <b className="cbm-mono">{data.primaryDisplayAccount.routing}</b>
                </div>
                <div className="cbm-stmt-kv">
                  <span>SWIFT / BIC</span>
                  <b className="cbm-mono">{data.primaryDisplayAccount.swift}</b>
                </div>
              </div>
            </section>

            {/* 4-Column Balance Summary Strip */}
            <section className="cbm-stmt-kpis" aria-label="Balance summary">
              <div className="cbm-stmt-kpi">
                <span>Opening Balance</span>
                <strong className="cbm-tnum">{formatCurrency(data.openingBalance)}</strong>
              </div>
              <div className="cbm-stmt-kpi">
                <span>Total Credits (+)</span>
                <strong className="cbm-tnum is-credit">
                  +{formatCurrency(data.totalCredits)}
                </strong>
              </div>
              <div className="cbm-stmt-kpi">
                <span>Total Debits (−)</span>
                <strong className="cbm-tnum">−{formatCurrency(data.totalDebits)}</strong>
              </div>
              <div className="cbm-stmt-kpi is-closing">
                <span>Closing Balance</span>
                <strong className="cbm-tnum">{formatCurrency(data.closingBalance)}</strong>
              </div>
            </section>

            {/* Account Portfolio Summary Table */}
            <div className="cbm-stmt-sec-hd">
              <span>Account Summary</span>
              <small>
                {data.selectedAccounts.length}{' '}
                {data.selectedAccounts.length === 1 ? 'Account' : 'Accounts'}
              </small>
            </div>
            <div className="cbm-stmt-table-scroll">
              <table className="cbm-stmt-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Number</th>
                    <th>Status</th>
                    <th className="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {data.selectedAccounts.map((acc) => (
                    <tr key={acc.id}>
                      <td>
                        <b>{acc.name} Account</b>
                        <div className="cbm-stmt-sub">{acc.type}</div>
                      </td>
                      <td className="cbm-mono">{acc.maskedNumber}</td>
                      <td>{acc.status}</td>
                      <td className="num cbm-tnum">
                        <b>{formatCurrency(acc.balance)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>Combined Closing Balance (USD)</td>
                    <td className="num cbm-tnum">{formatCurrency(data.closingBalance)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Itemized Transaction Ledger */}
            <div className="cbm-stmt-sec-hd">
              <span>Itemized Transaction Ledger</span>
              <small>
                {data.rows.length} {data.rows.length === 1 ? 'Entry' : 'Entries'} ·{' '}
                {data.periodLabel}
              </small>
            </div>
            <div className="cbm-stmt-table-scroll">
              <table className="cbm-stmt-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description &amp; Reference</th>
                    <th>Category</th>
                    <th className="num">Debit</th>
                    <th className="num">Credit</th>
                    <th className="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="cbm-stmt-empty">
                        No transactions recorded in this statement period.
                      </td>
                    </tr>
                  ) : (
                    data.rows.map((row) => (
                      <tr key={row.tx.id}>
                        <td className="cbm-mono nowrap">{row.postingDate}</td>
                        <td>
                          <div className="cbm-stmt-desc">
                            {row.tx.description}
                            {row.tx.status === 'pending' && (
                              <span className="cbm-stmt-tag is-pending">PENDING</span>
                            )}
                            {row.tx.status === 'declined' && (
                              <span className="cbm-stmt-tag is-declined">DECLINED</span>
                            )}
                          </div>
                          <div className="cbm-stmt-sub cbm-mono">
                            {row.tx.reference || row.tx.id} · {row.accountLabel}
                          </div>
                        </td>
                        <td className="cbm-stmt-cap">{row.tx.category || row.tx.type}</td>
                        <td className="num cbm-tnum">
                          {row.debit !== null ? formatCurrency(row.debit) : '—'}
                        </td>
                        <td className="num cbm-tnum is-credit">
                          {row.credit !== null ? formatCurrency(row.credit) : '—'}
                        </td>
                        <td className="num cbm-tnum">
                          <b>{formatCurrency(row.runningBalance)}</b>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Official Footer & Verification Seal */}
            <footer className="cbm-stmt-footer">
              <p>
                <strong>Important Notice:</strong> Examine this statement promptly and notify
                Valtier Client Concierge within 30 calendar days of any discrepancy. Pending
                instructions are excluded from posted closing balances until final settlement.
              </p>
              <div className="cbm-stmt-seal">
                <div className="cbm-stmt-seal-title">
                  <IconShield size={12} /> Verified Statement
                </div>
                <div className="cbm-mono">{data.statementNumber}</div>
              </div>
            </footer>
          </article>
        </div>
      </div>
    </AdaptiveSheetModal>
  );
}
