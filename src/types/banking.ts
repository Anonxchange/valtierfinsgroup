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
  status: 'approved' | 'pending' | 'frozen';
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
}

export interface KycInfo {
  status: 'Approved' | 'Pending Review' | 'Action Required';
  approvedDate: string;
  ssn: string;
  frontFileName: string;
  backFileName: string;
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

export const STORAGE_KEY = 'valtier_portal_state_v1';

export const DEFAULT_PORTAL_STATE: BankingPortalState = {
  isAuthenticated: false,
  dailyLimit: 500000,
  primaryAccountId: 'a1',
  profile: {
    firstName: 'Demo',
    lastName: 'User',
    fullName: 'Demo User',
    username: 'demouser',
    email: 'demo@example.com',
    phone: '',
    addressLine1: '1 Sample Street',
    addressLine2: '',
    city: 'New York',
    state: 'NY',
    zipCode: '10170',
    country: 'United States',
    dateOfBirth: '1990-01-01',
    clientNumber: 'C-000000',
    transferPin: '1234',
  },
  accounts: [
    {
      id: 'a1',
      name: 'Savings',
      type: 'Savings',
      accountNumber: '1000000000',
      maskedNumber: '**** 0000',
      routingNumber: '251480576',
      iban: 'US89 VALT 2514 8057 6000 0000',
      swift: 'VALTUS33',
      balance: 25000,
      status: 'Active',
      openedAt: '2024-03-14',
    },
    {
      id: 'a2',
      name: 'Checking',
      type: 'Checking',
      accountNumber: '1000001111',
      maskedNumber: '**** 1111',
      routingNumber: '251480576',
      iban: 'US89 VALT 2514 8057 6000 1111',
      swift: 'VALTUS33',
      balance: 8500,
      status: 'Active',
      openedAt: '2024-05-02',
    },
    {
      id: 'a3',
      name: 'Business',
      type: 'Business',
      accountNumber: '1000002222',
      maskedNumber: '**** 2222',
      routingNumber: '251480576',
      iban: 'US89 VALT 2514 8057 6000 2222',
      swift: 'VALTUS33',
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
      toAccount: 'Savings (**** 0000)',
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
      fromAccount: 'Checking (**** 1111)',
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
      fromAccount: 'Savings (**** 0000)',
      toAccount: 'External Beneficiary (**** 8841)',
      senderEmail: 'sample.sender@example.com',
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
      accountNumber: '1000000000',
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

export function loadPortalState(): BankingPortalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTAL_STATE;
    const parsed = JSON.parse(raw) as Partial<BankingPortalState>;
    return {
      ...DEFAULT_PORTAL_STATE,
      ...parsed,
      profile: {
        ...DEFAULT_PORTAL_STATE.profile,
        ...(parsed.profile ?? {}),
      },
      kyc: {
        ...DEFAULT_PORTAL_STATE.kyc,
        ...(parsed.kyc ?? {}),
      },
      accounts:
        Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : DEFAULT_PORTAL_STATE.accounts,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : DEFAULT_PORTAL_STATE.transactions,
      cards: Array.isArray(parsed.cards) ? parsed.cards : DEFAULT_PORTAL_STATE.cards,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : DEFAULT_PORTAL_STATE.notifications,
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : DEFAULT_PORTAL_STATE.tickets,
    };
  } catch {
    return DEFAULT_PORTAL_STATE;
  }
}

export function savePortalState(state: BankingPortalState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

export function formatNow(): { full: string; short: string; locale: string } {
  const now = new Date();
  const full = now.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const short = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
  const locale = now.toLocaleString('en-US');
  return { full, short, locale };
}
