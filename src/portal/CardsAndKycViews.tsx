import { FormEvent, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Globe,
  MapPin,
  Plus,
  Shield,
  SlidersVertical,
  Snowflake,
  Upload,
  User,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { BankAccount, KycInfo, MemberProfile, VirtualCard } from '../types/banking';

interface CardsViewProps {
  cards: VirtualCard[];
  accounts: BankAccount[];
  onApplyCard: (payload: {
    accountId: string;
    network: 'VISA' | 'MASTERCARD';
    dailyLimit: number;
    label: string;
  }) => void;
  onToggleFreezeCard: (cardId: string) => void;
}

export function CardsView({
  cards,
  accounts,
  onApplyCard,
  onToggleFreezeCard,
}: CardsViewProps) {
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedCard, setSelectedCard] = useState<VirtualCard | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [network, setNetwork] = useState<'VISA' | 'MASTERCARD'>('VISA');
  const [dailyLimit, setDailyLimit] = useState('50000');
  const [label, setLabel] = useState('Online Spending Card');

  const activeCardsCount = cards.filter((c) => c.status === 'approved').length;
  const pendingAppsCount = cards.filter((c) => c.status === 'pending').length;
  const totalBalance = cards
    .filter((c) => c.status === 'approved' || c.status === 'frozen')
    .reduce((sum, c) => sum + c.balance, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onApplyCard({
      accountId: accountId || accounts[0]?.id || 'a1',
      network,
      dailyLimit: Math.max(100, Number(dailyLimit) || 10000),
      label: label.trim() || `${network} Virtual Card`,
    });
    setShowApplyModal(false);
  };

  const handleCopyNumber = (card: VirtualCard) => {
    navigator.clipboard?.writeText(card.cardNumber).catch(() => {});
    setCopiedId(card.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="w-full">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <CreditCard className="h-6 w-6" />
              Virtual Cards
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Secure virtual cards for online payments and subscriptions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowApplyModal(true)}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
          >
            <Plus className="mr-2 h-4 w-4" />
            Apply for Card
          </button>
        </div>
      </header>

      <div className="space-y-6 px-6 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">ACTIVE CARDS</p>
                  <p className="text-2xl font-bold">{activeCardsCount}</p>
                </div>
                <CreditCard className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    PENDING APPLICATIONS
                  </p>
                  <p className="text-2xl font-bold">{pendingAppsCount}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">TOTAL BALANCE</p>
                  <p className="text-2xl font-bold">${totalBalance.toFixed(2)}</p>
                </div>
                <Wallet className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-card shadow-sm bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0">
          <div className="p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">Virtual Cards Made Easy</h3>
                <p className="text-blue-100 mb-4">
                  Create virtual cards for secure online payments, subscription management, and
                  more. Enhanced security and spending control.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    <span className="text-sm">Protected payments</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    <span className="text-sm">Worldwide acceptance</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <SlidersVertical className="h-5 w-5" />
                    <span className="text-sm">Spending limits</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    <span className="text-sm">Quick issuance</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Your Cards</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map((card) => {
              const isIssued = card.status === 'approved' || card.status === 'frozen';
              const displayNumber = isIssued ? card.cardNumber : '•••• •••• •••• ••••';
              const statusLabel =
                card.status === 'approved'
                  ? 'Active'
                  : card.status === 'pending'
                    ? 'Pending'
                    : card.status === 'frozen'
                      ? 'Frozen'
                      : 'Declined';
              return (
                <div key={card.id} className="relative group">
                  <div className="absolute top-2 right-2 z-10">
                    <div
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-transparent ${
                        card.status === 'declined'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : card.status === 'pending'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'bg-secondary text-secondary-foreground'
                      }`}
                    >
                      {statusLabel}
                    </div>
                  </div>

                  <div
                    onClick={() => setSelectedCard(card)}
                    className={`relative h-[220px] rounded-2xl text-white shadow-2xl transform transition-all duration-300 hover:scale-105 cursor-pointer overflow-hidden ${
                      card.status === 'declined' || card.status === 'frozen'
                        ? 'bg-gradient-to-br from-slate-900 to-gray-900'
                        : 'bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600'
                    }`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="absolute top-6 left-6 flex items-center gap-3">
                      <div className="w-12 h-10 bg-gradient-to-br from-amber-400 via-amber-300 to-amber-500 rounded-md flex items-center justify-center shadow-lg">
                        <div className="w-8 h-6 bg-gradient-to-br from-amber-600 to-amber-700 rounded-sm">
                          <div className="grid grid-cols-3 gap-0.5 p-0.5">
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                            <div className="h-0.5 bg-amber-800" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="absolute top-6 right-6">
                      <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-1.5">
                        <span className="text-xs font-bold tracking-wider">{card.network}</span>
                      </div>
                    </div>

                    <div className="absolute top-24 left-6 right-6">
                      <p className="text-sm text-white/60 mb-1 tracking-wider">CARD NUMBER</p>
                      <p className="text-2xl font-mono font-semibold tracking-wider drop-shadow-lg">
                        {displayNumber}
                      </p>
                    </div>

                    <div className="absolute bottom-6 left-6">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-white/80 text-xs">
                          <Zap className="h-3 w-3" />
                          <span>{card.status === 'pending' ? 'PENDING' : 'VIRTUAL'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="absolute bottom-0 right-0 w-32 h-32 opacity-10">
                      <svg viewBox="0 0 100 100" className="w-full h-full">
                        <circle cx="50" cy="50" r="40" fill="none" stroke="white" strokeWidth="2" />
                        <circle cx="50" cy="50" r="30" fill="none" stroke="white" strokeWidth="1" />
                        <circle cx="50" cy="50" r="20" fill="none" stroke="white" strokeWidth="1" />
                      </svg>
                    </div>
                  </div>

                  <div className="mt-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">Account</span>
                        <span className="text-sm font-mono">{card.accountNumber}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">Daily Limit</span>
                        <span className="text-sm font-semibold">${card.dailyLimit.toFixed(2)}</span>
                      </div>
                      <div className="pt-2 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Requested: {card.requestedAt}
                        </p>
                        <span className="text-xs font-semibold capitalize text-gray-600 dark:text-gray-300">
                          {statusLabel}
                        </span>
                      </div>
                      {card.status === 'declined' && card.declineReason && (
                        <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 px-2.5 py-1.5 text-xs text-red-700 dark:text-red-300">
                          Reason: {card.declineReason}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">{selectedCard.label}</h3>
                <p className="text-xs text-muted-foreground">
                  {selectedCard.network} · {selectedCard.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Card Number</p>
                  <p className="font-mono font-medium">
                    {selectedCard.status === 'approved' || selectedCard.status === 'frozen'
                      ? selectedCard.cardNumber
                      : '•••• •••• •••• ••••'}
                  </p>
                </div>
                {(selectedCard.status === 'approved' || selectedCard.status === 'frozen') && (
                  <button
                    type="button"
                    onClick={() => handleCopyNumber(selectedCard)}
                    className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-2.5 py-1 text-xs hover:bg-accent"
                  >
                    {copiedId === selectedCard.id ? (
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
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Expiry</p>
                  <p className="font-mono font-medium">
                    {selectedCard.status === 'approved' || selectedCard.status === 'frozen'
                      ? selectedCard.expiry
                      : '••/••'}
                  </p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">CVV</p>
                  <p className="font-mono font-medium">
                    {selectedCard.status === 'approved' || selectedCard.status === 'frozen'
                      ? selectedCard.cvv
                      : '•••'}
                  </p>
                </div>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Cardholder</p>
                <p className="font-medium">{selectedCard.holderName}</p>
              </div>
              {selectedCard.status === 'declined' && selectedCard.declineReason && (
                <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-3 text-xs text-red-700 dark:text-red-300">
                  <p className="font-semibold mb-1">Decline Reason</p>
                  <p>{selectedCard.declineReason}</p>
                </div>
              )}
            </div>

            <div className="flex justify-between gap-2 pt-2">
              {(selectedCard.status === 'approved' || selectedCard.status === 'frozen') ? (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFreezeCard(selectedCard.id);
                    setSelectedCard((prev) =>
                      prev
                        ? { ...prev, status: prev.status === 'frozen' ? 'approved' : 'frozen' }
                        : null
                    );
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  <Snowflake className="h-4 w-4" />
                  {selectedCard.status === 'frozen' ? 'Unfreeze Card' : 'Freeze Card'}
                </button>
              ) : (
                <span className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize bg-secondary text-secondary-foreground">
                  Status: {selectedCard.status}
                </span>
              )}
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-sm font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {showApplyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowApplyModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border bg-card text-card-foreground shadow-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Apply for Virtual Card</h3>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium" htmlFor="card-account">
                  Linked Account
                </label>
                <select
                  id="card-account"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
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
                <label className="text-sm font-medium" htmlFor="card-network">
                  Card Network
                </label>
                <select
                  id="card-network"
                  value={network}
                  onChange={(e) => setNetwork(e.target.value as 'VISA' | 'MASTERCARD')}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="VISA">VISA</option>
                  <option value="MASTERCARD">MASTERCARD</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="card-limit">
                  Daily Spending Limit (USD)
                </label>
                <input
                  id="card-limit"
                  type="number"
                  min="100"
                  required
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium" htmlFor="card-label">
                  Card Nickname
                </label>
                <input
                  id="card-label"
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-sm font-medium"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

interface KycViewProps {
  kyc: KycInfo;
  profile: MemberProfile;
  onUpdateKyc: (payload: { kyc: Partial<KycInfo>; profile: Partial<MemberProfile> }) => void;
}

export function KycView({ kyc, profile, onUpdateKyc }: KycViewProps) {
  const isApproved = kyc.status === 'Approved';
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const [ssn, setSsn] = useState(kyc.ssn);
  const [address1, setAddress1] = useState(profile.addressLine1);
  const [address2, setAddress2] = useState(profile.addressLine2);
  const [city, setCity] = useState(profile.city);
  const [stateVal, setStateVal] = useState(profile.state);
  const [zip, setZip] = useState(profile.zipCode);
  const [country, setCountry] = useState(profile.country || 'United States');
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isApproved) return;
    onUpdateKyc({
      kyc: { ssn },
      profile: {
        addressLine1: address1,
        addressLine2: address2,
        city,
        state: stateVal,
        zipCode: zip,
        country,
        phone,
        email,
      },
    });
  };

  return (
    <div className="w-full">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="h-6 w-6" />
              KYC Verification
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Complete your Know Your Customer verification to access all features.
            </p>
          </div>
          <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent text-primary-foreground hover:bg-primary/80 bg-green-500">
            {kyc.status}
          </div>
        </div>
      </header>

      <div className="space-y-6 px-6 pb-8">
        <div className="rounded-lg border text-card-foreground shadow-sm bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
          <div className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              <p className="text-green-800 dark:text-green-200">
                Your KYC verification has been approved on {kyc.approvedDate}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6">
              <div className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Social Security Number
              </div>
            </div>
            <div className="p-6 pt-0 space-y-4">
              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="ssn"
                >
                  SSN
                </label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                  id="ssn"
                  placeholder="XXX-XX-XXXX"
                  disabled={isApproved}
                  maxLength={11}
                  type="text"
                  value={ssn}
                  onChange={(e) => setSsn(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Format: XXX-XX-XXXX (Optional)
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6">
              <div className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                <FileText className="h-5 w-5" />
                ID Card Upload
              </div>
            </div>
            <div className="p-6 pt-0 space-y-4">
              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="id_card_front"
                >
                  Front of ID Card *
                </label>
                <div className="mt-2">
                  <div className="border-2 border-dashed rounded-lg p-6 text-center">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <input
                      ref={frontInputRef}
                      id="id_card_front"
                      accept="image/*"
                      disabled={isApproved}
                      className="hidden"
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUpdateKyc({ kyc: { frontFileName: file.name }, profile: {} });
                      }}
                    />
                    <button
                      type="button"
                      disabled={isApproved}
                      onClick={() => frontInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                    >
                      Upload Front
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="id_card_back"
                >
                  Back of ID Card *
                </label>
                <div className="mt-2">
                  <div className="border-2 border-dashed rounded-lg p-6 text-center">
                    <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <input
                      ref={backInputRef}
                      id="id_card_back"
                      accept="image/*"
                      disabled={isApproved}
                      className="hidden"
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUpdateKyc({ kyc: { backFileName: file.name }, profile: {} });
                      }}
                    />
                    <button
                      type="button"
                      disabled={isApproved}
                      onClick={() => backInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                    >
                      Upload Back
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6">
              <div className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Address
              </div>
            </div>
            <div className="p-6 pt-0 space-y-4">
              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="address_line1"
                >
                  Address Line 1 *
                </label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                  id="address_line1"
                  disabled={isApproved}
                  required
                  value={address1}
                  onChange={(e) => setAddress1(e.target.value)}
                />
              </div>

              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="address_line2"
                >
                  Address Line 2
                </label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                  id="address_line2"
                  disabled={isApproved}
                  value={address2}
                  onChange={(e) => setAddress2(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    htmlFor="city"
                  >
                    City *
                  </label>
                  <input
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                    id="city"
                    disabled={isApproved}
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    htmlFor="state"
                  >
                    State *
                  </label>
                  <input
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                    id="state"
                    disabled={isApproved}
                    required
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    htmlFor="zip_code"
                  >
                    Zip Code *
                  </label>
                  <input
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                    id="zip_code"
                    disabled={isApproved}
                    required
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    htmlFor="country"
                  >
                    Country *
                  </label>
                  <input
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                    id="country"
                    disabled={isApproved}
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6">
              <div className="text-2xl font-semibold leading-none tracking-tight flex items-center gap-2">
                <User className="h-5 w-5" />
                Contact Information
              </div>
            </div>
            <div className="p-6 pt-0 space-y-4">
              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="phone_number"
                >
                  Phone Number *
                </label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                  id="phone_number"
                  placeholder="+1 (555) 123-4567"
                  disabled={isApproved}
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  htmlFor="email"
                >
                  Email *
                </label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm mt-1.5"
                  id="email"
                  disabled={isApproved}
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Email must match your account email
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
