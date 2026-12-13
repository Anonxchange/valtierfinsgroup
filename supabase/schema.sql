-- =============================================================================
-- Valtier Financial Group — Complete Supabase PostgreSQL Backend Schema
-- Includes:
--   - Member Profiles, Bank Accounts, Transactions, Virtual Cards,
--     Notifications, Support Tickets, and Admin Audit Logs
--   - Strict Row Level Security (RLS) & Anti-Escalation Triggers
--   - Dedicated Admin Login Verification & Safe First-Admin Bootstrap RPCs
--   - Atomic Balance Adjustment, Wire Approval & Broadcast RPCs
--   - Auto-Provisioning Auth Trigger on Member Sign Up
--   - Supabase Realtime Publication for Live Member <-> Admin Sync
--
-- Run this file once in Supabase Dashboard -> SQL Editor. Safe to re-run.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  role text not null default 'member' check (role in ('member', 'admin')),
  member_status text not null default 'Active' check (member_status in ('Active', 'Suspended', 'Pending')),
  first_name text not null default '',
  last_name text not null default '',
  full_name text not null default '',
  username text not null default '',
  email text not null unique,
  phone text not null default '',
  address_line1 text not null default '',
  address_line2 text not null default '',
  city text not null default '',
  state text not null default '',
  zip_code text not null default '',
  country text not null default 'United States',
  date_of_birth text not null default '',
  client_number text not null unique,
  transfer_pin text not null default '1234',
  daily_limit numeric(14,2) not null default 500000.00 check (daily_limit >= 0),
  primary_account_id text,
  kyc_status text not null default 'Pending Review' check (kyc_status in ('Approved', 'Pending Review', 'Action Required')),
  kyc_approved_date text not null default '',
  kyc_ssn text not null default '',
  kyc_front_file text not null default '',
  kyc_back_file text not null default '',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bank_accounts (
  id text primary key,
  member_id text not null references public.profiles(id) on delete cascade,
  name text not null,
  type text not null check (type in ('Savings', 'Checking', 'Business', 'Investment')),
  account_number text not null unique,
  masked_number text not null,
  routing_number text not null default '251480576',
  iban text not null default '',
  swift text not null default 'VALTUS33',
  balance numeric(14,2) not null default 0.00 check (balance >= 0),
  status text not null default 'Active' check (status in ('Active', 'Frozen')),
  freeze_reason text not null default '',
  opened_at text not null default to_char(now(), 'YYYY-MM-DD'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  member_id text not null references public.profiles(id) on delete cascade,
  account_id text references public.bank_accounts(id) on delete set null,
  type text not null check (type in ('deposit', 'payment', 'transfer', 'withdrawal', 'wire transfer')),
  amount numeric(14,2) not null,
  status text not null default 'pending' check (status in ('approved', 'pending', 'declined')),
  category text not null default 'Transfer',
  date_label text not null default to_char(now(), 'Mon DD, YYYY, HH12:MI AM'),
  date_short text not null default to_char(now(), 'MM/DD/YYYY'),
  description text not null default '',
  from_account text,
  to_account text,
  sender_email text,
  recipient_email text,
  bank_name text,
  reference text,
  decline_reason text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.virtual_cards (
  id text primary key,
  member_id text not null references public.profiles(id) on delete cascade,
  account_id text references public.bank_accounts(id) on delete set null,
  network text not null check (network in ('VISA', 'MASTERCARD')),
  card_number text not null,
  expiry text not null,
  cvv text not null,
  account_number text not null,
  holder_name text not null,
  daily_limit numeric(14,2) not null default 50000.00 check (daily_limit >= 0),
  balance numeric(14,2) not null default 0.00,
  status text not null default 'pending' check (status in ('approved', 'pending', 'frozen', 'declined')),
  requested_at text not null default to_char(now(), 'MM/DD/YYYY'),
  label text not null default 'Virtual Card',
  decline_reason text not null default '',
  created_at timestamptz not null default now()
);

-- Safe idempotent column & constraint upgrades for existing databases
alter table public.profiles add column if not exists avatar_url text not null default '';
alter table public.bank_accounts add column if not exists freeze_reason text not null default '';
alter table public.transactions add column if not exists decline_reason text not null default '';
alter table public.virtual_cards add column if not exists decline_reason text not null default '';
alter table public.virtual_cards alter column status set default 'pending';
alter table public.virtual_cards drop constraint if exists virtual_cards_status_check;
alter table public.virtual_cards
  add constraint virtual_cards_status_check
  check (status in ('approved', 'pending', 'frozen', 'declined'));

create table if not exists public.notifications (
  id text primary key,
  member_id text not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  date_label text not null default to_char(now(), 'MM/DD/YYYY, HH12:MI:SS AM'),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id text primary key,
  member_id text not null references public.profiles(id) on delete cascade,
  name text not null,
  email text not null,
  phone text not null default '',
  category text not null default 'General Inquiry',
  priority text not null default 'Normal' check (priority in ('Normal', 'Urgent')),
  subject text not null,
  message text not null,
  status text not null default 'Open' check (status in ('Open', 'In Review', 'Resolved')),
  admin_reply text,
  created_at_label text not null default to_char(now(), 'MM/DD/YYYY'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id text primary key default ('aud-' || replace(gen_random_uuid()::text, '-', '')),
  admin_profile_id text references public.profiles(id) on delete set null,
  admin_email text not null,
  action text not null,
  target_member_id text,
  details text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.crypto_deposit_addresses (
  id text primary key,
  name text not null,
  ticker text not null,
  network text not null,
  address text not null,
  memo_tag text not null default '',
  min_deposit numeric(14,2) not null default 0.00 check (min_deposit >= 0),
  instructions text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------

create index if not exists idx_profiles_auth_user_id on public.profiles(auth_user_id);
create index if not exists idx_profiles_email_lower on public.profiles(lower(email));
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_bank_accounts_member_id on public.bank_accounts(member_id);
create index if not exists idx_transactions_member_id on public.transactions(member_id, created_at desc);
create index if not exists idx_transactions_status on public.transactions(status);
create index if not exists idx_virtual_cards_member_id on public.virtual_cards(member_id);
create index if not exists idx_notifications_member_id on public.notifications(member_id, created_at desc);
create index if not exists idx_support_tickets_member_id on public.support_tickets(member_id, created_at desc);
create index if not exists idx_admin_audit_logs_created_at on public.admin_audit_logs(created_at desc);
create index if not exists idx_crypto_deposit_addresses_active on public.crypto_deposit_addresses(active, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. HELPER FUNCTIONS & SECURITY TRIGGERS
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bank_accounts_updated_at on public.bank_accounts;
create trigger trg_bank_accounts_updated_at
  before update on public.bank_accounts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_crypto_deposit_addresses_updated_at on public.crypto_deposit_addresses;
create trigger trg_crypto_deposit_addresses_updated_at
  before update on public.crypto_deposit_addresses
  for each row execute function public.set_updated_at();

-- Helper: checks whether the currently authenticated Supabase user is an active admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where auth_user_id = auth.uid()
      and role = 'admin'
      and member_status = 'Active'
  );
$$;

-- Helper: returns the profiles.id for the currently authenticated Supabase user
create or replace function public.current_member_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.profiles
  where auth_user_id = auth.uid()
  limit 1;
$$;

-- Guard: prevent non-admin members from self-escalating role, status, KYC, or daily limit
create or replace function public.guard_profile_restricted_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change member roles.';
    end if;
    if new.member_status is distinct from old.member_status then
      raise exception 'Only administrators can change member status.';
    end if;
    if new.daily_limit is distinct from old.daily_limit then
      raise exception 'Only administrators can change daily transaction limits.';
    end if;
    if new.client_number is distinct from old.client_number then
      raise exception 'Client numbers are immutable.';
    end if;
    if new.kyc_status = 'Approved' and old.kyc_status is distinct from 'Approved' then
      raise exception 'Only administrators can approve KYC verification.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_restricted_fields on public.profiles;
create trigger trg_guard_profile_restricted_fields
  before update on public.profiles
  for each row execute function public.guard_profile_restricted_fields();

-- Guard: prevent non-admin members from unfreezing accounts or altering banking identifiers
create or replace function public.guard_bank_account_restricted_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.status is distinct from old.status or new.freeze_reason is distinct from old.freeze_reason then
      raise exception 'Only administrators can freeze or unfreeze bank accounts.';
    end if;
    if old.status = 'Frozen' and new.balance is distinct from old.balance then
      raise exception 'Frozen accounts cannot be modified.';
    end if;
    if new.account_number is distinct from old.account_number
       or new.routing_number is distinct from old.routing_number
       or new.iban is distinct from old.iban
       or new.swift is distinct from old.swift then
      raise exception 'Bank account identifiers are immutable.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_bank_account_restricted_fields on public.bank_accounts;
create trigger trg_guard_bank_account_restricted_fields
  before update on public.bank_accounts
  for each row execute function public.guard_bank_account_restricted_fields();

-- Auth trigger: automatically links or provisions a member profile on Supabase Sign Up.
-- Public member signups ALWAYS receive role = 'member'.
-- First-time admin creation via Admin Login passes requested_admin_bootstrap = 'true'
-- and only grants 'admin' when zero admin accounts exist yet.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_id text;
  v_member_id text;
  v_first text;
  v_last text;
  v_full text;
  v_username text;
  v_suffix text;
  v_acc_sav text;
  v_acc_chk text;
  v_sav_id text;
  v_chk_id text;
  v_has_admin boolean;
  v_wants_admin boolean;
  v_role text;
begin
  -- Link to an existing profile pre-created by an admin with the same email
  select id into v_existing_id
  from public.profiles
  where lower(email) = lower(new.email)
  limit 1;

  if v_existing_id is not null then
    update public.profiles
    set auth_user_id = new.id
    where id = v_existing_id;
    return new;
  end if;

  select exists(
    select 1 from public.profiles where role = 'admin' and auth_user_id is not null
  ) into v_has_admin;

  v_wants_admin := coalesce((new.raw_user_meta_data ->> 'requested_admin_bootstrap')::boolean, false);
  v_role := case when (not v_has_admin and v_wants_admin) then 'admin' else 'member' end;

  v_member_id := 'mem-' || replace(gen_random_uuid()::text, '-', '');
  v_first := coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), split_part(new.email, '@', 1));
  v_last := coalesce(nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''), 'Member');
  v_full := trim(v_first || ' ' || v_last);
  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9]', '', 'g')
  );
  v_suffix := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
  v_acc_sav := '40' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
  v_acc_chk := '41' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
  v_sav_id := v_member_id || '-a1';
  v_chk_id := v_member_id || '-a2';

  insert into public.profiles (
    id, auth_user_id, role, member_status, first_name, last_name, full_name,
    username, email, client_number, primary_account_id, kyc_status
  ) values (
    v_member_id, new.id, v_role, 'Active', v_first, v_last, v_full,
    v_username, new.email, 'C-' || v_suffix, v_sav_id,
    case when v_role = 'admin' then 'Approved' else 'Pending Review' end
  );

  insert into public.bank_accounts (
    id, member_id, name, type, account_number, masked_number, iban, balance, status
  ) values
    (v_sav_id, v_member_id, 'Savings', 'Savings', v_acc_sav, '**** ' || right(v_acc_sav, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_sav, 3, 4) || ' ' || substr(v_acc_sav, 7, 4), 0.00, 'Active'),
    (v_chk_id, v_member_id, 'Checking', 'Checking', v_acc_chk, '**** ' || right(v_acc_chk, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_chk, 3, 4) || ' ' || substr(v_acc_chk, 7, 4), 0.00, 'Active');

  insert into public.notifications (id, member_id, title, message, read)
  values (
    'n-welcome-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
    v_member_id,
    'Account created',
    'Welcome to Valtier Financial Group, ' || v_full || '! Your accounts are ready.',
    false
  );

  if v_role = 'admin' then
    insert into public.admin_audit_logs (admin_profile_id, admin_email, action, target_member_id, details)
    values (v_member_id, new.email, 'ADMIN_BOOTSTRAP', v_member_id, 'Initial administrator account provisioned.');
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- -----------------------------------------------------------------------------
-- 4. ADMIN LOGIN & ATOMIC SERVER-SIDE RPC FUNCTIONS
-- -----------------------------------------------------------------------------

-- Public read-only check: returns TRUE once at least one authenticated admin exists.
-- Used by the dedicated Admin Login page to show First-Time Admin Setup vs Admin Sign In.
create or replace function public.has_admin_account()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where role = 'admin'
      and auth_user_id is not null
  );
$$;

grant execute on function public.has_admin_account() to anon, authenticated;

-- Self-healing profile linker/provisioner for authenticated users signing in
create or replace function public.ensure_own_profile()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_meta jsonb;
  v_profile_id text;
  v_first text;
  v_last text;
  v_full text;
  v_username text;
  v_suffix text;
  v_acc_sav text;
  v_acc_chk text;
  v_sav_id text;
  v_chk_id text;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select id into v_profile_id
  from public.profiles
  where auth_user_id = v_uid
  limit 1;

  if v_profile_id is not null then
    if not exists (select 1 from public.bank_accounts where member_id = v_profile_id) then
      v_acc_sav := '40' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
      v_acc_chk := '41' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
      v_sav_id := v_profile_id || '-a1';
      v_chk_id := v_profile_id || '-a2';
      insert into public.bank_accounts (
        id, member_id, name, type, account_number, masked_number, iban, balance, status
      ) values
        (v_sav_id, v_profile_id, 'Savings', 'Savings', v_acc_sav, '**** ' || right(v_acc_sav, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_sav, 3, 4) || ' ' || substr(v_acc_sav, 7, 4), 0.00, 'Active'),
        (v_chk_id, v_profile_id, 'Checking', 'Checking', v_acc_chk, '**** ' || right(v_acc_chk, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_chk, 3, 4) || ' ' || substr(v_acc_chk, 7, 4), 0.00, 'Active')
      on conflict (id) do nothing;
      update public.profiles set primary_account_id = v_sav_id where id = v_profile_id and primary_account_id is null;
    end if;
    return v_profile_id;
  end if;

  select email, raw_user_meta_data
  into v_email, v_meta
  from auth.users
  where id = v_uid;

  if v_email is null then
    raise exception 'Auth user record not found.';
  end if;

  select id into v_profile_id
  from public.profiles
  where lower(email) = lower(v_email)
  limit 1;

  if v_profile_id is not null then
    update public.profiles
    set auth_user_id = v_uid
    where id = v_profile_id;
    if not exists (select 1 from public.bank_accounts where member_id = v_profile_id) then
      v_acc_sav := '40' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
      v_acc_chk := '41' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
      v_sav_id := v_profile_id || '-a1';
      v_chk_id := v_profile_id || '-a2';
      insert into public.bank_accounts (
        id, member_id, name, type, account_number, masked_number, iban, balance, status
      ) values
        (v_sav_id, v_profile_id, 'Savings', 'Savings', v_acc_sav, '**** ' || right(v_acc_sav, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_sav, 3, 4) || ' ' || substr(v_acc_sav, 7, 4), 0.00, 'Active'),
        (v_chk_id, v_profile_id, 'Checking', 'Checking', v_acc_chk, '**** ' || right(v_acc_chk, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_chk, 3, 4) || ' ' || substr(v_acc_chk, 7, 4), 0.00, 'Active')
      on conflict (id) do nothing;
      update public.profiles set primary_account_id = v_sav_id where id = v_profile_id and primary_account_id is null;
    end if;
    return v_profile_id;
  end if;

  v_profile_id := 'mem-' || replace(gen_random_uuid()::text, '-', '');
  v_first := coalesce(nullif(trim(v_meta ->> 'first_name'), ''), split_part(v_email, '@', 1));
  v_last := coalesce(nullif(trim(v_meta ->> 'last_name'), ''), 'Member');
  v_full := trim(v_first || ' ' || v_last);
  v_username := coalesce(
    nullif(trim(v_meta ->> 'username'), ''),
    regexp_replace(lower(split_part(v_email, '@', 1)), '[^a-z0-9]', '', 'g')
  );
  v_suffix := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
  v_acc_sav := '40' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
  v_acc_chk := '41' || lpad((floor(random() * 90000000) + 10000000)::bigint::text, 8, '0');
  v_sav_id := v_profile_id || '-a1';
  v_chk_id := v_profile_id || '-a2';

  insert into public.profiles (
    id, auth_user_id, role, member_status, first_name, last_name, full_name,
    username, email, client_number, primary_account_id, kyc_status
  ) values (
    v_profile_id, v_uid, 'member', 'Active', v_first, v_last, v_full,
    v_username, v_email, 'C-' || v_suffix, v_sav_id, 'Pending Review'
  );

  insert into public.bank_accounts (
    id, member_id, name, type, account_number, masked_number, iban, balance, status
  ) values
    (v_sav_id, v_profile_id, 'Savings', 'Savings', v_acc_sav, '**** ' || right(v_acc_sav, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_sav, 3, 4) || ' ' || substr(v_acc_sav, 7, 4), 0.00, 'Active'),
    (v_chk_id, v_profile_id, 'Checking', 'Checking', v_acc_chk, '**** ' || right(v_acc_chk, 4), 'US89 VALT 2514 8057 ' || substr(v_acc_chk, 3, 4) || ' ' || substr(v_acc_chk, 7, 4), 0.00, 'Active');

  return v_profile_id;
end;
$$;

grant execute on function public.ensure_own_profile() to authenticated;

-- Dedicated Admin Login verification RPC: confirms active admin role and logs sign-in
create or replace function public.verify_admin_access()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('is_admin', false, 'reason', 'Not authenticated.');
  end if;

  select * into v_profile
  from public.profiles
  where auth_user_id = auth.uid()
  limit 1;

  if not found then
    return jsonb_build_object('is_admin', false, 'reason', 'Profile not found.');
  end if;

  if v_profile.role <> 'admin' then
    return jsonb_build_object('is_admin', false, 'reason', 'This account does not have administrator privileges.');
  end if;

  if v_profile.member_status <> 'Active' then
    return jsonb_build_object('is_admin', false, 'reason', 'Administrator account is suspended or pending.');
  end if;

  insert into public.admin_audit_logs (admin_profile_id, admin_email, action, target_member_id, details)
  values (v_profile.id, v_profile.email, 'ADMIN_LOGIN', v_profile.id, 'Verified administrator sign-in.');

  return jsonb_build_object(
    'is_admin', true,
    'profile_id', v_profile.id,
    'email', v_profile.email,
    'full_name', v_profile.full_name
  );
end;
$$;

grant execute on function public.verify_admin_access() to authenticated;

-- One-time first-run admin bootstrap RPC: promotes the signed-in user ONLY if 0 authenticated admins exist
create or replace function public.bootstrap_first_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_has_admin boolean;
  v_profile public.profiles%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  -- Serialize concurrent bootstrap attempts
  perform pg_advisory_xact_lock(88421001);

  select exists (
    select 1 from public.profiles where role = 'admin' and auth_user_id is not null
  ) into v_has_admin;

  if v_has_admin then
    raise exception 'An administrator account already exists. Please sign in with admin credentials.';
  end if;

  update public.profiles
  set role = 'admin', member_status = 'Active', kyc_status = 'Approved'
  where auth_user_id = auth.uid()
  returning * into v_profile;

  if not found then
    raise exception 'Profile not found for authenticated user.';
  end if;

  insert into public.admin_audit_logs (admin_profile_id, admin_email, action, target_member_id, details)
  values (v_profile.id, v_profile.email, 'ADMIN_BOOTSTRAP', v_profile.id, 'Claimed initial administrator access.');

  return true;
end;
$$;

grant execute on function public.bootstrap_first_admin() to authenticated;

-- Admin atomic balance adjustment (credit / debit / set exact) with optional custom deposit date
create or replace function public.admin_adjust_balance(
  p_member_id text,
  p_account_id text,
  p_mode text,
  p_amount numeric,
  p_description text default 'Admin Balance Adjustment',
  p_record_tx boolean default true,
  p_notify boolean default true,
  p_date_label text default null,
  p_date_short text default null
)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.profiles%rowtype;
  v_acc public.bank_accounts%rowtype;
  v_delta numeric;
  v_next_balance numeric;
  v_tx_id text;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;

  select * into v_admin from public.profiles where auth_user_id = auth.uid() limit 1;

  if p_mode not in ('credit', 'debit', 'set') then
    raise exception 'Invalid adjustment mode.';
  end if;

  if p_amount < 0 or (p_mode <> 'set' and p_amount <= 0) then
    raise exception 'Invalid adjustment amount.';
  end if;

  select * into v_acc
  from public.bank_accounts
  where id = p_account_id and member_id = p_member_id
  for update;

  if not found then
    raise exception 'Target account not found.';
  end if;

  if p_mode = 'credit' then
    v_delta := p_amount;
    v_next_balance := round(v_acc.balance + p_amount, 2);
  elsif p_mode = 'debit' then
    v_delta := -p_amount;
    v_next_balance := greatest(0, round(v_acc.balance - p_amount, 2));
  else
    v_next_balance := round(p_amount, 2);
    v_delta := round(v_next_balance - v_acc.balance, 2);
  end if;

  update public.bank_accounts
  set balance = v_next_balance
  where id = v_acc.id;

  update public.virtual_cards
  set balance = v_next_balance
  where account_id = v_acc.id;

  if p_record_tx then
    v_tx_id := '#adm-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
    insert into public.transactions (
      id, member_id, account_id, type, amount, status, category, date_label, date_short,
      description, from_account, to_account, reference
    ) values (
      v_tx_id,
      p_member_id,
      v_acc.id,
      case when v_delta >= 0 then 'deposit' else 'withdrawal' end,
      v_delta,
      'approved',
      case when v_delta >= 0 then 'Income' else 'Adjustment' end,
      coalesce(nullif(trim(p_date_label), ''), to_char(now(), 'Mon DD, YYYY, HH12:MI AM')),
      coalesce(nullif(trim(p_date_short), ''), to_char(now(), 'MM/DD/YYYY')),
      coalesce(nullif(trim(p_description), ''), 'Admin Balance Adjustment'),
      case when v_delta < 0 then v_acc.name || ' (' || v_acc.masked_number || ')' else null end,
      case when v_delta >= 0 then v_acc.name || ' (' || v_acc.masked_number || ')' else null end,
      'VFG-ADM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
    );
  end if;

  if p_notify then
    insert into public.notifications (id, member_id, title, message, read)
    values (
      'n-adm-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
      p_member_id,
      case when v_delta >= 0 then 'Account Credited' else 'Account Balance Adjusted' end,
      v_acc.name || ' (' || v_acc.masked_number || ') balance updated to $' || to_char(v_next_balance, 'FM999,999,990.00') || '.',
      false
    );
  end if;

  insert into public.admin_audit_logs (admin_profile_id, admin_email, action, target_member_id, details)
  values (
    v_admin.id,
    v_admin.email,
    'BALANCE_' || upper(p_mode),
    p_member_id,
    v_acc.name || ' (' || v_acc.masked_number || ') set to $' || to_char(v_next_balance, 'FM999,999,990.00')
  );

  return v_next_balance;
end;
$$;

grant execute on function public.admin_adjust_balance(text, text, text, numeric, text, boolean, boolean, text, text) to authenticated;

-- Admin atomic transaction approval / decline with reason
create or replace function public.admin_set_transaction_status(
  p_tx_id text,
  p_status text,
  p_decline_reason text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.profiles%rowtype;
  v_tx public.transactions%rowtype;
  v_delta numeric := 0;
  v_reason text := coalesce(trim(p_decline_reason), '');
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;

  select * into v_admin from public.profiles where auth_user_id = auth.uid() limit 1;

  if p_status not in ('approved', 'pending', 'declined') then
    raise exception 'Invalid status.';
  end if;

  select * into v_tx from public.transactions where id = p_tx_id for update;
  if not found or v_tx.status = p_status then
    return;
  end if;

  if v_tx.status <> 'approved' and p_status = 'approved' then
    v_delta := v_tx.amount;
  elsif v_tx.status = 'approved' and p_status <> 'approved' then
    v_delta := -v_tx.amount;
  end if;

  if v_delta <> 0 and v_tx.account_id is not null then
    update public.bank_accounts
    set balance = greatest(0, round(balance + v_delta, 2))
    where id = v_tx.account_id;
  end if;

  update public.transactions
  set
    status = p_status,
    decline_reason = case when p_status = 'declined' then v_reason else '' end
  where id = v_tx.id;

  insert into public.notifications (id, member_id, title, message, read)
  values (
    'n-tx-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
    v_tx.member_id,
    'Transaction ' || initcap(p_status),
    v_tx.description || ' ($' || to_char(abs(v_tx.amount), 'FM999,999,990.00') || ') has been marked ' || p_status ||
      case when p_status = 'declined' and v_reason <> '' then '. Reason: ' || v_reason else '.' end,
    false
  );

  insert into public.admin_audit_logs (admin_profile_id, admin_email, action, target_member_id, details)
  values (
    v_admin.id,
    v_admin.email,
    'TX_' || upper(p_status),
    v_tx.member_id,
    'Transaction ' || v_tx.id || ' marked ' || p_status ||
      case when p_status = 'declined' and v_reason <> '' then ' (' || v_reason || ')' else '' end
  );
end;
$$;

grant execute on function public.admin_set_transaction_status(text, text, text) to authenticated;

-- Admin broadcast or targeted notification
create or replace function public.admin_broadcast_notification(
  p_target_member_id text,
  p_title text,
  p_message text
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.profiles%rowtype;
  v_count int := 0;
begin
  if not public.is_admin() then
    raise exception 'Administrator privileges required.';
  end if;

  select * into v_admin from public.profiles where auth_user_id = auth.uid() limit 1;

  if p_target_member_id is null or p_target_member_id = 'ALL' then
    insert into public.notifications (id, member_id, title, message, read)
    select
      'n-brd-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
      p.id,
      p_title,
      p_message,
      false
    from public.profiles p;
    get diagnostics v_count = row_count;
  else
    insert into public.notifications (id, member_id, title, message, read)
    values (
      'n-adm-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
      p_target_member_id,
      p_title,
      p_message,
      false
    );
    v_count := 1;
  end if;

  insert into public.admin_audit_logs (admin_profile_id, admin_email, action, target_member_id, details)
  values (
    v_admin.id,
    v_admin.email,
    'NOTIFICATION_DISPATCH',
    p_target_member_id,
    p_title || ' (' || v_count || ' recipient(s))'
  );

  return v_count;
end;
$$;

grant execute on function public.admin_broadcast_notification(text, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.virtual_cards enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.crypto_deposit_addresses enable row level security;

-- PROFILES
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (auth_user_id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_admin" on public.profiles;
create policy "profiles_insert_admin" on public.profiles
  for insert with check (public.is_admin());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
  for update using (auth_user_id = auth.uid() or public.is_admin())
  with check (auth_user_id = auth.uid() or public.is_admin());

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin" on public.profiles
  for delete using (public.is_admin());

-- BANK ACCOUNTS
drop policy if exists "accounts_select" on public.bank_accounts;
create policy "accounts_select" on public.bank_accounts
  for select using (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "accounts_insert" on public.bank_accounts;
create policy "accounts_insert" on public.bank_accounts
  for insert with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "accounts_update" on public.bank_accounts;
create policy "accounts_update" on public.bank_accounts
  for update using (member_id = public.current_member_id() or public.is_admin())
  with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "accounts_delete_admin" on public.bank_accounts;
create policy "accounts_delete_admin" on public.bank_accounts
  for delete using (public.is_admin());

-- TRANSACTIONS
drop policy if exists "transactions_select" on public.transactions;
create policy "transactions_select" on public.transactions
  for select using (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "transactions_insert" on public.transactions;
create policy "transactions_insert" on public.transactions
  for insert with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "transactions_update" on public.transactions;
create policy "transactions_update" on public.transactions
  for update using (member_id = public.current_member_id() or public.is_admin())
  with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "transactions_delete_admin" on public.transactions;
create policy "transactions_delete_admin" on public.transactions
  for delete using (public.is_admin());

-- VIRTUAL CARDS
drop policy if exists "cards_select" on public.virtual_cards;
create policy "cards_select" on public.virtual_cards
  for select using (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "cards_insert" on public.virtual_cards;
create policy "cards_insert" on public.virtual_cards
  for insert with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "cards_update" on public.virtual_cards;
create policy "cards_update" on public.virtual_cards
  for update using (member_id = public.current_member_id() or public.is_admin())
  with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "cards_delete_admin" on public.virtual_cards;
create policy "cards_delete_admin" on public.virtual_cards
  for delete using (public.is_admin());

-- NOTIFICATIONS
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications
  for select using (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "notifications_insert" on public.notifications;
create policy "notifications_insert" on public.notifications
  for insert with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications
  for update using (member_id = public.current_member_id() or public.is_admin())
  with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "notifications_delete_admin" on public.notifications;
create policy "notifications_delete_admin" on public.notifications
  for delete using (public.is_admin());

-- SUPPORT TICKETS
drop policy if exists "tickets_select" on public.support_tickets;
create policy "tickets_select" on public.support_tickets
  for select using (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "tickets_insert" on public.support_tickets;
create policy "tickets_insert" on public.support_tickets
  for insert with check (member_id = public.current_member_id() or public.is_admin());

drop policy if exists "tickets_update_admin" on public.support_tickets;
create policy "tickets_update_admin" on public.support_tickets
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "tickets_delete_admin" on public.support_tickets;
create policy "tickets_delete_admin" on public.support_tickets
  for delete using (public.is_admin());

-- ADMIN AUDIT LOGS (admins only)
drop policy if exists "audit_logs_select_admin" on public.admin_audit_logs;
create policy "audit_logs_select_admin" on public.admin_audit_logs
  for select using (public.is_admin());

drop policy if exists "audit_logs_insert_admin" on public.admin_audit_logs;
create policy "audit_logs_insert_admin" on public.admin_audit_logs
  for insert with check (public.is_admin());

-- CRYPTO DEPOSIT ADDRESSES (members read active; admins full control)
drop policy if exists "crypto_addresses_select" on public.crypto_deposit_addresses;
create policy "crypto_addresses_select" on public.crypto_deposit_addresses
  for select using (active = true or public.is_admin());

drop policy if exists "crypto_addresses_insert_admin" on public.crypto_deposit_addresses;
create policy "crypto_addresses_insert_admin" on public.crypto_deposit_addresses
  for insert with check (public.is_admin());

drop policy if exists "crypto_addresses_update_admin" on public.crypto_deposit_addresses;
create policy "crypto_addresses_update_admin" on public.crypto_deposit_addresses
  for update using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "crypto_addresses_delete_admin" on public.crypto_deposit_addresses;
create policy "crypto_addresses_delete_admin" on public.crypto_deposit_addresses
  for delete using (public.is_admin());

-- Explicit table-level privileges (all row access remains strictly enforced by RLS above)
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.bank_accounts,
  public.transactions,
  public.virtual_cards,
  public.notifications,
  public.support_tickets,
  public.crypto_deposit_addresses
to authenticated, service_role;

grant select, insert on table
  public.admin_audit_logs
to authenticated;

grant all on table
  public.admin_audit_logs
to service_role;

-- -----------------------------------------------------------------------------
-- 6. REALTIME PUBLICATION (LIVE SYNC BETWEEN ADMIN & MEMBER DASHBOARDS)
-- -----------------------------------------------------------------------------

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'bank_accounts',
    'transactions',
    'virtual_cards',
    'notifications',
    'support_tickets',
    'admin_audit_logs',
    'crypto_deposit_addresses'
  ] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. SUPABASE STORAGE BUCKET FOR MEMBER PROFILE AVATARS (5 MB, JPEG/PNG/WEBP)
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  )
  with check (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- -----------------------------------------------------------------------------
-- 8. PRIVATE SUPABASE STORAGE BUCKET FOR KYC IDENTITY DOCUMENTS
--    Private (public = false), 10 MB max, JPEG/PNG/WebP/PDF only.
--    Strictly restricted to the owning authenticated member and admins.
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'kyc-documents',
  'kyc-documents',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kyc_select_own_or_admin" on storage.objects;
create policy "kyc_select_own_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'kyc-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "kyc_insert_own_or_admin" on storage.objects;
create policy "kyc_insert_own_or_admin" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'kyc-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "kyc_update_own_or_admin" on storage.objects;
create policy "kyc_update_own_or_admin" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'kyc-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  )
  with check (
    bucket_id = 'kyc-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "kyc_delete_own_or_admin" on storage.objects;
create policy "kyc_delete_own_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'kyc-documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
