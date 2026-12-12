export type MarketingPageId =
  | 'home'
  | 'about'
  | 'personal'
  | 'alerts'
  | 'loans'
  | 'grants'
  | 'contact';

export type AuthPageId = 'login' | 'signup';

export type PortalPageId =
  | 'dashboard'
  | 'accounts'
  | 'transaction-history'
  | 'cards'
  | 'kyc'
  | 'deposit'
  | 'transfers'
  | 'wire-transfer'
  | 'pending-transactions'
  | 'notifications'
  | 'profile'
  | 'support';

export type AdminPageId = 'admin' | 'admin-login';

export type PageId = MarketingPageId | AuthPageId | PortalPageId | AdminPageId;

export interface PageNavigateProps {
  onNavigate: (page: PageId) => void;
  onUnavailableRoute: (label: string, path: string) => void;
}

export const PORTAL_PAGES: ReadonlySet<PageId> = new Set<PageId>([
  'dashboard',
  'accounts',
  'transaction-history',
  'cards',
  'kyc',
  'deposit',
  'transfers',
  'wire-transfer',
  'pending-transactions',
  'notifications',
  'profile',
  'support',
]);

export const AUTH_PAGES: ReadonlySet<PageId> = new Set<PageId>(['login', 'signup']);

export function isPortalPage(page: PageId): page is PortalPageId {
  return PORTAL_PAGES.has(page);
}

export function isAuthPage(page: PageId): page is AuthPageId {
  return AUTH_PAGES.has(page);
}

export function isAdminPage(page: PageId): page is AdminPageId {
  return page === 'admin' || page === 'admin-login';
}

export const PAGE_PATH: Record<PageId, string> = {
  home: '/',
  about: '/about',
  personal: '/chart',
  alerts: '/alerts',
  loans: '/send-money',
  grants: '/grants',
  contact: '/contact',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  accounts: '/accounts',
  'transaction-history': '/transaction-history',
  cards: '/cards',
  kyc: '/kyc',
  deposit: '/deposit',
  transfers: '/transfers',
  'wire-transfer': '/wire-transfer',
  'pending-transactions': '/pending-transactions',
  notifications: '/notifications',
  profile: '/profile',
  support: '/support',
  admin: '/admin',
  'admin-login': '/admin-login',
};

export const PAGE_TITLES: Record<PageId, string> = {
  home: 'Valtier Financial Group',
  about: 'Valtier Financial Group | About',
  personal: 'Valtier Financial Group | Personal Banking',
  alerts: 'Valtier Financial Group | Business Banking',
  loans: 'Valtier Financial Group | Loans & Credit',
  grants: 'Valtier Financial Group | Grants & Aid',
  contact: 'Valtier Financial Group | Contact',
  login: 'Login - Valtier Financial Group',
  signup: 'Sign Up - Valtier Financial Group',
  dashboard: 'Dashboard | Valtier Financial Group',
  accounts: 'Accounts | Valtier Financial Group',
  'transaction-history': 'Transaction History | Valtier Financial Group',
  cards: 'Virtual Cards | Valtier Financial Group',
  kyc: 'KYC Verification | Valtier Financial Group',
  deposit: 'Deposit Funds | Valtier Financial Group',
  transfers: 'Transfers | Valtier Financial Group',
  'wire-transfer': 'Wire Transfer | Valtier Financial Group',
  'pending-transactions': 'Pending Transactions | Valtier Financial Group',
  notifications: 'Notifications | Valtier Financial Group',
  profile: 'Profile & Security | Valtier Financial Group',
  support: 'Help & Support Center | Valtier Financial Group',
  admin: 'Admin Control Center | Valtier Financial Group',
  'admin-login': 'Admin Sign In | Valtier Financial Group',
};

export function mapPathToPage(pathname: string): PageId | null {
  const cleaned = pathname.replace(/^#/, '').trim();
  const withLeadingSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const normalized = withLeadingSlash.replace(/\/+$/, '').toLowerCase() || '/';

  if (normalized === '/') return 'home';
  if (normalized === '/about') return 'about';
  if (normalized === '/chart' || normalized === '/personal') return 'personal';
  if (normalized === '/alerts' || normalized === '/business') return 'alerts';
  if (normalized === '/send-money' || normalized === '/loans') return 'loans';
  if (normalized === '/grants') return 'grants';
  if (normalized === '/contact') return 'contact';
  if (normalized === '/login') return 'login';
  if (normalized === '/signup' || normalized === '/register') return 'signup';
  if (normalized === '/dashboard' || normalized === '/apps') return 'dashboard';
  if (normalized === '/accounts') return 'accounts';
  if (normalized === '/transaction-history' || normalized === '/transactions') {
    return 'transaction-history';
  }
  if (normalized === '/cards' || normalized === '/dashboard/cards') return 'cards';
  if (normalized === '/kyc' || normalized === '/verify') return 'kyc';
  if (normalized === '/deposit') return 'deposit';
  if (normalized === '/transfers') return 'transfers';
  if (normalized === '/wire-transfer') return 'wire-transfer';
  if (normalized === '/pending-transactions' || normalized === '/pending') {
    return 'pending-transactions';
  }
  if (normalized === '/notifications') return 'notifications';
  if (normalized === '/profile') return 'profile';
  if (normalized === '/support' || normalized === '/help') return 'support';
  if (normalized === '/admin-login' || normalized === '/admin/login') return 'admin-login';
  if (normalized === '/admin' || normalized.startsWith('/admin/')) return 'admin';

  return null;
}

export function getPageFromLocation(): PageId {
  const pathPage = mapPathToPage(window.location.pathname);
  if (pathPage && window.location.pathname !== '/') {
    return pathPage;
  }
  // Gracefully support legacy hash bookmarks on root path only
  const hash = window.location.hash;
  if (hash && hash.startsWith('#/')) {
    const mapped = mapPathToPage(hash);
    if (mapped) return mapped;
  }
  return pathPage ?? 'home';
}
