# Supabase Backend Setup — Valtier Financial Group

## 1. Run the SQL Schema
1. Open your Supabase project dashboard -> **SQL Editor** -> **New query**.
2. Paste and run the full contents of `supabase/schema.sql`.
   - Creates `profiles`, `bank_accounts`, `transactions`, `virtual_cards`, `notifications`, `support_tickets`, and `admin_audit_logs`.
   - Configures Row Level Security (RLS), non-admin privilege guards, dedicated Admin Login verification (`verify_admin_access`, `has_admin_account`, `bootstrap_first_admin`), atomic balance/transaction/broadcast RPCs, auto-provisioning on member signup, and Supabase Realtime.
3. *(Optional)* Run `supabase/seed.sql` to populate sample members and ledger records.

## 2. Configure Environment Variables (Local & Vercel)
In your `.env` file and Vercel Project Settings -> Environment Variables, add:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

*(Optional — for Vercel serverless elevated Auth user creation/deletion at `/api/admin/users`)*:
```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```
Never expose `SUPABASE_SERVICE_ROLE_KEY` with a `VITE_` prefix.

## 3. Dedicated Admin Login (`#/admin-login`)
- Open `#/admin-login` (or `/admin/login`) on your deployed site.
- If no administrator account exists yet in Supabase, the Admin Login page automatically offers **Initial Admin Setup** to create your first administrator credentials securely.
- Once an administrator exists, `#/admin-login` strictly requires an account with `role = 'admin'` in `public.profiles`.
- To promote any existing member to administrator later, run in Supabase SQL Editor:

```sql
UPDATE public.profiles SET role = 'admin' WHERE lower(email) = 'admin@example.com';
```
