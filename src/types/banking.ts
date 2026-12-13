export interface BankAccount {
  id: string;
  name: string;
  type: 'Savings' | 'Checking' | 'Business' | 'Investment';
  accountNumber: string;
  maskedNumber: string;
  routingNumber: string;
  iban: string;
  swift: string;
  balance: number;
  status: 'Active' | 'Frozen';
  freezeReason?: string;
  openedAt: string;
}

export type TransactionType =
  | 'deposit'
  | 'payment'
  | 'transfer'
  | 'withdrawal'
  | 'wire transfer';

export type TransactionStatus = 'approved' | 'pending' | 'declined';

export interface BankTransaction {
  id: string;
  type: TransactionType;
  amount: number; // positive for credit, negative for debit
  status: TransactionStatus;
  category: string;
  date: string;
  dateShort: string;
  description: string;
  accountId: string;
  fromAccount?: string;
  toAccount?: string;
  senderEmail?: string;
  recipientEmail?: string;
  bankName?: string;
  reference?: string;
  declineReason?: string;
}

export interface VirtualCard {
  id: string;
  network: 'VISA' | 'MASTERCARD';
  cardNumber: string;
  expiry: string;
  cvv: string;
  accountNumber: string;
  accountId: string;
  holderName: string;
  dailyLimit: number;
  balance: number;
  status: 'approved' | 'pending' | 'frozen' | 'declined';
  declineReason?: string;
  requestedAt: string;
  label: string;
}

export interface PortalNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
}

export interface SupportTicket {
  id: string;
  name: string;
  email: string;
  phone: string;
  category: string;
  priority: 'Normal' | 'Urgent';
  subject: string;
  message: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: string;
  adminReply?: string;
}

export interface MemberProfile {
  firstName: string;
  lastName: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  dateOfBirth: string;
  clientNumber: string;
  transferPin: string;
  avatarUrl?: string;
}

export interface KycInfo {
  status: 'Approved' | 'Pending Review' | 'Action Required';
  approvedDate: string;
  ssn: string;
  frontFileName: string;
  backFileName: string;
}

export type MemberAccountStatus = 'Active' | 'Suspended' | 'Pending';
export type UserRole = 'member' | 'admin';

export interface AdminAuditLog {
  id: string;
  adminEmail: string;
  action: string;
  targetMemberId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface BankingPortalState {
  isAuthenticated: boolean;
  profile: MemberProfile;
  accounts: BankAccount[];
  primaryAccountId: string;
  transactions: BankTransaction[];
  cards: VirtualCard[];
  notifications: PortalNotification[];
  tickets: SupportTicket[];
  kyc: KycInfo;
  dailyLimit: number;
}

export interface MemberRecord extends BankingPortalState {
  id: string;
  role?: UserRole;
  memberStatus: MemberAccountStatus;
  createdAt: string;
}

export interface CryptoDepositAddress {
  id: string;
  name: string;
  ticker: string;
  network: string;
  address: string;
  memoTag?: string;
  minDeposit: number;
  instructions?: string;
  active: boolean;
  updatedAt: string;
}

export interface PlatformState {
  members: MemberRecord[];
  activeMemberId: string;
  cryptoAddresses: CryptoDepositAddress[];
}

export const VALTIER_BANK_NAME = 'Valtier Financial Group';
export const VALTIER_BANK_ADDRESS = '350 Fifth Avenue, Suite 4200, New York, NY 10118, USA';
export const VALTIER_ROUTING_NUMBER = '251480576';
export const VALTIER_SWIFT = 'VALTUS33';

export function formatAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`;
  }
  return accountNumber;
}

export function formatIbanFromAccount(accountNumber: string): string {
  const digits = accountNumber.replace(/\D/g, '').padStart(10, '4');
  const tail8 = digits.slice(-8);
  return `US89 VALT 2514 8057 ${tail8.slice(0, 4)} ${tail8.slice(4)}`;
}

export function generateUniqueAccountNumber(prefix = '40'): string {
  const cleanPrefix = prefix.replace(/\D/g, '').slice(0, 2).padEnd(2, '4');
  let rest = '';
  for (let i = 0; i < 8; i += 1) {
    rest += Math.floor(Math.random() * 10);
  }
  return `${cleanPrefix}${rest}`;
}

export function deriveDeterministicAccountNumber(seed: string, prefix = '40'): string {
  const cleanPrefix = prefix.replace(/\D/g, '').slice(0, 2).padEnd(2, '4');
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = (hash >>> 0).toString().padStart(8, '7').slice(-8);
  return `${cleanPrefix}${unsigned}`;
}

export const STORAGE_KEY = 'valtier_portal_state_v1';
export const PLATFORM_STORAGE_KEY = 'valtier_platform_state_v2';

export const DEFAULT_PORTAL_STATE: BankingPortalState = {
  isAuthenticated: false,
  dailyLimit: 500000,
  primaryAccountId: 'a1',
  profile: {
    firstName: 'Demo',
    lastName: 'User',
    fullName: 'Demo User',
    username: 'demouser',
    email: 'demo@valtierfingroup.com',
    phone: '',
    addressLine1: '350 Fifth Avenue, Suite 4200',
    addressLine2: '',
    city: 'New York',
    state: 'NY',
    zipCode: '10118',
    country: 'United States',
    dateOfBirth: '1990-01-01',
    clientNumber: 'C-482910',
    transferPin: '1234',
  },
  accounts: [
    {
      id: 'a1',
      name: 'Savings',
      type: 'Savings',
      accountNumber: '4082910421',
      maskedNumber: '**** 0421',
      routingNumber: VALTIER_ROUTING_NUMBER,
      iban: 'US89 VALT 2514 8057 8291 0421',
      swift: VALTIER_SWIFT,
      balance: 25000,
      status: 'Active',
      openedAt: '2024-03-14',
    },
    {
      id: 'a2',
      name: 'Checking',
      type: 'Checking',
      accountNumber: '4182911184',
      maskedNumber: '**** 1184',
      routingNumber: VALTIER_ROUTING_NUMBER,
      iban: 'US89 VALT 2514 8057 8291 1184',
      swift: VALTIER_SWIFT,
      balance: 8500,
      status: 'Active',
      openedAt: '2024-05-02',
    },
    {
      id: 'a3',
      name: 'Business',
      type: 'Business',
      accountNumber: '4282912290',
      maskedNumber: '**** 2290',
      routingNumber: VALTIER_ROUTING_NUMBER,
      iban: 'US89 VALT 2514 8057 8291 2290',
      swift: VALTIER_SWIFT,
      balance: 14750,
      status: 'Active',
      openedAt: '2024-09-18',
    },
  ],
  transactions: [
    {
      id: '#x1',
      type: 'deposit',
      amount: 5000,
      status: 'approved',
      category: 'Income',
      date: 'Dec 10, 2026, 09:15 AM',
      dateShort: '12/10/2026',
      description: 'Deposit',
      accountId: 'a1',
      toAccount: 'Savings (**** 0421)',
      reference: 'VFG-DEP-20261210-01',
    },
    {
      id: '#x2',
      type: 'payment',
      amount: -450,
      status: 'approved',
      category: 'Bills',
      date: 'Dec 08, 2026, 09:15 AM',
      dateShort: '12/08/2026',
      description: 'Electric bill',
      accountId: 'a2',
      fromAccount: 'Checking (**** 1184)',
      toAccount: 'Metro Power Utility',
      reference: 'VFG-PAY-20261208-02',
    },
    {
      id: '#x3',
      type: 'transfer',
      amount: -7000,
      status: 'pending',
      category: 'Transfer',
      date: 'Dec 05, 2026, 09:15 AM',
      dateShort: '12/05/2026',
      description: 'Transfer Received',
      accountId: 'a1',
      fromAccount: 'Savings (**** 0421)',
      toAccount: 'External Beneficiary (**** 8841)',
      senderEmail: 'settlements@valtierfingroup.com',
      reference: 'VFG-TRF-20261205-03',
    },
    {
      id: '#x4',
      type: 'withdrawal',
      amount: -1200,
      status: 'approved',
      category: 'Shopping',
      date: 'Dec 02, 2026, 09:15 AM',
      dateShort: '12/02/2026',
      description: 'ATM withdrawal',
      accountId: 'a2',
      fromAccount: 'Checking (**** 1111)',
      reference: 'VFG-ATM-20261202-04',
    },
    {
      id: '#x5',
      type: 'deposit',
      amount: 12000,
      status: 'approved',
      category: 'Income',
      date: 'Nov 27, 2026, 09:15 AM',
      dateShort: '11/27/2026',
      description: 'Client payment',
      accountId: 'a3',
      toAccount: 'Business (**** 2222)',
      reference: 'VFG-DEP-20261127-05',
    },
    {
      id: '#x6',
      type: 'wire transfer',
      amount: -3000,
      status: 'approved',
      category: 'Transfer',
      date: 'Nov 21, 2026, 09:15 AM',
      dateShort: '11/21/2026',
      description: 'Wire transfer',
      accountId: 'a3',
      fromAccount: 'Business (**** 2222)',
      toAccount: 'Global Partner Account',
      recipientEmail: 'partner@example.com',
      bankName: 'Zurich Commercial Bank',
      reference: 'VFG-WIR-20261121-06',
    },
  ],
  cards: [
    {
      id: 'card-1',
      network: 'VISA',
      cardNumber: '4000000000001234',
      expiry: '11/29',
      cvv: '842',
      accountNumber: '4082910421',
      accountId: 'a1',
      holderName: 'Demo User',
      dailyLimit: 100000,
      balance: 25000,
      status: 'approved',
      requestedAt: '11/1/2026',
      label: 'Primary Virtual Visa',
    },
  ],
  notifications: [
    {
      id: 'n1',
      title: 'Deposit received',
      message: 'Your deposit of $5,000.00 was approved.',
      date: '12/10/2026, 9:15:00 AM',
      read: false,
    },
    {
      id: 'n2',
      title: 'Welcome',
      message: 'Welcome to Valtier Financial Group.',
      date: '11/11/2026, 9:15:00 AM',
      read: true,
    },
  ],
  tickets: [],
  kyc: {
    status: 'Approved',
    approvedDate: '11/12/2026',
    ssn: '***-**-4821',
    frontFileName: 'government_id_front.jpg',
    backFileName: 'government_id_back.jpg',
  },
};

export const DEFAULT_MEMBERS: MemberRecord[] = [
  {
    ...DEFAULT_PORTAL_STATE,
    id: 'mem-1',
    memberStatus: 'Active',
    createdAt: '2024-03-14',
  },
  {
    id: 'mem-2',
    memberStatus: 'Active',
    createdAt: '2025-02-19',
    isAuthenticated: false,
    dailyLimit: 250000,
    primaryAccountId: 'm2-a1',
    profile: {
      firstName: 'Sarah',
      lastName: 'Morris',
      fullName: 'Sarah Morris',
      username: 'sarahmorris',
      email: 'sarah.morris@example.com',
      phone: '+1 (212) 555-0194',
      addressLine1: '420 Madison Ave, Suite 900',
      addressLine2: '',
      city: 'New York',
      state: 'NY',
      zipCode: '10017',
      country: 'United States',
      dateOfBirth: '1988-07-22',
      clientNumber: 'C-104821',
      transferPin: '4821',
    },
    accounts: [
      {
        id: 'm2-a1',
        name: 'Savings',
        type: 'Savings',
        accountNumber: '1000048210',
        maskedNumber: '**** 8210',
        routingNumber: '251480576',
        iban: 'US89 VALT 2514 8057 6004 8210',
        swift: 'VALTUS33',
        balance: 64200,
        status: 'Active',
        openedAt: '2025-02-19',
      },
      {
        id: 'm2-a2',
        name: 'Checking',
        type: 'Checking',
        accountNumber: '1000048211',
        maskedNumber: '**** 8211',
        routingNumber: '251480576',
        iban: 'US89 VALT 2514 8057 6004 8211',
        swift: 'VALTUS33',
        balance: 19350,
        status: 'Active',
        openedAt: '2025-02-19',
      },
    ],
    transactions: [
      {
        id: '#x101',
        type: 'deposit',
        amount: 18500,
        status: 'approved',
        category: 'Income',
        date: 'Dec 09, 2026, 02:30 PM',
        dateShort: '12/09/2026',
        description: 'Retainer wire credit',
        accountId: 'm2-a1',
        toAccount: 'Savings (**** 8210)',
        reference: 'VFG-DEP-20261209-101',
      },
      {
        id: '#x102',
        type: 'wire transfer',
        amount: -12500,
        status: 'pending',
        category: 'Transfer',
        date: 'Dec 11, 2026, 10:05 AM',
        dateShort: '12/11/2026',
        description: 'Property escrow wire',
        accountId: 'm2-a1',
        fromAccount: 'Savings (**** 8210)',
        toAccount: 'First Title Escrow (**** 9901)',
        bankName: 'First Republic Escrow',
        recipientEmail: 'escrow@firsttitle.example',
        reference: 'VFG-WIR-20261211-102',
      },
    ],
    cards: [
      {
        id: 'card-m2-1',
        network: 'MASTERCARD',
        cardNumber: '5425190022108831',
        expiry: '08/30',
        cvv: '319',
        accountNumber: '1000048211',
        accountId: 'm2-a2',
        holderName: 'Sarah Morris',
        dailyLimit: 25000,
        balance: 19350,
        status: 'pending',
        requestedAt: '12/10/2026',
        label: 'Travel Expense Card',
      },
    ],
    notifications: [
      {
        id: 'm2-n1',
        title: 'KYC Documents Received',
        message: 'Your identity documents are currently under compliance review.',
        date: '12/10/2026, 11:20:00 AM',
        read: false,
      },
    ],
    tickets: [
      {
        id: 'TKT-90412',
        name: 'Sarah Morris',
        email: 'sarah.morris@example.com',
        phone: '+1 (212) 555-0194',
        category: 'Transfers & Wire',
        priority: 'Urgent',
        subject: 'Expedite Escrow Wire Approval',
        message: 'Please review and release my $12,500 wire transfer to First Title Escrow before 4 PM EST.',
        status: 'Open',
        createdAt: '12/11/2026',
      },
    ],
    kyc: {
      status: 'Pending Review',
      approvedDate: '',
      ssn: '***-**-7710',
      frontFileName: 'passport_front.jpg',
      backFileName: 'utility_bill.pdf',
    },
  },
  {
    id: 'mem-3',
    memberStatus: 'Active',
    createdAt: '2025-08-04',
    isAuthenticated: false,
    dailyLimit: 750000,
    primaryAccountId: 'm3-a1',
    profile: {
      firstName: 'Marcus',
      lastName: 'Vance',
      fullName: 'Marcus Vance',
      username: 'mvance',
      email: 'marcus.vance@example.com',
      phone: '+44 20 7946 0821',
      addressLine1: '18 Bishopsgate',
      addressLine2: 'Floor 14',
      city: 'London',
      state: 'LDN',
      zipCode: 'EC2N 4BQ',
      country: 'United Kingdom',
      dateOfBirth: '1984-03-11',
      clientNumber: 'C-209344',
      transferPin: '9090',
    },
    accounts: [
      {
        id: 'm3-a1',
        name: 'Business',
        type: 'Business',
        accountNumber: '1000093440',
        maskedNumber: '**** 3440',
        routingNumber: '251480576',
        iban: 'US89 VALT 2514 8057 6009 3440',
        swift: 'VALTUS33',
        balance: 142800,
        status: 'Active',
        openedAt: '2025-08-04',
      },
      {
        id: 'm3-a2',
        name: 'Investment',
        type: 'Investment',
        accountNumber: '1000093441',
        maskedNumber: '**** 3441',
        routingNumber: '251480576',
        iban: 'US89 VALT 2514 8057 6009 3441',
        swift: 'VALTUS33',
        balance: 89500,
        status: 'Active',
        openedAt: '2025-09-12',
      },
    ],
    transactions: [
      {
        id: '#x201',
        type: 'deposit',
        amount: 45000,
        status: 'approved',
        category: 'Income',
        date: 'Dec 06, 2026, 04:10 PM',
        dateShort: '12/06/2026',
        description: 'Q4 advisory settlement',
        accountId: 'm3-a1',
        toAccount: 'Business (**** 3440)',
        reference: 'VFG-DEP-20261206-201',
      },
    ],
    cards: [
      {
        id: 'card-m3-1',
        network: 'VISA',
        cardNumber: '4532881044009912',
        expiry: '12/30',
        cvv: '604',
        accountNumber: '1000093440',
        accountId: 'm3-a1',
        holderName: 'Marcus Vance',
        dailyLimit: 150000,
        balance: 142800,
        status: 'approved',
        requestedAt: '09/15/2025',
        label: 'Corporate Executive Visa',
      },
    ],
    notifications: [
      {
        id: 'm3-n1',
        title: 'Settlement Cleared',
        message: 'Your $45,000.00 Q4 advisory settlement has cleared.',
        date: '12/06/2026, 4:10:00 PM',
        read: true,
      },
    ],
    tickets: [],
    kyc: {
      status: 'Approved',
      approvedDate: '08/06/2025',
      ssn: '***-**-9104',
      frontFileName: 'uk_passport_scan.jpg',
      backFileName: 'residence_proof.pdf',
    },
  },
];

export const DEFAULT_PLATFORM_STATE: PlatformState = {
  members: DEFAULT_MEMBERS,
  activeMemberId: 'mem-1',
  cryptoAddresses: [],
};

function sanitizeMember(m: Partial<MemberRecord>, fallback: MemberRecord): MemberRecord {
  return {
    ...fallback,
    ...m,
    profile: { ...fallback.profile, ...(m.profile ?? {}) },
    kyc: { ...fallback.kyc, ...(m.kyc ?? {}) },
    accounts:
      Array.isArray(m.accounts) && m.accounts.length > 0 ? m.accounts : fallback.accounts,
    transactions: Array.isArray(m.transactions) ? m.transactions : fallback.transactions,
    cards: Array.isArray(m.cards) ? m.cards : fallback.cards,
    notifications: Array.isArray(m.notifications) ? m.notifications : fallback.notifications,
    tickets: Array.isArray(m.tickets) ? m.tickets : fallback.tickets,
  };
}

export function loadPlatformState(): PlatformState {
  try {
    const rawV2 = localStorage.getItem(PLATFORM_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<PlatformState>;
      if (Array.isArray(parsed.members) && parsed.members.length > 0) {
        const members = parsed.members.map((m, idx) =>
          sanitizeMember(m, DEFAULT_MEMBERS[idx] ?? DEFAULT_MEMBERS[0])
        );
        const activeId = members.some((m) => m.id === parsed.activeMemberId)
          ? (parsed.activeMemberId as string)
          : members[0].id;
        const cryptoAddresses = Array.isArray(parsed.cryptoAddresses)
          ? parsed.cryptoAddresses
          : [];
        return { members, activeMemberId: activeId, cryptoAddresses };
      }
    }

    // Migrate legacy single-user state if present
    const legacyRaw = localStorage.getItem(STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<BankingPortalState>;
      const migratedPrimary = sanitizeMember(
        { ...legacy, id: 'mem-1', memberStatus: 'Active', createdAt: '2024-03-14' },
        DEFAULT_MEMBERS[0]
      );
      return {
        members: [migratedPrimary, ...DEFAULT_MEMBERS.slice(1)],
        activeMemberId: 'mem-1',
        cryptoAddresses: [],
      };
    }

    return DEFAULT_PLATFORM_STATE;
  } catch {
    return DEFAULT_PLATFORM_STATE;
  }
}

export function savePlatformState(state: PlatformState): void {
  try {
    localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateLabel(dateInput?: Date | string): {
  full: string;
  short: string;
  locale: string;
} {
  let d: Date;
  if (dateInput instanceof Date) {
    d = Number.isNaN(dateInput.getTime()) ? new Date() : dateInput;
  } else if (typeof dateInput === 'string' && dateInput.trim()) {
    const parsed = new Date(dateInput);
    d = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  } else {
    d = new Date();
  }
  const full = d.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const short = `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  const locale = d.toLocaleString('en-US');
  return { full, short, locale };
}

export function toDateTimeLocalValue(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatNow(): { full: string; short: string; locale: string } {
  return formatDateLabel(new Date());
}

export const DEFAULT_AVATAR_SRC =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><rect width='40' height='40' fill='%23e5e7eb'/><circle cx='20' cy='15' r='7' fill='%239ca3af'/><path d='M6 38c2-9 9-12 14-12s12 3 14 12z' fill='%239ca3af'/></svg>";

export function isSafeAvatarUrl(url?: string | null): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return true;
  return false;
}

export function isSafeDocumentUrl(url?: string | null): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^blob:/i.test(trimmed)) return true;
  if (/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

export function isStoredKycObjectPath(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.startsWith('/')) return false;
  return /^[a-zA-Z0-9_-]+\/kyc-(front|back)-\d+\.(jpg|jpeg|png|webp|pdf)$/i.test(trimmed);
}

export function formatKycDocumentLabel(value?: string | null): string {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (isStoredKycObjectPath(trimmed)) {
    const ext = trimmed.split('.').pop()?.toUpperCase() || 'FILE';
    return `Stored in Vault (${ext})`;
  }
  if (/^data:application\/pdf;base64,/i.test(trimmed)) {
    return 'Uploaded Document (PDF)';
  }
  if (/^data:image\/(jpeg|png|webp);base64,/i.test(trimmed)) {
    const match = trimmed.match(/^data:image\/(jpeg|png|webp);/i);
    return `Uploaded Image (${(match?.[1] || 'IMG').toUpperCase()})`;
  }
  return trimmed;
}
