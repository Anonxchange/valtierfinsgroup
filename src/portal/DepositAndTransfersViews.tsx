import { FormEvent, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Building,
  Check,
  Clock,
  Copy,
  FileText,
  Hash,
  Landmark,
  Lock,
  User,
  X,
} from 'lucide-react';
import {
  BankAccount,
  BankTransaction,
  CryptoDepositAddress,
  MemberProfile,
  VALTIER_BANK_ADDRESS,
  VALTIER_BANK_NAME,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  deriveDeterministicAccountNumber,
  formatAccountNumber,
  formatIbanFromAccount,
} from '../types/banking';

interface DepositViewProps {
  profile: MemberProfile;
  accounts: BankAccount[];
  primaryAccountId?: string;
  cryptoAddresses: CryptoDepositAddress[];
  onRecordDeposit: (payload: {
    accountId: string;
    amount: number;
    method: string;
    reference?: string;
    status?: 'approved' | 'pending';
  }) => void;
}

export function DepositView({
  profile,
  accounts,
  primaryAccountId,
  cryptoAddresses,
  onRecordDeposit,
}: DepositViewProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    primaryAccountId || accounts[0]?.id || ''
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState(false);
  const [activeCrypto, setActiveCrypto] = useState<CryptoDepositAddress | null>(null);
  const [depositAccountId, setDepositAccountId] = useState(
    primaryAccountId || accounts[0]?.id || ''
  );
  const [depositAmount, setDepositAmount] = useState('500');
  const [depositTxHash, setDepositTxHash] = useState('');
  const [depositError, setDepositError] = useState<string | null>(null);

  const [showBankDepositModal, setShowBankDepositModal] = useState(false);
  const [bankDepositAmount, setBankDepositAmount] = useState('');
  const [bankDepositRef, setBankDepositRef] = useState('');
  const [bankDepositError, setBankDepositError] = useState<string | null>(null);

  useEffect(() => {
    if (accounts.length > 0 && !accounts.some((a) => a.id === selectedAccountId)) {
      const nextId =
        accounts.find((a) => a.id === primaryAccountId)?.id ?? accounts[0].id;
      setSelectedAccountId(nextId);
      setDepositAccountId(nextId);
    }
  }, [accounts, primaryAccountId, selectedAccountId]);

  const fallbackRawNumber = deriveDeterministicAccountNumber(
    profile.clientNumber || profile.email || 'valtier'
  );
  const selectedAccount =
    accounts.find((a) => a.id === selectedAccountId) ??
    accounts.find((a) => a.id === primaryAccountId) ??
    accounts[0];

  const acctRaw = selectedAccount?.accountNumber?.trim() || '';
  const isPlaceholderAccount =
    !acctRaw ||
    acctRaw.startsWith('0000') ||
    acctRaw === '1000000000' ||
    /^0+$/.test(acctRaw.replace(/\D/g, ''));
  const rawAccountNo = isPlaceholderAccount ? fallbackRawNumber : acctRaw;
  const accountNoDisplay = formatAccountNumber(rawAccountNo);
  const routingDisplay = selectedAccount?.routingNumber || VALTIER_ROUTING_NUMBER;
  const rawIban = selectedAccount?.iban?.trim() || '';
  const isPlaceholderIban =
    !rawIban ||
    rawIban.toUpperCase().includes('XX00') ||
    rawIban.includes('0000 0000');
  const ibanDisplay = isPlaceholderIban
    ? formatIbanFromAccount(rawAccountNo)
    : rawIban;
  const swiftDisplay =
    !selectedAccount?.swift ||
    selectedAccount.swift.toUpperCase().includes('SAMPLE')
      ? VALTIER_SWIFT
      : selectedAccount.swift;
  const clientNoDisplay = profile.clientNumber || 'C-482910';
  const bankAddressDisplay = VALTIER_BANK_ADDRESS;
  const accountTypeDisplay = selectedAccount
    ? `${selectedAccount.name} (${selectedAccount.type} Account)`
    : 'Private Savings Account';

  const activeCryptoMethods = cryptoAddresses.filter(
    (c) => c.active && c.address.trim().length > 0
  );

  const copyValue = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const fullDetailsText = [
    `${VALTIER_BANK_NAME.toUpperCase()} — CLIENT ACCOUNT DETAILS`,
    `Account Holder: ${profile.fullName}`,
    `Account No.: ${accountNoDisplay}`,
    `Routing No. (ABA): ${routingDisplay}`,
    `IBAN: ${ibanDisplay}`,
    `SWIFT / BIC: ${swiftDisplay}`,
    'Currency: USD',
    `Client No.: ${clientNoDisplay}`,
    `Bank Address: ${bankAddressDisplay}`,
    `Account Type: ${accountTypeDisplay}`,
  ].join('\n');

  const handleShareDetails = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `${VALTIER_BANK_NAME} — Client Account Details`,
          text: fullDetailsText,
        })
        .catch(() => {
          copyValue('all', fullDetailsText);
          setShareFeedback(true);
          setTimeout(() => setShareFeedback(false), 1800);
        });
    } else {
      copyValue('all', fullDetailsText);
      setShareFeedback(true);
      setTimeout(() => setShareFeedback(false), 1800);
    }
  };

  const handleConfirmCryptoDeposit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeCrypto) return;
    setDepositError(null);
    const amt = Number(depositAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setDepositError('Please enter a valid deposit amount.');
      return;
    }
    if (activeCrypto.minDeposit > 0 && amt < activeCrypto.minDeposit) {
      setDepositError(
        `Minimum deposit for ${activeCrypto.name} (${activeCrypto.ticker}) is $${activeCrypto.minDeposit.toFixed(2)}.`
      );
      return;
    }
    const targetAccId = depositAccountId || selectedAccount?.id || accounts[0]?.id || '';
    if (!targetAccId) {
      setDepositError('Please select an account to credit.');
      return;
    }
    onRecordDeposit({
      accountId: targetAccId,
      amount: amt,
      method: `${activeCrypto.name} (${activeCrypto.ticker} · ${activeCrypto.network}) Deposit`,
      reference: depositTxHash.trim() || undefined,
      status: 'pending',
    });
    setDepositTxHash('');
    setActiveCrypto(null);
  };

  const handleConfirmBankDeposit = (e: FormEvent) => {
    e.preventDefault();
    setBankDepositError(null);
    const amt = Number(bankDepositAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setBankDepositError('Please enter a valid deposit amount.');
      return;
    }
    const targetAccId = depositAccountId || selectedAccount?.id || accounts[0]?.id || '';
    if (!targetAccId) {
      setBankDepositError('Please select an account to credit.');
      return;
    }
    onRecordDeposit({
      accountId: targetAccId,
      amount: amt,
      method: 'Bank Transfer Deposit',
      reference: bankDepositRef.trim() || undefined,
      status: 'pending',
    });
    setBankDepositAmount('');
    setBankDepositRef('');
    setShowBankDepositModal(false);
  };

  return (
    <div className="container mx-auto py-8 max-w-2xl space-y-6">
      <div className="text-card-foreground border-0 shadow-lg rounded-3xl overflow-hidden bg-white dark:bg-gray-800">
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between pb-5 border-b border-gray-100 dark:border-gray-700/80 gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#00b47d]">
                Official Client Account Details
              </span>
              <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white mt-0.5 tracking-tight uppercase">
                {VALTIER_BANK_NAME} — Client Account Details
              </h2>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-[#e6f7f2] dark:bg-[#00b47d]/20 flex items-center justify-center text-[#00b47d] shrink-0">
              <Landmark className="h-6 w-6" />
            </div>
          </div>

          {accounts.length > 1 && (
            <div className="mt-4 pb-2 flex flex-wrap items-center gap-2">
              {accounts.map((acc) => {
                const isSelected = acc.id === selectedAccount?.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setSelectedAccountId(acc.id);
                      setDepositAccountId(acc.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-[#00c288] text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-accent'
                    }`}
                  >
                    <span>{acc.name}</span>
                    <span className="font-mono opacity-90">{acc.maskedNumber}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="divide-y divide-dashed divide-gray-200 dark:divide-gray-700 my-2">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Account Holder
                  </p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                    {profile.fullName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('holder', profile.fullName)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 px-2 text-xs text-gray-400 hover:text-[#00b47d] hover:bg-[#e6f7f2] dark:hover:bg-[#00b47d]/20 rounded-lg"
                title="Copy Account Holder"
              >
                {copiedKey === 'holder' ? (
                  <Check className="h-4 w-4 text-[#00b47d]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200 shrink-0">
                  <Hash className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Account No.
                  </p>
                  <p className="text-base sm:text-xl font-bold tracking-tight text-gray-900 dark:text-white font-mono">
                    {accountNoDisplay}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('acct', rawAccountNo)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 px-2 text-xs text-gray-400 hover:text-[#00b47d] hover:bg-[#e6f7f2] dark:hover:bg-[#00b47d]/20 rounded-lg"
                title="Copy Account Number"
              >
                {copiedKey === 'acct' ? (
                  <Check className="h-4 w-4 text-[#00b47d]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#e6f7f2] dark:bg-[#00b47d]/20 flex items-center justify-center text-[#00b47d] font-bold text-xs shrink-0">
                  ABA
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Routing Number
                  </p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white font-mono">
                    {routingDisplay}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('routing', routingDisplay)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 px-2 text-xs text-gray-400 hover:text-[#00b47d] hover:bg-[#e6f7f2] dark:hover:bg-[#00b47d]/20 rounded-lg"
                title="Copy Routing Number"
              >
                {copiedKey === 'routing' ? (
                  <Check className="h-4 w-4 text-[#00b47d]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#e6f7f2] dark:bg-[#00b47d]/20 flex items-center justify-center text-[#00b47d] font-bold text-xs shrink-0">
                  IBAN
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">IBAN</p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white font-mono break-all">
                    {ibanDisplay}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('iban', ibanDisplay)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 px-2 text-xs text-gray-400 hover:text-[#00b47d] hover:bg-[#e6f7f2] dark:hover:bg-[#00b47d]/20 rounded-lg"
                title="Copy IBAN"
              >
                {copiedKey === 'iban' ? (
                  <Check className="h-4 w-4 text-[#00b47d]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#e6f7f2] dark:bg-[#00b47d]/20 flex items-center justify-center text-[#00b47d] shrink-0">
                  <Landmark className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    SWIFT / BIC
                  </p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white font-mono">
                    {swiftDisplay}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('swift', swiftDisplay)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 px-2 text-xs text-gray-400 hover:text-[#00b47d] hover:bg-[#e6f7f2] dark:hover:bg-[#00b47d]/20 rounded-lg"
                title="Copy SWIFT/BIC"
              >
                {copiedKey === 'swift' ? (
                  <Check className="h-4 w-4 text-[#00b47d]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-700 dark:text-gray-200 font-bold text-xs shrink-0">
                  USD
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Currency</p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                    USD — US Dollar
                  </p>
                </div>
              </div>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Client No.</p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white font-mono">
                    {clientNoDisplay}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue('client', clientNoDisplay)}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 px-2 text-xs text-gray-400 hover:text-[#00b47d] hover:bg-[#e6f7f2] dark:hover:bg-[#00b47d]/20 rounded-lg"
                title="Copy Client Number"
              >
                {copiedKey === 'client' ? (
                  <Check className="h-4 w-4 text-[#00b47d]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 shrink-0">
                  <Building className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Bank Address
                  </p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                    {bankAddressDisplay}
                  </p>
                </div>
              </div>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 shrink-0">
                  <BadgeCheck className="h-5 w-5 text-[#00b47d]" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                    Account Type
                  </p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                    {accountTypeDisplay}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3 sm:gap-4 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700/80">
            <button
              type="button"
              onClick={() => copyValue('all', fullDetailsText)}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 px-4 py-2 flex-1 bg-[#e6f7f2] text-[#00b47d] hover:bg-[#d1f0e6] dark:bg-[#00b47d]/10 dark:text-[#00b47d] dark:hover:bg-[#00b47d]/20 rounded-full h-12 sm:h-14 font-semibold text-sm sm:text-base border-0 shadow-none"
            >
              {copiedKey === 'all' ? 'Copied!' : 'Copy Details'}
            </button>
            <button
              type="button"
              onClick={handleShareDetails}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 px-4 py-2 flex-1 bg-[#00c288] hover:bg-[#00a876] text-white rounded-full h-12 sm:h-14 font-semibold text-sm sm:text-base border-0 shadow-none"
            >
              {shareFeedback ? 'Copied to Share' : 'Share Details'}
            </button>
          </div>
        </div>
      </div>

      <div className="text-card-foreground border-0 shadow-md rounded-3xl bg-white dark:bg-gray-800">
        <div className="p-6 sm:p-8">
          <h3 className="font-bold text-gray-900 dark:text-white mb-6 text-base sm:text-lg">
            Add money via bank transfer in just 3 steps
          </h3>
          <ol className="space-y-5 text-sm sm:text-base text-gray-600 dark:text-gray-300">
            <li className="flex gap-3">
              <span className="font-bold text-[#00b47d]">1.</span>
              <span className="leading-relaxed">
                Copy the account details above — Account No.{' '}
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {accountNoDisplay}
                </span>{' '}
                or IBAN{' '}
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {ibanDisplay}
                </span>
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-[#00b47d]">2.</span>
              <span className="leading-relaxed">
                Open the bank app or institution you want to transfer funds from
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-[#00b47d]">3.</span>
              <span className="leading-relaxed">
                Transfer the desired amount using SWIFT{' '}
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {swiftDisplay}
                </span>{' '}
                and your Client No.{' '}
                <span className="font-mono font-semibold text-gray-900 dark:text-white">
                  {clientNoDisplay}
                </span>{' '}
                as reference
              </span>
            </li>
          </ol>
          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700/80">
            <button
              type="button"
              onClick={() => {
                setBankDepositError(null);
                setShowBankDepositModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#00c288] hover:bg-[#00a876] text-white h-12 px-6 font-semibold text-sm w-full transition-colors"
            >
              Submit Bank Transfer Deposit
            </button>
          </div>
        </div>
      </div>

      <div className="text-card-foreground border-0 shadow-md rounded-3xl bg-white dark:bg-gray-800">
        <div className="p-6 sm:p-8">
          <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-base sm:text-lg leading-relaxed">
            Cryptocurrency Deposit
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Select an active cryptocurrency method below to view the official deposit wallet address and submit your deposit.
          </p>

          {activeCryptoMethods.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 p-6 text-center text-sm text-gray-500 dark:text-gray-400">
              No cryptocurrency deposit addresses are currently enabled. Please use the bank transfer details above or contact support.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {activeCryptoMethods.map((crypto) => {
                const badgeText = crypto.ticker.slice(0, 4).toUpperCase();
                return (
                  <div
                    key={crypto.id}
                    onClick={() => {
                      setActiveCrypto(crypto);
                      setDepositError(null);
                      setDepositTxHash('');
                      if (crypto.minDeposit > 0 && Number(depositAmount) < crypto.minDeposit) {
                        setDepositAmount(String(crypto.minDeposit));
                      }
                    }}
                    className="flex flex-col items-center justify-center p-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors cursor-pointer group border border-transparent hover:border-primary"
                  >
                    <div className="h-14 w-14 rounded-full bg-white dark:bg-gray-700 shadow-sm flex items-center justify-center mb-3 group-hover:scale-105 transition-transform overflow-hidden">
                      <span className="font-bold text-xs text-[#00b47d]">{badgeText}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white text-center line-clamp-1">
                      {crypto.name}
                    </h4>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 text-center line-clamp-1">
                      {crypto.network}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {activeCrypto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveCrypto(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">
                  Deposit {activeCrypto.name} ({activeCrypto.ticker})
                </h3>
                <p className="text-xs text-muted-foreground">Network: {activeCrypto.network}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCrypto(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg border p-3 bg-muted/40 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Official {activeCrypto.ticker} Deposit Address ({activeCrypto.network})
              </p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-mono break-all">{activeCrypto.address}</p>
                <button
                  type="button"
                  onClick={() => copyValue('crypto-addr', activeCrypto.address)}
                  className="shrink-0 rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium hover:bg-accent"
                >
                  {copiedKey === 'crypto-addr' ? 'Copied' : 'Copy'}
                </button>
              </div>

              {activeCrypto.memoTag && (
                <div className="pt-2 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground">Memo / Destination Tag</p>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <p className="text-xs font-mono break-all">{activeCrypto.memoTag}</p>
                    <button
                      type="button"
                      onClick={() => copyValue('crypto-memo', activeCrypto.memoTag || '')}
                      className="shrink-0 rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium hover:bg-accent"
                    >
                      {copiedKey === 'crypto-memo' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {activeCrypto.minDeposit > 0 && (
                <p className="text-xs text-muted-foreground pt-1">
                  Minimum deposit: <strong>${activeCrypto.minDeposit.toFixed(2)} USD</strong>
                </p>
              )}

              {activeCrypto.instructions && (
                <p className="text-xs text-muted-foreground pt-1 leading-relaxed">
                  {activeCrypto.instructions}
                </p>
              )}
            </div>

            <form onSubmit={handleConfirmCryptoDeposit} className="space-y-4">
              <div>
                <label className="text-sm font-medium" htmlFor="crypto-acct">
                  Credit Account
                </label>
                <select
                  id="crypto-acct"
                  value={depositAccountId}
                  onChange={(e) => setDepositAccountId(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.maskedNumber}) — ${a.balance.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="crypto-amount">
                  Deposit Amount (USD Equivalent)
                </label>
                <input
                  id="crypto-amount"
                  type="number"
                  min={activeCrypto.minDeposit > 0 ? activeCrypto.minDeposit : 1}
                  step="0.01"
                  required
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="crypto-txhash">
                  Transaction Hash / Reference (Optional)
                </label>
                <input
                  id="crypto-txhash"
                  type="text"
                  placeholder="Paste blockchain transaction hash"
                  value={depositTxHash}
                  onChange={(e) => setDepositTxHash(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
                />
              </div>
              {depositError && (
                <div className="rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {depositError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveCrypto(null)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-[#00c288] hover:bg-[#00a876] text-white h-10 px-4 text-sm font-medium"
                >
                  Submit Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBankDepositModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowBankDepositModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Bank Transfer Deposit</h3>
                <p className="text-xs text-muted-foreground">
                  Record your incoming bank transfer deposit
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBankDepositModal(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBankDeposit} className="space-y-4">
              <div>
                <label className="text-sm font-medium" htmlFor="bank-dep-acct">
                  Credit Account
                </label>
                <select
                  id="bank-dep-acct"
                  value={depositAccountId}
                  onChange={(e) => setDepositAccountId(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.maskedNumber}) — ${a.balance.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="bank-dep-amount">
                  Deposit Amount (USD)
                </label>
                <input
                  id="bank-dep-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="Enter amount"
                  value={bankDepositAmount}
                  onChange={(e) => setBankDepositAmount(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="bank-dep-ref">
                  Transfer Reference / Sender Bank (Optional)
                </label>
                <input
                  id="bank-dep-ref"
                  type="text"
                  placeholder="e.g. Wire reference or sender bank"
                  value={bankDepositRef}
                  onChange={(e) => setBankDepositRef(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              {bankDepositError && (
                <div className="rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {bankDepositError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBankDepositModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-[#00c288] hover:bg-[#00a876] text-white h-10 px-4 text-sm font-medium"
                >
                  Submit Deposit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface TransfersViewProps {
  accounts: BankAccount[];
  initialSourceAccountId?: string;
  onExecuteTransfer: (payload: {
    mode: 'internal' | 'local' | 'international' | 'withdrawal';
    sourceAccountId: string;
    targetAccountId?: string;
    recipientName?: string;
    bankName?: string;
    amount: number;
    description: string;
    category: string;
  }) => string | null;
}

export function TransfersView({
  accounts,
  initialSourceAccountId,
  onExecuteTransfer,
}: TransfersViewProps) {
  const [activeTab, setActiveTab] = useState<
    'internal' | 'local' | 'international' | 'withdrawal'
  >('internal');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Internal tab state
  const [intSource, setIntSource] = useState(initialSourceAccountId || '');
  const [intTarget, setIntTarget] = useState('');
  const [intAmount, setIntAmount] = useState('');
  const [intDesc, setIntDesc] = useState('');
  const [intCategory, setIntCategory] = useState('');

  // Local tab state
  const [locSource, setLocSource] = useState(initialSourceAccountId || '');
  const [locAmount, setLocAmount] = useState('');
  const [locBankName, setLocBankName] = useState('');
  const [locBankAddress, setLocBankAddress] = useState('');
  const [locRecipName, setLocRecipName] = useState('');
  const [locRecipAddress, setLocRecipAddress] = useState('');
  const [locIban, setLocIban] = useState('');
  const [locRef, setLocRef] = useState('');
  const [locMsg, setLocMsg] = useState('');

  // International tab state
  const [intlSource, setIntlSource] = useState(initialSourceAccountId || '');
  const [intlAmount, setIntlAmount] = useState('');
  const [intlBankName, setIntlBankName] = useState('');
  const [intlBankAddress, setIntlBankAddress] = useState('');
  const [intlSwift, setIntlSwift] = useState('');
  const [intlRecipName, setIntlRecipName] = useState('');
  const [intlRecipAddress, setIntlRecipAddress] = useState('');
  const [intlAcctNum, setIntlAcctNum] = useState('');
  const [intlRef, setIntlRef] = useState('');

  // Withdrawal tab state
  const [wdSource, setWdSource] = useState(initialSourceAccountId || '');
  const [wdAmount, setWdAmount] = useState('');
  const [wdDest, setWdDest] = useState('');
  const [wdBank, setWdBank] = useState('');
  const [wdRef, setWdRef] = useState('');

  useEffect(() => {
    if (initialSourceAccountId) {
      setIntSource(initialSourceAccountId);
      setLocSource(initialSourceAccountId);
      setIntlSource(initialSourceAccountId);
      setWdSource(initialSourceAccountId);
    }
  }, [initialSourceAccountId]);

  const inputCls =
    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5';
  const selectCls =
    'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5';
  const labelCls =
    'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70';

  const handleSubmitInternal = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!intSource) {
      setError('Please select a source account.');
      return;
    }
    if (!intTarget) {
      setError('Please select a recipient account.');
      return;
    }
    if (intSource === intTarget) {
      setError('Source and recipient accounts must be different.');
      return;
    }
    const amt = Number(intAmount);
    if (!amt || amt <= 0) {
      setError('Enter a valid transfer amount.');
      return;
    }
    const err = onExecuteTransfer({
      mode: 'internal',
      sourceAccountId: intSource,
      targetAccountId: intTarget,
      amount: amt,
      description: intDesc.trim() || 'Internal Transfer',
      category: intCategory || 'Transfer',
    });
    if (err) {
      setError(err);
    } else {
      setSuccess(`Internal transfer of $${amt.toFixed(2)} completed successfully.`);
      setIntAmount('');
      setIntDesc('');
    }
  };

  const handleSubmitLocal = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!locSource) {
      setError('Please select a source account.');
      return;
    }
    const amt = Number(locAmount);
    if (!amt || amt <= 0) {
      setError('Enter a valid transfer amount.');
      return;
    }
    const err = onExecuteTransfer({
      mode: 'local',
      sourceAccountId: locSource,
      recipientName: locRecipName.trim(),
      bankName: locBankName.trim(),
      amount: amt,
      description: locMsg.trim() || locRef.trim() || `Local Transfer to ${locRecipName.trim()}`,
      category: 'Transfer',
    });
    if (err) {
      setError(err);
    } else {
      setSuccess(`Local transfer of $${amt.toFixed(2)} to ${locRecipName} submitted — Pending.`);
      setLocAmount('');
      setLocRef('');
      setLocMsg('');
    }
  };

  const handleSubmitInternational = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!intlSource) {
      setError('Please select a source account.');
      return;
    }
    const amt = Number(intlAmount);
    if (!amt || amt <= 0) {
      setError('Enter a valid transfer amount.');
      return;
    }
    const err = onExecuteTransfer({
      mode: 'international',
      sourceAccountId: intlSource,
      recipientName: intlRecipName.trim(),
      bankName: intlBankName.trim(),
      amount: amt,
      description: intlRef.trim() || `International Transfer to ${intlRecipName.trim()}`,
      category: 'Transfer',
    });
    if (err) {
      setError(err);
    } else {
      setSuccess(`International transfer of $${amt.toFixed(2)} to ${intlRecipName} submitted — Pending.`);
      setIntlAmount('');
      setIntlRef('');
    }
  };

  const handleSubmitWithdrawal = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!wdSource) {
      setError('Please select a source account.');
      return;
    }
    const amt = Number(wdAmount);
    if (!amt || amt <= 0) {
      setError('Enter a valid withdrawal amount.');
      return;
    }
    if (!wdDest.trim()) {
      setError('Please enter a payout destination.');
      return;
    }
    const err = onExecuteTransfer({
      mode: 'withdrawal',
      sourceAccountId: wdSource,
      recipientName: wdDest.trim(),
      bankName: wdBank.trim() || undefined,
      amount: amt,
      description: wdRef.trim() || `Withdrawal to ${wdDest.trim()}`,
      category: 'Withdrawal',
    });
    if (err) {
      setError(err);
    } else {
      setSuccess(`Withdrawal of $${amt.toFixed(2)} submitted — Pending.`);
      setWdAmount('');
      setWdDest('');
      setWdBank('');
      setWdRef('');
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm max-w-2xl mx-auto">
        <div className="flex flex-col space-y-1.5 p-6">
          <div className="text-2xl font-semibold leading-none tracking-tight">Transfer &amp; Withdraw Funds</div>
        </div>

        <div className="p-6 pt-0">
          <div dir="ltr" data-orientation="horizontal">
            <div
              role="tablist"
              aria-orientation="horizontal"
              className="items-center justify-center rounded-md bg-muted p-1 text-muted-foreground grid w-full grid-cols-2 md:grid-cols-4 h-auto gap-2 sm:gap-0"
            >
              {(
                [
                  { id: 'internal', label: 'Internal' },
                  { id: 'local', label: 'Local' },
                  { id: 'international', label: 'International' },
                  { id: 'withdrawal', label: 'Withdraw' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-state={isActive ? 'active' : 'inactive'}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setError(null);
                      setSuccess(null);
                    }}
                    className={`inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                      isActive ? 'bg-background text-foreground shadow-sm' : ''
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-800 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                {success}
              </div>
            )}

            {activeTab === 'internal' && (
              <div role="tabpanel" className="mt-2">
                <form onSubmit={handleSubmitInternal} className="space-y-4 mt-4">
                  <div>
                    <label className={labelCls} htmlFor="source_account">
                      Source Account
                    </label>
                    <div className="relative">
                      <select
                        id="source_account"
                        required
                        value={intSource}
                        onChange={(e) => setIntSource(e.target.value)}
                        className={selectCls}
                      >
                        <option value="">Select source account</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} - {a.maskedNumber.replace(' ', '')} (${a.balance.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="recipient_account_int">
                      Recipient Account
                    </label>
                    <div className="relative">
                      <select
                        id="recipient_account_int"
                        required
                        value={intTarget}
                        onChange={(e) => setIntTarget(e.target.value)}
                        className={selectCls}
                      >
                        <option value="">Select recipient account</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} - {a.maskedNumber.replace(' ', '')} (${a.balance.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="amount_int">
                      Amount
                    </label>
                    <input
                      id="amount_int"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="Enter amount"
                      value={intAmount}
                      onChange={(e) => setIntAmount(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="description_int">
                      Description (Optional)
                    </label>
                    <input
                      id="description_int"
                      type="text"
                      placeholder="Enter description"
                      value={intDesc}
                      onChange={(e) => setIntDesc(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="category_int">
                      Category (Optional)
                    </label>
                    <div className="relative">
                      <select
                        id="category_int"
                        value={intCategory}
                        onChange={(e) => setIntCategory(e.target.value)}
                        className={selectCls}
                      >
                        <option value="">Select category</option>
                        <option value="Income">Income</option>
                        <option value="Bills">Bills</option>
                        <option value="Transfer">Transfer</option>
                        <option value="Shopping">Shopping</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                  >
                    Transfer
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'local' && (
              <div role="tabpanel" className="mt-2">
                <form onSubmit={handleSubmitLocal} className="space-y-4 mt-4">
                  <div>
                    <label className={labelCls} htmlFor="source_account_local">
                      Source Account
                    </label>
                    <div className="relative">
                      <select
                        id="source_account_local"
                        required
                        value={locSource}
                        onChange={(e) => setLocSource(e.target.value)}
                        className={selectCls}
                      >
                        <option value="">Select source account</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} - {a.maskedNumber.replace(' ', '')} (${a.balance.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="amount_local">
                      Amount
                    </label>
                    <input
                      id="amount_local"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="Enter amount"
                      value={locAmount}
                      onChange={(e) => setLocAmount(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div className="pt-4 pb-2 border-b border-border">
                    <h3 className="font-medium text-sm text-muted-foreground">Bank Information</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls} htmlFor="bank_name_local">
                        Bank Name
                      </label>
                      <input
                        id="bank_name_local"
                        required
                        placeholder="Enter bank name"
                        value={locBankName}
                        onChange={(e) => setLocBankName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="bank_address_local">
                        Bank Address
                      </label>
                      <input
                        id="bank_address_local"
                        required
                        placeholder="Enter bank address"
                        value={locBankAddress}
                        onChange={(e) => setLocBankAddress(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="pt-4 pb-2 border-b border-border">
                    <h3 className="font-medium text-sm text-muted-foreground">
                      Recipient Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls} htmlFor="recipient_name_local">
                        Recipient Name
                      </label>
                      <input
                        id="recipient_name_local"
                        required
                        placeholder="Enter recipient name"
                        value={locRecipName}
                        onChange={(e) => setLocRecipName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="recipient_address_local">
                        Recipient Address
                      </label>
                      <input
                        id="recipient_address_local"
                        required
                        placeholder="Enter recipient address"
                        value={locRecipAddress}
                        onChange={(e) => setLocRecipAddress(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="swiss_iban">
                        Recipient IBAN / Account Number
                      </label>
                      <input
                        id="swiss_iban"
                        required
                        placeholder="Enter recipient IBAN or account number"
                        value={locIban}
                        onChange={(e) => setLocIban(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="reference_number">
                        Reference Number (Optional)
                      </label>
                      <input
                        id="reference_number"
                        placeholder="Enter reference number"
                        value={locRef}
                        onChange={(e) => setLocRef(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelCls} htmlFor="message">
                        Message (Optional)
                      </label>
                      <input
                        id="message"
                        placeholder="Enter message"
                        value={locMsg}
                        onChange={(e) => setLocMsg(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                  >
                    Transfer
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'international' && (
              <div role="tabpanel" className="mt-2">
                <form onSubmit={handleSubmitInternational} className="space-y-4 mt-4">
                  <div>
                    <label className={labelCls} htmlFor="source_account_intl">
                      Source Account
                    </label>
                    <div className="relative">
                      <select
                        id="source_account_intl"
                        required
                        value={intlSource}
                        onChange={(e) => setIntlSource(e.target.value)}
                        className={selectCls}
                      >
                        <option value="">Select source account</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} - {a.maskedNumber.replace(' ', '')} (${a.balance.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="amount_intl">
                      Amount
                    </label>
                    <input
                      id="amount_intl"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="Enter amount"
                      value={intlAmount}
                      onChange={(e) => setIntlAmount(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div className="pt-4 pb-2 border-b border-border">
                    <h3 className="font-medium text-sm text-muted-foreground">Bank Information</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls} htmlFor="bank_name_intl">
                        Bank Name
                      </label>
                      <input
                        id="bank_name_intl"
                        required
                        placeholder="Enter bank name"
                        value={intlBankName}
                        onChange={(e) => setIntlBankName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="bank_address_intl">
                        Bank Address
                      </label>
                      <input
                        id="bank_address_intl"
                        required
                        placeholder="Enter bank address"
                        value={intlBankAddress}
                        onChange={(e) => setIntlBankAddress(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="swift_bic">
                        SWIFT/BIC
                      </label>
                      <input
                        id="swift_bic"
                        required
                        placeholder="Enter SWIFT or BIC"
                        value={intlSwift}
                        onChange={(e) => setIntlSwift(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="pt-4 pb-2 border-b border-border">
                    <h3 className="font-medium text-sm text-muted-foreground">
                      Recipient Information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls} htmlFor="recipient_name_intl">
                        Recipient Name
                      </label>
                      <input
                        id="recipient_name_intl"
                        required
                        placeholder="Enter recipient name"
                        value={intlRecipName}
                        onChange={(e) => setIntlRecipName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="recipient_address_intl">
                        Recipient Address
                      </label>
                      <input
                        id="recipient_address_intl"
                        required
                        placeholder="Enter recipient address"
                        value={intlRecipAddress}
                        onChange={(e) => setIntlRecipAddress(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="account_number_intl">
                        Account Number
                      </label>
                      <input
                        id="account_number_intl"
                        required
                        placeholder="Enter account number"
                        value={intlAcctNum}
                        onChange={(e) => setIntlAcctNum(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="transfer_reference">
                        Transfer Reference (Optional)
                      </label>
                      <input
                        id="transfer_reference"
                        placeholder="Enter reference"
                        value={intlRef}
                        onChange={(e) => setIntlRef(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                  >
                    Transfer
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'withdrawal' && (
              <div role="tabpanel" className="mt-2">
                <form onSubmit={handleSubmitWithdrawal} className="space-y-4 mt-4">
                  <div>
                    <label className={labelCls} htmlFor="source_account_wd">
                      Source Account
                    </label>
                    <div className="relative">
                      <select
                        id="source_account_wd"
                        required
                        value={wdSource}
                        onChange={(e) => setWdSource(e.target.value)}
                        className={selectCls}
                      >
                        <option value="">Select source account</option>
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} - {a.maskedNumber.replace(' ', '')} (${a.balance.toFixed(2)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="amount_wd">
                      Withdrawal Amount (USD)
                    </label>
                    <input
                      id="amount_wd"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="Enter amount"
                      value={wdAmount}
                      onChange={(e) => setWdAmount(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="dest_wd">
                      Payout Destination (Account / Wallet / Recipient)
                    </label>
                    <input
                      id="dest_wd"
                      type="text"
                      required
                      placeholder="Enter destination bank account, IBAN, or wallet address"
                      value={wdDest}
                      onChange={(e) => setWdDest(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="bank_wd">
                      Destination Bank / Payout Method (Optional)
                    </label>
                    <input
                      id="bank_wd"
                      type="text"
                      placeholder="e.g. External Bank, ACH, or Crypto Network"
                      value={wdBank}
                      onChange={(e) => setWdBank(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="ref_wd">
                      Reference / Note (Optional)
                    </label>
                    <input
                      id="ref_wd"
                      type="text"
                      placeholder="Enter note or reference"
                      value={wdRef}
                      onChange={(e) => setWdRef(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                  >
                    Submit Withdrawal
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface WireTransferViewProps {
  accounts: BankAccount[];
  expectedPin: string;
  onCreateWireTransfer: (payload: {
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
  }) => string | null;
}

export function WireTransferView({
  accounts,
  expectedPin,
  onCreateWireTransfer,
}: WireTransferViewProps) {
  const [accountId, setAccountId] = useState('');
  const [recipientAccount, setRecipientAccount] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAddress, setBankAddress] = useState('');
  const [sortCode, setSortCode] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');

  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const isFormReady =
    Boolean(accountId) &&
    Boolean(recipientAccount.trim()) &&
    Boolean(recipientEmail.trim()) &&
    Boolean(bankName.trim()) &&
    Boolean(bankAddress.trim()) &&
    sortCode.trim().length === 6 &&
    Number(amount) > 0;

  const inputCls =
    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5';
  const selectCls =
    'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5';
  const labelCls =
    'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70';

  const handleOpenPin = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setPinInput('');
    setPinError(null);
    setShowPinModal(true);
  };

  const resetForm = () => {
    setRecipientAccount('');
    setRecipientEmail('');
    setBankName('');
    setBankAddress('');
    setSortCode('');
    setAmount('');
    setDescription('');
    setCategory('');
  };

  const handleConfirmWire = () => {
    if (pinInput.trim() !== expectedPin) {
      setPinError('Incorrect Transfer PIN. Please try again or update your PIN in Profile → Security.');
      return;
    }
    const err = onCreateWireTransfer({
      accountId,
      recipientAccount: recipientAccount.trim(),
      recipientEmail: recipientEmail.trim(),
      bankName: bankName.trim(),
      bankAddress: bankAddress.trim(),
      sortCode: sortCode.trim(),
      amount: Number(amount),
      description: description.trim() || `Wire transfer to ${bankName.trim()}`,
      category: category || 'Transfer',
      authorized: true,
    });
    if (err) {
      setPinError(err);
      return;
    }
    setShowPinModal(false);
    setFormSuccess(
      `Wire transfer of $${Number(amount).toFixed(2)} submitted — Pending.`
    );
    resetForm();
  };

  return (
    <div className="container mx-auto py-6 px-4 md:py-8 md:px-6 max-w-2xl">
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col space-y-1.5 p-6">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            <div className="text-2xl font-semibold leading-none tracking-tight">Wire Transfer</div>
          </div>
          <div className="text-sm text-muted-foreground">
            Transfer funds to any account. You&apos;ll be asked to enter your PIN after submitting
            the form.
          </div>
        </div>

        <div className="p-6 pt-0">
          {formError && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}
          {formSuccess && (
            <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-800 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
              {formSuccess}
            </div>
          )}

          <form onSubmit={handleOpenPin} className="space-y-6">
            <div>
              <label className={labelCls} htmlFor="source_account">
                From Account
              </label>
              <div className="relative">
                <select
                  id="source_account"
                  required
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className={selectCls}
                >
                  <option value="">Select your account</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} - {a.accountNumber} (${a.balance.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={labelCls} htmlFor="recipient_account">
                Recipient Account Number
              </label>
              <input
                className={`${inputCls} font-mono`}
                id="recipient_account"
                placeholder="Enter recipient account number"
                required
                value={recipientAccount}
                onChange={(e) => setRecipientAccount(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Enter the full account number of the recipient
              </p>
            </div>

            <div>
              <label className={labelCls} htmlFor="recipient_email">
                Sender Email
              </label>
              <input
                className={inputCls}
                id="recipient_email"
                type="email"
                placeholder="recipient@example.com"
                required
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="bank_name">
                Bank Name
              </label>
              <input
                className={inputCls}
                id="bank_name"
                placeholder="Enter bank name"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="bank_address">
                Bank Address
              </label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                id="bank_address"
                placeholder="Enter bank address (street, city, country)"
                required
                rows={3}
                value={bankAddress}
                onChange={(e) => setBankAddress(e.target.value)}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="sort_code">
                Sort Code
              </label>
              <input
                className={`${inputCls} font-mono`}
                id="sort_code"
                placeholder="000000"
                required
                maxLength={6}
                value={sortCode}
                onChange={(e) => setSortCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
              <p className="text-xs text-muted-foreground mt-1">Enter 6-digit sort code</p>
            </div>

            <div>
              <label className={labelCls} htmlFor="amount">
                Amount
              </label>
              <input
                className={inputCls}
                id="amount"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                required
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="description">
                Description (Optional)
              </label>
              <input
                className={inputCls}
                id="description"
                placeholder="Transfer description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="category">
                Category (Optional)
              </label>
              <div className="relative">
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={selectCls}
                >
                  <option value="">Select category</option>
                  <option value="Income">Income</option>
                  <option value="Bills">Bills</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Shopping">Shopping</option>
                </select>
              </div>
            </div>

            <button
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
              type="submit"
              disabled={!isFormReady}
            >
              Create Wire Transfer
            </button>
          </form>
        </div>
      </div>

      {showPinModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowPinModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Enter Transfer PIN</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              Enter your Transfer Authorization PIN to dispatch{' '}
              <strong>${Number(amount).toFixed(2)}</strong> to <strong>{bankName}</strong>.
            </p>
            <input
              type="password"
              maxLength={6}
              placeholder="Enter 4-digit PIN"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(null);
              }}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-center font-mono text-lg tracking-widest"
            />
            {pinError && <p className="text-xs text-red-600">{pinError}</p>}
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmWire}
                className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-sm font-medium w-full"
              >
                Verify PIN &amp; Submit
              </button>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium w-full"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface PendingTransactionsViewProps {
  transactions: BankTransaction[];
}

export function PendingTransactionsView({
  transactions,
}: PendingTransactionsViewProps) {
  const pendingTxs = transactions.filter((t) => t.status === 'pending');

  return (
    <div className="container mx-auto py-8">
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col space-y-1.5 p-6">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <div className="text-2xl font-semibold leading-none tracking-tight">
              Pending Transactions
            </div>
          </div>
          <div className="text-sm text-muted-foreground">
            View your pending deposits, transfers, withdrawals, and payments.
          </div>
        </div>

        <div className="p-6 pt-0">
          <div className="relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b">
                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    Type
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    Amount
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    From Account
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    To Account
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    Description
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    Date
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    Status
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                    Reference
                  </th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {pendingTxs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="p-8 text-center text-sm text-muted-foreground"
                    >
                      No pending transactions.
                    </td>
                  </tr>
                ) : (
                  pendingTxs.map((tx) => (
                    <tr
                      key={tx.id}
                      className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                    >
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                        <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 text-foreground">
                          {tx.type}
                        </div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-semibold">
                        ${Math.abs(tx.amount).toFixed(2)}
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-mono text-sm">
                        {tx.fromAccount ?? '—'}
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-mono text-sm">
                        {tx.toAccount ?? '—'}
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 max-w-xs truncate">
                        {tx.description}
                        {tx.senderEmail ? ` (${tx.senderEmail})` : ''}
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">{tx.date}</td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                        <div className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                          Pending
                        </div>
                      </td>
                      <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-mono text-xs text-muted-foreground">
                        {tx.reference || tx.id}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
