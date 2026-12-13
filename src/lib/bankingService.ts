import {
  AdminAuditLog,
  BankAccount,
  BankTransaction,
  CryptoDepositAddress,
  MemberAccountStatus,
  MemberRecord,
  PlatformState,
  PortalNotification,
  SupportTicket,
  TransactionStatus,
  TransactionType,
  UserRole,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  VirtualCard,
  deriveDeterministicAccountNumber,
  formatIbanFromAccount,
  isStoredKycObjectPath,
} from '../types/banking';
import { isSupabaseConfigured, supabase } from './supabase';

export type MemberRole = UserRole;

interface ProfileRow {
  id: string;
  auth_user_id: string | null;
  role: MemberRole;
  member_status: MemberAccountStatus;
  first_name: string;
  last_name: string;
  full_name: string;
  username: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
  date_of_birth: string;
  client_number: string;
  transfer_pin: string;
  daily_limit: number | string;
  primary_account_id: string | null;
  kyc_status: 'Approved' | 'Pending Review' | 'Action Required';
  kyc_approved_date: string;
  kyc_ssn: string;
  kyc_front_file: string;
  kyc_back_file: string;
  avatar_url?: string | null;
  created_at: string;
}

interface AccountRow {
  id: string;
  member_id: string;
  name: string;
  type: BankAccount['type'];
  account_number: string;
  masked_number: string;
  routing_number: string;
  iban: string;
  swift: string;
  balance: number | string;
  status: BankAccount['status'];
  freeze_reason?: string;
  opened_at: string;
}

interface TransactionRow {
  id: string;
  member_id: string;
  account_id: string | null;
  type: TransactionType;
  amount: number | string;
  status: TransactionStatus;
  category: string;
  date_label: string;
  date_short: string;
  description: string;
  from_account: string | null;
  to_account: string | null;
  sender_email: string | null;
  recipient_email: string | null;
  bank_name: string | null;
  reference: string | null;
  decline_reason?: string;
}

interface CardRow {
  id: string;
  member_id: string;
  account_id: string | null;
  network: VirtualCard['network'];
  card_number: string;
  expiry: string;
  cvv: string;
  account_number: string;
  holder_name: string;
  daily_limit: number | string;
  balance: number | string;
  status: VirtualCard['status'];
  requested_at: string;
  label: string;
  decline_reason?: string;
}

interface NotificationRow {
  id: string;
  member_id: string;
  title: string;
  message: string;
  date_label: string;
  read: boolean;
}

interface TicketRow {
  id: string;
  member_id: string;
  name: string;
  email: string;
  phone: string;
  category: string;
  priority: SupportTicket['priority'];
  subject: string;
  message: string;
  status: SupportTicket['status'];
  admin_reply: string | null;
  created_at_label: string;
}

interface CryptoAddressRow {
  id: string;
  name: string;
  ticker: string;
  network: string;
  address: string;
  memo_tag: string;
  min_deposit: number | string;
  instructions: string;
  active: boolean;
  updated_at: string;
}

function toNumber(v: number | string | null | undefined): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function mapProfileToRow(m: MemberRecord): Omit<ProfileRow, 'auth_user_id' | 'created_at'> {
  return {
    id: m.id,
    role: m.role ?? 'member',
    member_status: m.memberStatus,
    first_name: m.profile.firstName,
    last_name: m.profile.lastName,
    full_name: m.profile.fullName,
    username: m.profile.username,
    email: m.profile.email,
    phone: m.profile.phone,
    address_line1: m.profile.addressLine1,
    address_line2: m.profile.addressLine2,
    city: m.profile.city,
    state: m.profile.state,
    zip_code: m.profile.zipCode,
    country: m.profile.country,
    date_of_birth: m.profile.dateOfBirth,
    client_number: m.profile.clientNumber,
    transfer_pin: m.profile.transferPin,
    daily_limit: m.dailyLimit,
    primary_account_id: m.primaryAccountId || m.accounts[0]?.id || null,
    kyc_status: m.kyc.status,
    kyc_approved_date: m.kyc.approvedDate,
    kyc_ssn: m.kyc.ssn,
    kyc_front_file: m.kyc.frontFileName,
    kyc_back_file: m.kyc.backFileName,
  };
}

function mapAccountToRow(memberId: string, a: BankAccount): AccountRow {
  return {
    id: a.id,
    member_id: memberId,
    name: a.name,
    type: a.type,
    account_number: a.accountNumber,
    masked_number: a.maskedNumber,
    routing_number: a.routingNumber,
    iban: a.iban,
    swift: a.swift,
    balance: a.balance,
    status: a.status,
    freeze_reason: a.freezeReason ?? '',
    opened_at: a.openedAt,
  };
}

function mapTransactionToRow(memberId: string, t: BankTransaction): TransactionRow {
  return {
    id: t.id,
    member_id: memberId,
    account_id: t.accountId || null,
    type: t.type,
    amount: t.amount,
    status: t.status,
    category: t.category,
    date_label: t.date,
    date_short: t.dateShort,
    description: t.description,
    from_account: t.fromAccount ?? null,
    to_account: t.toAccount ?? null,
    sender_email: t.senderEmail ?? null,
    recipient_email: t.recipientEmail ?? null,
    bank_name: t.bankName ?? null,
    reference: t.reference ?? null,
    decline_reason: t.declineReason ?? '',
  };
}

function mapCardToRow(memberId: string, c: VirtualCard): CardRow {
  return {
    id: c.id,
    member_id: memberId,
    account_id: c.accountId || null,
    network: c.network,
    card_number: c.cardNumber,
    expiry: c.expiry,
    cvv: c.cvv,
    account_number: c.accountNumber,
    holder_name: c.holderName,
    daily_limit: c.dailyLimit,
    balance: c.balance,
    status: c.status,
    requested_at: c.requestedAt,
    label: c.label,
    decline_reason: c.declineReason ?? '',
  };
}

function mapNotificationToRow(memberId: string, n: PortalNotification): NotificationRow {
  return {
    id: n.id,
    member_id: memberId,
    title: n.title,
    message: n.message,
    date_label: n.date,
    read: n.read,
  };
}

function mapTicketToRow(memberId: string, t: SupportTicket): TicketRow {
  return {
    id: t.id,
    member_id: memberId,
    name: t.name,
    email: t.email,
    phone: t.phone,
    category: t.category,
    priority: t.priority,
    subject: t.subject,
    message: t.message,
    status: t.status,
    admin_reply: t.adminReply ?? null,
    created_at_label: t.createdAt,
  };
}

function mapCryptoToRow(c: CryptoDepositAddress): Omit<CryptoAddressRow, 'updated_at'> {
  return {
    id: c.id,
    name: c.name,
    ticker: c.ticker,
    network: c.network,
    address: c.address,
    memo_tag: c.memoTag ?? '',
    min_deposit: c.minDeposit ?? 0,
    instructions: c.instructions ?? '',
    active: c.active,
  };
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: null };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  if (data.user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('member_status')
      .eq('auth_user_id', data.user.id)
      .maybeSingle();
    if (profile?.member_status === 'Suspended') {
      await supabase.auth.signOut();
      return {
        error: 'Your account is currently suspended. Please contact Valtier support.',
      };
    }
  }
  return { error: null };
}

export async function checkHasAdminAccount(): Promise<boolean | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  const { data, error } = await supabase.rpc('has_admin_account');
  if (error) return null;
  return Boolean(data);
}

export async function signInAdminWithSupabase(
  email: string,
  password: string
): Promise<{ error: string | null; adminEmail?: string }> {
  if (!supabase) return { error: null, adminEmail: email };

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return { error: error ? error.message : 'Invalid administrator credentials.' };
  }

  // Ensure auth_user_id is linked if admin profile was pre-seeded by email
  try {
    await supabase.rpc('ensure_own_profile');
  } catch {
    // Ignore if RPC is not installed yet
  }

  const { data: verified, error: rpcError } = await supabase.rpc('verify_admin_access');
  const result = verified as {
    is_admin?: boolean;
    reason?: string;
    email?: string;
  } | null;

  if (rpcError || !result?.is_admin) {
    await supabase.auth.signOut();
    return {
      error:
        rpcError?.message ||
        result?.reason ||
        'Access denied. This account does not have active administrator privileges.',
    };
  }

  return { error: null, adminEmail: result.email || email };
}

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Supabase built-in email limit (2 emails/hour) was reached. In Supabase Dashboard -> Authentication -> Providers -> Email, disable "Confirm email" (or add SUPABASE_SERVICE_ROLE_KEY in Vercel / connect Custom SMTP) to sign up immediately.';
  }
  return message;
}

async function tryServerRegistration(payload: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  username: string;
  requestedAdminBootstrap?: boolean;
}): Promise<'created' | 'unavailable' | string> {
  try {
    const resp = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (resp.status === 201) return 'created';
    if (resp.status === 404 || resp.status === 405 || resp.status === 501) {
      return 'unavailable';
    }
    const body = (await resp.json().catch(() => null)) as { error?: string } | null;
    return body?.error || 'Unable to register account.';
  } catch {
    return 'unavailable';
  }
}

export async function bootstrapFirstAdminWithSupabase(payload: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ error: string | null; requiresEmailConfirmation: boolean }> {
  if (!supabase) return { error: null, requiresEmailConfirmation: false };

  const parts = payload.fullName.trim().split(/\s+/);
  const firstName = parts[0] || 'Valtier';
  const lastName = parts.slice(1).join(' ') || 'Admin';
  const username =
    payload.email
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '') || 'valtier_admin';

  // Prefer server-side Admin API creation (email_confirm: true) so it never hits Supabase's 2-email/hr limit
  const serverResult = await tryServerRegistration({
    email: payload.email,
    password: payload.password,
    firstName,
    lastName,
    username,
    requestedAdminBootstrap: true,
  });

  if (serverResult === 'created') {
    const { error: loginErr } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });
    if (loginErr) {
      return { error: formatAuthError(loginErr.message), requiresEmailConfirmation: false };
    }
  } else if (serverResult !== 'unavailable') {
    return { error: serverResult, requiresEmailConfirmation: false };
  } else {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          username,
          requested_admin_bootstrap: true,
        },
      },
    });

    if (error) {
      return { error: formatAuthError(error.message), requiresEmailConfirmation: false };
    }

    if (!data.session) {
      return { error: null, requiresEmailConfirmation: true };
    }
  }

  // Ensure promotion if trigger did not already promote, then verify admin access
  const { error: bootErr } = await supabase.rpc('bootstrap_first_admin');
  if (bootErr && !bootErr.message.includes('already exists')) {
    return { error: bootErr.message, requiresEmailConfirmation: false };
  }

  const { data: verified, error: verifyErr } = await supabase.rpc('verify_admin_access');
  const result = verified as { is_admin?: boolean; reason?: string } | null;
  if (verifyErr || !result?.is_admin) {
    await supabase.auth.signOut();
    return {
      error:
        verifyErr?.message ||
        result?.reason ||
        'Administrator verification failed. An admin may already exist.',
      requiresEmailConfirmation: false,
    };
  }

  return { error: null, requiresEmailConfirmation: false };
}

export async function signUpWithSupabase(payload: {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}): Promise<{ error: string | null; requiresEmailConfirmation: boolean }> {
  if (!supabase) return { error: null, requiresEmailConfirmation: false };

  // Prefer server-side Admin API creation (email_confirm: true) when available on Vercel
  const serverResult = await tryServerRegistration({
    email: payload.email,
    password: payload.password,
    firstName: payload.firstName,
    lastName: payload.lastName,
    username: payload.username,
  });

  if (serverResult === 'created') {
    const { error: loginErr } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });
    if (loginErr) {
      return { error: formatAuthError(loginErr.message), requiresEmailConfirmation: false };
    }
    return { error: null, requiresEmailConfirmation: false };
  }

  if (serverResult !== 'unavailable') {
    return { error: serverResult, requiresEmailConfirmation: false };
  }

  const { data, error } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: {
        first_name: payload.firstName,
        last_name: payload.lastName,
        username: payload.username,
      },
    },
  });
  if (error) {
    return { error: formatAuthError(error.message), requiresEmailConfirmation: false };
  }
  return {
    error: null,
    requiresEmailConfirmation: !data.session,
  };
}

export async function resetPasswordWithSupabase(
  email: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: null };
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/login`,
  });
  return { error: error ? formatAuthError(error.message) : null };
}

export async function updateMemberPasswordWithSupabase(
  newPassword: string
): Promise<{ error: string | null }> {
  if (!supabase || !isSupabaseConfigured) return { error: null };
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return { error: error ? error.message : null };
}

export async function signOutFromSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

interface AuditLogRow {
  id: string;
  admin_email: string;
  action: string;
  target_member_id: string | null;
  details: string | null;
  created_at: string;
}

export async function loadAdminAuditLogs(): Promise<AdminAuditLog[]> {
  if (!supabase || !isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('id, admin_email, action, target_member_id, details, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error || !data) return [];
  return (data as AuditLogRow[]).map((r) => {
    let parsed: Record<string, unknown> = {};
    if (r.details) {
      try {
        const obj = JSON.parse(r.details);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
          parsed = obj as Record<string, unknown>;
        } else {
          parsed = { note: r.details };
        }
      } catch {
        parsed = { note: r.details };
      }
    }
    return {
      id: r.id,
      adminEmail: r.admin_email,
      action: r.action,
      targetMemberId: r.target_member_id,
      details: parsed,
      createdAt: r.created_at,
    };
  });
}

export async function logAdminActionToSupabase(
  action: string,
  targetMemberId: string | null,
  details: Record<string, unknown> = {}
): Promise<void> {
  if (!supabase || !isSupabaseConfigured) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return;

  const summary = Object.entries(details)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' · ');

  await supabase.from('admin_audit_logs').insert({
    admin_email: session.user.email ?? 'admin@valtierfingroup.com',
    action,
    target_member_id: targetMemberId,
    details: summary,
  });
}

export interface LoadedSupabasePlatform {
  platform: PlatformState;
  role: MemberRole;
  signedInMemberId: string;
}

export async function loadPlatformFromSupabase(
  preferredActiveId?: string,
  preserveAdminRole = false
): Promise<LoadedSupabasePlatform | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  const client = supabase;

  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session?.user) return null;

  const fetchAllTables = async () =>
    Promise.all([
      client.from('profiles').select('*').order('created_at', { ascending: false }),
      client.from('bank_accounts').select('*').order('created_at', { ascending: true }),
      client.from('transactions').select('*').order('created_at', { ascending: false }),
      client.from('virtual_cards').select('*').order('created_at', { ascending: false }),
      client.from('notifications').select('*').order('created_at', { ascending: false }),
      client.from('support_tickets').select('*').order('created_at', { ascending: false }),
      client
        .from('crypto_deposit_addresses')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

  let [
    profilesRes,
    accountsRes,
    transactionsRes,
    cardsRes,
    notificationsRes,
    ticketsRes,
    cryptoRes,
  ] = await fetchAllTables();

  // Self-heal if user existed in Supabase Auth before schema.sql was run, email wasn't linked yet, or bank accounts are missing
  const needsProvision =
    !profilesRes.data ||
    profilesRes.data.length === 0 ||
    !accountsRes.data ||
    accountsRes.data.length === 0;
  if (needsProvision) {
    try {
      await client.rpc('ensure_own_profile');
      [
        profilesRes,
        accountsRes,
        transactionsRes,
        cardsRes,
        notificationsRes,
        ticketsRes,
        cryptoRes,
      ] = await fetchAllTables();
    } catch {
      // Ignore if RPC has not been installed yet
    }
  }

  const cryptoAddresses: CryptoDepositAddress[] =
    !cryptoRes.error && Array.isArray(cryptoRes.data)
      ? (cryptoRes.data as CryptoAddressRow[]).map((c) => ({
          id: c.id,
          name: c.name,
          ticker: c.ticker,
          network: c.network,
          address: c.address,
          memoTag: c.memo_tag || undefined,
          minDeposit: toNumber(c.min_deposit),
          instructions: c.instructions || undefined,
          active: Boolean(c.active),
          updatedAt: c.updated_at || new Date().toISOString(),
        }))
      : [];

  if (profilesRes.error || !profilesRes.data || profilesRes.data.length === 0) {
    // Check if the authenticated user is a verified admin before building fallback
    let resolvedRole: MemberRole = preserveAdminRole ? 'admin' : 'member';
    if (resolvedRole !== 'admin') {
      try {
        const { data: verified } = await client.rpc('verify_admin_access');
        if ((verified as { is_admin?: boolean } | null)?.is_admin) {
          resolvedRole = 'admin';
        }
      } catch {
        // Ignore if RPC unavailable
      }
    }

    // Graceful fallback from authenticated session so login never bounces back
    const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>;
    const email = session.user.email ?? 'member@valtierfingroup.com';
    const firstName =
      typeof meta.first_name === 'string' && meta.first_name.trim()
        ? meta.first_name.trim()
        : email.split('@')[0];
    const lastName =
      typeof meta.last_name === 'string' && meta.last_name.trim()
        ? meta.last_name.trim()
        : resolvedRole === 'admin'
          ? 'Admin'
          : 'Member';
    const fullName = `${firstName} ${lastName}`.trim();
    const username =
      typeof meta.username === 'string' && meta.username.trim()
        ? meta.username.trim()
        : email.split('@')[0];
    const todayIso = new Date().toISOString().slice(0, 10);
    const fallbackId = `mem-${session.user.id.slice(0, 12)}`;
    const fallbackAccId = `${fallbackId}-a1`;
    const fallbackAccNum = deriveDeterministicAccountNumber(session.user.id, '40');

    const fallbackMember: MemberRecord = {
      id: fallbackId,
      role: resolvedRole,
      memberStatus: 'Active',
      createdAt: todayIso,
      isAuthenticated: true,
      dailyLimit: 500000,
      primaryAccountId: fallbackAccId,
      profile: {
        firstName,
        lastName,
        fullName,
        username,
        email,
        phone: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'United States',
        dateOfBirth: '',
        clientNumber: `C-${session.user.id.slice(0, 6).toUpperCase()}`,
        transferPin: '1234',
        avatarUrl: typeof meta.avatar_url === 'string' ? meta.avatar_url : '',
      },
      accounts: [
        {
          id: fallbackAccId,
          name: 'Savings',
          type: 'Savings',
          accountNumber: fallbackAccNum,
          maskedNumber: `**** ${fallbackAccNum.slice(-4)}`,
          routingNumber: VALTIER_ROUTING_NUMBER,
          iban: formatIbanFromAccount(fallbackAccNum),
          swift: VALTIER_SWIFT,
          balance: 0,
          status: 'Active',
          openedAt: todayIso,
        },
      ],
      transactions: [],
      cards: [],
      notifications: [],
      tickets: [],
      kyc: {
        status: resolvedRole === 'admin' ? 'Approved' : 'Pending Review',
        approvedDate: '',
        ssn: '',
        frontFileName: '',
        backFileName: '',
      },
    };

    return {
      platform: {
        members: [fallbackMember],
        activeMemberId: fallbackId,
        cryptoAddresses,
      },
      role: resolvedRole,
      signedInMemberId: fallbackId,
    };
  }

  const profiles = profilesRes.data as ProfileRow[];
  const accounts = (accountsRes.data ?? []) as AccountRow[];
  const transactions = (transactionsRes.data ?? []) as TransactionRow[];
  const cards = (cardsRes.data ?? []) as CardRow[];
  const notifications = (notificationsRes.data ?? []) as NotificationRow[];
  const tickets = (ticketsRes.data ?? []) as TicketRow[];

  const ownProfile =
    profiles.find((p) => p.auth_user_id === session.user.id) ??
    profiles.find((p) => p.email.toLowerCase() === (session.user.email ?? '').toLowerCase()) ??
    profiles[0];

  const members: MemberRecord[] = profiles.map((p) => {
    const memberAccounts: BankAccount[] = accounts
      .filter((a) => a.member_id === p.id)
      .map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        accountNumber: a.account_number,
        maskedNumber: a.masked_number,
        routingNumber: a.routing_number,
        iban: a.iban,
        swift: a.swift,
        balance: toNumber(a.balance),
        status: a.status,
        freezeReason: a.freeze_reason || undefined,
        openedAt: a.opened_at,
      }));

    const memberTransactions: BankTransaction[] = transactions
      .filter((t) => t.member_id === p.id)
      .map((t) => ({
        id: t.id,
        type: t.type,
        amount: toNumber(t.amount),
        status: t.status,
        category: t.category,
        date: t.date_label,
        dateShort: t.date_short,
        description: t.description,
        accountId: t.account_id ?? memberAccounts[0]?.id ?? '',
        fromAccount: t.from_account ?? undefined,
        toAccount: t.to_account ?? undefined,
        senderEmail: t.sender_email ?? undefined,
        recipientEmail: t.recipient_email ?? undefined,
        bankName: t.bank_name ?? undefined,
        reference: t.reference ?? undefined,
        declineReason: t.decline_reason || undefined,
      }));

    const memberCards: VirtualCard[] = cards
      .filter((c) => c.member_id === p.id)
      .map((c) => ({
        id: c.id,
        network: c.network,
        cardNumber: c.card_number,
        expiry: c.expiry,
        cvv: c.cvv,
        accountNumber: c.account_number,
        accountId: c.account_id ?? memberAccounts[0]?.id ?? '',
        holderName: c.holder_name,
        dailyLimit: toNumber(c.daily_limit),
        balance: toNumber(c.balance),
        status: c.status,
        requestedAt: c.requested_at,
        label: c.label,
        declineReason: c.decline_reason || undefined,
      }));

    const memberNotifications: PortalNotification[] = notifications
      .filter((n) => n.member_id === p.id)
      .map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        date: n.date_label,
        read: Boolean(n.read),
      }));

    const memberTickets: SupportTicket[] = tickets
      .filter((t) => t.member_id === p.id)
      .map((t) => ({
        id: t.id,
        name: t.name,
        email: t.email,
        phone: t.phone,
        category: t.category,
        priority: t.priority,
        subject: t.subject,
        message: t.message,
        status: t.status,
        createdAt: t.created_at_label,
        adminReply: t.admin_reply ?? undefined,
      }));

    return {
      id: p.id,
      role: p.role,
      memberStatus: p.member_status,
      createdAt: p.created_at?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
      isAuthenticated: true,
      dailyLimit: toNumber(p.daily_limit),
      primaryAccountId: p.primary_account_id ?? memberAccounts[0]?.id ?? '',
      profile: {
        firstName: p.first_name,
        lastName: p.last_name,
        fullName: p.full_name,
        username: p.username,
        email: p.email,
        phone: p.phone,
        addressLine1: p.address_line1,
        addressLine2: p.address_line2,
        city: p.city,
        state: p.state,
        zipCode: p.zip_code,
        country: p.country,
        dateOfBirth: p.date_of_birth,
        clientNumber: p.client_number,
        transferPin: p.transfer_pin,
        avatarUrl:
          (typeof p.avatar_url === 'string' && p.avatar_url.trim()) ||
          (p.id === ownProfile.id &&
          typeof (session.user.user_metadata as Record<string, unknown> | undefined)?.avatar_url ===
            'string'
            ? String((session.user.user_metadata as Record<string, unknown>).avatar_url)
            : ''),
      },
      accounts: memberAccounts,
      transactions: memberTransactions,
      cards: memberCards,
      notifications: memberNotifications,
      tickets: memberTickets,
      kyc: {
        status: p.kyc_status,
        approvedDate: p.kyc_approved_date,
        ssn: p.kyc_ssn,
        frontFileName: p.kyc_front_file,
        backFileName: p.kyc_back_file,
      },
    };
  });

  const activeMemberId =
    preferredActiveId && members.some((m) => m.id === preferredActiveId)
      ? preferredActiveId
      : ownProfile.id;

  return {
    platform: {
      members,
      activeMemberId,
      cryptoAddresses,
    },
    role: ownProfile.role,
    signedInMemberId: ownProfile.id,
  };
}

/**
 * Surgically persists diffs between previous and next PlatformState into Supabase.
 * Runs only when Supabase is configured and a valid authenticated session is active.
 */
export async function syncPlatformChangesToSupabase(
  prev: PlatformState,
  next: PlatformState
): Promise<string | null> {
  if (!supabase || !isSupabaseConfigured) return null;

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  try {
    const prevMap = new Map(prev.members.map((m) => [m.id, m]));
    const nextMap = new Map(next.members.map((m) => [m.id, m]));

    // 1. Deleted members (cascades accounts/transactions/cards/notifications/tickets in Postgres)
    for (const prevMember of prev.members) {
      if (!nextMap.has(prevMember.id)) {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', prevMember.id);
        if (error) return error.message;
      }
    }

    // 2. Added or modified members
    for (const nextMember of next.members) {
      const prevMember = prevMap.get(nextMember.id);

      // Profile & KYC diff
      if (
        !prevMember ||
        JSON.stringify(mapProfileToRow(prevMember)) !==
          JSON.stringify(mapProfileToRow(nextMember))
      ) {
        const row = mapProfileToRow(nextMember);
        if (!prevMember) {
          const { error } = await supabase.from('profiles').insert(row);
          if (error) return error.message;
        } else {
          const { error } = await supabase
            .from('profiles')
            .update(row)
            .eq('id', nextMember.id);
          if (error) return error.message;
        }
      }

      // Bank accounts diff
      const prevAccMap = new Map((prevMember?.accounts ?? []).map((a) => [a.id, a]));
      const nextAccMap = new Map(nextMember.accounts.map((a) => [a.id, a]));
      const accUpserts: AccountRow[] = [];
      for (const acc of nextMember.accounts) {
        const prevAcc = prevAccMap.get(acc.id);
        if (!prevAcc || JSON.stringify(prevAcc) !== JSON.stringify(acc)) {
          accUpserts.push(mapAccountToRow(nextMember.id, acc));
        }
      }
      if (accUpserts.length > 0) {
        const { error } = await supabase
          .from('bank_accounts')
          .upsert(accUpserts, { onConflict: 'id' });
        if (error) return error.message;
      }
      const removedAccIds = (prevMember?.accounts ?? [])
        .filter((prevAcc) => !nextAccMap.has(prevAcc.id))
        .map((prevAcc) => prevAcc.id);
      if (removedAccIds.length > 0) {
        const { error } = await supabase
          .from('bank_accounts')
          .delete()
          .in('id', removedAccIds);
        if (error) return error.message;
      }

      // Transactions diff
      const prevTxMap = new Map((prevMember?.transactions ?? []).map((t) => [t.id, t]));
      const nextTxMap = new Map(nextMember.transactions.map((t) => [t.id, t]));
      const txUpserts: TransactionRow[] = [];
      for (const tx of nextMember.transactions) {
        const prevTx = prevTxMap.get(tx.id);
        if (!prevTx || JSON.stringify(prevTx) !== JSON.stringify(tx)) {
          txUpserts.push(mapTransactionToRow(nextMember.id, tx));
        }
      }
      if (txUpserts.length > 0) {
        const { error } = await supabase
          .from('transactions')
          .upsert(txUpserts, { onConflict: 'id' });
        if (error) return error.message;
      }
      const removedTxIds = (prevMember?.transactions ?? [])
        .filter((prevTx) => !nextTxMap.has(prevTx.id))
        .map((prevTx) => prevTx.id);
      if (removedTxIds.length > 0) {
        const { error } = await supabase
          .from('transactions')
          .delete()
          .in('id', removedTxIds);
        if (error) return error.message;
      }

      // Virtual cards diff
      const prevCardMap = new Map((prevMember?.cards ?? []).map((c) => [c.id, c]));
      const nextCardMap = new Map(nextMember.cards.map((c) => [c.id, c]));
      const cardUpserts: CardRow[] = [];
      for (const card of nextMember.cards) {
        const prevCard = prevCardMap.get(card.id);
        if (!prevCard || JSON.stringify(prevCard) !== JSON.stringify(card)) {
          cardUpserts.push(mapCardToRow(nextMember.id, card));
        }
      }
      if (cardUpserts.length > 0) {
        const { error } = await supabase
          .from('virtual_cards')
          .upsert(cardUpserts, { onConflict: 'id' });
        if (error) return error.message;
      }
      const removedCardIds = (prevMember?.cards ?? [])
        .filter((prevCard) => !nextCardMap.has(prevCard.id))
        .map((prevCard) => prevCard.id);
      if (removedCardIds.length > 0) {
        const { error } = await supabase
          .from('virtual_cards')
          .delete()
          .in('id', removedCardIds);
        if (error) return error.message;
      }

      // Notifications diff
      const prevNotifMap = new Map((prevMember?.notifications ?? []).map((n) => [n.id, n]));
      const nextNotifMap = new Map(nextMember.notifications.map((n) => [n.id, n]));
      const notifUpserts: NotificationRow[] = [];
      for (const n of nextMember.notifications) {
        const prevN = prevNotifMap.get(n.id);
        if (!prevN || JSON.stringify(prevN) !== JSON.stringify(n)) {
          notifUpserts.push(mapNotificationToRow(nextMember.id, n));
        }
      }
      if (notifUpserts.length > 0) {
        const { error } = await supabase
          .from('notifications')
          .upsert(notifUpserts, { onConflict: 'id' });
        if (error) return error.message;
      }
      const removedNotifIds = (prevMember?.notifications ?? [])
        .filter((prevN) => !nextNotifMap.has(prevN.id))
        .map((prevN) => prevN.id);
      if (removedNotifIds.length > 0) {
        const { error } = await supabase
          .from('notifications')
          .delete()
          .in('id', removedNotifIds);
        if (error) return error.message;
      }

      // Support tickets diff
      const prevTicketMap = new Map((prevMember?.tickets ?? []).map((t) => [t.id, t]));
      const nextTicketMap = new Map(nextMember.tickets.map((t) => [t.id, t]));
      const ticketUpserts: TicketRow[] = [];
      for (const t of nextMember.tickets) {
        const prevT = prevTicketMap.get(t.id);
        if (!prevT || JSON.stringify(prevT) !== JSON.stringify(t)) {
          ticketUpserts.push(mapTicketToRow(nextMember.id, t));
        }
      }
      if (ticketUpserts.length > 0) {
        const { error } = await supabase
          .from('support_tickets')
          .upsert(ticketUpserts, { onConflict: 'id' });
        if (error) return error.message;
      }
      const removedTicketIds = (prevMember?.tickets ?? [])
        .filter((prevT) => !nextTicketMap.has(prevT.id))
        .map((prevT) => prevT.id);
      if (removedTicketIds.length > 0) {
        const { error } = await supabase
          .from('support_tickets')
          .delete()
          .in('id', removedTicketIds);
        if (error) return error.message;
      }
    }

    // 3. Crypto deposit addresses diff (Admin managed)
    const prevCryptoMap = new Map((prev.cryptoAddresses ?? []).map((c) => [c.id, c]));
    const nextCryptoMap = new Map((next.cryptoAddresses ?? []).map((c) => [c.id, c]));
    const cryptoUpserts: Omit<CryptoAddressRow, 'updated_at'>[] = [];
    for (const c of next.cryptoAddresses ?? []) {
      const prevC = prevCryptoMap.get(c.id);
      if (!prevC || JSON.stringify(prevC) !== JSON.stringify(c)) {
        cryptoUpserts.push(mapCryptoToRow(c));
      }
    }
    if (cryptoUpserts.length > 0) {
      const { error } = await supabase
        .from('crypto_deposit_addresses')
        .upsert(cryptoUpserts, { onConflict: 'id' });
      if (error) return error.message;
    }
    const removedCryptoIds = (prev.cryptoAddresses ?? [])
      .filter((prevC) => !nextCryptoMap.has(prevC.id))
      .map((prevC) => prevC.id);
    if (removedCryptoIds.length > 0) {
      const { error } = await supabase
        .from('crypto_deposit_addresses')
        .delete()
        .in('id', removedCryptoIds);
      if (error) return error.message;
    }

    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Failed to sync changes to Supabase.';
  }
}

export function subscribeToBankingChanges(onChange: () => void): () => void {
  if (!supabase || !isSupabaseConfigured) return () => {};
  const client = supabase;

  const tables = [
    'profiles',
    'bank_accounts',
    'transactions',
    'virtual_cards',
    'notifications',
    'support_tickets',
    'admin_audit_logs',
    'crypto_deposit_addresses',
  ] as const;

  let channel = client.channel('valtier-banking-live');
  for (const table of tables) {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      () => {
        onChange();
      }
    );
  }

  channel.subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

/* -------------------------------------------------------------------------- */
/* SUPABASE STORAGE — MEMBER PROFILE AVATAR UPLOAD & REMOVAL                  */
/* -------------------------------------------------------------------------- */

export const AVATAR_BUCKET =
  (import.meta.env.VITE_SUPABASE_AVATAR_BUCKET as string | undefined)?.trim() || 'avatars';

const ALLOWED_AVATAR_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

function extractOwnedStoragePath(publicUrl: string | undefined, authUserId: string): string | null {
  if (!publicUrl) return null;
  try {
    const parsed = new URL(publicUrl);
    const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = decodeURIComponent(parsed.pathname.slice(idx + marker.length));
    // Strictly confine deletion to the authenticated user's own folder
    if (!rawPath.startsWith(`${authUserId}/`) || rawPath.includes('..')) {
      return null;
    }
    return rawPath;
  } catch {
    return null;
  }
}

async function normalizeAvatarImage(
  file: File
): Promise<{ blob: Blob; contentType: string; ext: string; dataUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const maxDim = 512;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const ext = outputType === 'image/png' ? 'png' : 'jpg';
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to process image.'))),
        outputType,
        0.88
      );
    });
    const dataUrl = canvas.toDataURL(outputType, 0.88);
    return { blob, contentType: outputType, ext, dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadProfileAvatarToSupabase(
  file: File,
  memberId: string,
  previousAvatarUrl?: string
): Promise<{ url: string | null; error: string | null }> {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    return { url: null, error: 'Please select a JPG, PNG, or WebP image.' };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return { url: null, error: 'Profile photo must be 5 MB or smaller.' };
  }

  let processed: { blob: Blob; contentType: string; ext: string; dataUrl: string };
  try {
    processed = await normalizeAvatarImage(file);
  } catch (err) {
    return {
      url: null,
      error: err instanceof Error ? err.message : 'Unable to read the selected image.',
    };
  }

  // Local/preview fallback when Supabase env vars are not configured
  if (!supabase || !isSupabaseConfigured) {
    return { url: processed.dataUrl, error: null };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return { url: null, error: 'Please sign in again to upload your profile photo.' };
  }

  const authUserId = session.user.id;
  const objectPath = `${authUserId}/avatar-${Date.now()}.${processed.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(objectPath, processed.blob, {
      contentType: processed.contentType,
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    const msg = uploadError.message || 'Failed to upload image.';
    if (/bucket not found/i.test(msg)) {
      return {
        url: null,
        error: `Supabase Storage bucket "${AVATAR_BUCKET}" was not found. Run supabase/schema.sql in your Supabase SQL Editor to create it.`,
      };
    }
    if (/row-level security|permission|not authorized/i.test(msg)) {
      return {
        url: null,
        error: `Storage upload policy blocked the upload. Run the Storage policy section of supabase/schema.sql in Supabase SQL Editor.`,
      };
    }
    return { url: null, error: msg };
  }

  const { data: pubData } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(objectPath);
  const publicUrl = pubData.publicUrl;

  // Clean up previous avatar inside this user's own folder (best-effort)
  const previousPath = extractOwnedStoragePath(previousAvatarUrl, authUserId);
  if (previousPath && previousPath !== objectPath) {
    void supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }

  // Persist URL to both Auth user metadata and profiles.avatar_url
  await supabase.auth.updateUser({ data: { avatar_url: publicUrl } });
  const { error: profErr } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', memberId);

  if (profErr && !/avatar_url|42703/i.test(profErr.message || '')) {
    return { url: publicUrl, error: null };
  }

  return { url: publicUrl, error: null };
}

export async function removeProfileAvatarFromSupabase(
  memberId: string,
  previousAvatarUrl?: string
): Promise<{ error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { error: null };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return { error: 'Please sign in again to update your profile photo.' };
  }

  const previousPath = extractOwnedStoragePath(previousAvatarUrl, session.user.id);
  if (previousPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
  }

  await supabase.auth.updateUser({ data: { avatar_url: '' } });
  await supabase.from('profiles').update({ avatar_url: '' }).eq('id', memberId);

  return { error: null };
}

/* -------------------------------------------------------------------------- */
/* SUPABASE STORAGE — PRIVATE KYC IDENTITY DOCUMENT UPLOAD & SIGNED ACCESS    */
/* -------------------------------------------------------------------------- */

export const KYC_BUCKET =
  (import.meta.env.VITE_SUPABASE_KYC_BUCKET as string | undefined)?.trim() || 'kyc-documents';

export type KycDocumentSide = 'front' | 'back';

const ALLOWED_KYC_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_KYC_BYTES = 10 * 1024 * 1024; // 10 MB

function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Unable to read file contents.'));
    reader.readAsDataURL(file);
  });
}

async function normalizeKycDocument(
  file: File
): Promise<{ blob: Blob; contentType: string; ext: string; previewDataUrl: string }> {
  if (file.type === 'application/pdf') {
    const headerBuf = await file.slice(0, 5).arrayBuffer();
    const headerBytes = new Uint8Array(headerBuf);
    // Verify %PDF- magic bytes
    if (
      headerBytes.length < 5 ||
      headerBytes[0] !== 0x25 ||
      headerBytes[1] !== 0x50 ||
      headerBytes[2] !== 0x44 ||
      headerBytes[3] !== 0x46 ||
      headerBytes[4] !== 0x2d
    ) {
      throw new Error('The selected PDF file appears invalid or corrupted.');
    }
    const previewDataUrl = await fileToDataUrl(file);
    return {
      blob: file,
      contentType: 'application/pdf',
      ext: 'pdf',
      previewDataUrl,
    };
  }

  // Re-encode raster KYC image through canvas (max 1600px) to confirm valid pixels and strip EXIF/GPS
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const ext = outputType === 'image/png' ? 'png' : 'jpg';
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to process KYC image.'))),
        outputType,
        0.92
      );
    });
    const previewDataUrl = canvas.toDataURL(outputType, 0.9);
    return { blob, contentType: outputType, ext, previewDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadKycDocumentToSupabase(
  file: File,
  memberId: string,
  side: KycDocumentSide,
  previousPath?: string
): Promise<{ path: string | null; previewUrl: string | null; error: string | null }> {
  if (!ALLOWED_KYC_MIME_TYPES.has(file.type)) {
    return {
      path: null,
      previewUrl: null,
      error: 'Please upload a JPG, PNG, WebP image, or PDF document.',
    };
  }
  if (file.size > MAX_KYC_BYTES) {
    return {
      path: null,
      previewUrl: null,
      error: 'KYC document must be 10 MB or smaller.',
    };
  }

  let prepared: { blob: Blob; contentType: string; ext: string; previewDataUrl: string };
  try {
    prepared = await normalizeKycDocument(file);
  } catch (err) {
    return {
      path: null,
      previewUrl: null,
      error: err instanceof Error ? err.message : 'Unable to read the selected document.',
    };
  }

  // Local preview fallback when Supabase env vars are not configured
  if (!supabase || !isSupabaseConfigured) {
    return {
      path: prepared.previewDataUrl,
      previewUrl: prepared.previewDataUrl,
      error: null,
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return {
      path: null,
      previewUrl: null,
      error: 'Please sign in again to upload KYC verification documents.',
    };
  }

  const authUserId = session.user.id;
  const safeSide: KycDocumentSide = side === 'back' ? 'back' : 'front';
  const objectPath = `${authUserId}/kyc-${safeSide}-${Date.now()}.${prepared.ext}`;

  const { error: uploadError } = await supabase.storage
    .from(KYC_BUCKET)
    .upload(objectPath, prepared.blob, {
      contentType: prepared.contentType,
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    const msg = uploadError.message || 'Failed to upload KYC document.';
    if (/bucket not found/i.test(msg)) {
      return {
        path: null,
        previewUrl: null,
        error: `Supabase Storage bucket "${KYC_BUCKET}" was not found. Run supabase/schema.sql in your Supabase SQL Editor to create it.`,
      };
    }
    if (/row-level security|permission|not authorized/i.test(msg)) {
      return {
        path: null,
        previewUrl: null,
        error: `Storage upload policy blocked the KYC upload. Run the KYC bucket policy section of supabase/schema.sql in Supabase SQL Editor.`,
      };
    }
    return { path: null, previewUrl: null, error: msg };
  }

  // Remove previous owned KYC document for this side (best-effort)
  if (
    previousPath &&
    isStoredKycObjectPath(previousPath) &&
    previousPath.startsWith(`${authUserId}/`) &&
    previousPath !== objectPath
  ) {
    void supabase.storage.from(KYC_BUCKET).remove([previousPath]);
  }

  const column = safeSide === 'front' ? 'kyc_front_file' : 'kyc_back_file';
  await supabase
    .from('profiles')
    .update({ [column]: objectPath })
    .eq('id', memberId);

  const { data: signedData } = await supabase.storage
    .from(KYC_BUCKET)
    .createSignedUrl(objectPath, 300);

  return {
    path: objectPath,
    previewUrl: signedData?.signedUrl ?? prepared.previewDataUrl,
    error: null,
  };
}

export async function removeKycDocumentFromSupabase(
  memberId: string,
  side: KycDocumentSide,
  previousPath?: string
): Promise<{ error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { error: null };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return { error: 'Please sign in again to manage KYC documents.' };
  }

  const safeSide: KycDocumentSide = side === 'back' ? 'back' : 'front';
  if (previousPath && isStoredKycObjectPath(previousPath) && previousPath.startsWith(`${session.user.id}/`)) {
    await supabase.storage.from(KYC_BUCKET).remove([previousPath]);
  }

  const column = safeSide === 'front' ? 'kyc_front_file' : 'kyc_back_file';
  await supabase
    .from('profiles')
    .update({ [column]: '' })
    .eq('id', memberId);

  return { error: null };
}

export async function createKycDocumentSignedUrl(
  storedValue: string,
  expiresInSeconds = 120
): Promise<{ url: string | null; isPdf: boolean; error: string | null }> {
  const trimmed = (storedValue || '').trim();
  if (!trimmed) {
    return { url: null, isPdf: false, error: 'No KYC document has been uploaded.' };
  }

  if (/^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return { url: trimmed, isPdf: true, error: null };
  }
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return { url: trimmed, isPdf: false, error: null };
  }

  if (!isStoredKycObjectPath(trimmed)) {
    return {
      url: null,
      isPdf: /\.pdf$/i.test(trimmed),
      error: 'This document reference is a legacy placeholder and has not been uploaded to storage yet.',
    };
  }

  if (!supabase || !isSupabaseConfigured) {
    return {
      url: null,
      isPdf: /\.pdf$/i.test(trimmed),
      error: 'Supabase Storage is not configured in this environment.',
    };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    return {
      url: null,
      isPdf: /\.pdf$/i.test(trimmed),
      error: 'Please sign in to view private KYC documents.',
    };
  }

  const { data, error } = await supabase.storage
    .from(KYC_BUCKET)
    .createSignedUrl(trimmed, Math.min(Math.max(30, expiresInSeconds), 600));

  if (error || !data?.signedUrl) {
    return {
      url: null,
      isPdf: /\.pdf$/i.test(trimmed),
      error: error?.message || 'Unable to generate secure document link.',
    };
  }

  return {
    url: data.signedUrl,
    isPdf: /\.pdf$/i.test(trimmed),
    error: null,
  };
}
