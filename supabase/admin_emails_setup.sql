-- =============================================================================
-- Valtier Financial Group — Admin Support Email Desk (Resend)
-- Run this once in the Supabase SQL Editor before deploying the Edge Functions.
-- =============================================================================

create table if not exists public.admin_emails (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('inbound', 'outbound')),
  from_email text not null,
  from_name text,
  to_email text not null,
  to_name text,
  reply_to text,
  subject text not null,
  body_text text,
  body_html text,
  status text not null default 'received',
  is_read boolean not null default false,
  resend_id text,
  in_reply_to text,
  sent_by_admin_email text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_emails_direction_created
  on public.admin_emails (direction, created_at desc);

create index if not exists idx_admin_emails_unread_inbound
  on public.admin_emails (is_read)
  where direction = 'inbound';

create index if not exists idx_admin_emails_resend_id
  on public.admin_emails (resend_id)
  where resend_id is not null;

-- Enforce strict admin-only Row Level Security (uses existing public.is_admin())
alter table public.admin_emails enable row level security;

drop policy if exists "admin_emails_admin_select" on public.admin_emails;
create policy "admin_emails_admin_select"
  on public.admin_emails
  for select
  using (public.is_admin());

drop policy if exists "admin_emails_admin_insert" on public.admin_emails;
create policy "admin_emails_admin_insert"
  on public.admin_emails
  for insert
  with check (public.is_admin());

drop policy if exists "admin_emails_admin_update" on public.admin_emails;
create policy "admin_emails_admin_update"
  on public.admin_emails
  for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_emails_admin_delete" on public.admin_emails;
create policy "admin_emails_admin_delete"
  on public.admin_emails
  for delete
  using (public.is_admin());

-- Grant table privileges to authenticated (RLS still enforces public.is_admin()) and service_role
grant select, insert, update, delete on table public.admin_emails to authenticated;
grant all on table public.admin_emails to service_role;

-- Enable Realtime updates so incoming emails appear live in Admin Support
do $$
begin
  alter publication supabase_realtime add table public.admin_emails;
exception
  when duplicate_object then null;
end $$;

-- Immediately refresh PostgREST schema cache so the table is visible right away
notify pgrst, 'reload schema';
