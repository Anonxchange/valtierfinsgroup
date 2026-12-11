import { createClient } from '@supabase/supabase-js';

interface VercelRequestLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  json: (payload: unknown) => void;
}

const ipHits = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX = 15;

function getClientIp(headers: Record<string, string | string[] | undefined>): string {
  const fwd = headers['x-forwarded-for'] ?? headers['X-Forwarded-For'];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  if (raw) return raw.split(',')[0].trim();
  const real = headers['x-real-ip'] ?? headers['X-Real-Ip'];
  return (Array.isArray(real) ? real[0] : real) ?? 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || entry.resetAt <= now) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX;
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    res.status(501).json({
      error: 'Server-side registration is not configured.',
    });
    return;
  }

  const ip = getClientIp(req.headers);
  if (isRateLimited(ip)) {
    res.status(429).json({
      error: 'Too many signup attempts from this network. Please wait a few minutes and try again.',
    });
    return;
  }

  const body = (typeof req.body === 'object' && req.body !== null
    ? req.body
    : {}) as Record<string, unknown>;

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim().slice(0, 80) : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim().slice(0, 80) : '';
  const username = typeof body.username === 'string' ? body.username.trim().slice(0, 60) : '';
  const requestedAdminBootstrap = body.requestedAdminBootstrap === true;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Strict server-side one-time admin bootstrap check
  if (requestedAdminBootstrap) {
    const { data: existingAdmin, error: checkErr } = await adminClient
      .from('profiles')
      .select('id')
      .eq('role', 'admin')
      .not('auth_user_id', 'is', null)
      .limit(1);

    if (checkErr) {
      res.status(500).json({ error: 'Unable to verify administrator status.' });
      return;
    }

    if (existingAdmin && existingAdmin.length > 0) {
      res.status(403).json({
        error: 'An administrator account already exists. Please sign in instead.',
      });
      return;
    }
  }

  // Create user via Admin API with email_confirm: true to bypass Supabase's 2-email/hr built-in SMTP limit
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      first_name: firstName || email.split('@')[0],
      last_name: lastName || (requestedAdminBootstrap ? 'Admin' : 'Member'),
      username: username || email.split('@')[0].replace(/[^a-z0-9_]/gi, ''),
      ...(requestedAdminBootstrap ? { requested_admin_bootstrap: true } : {}),
    },
  });

  if (error) {
    const msg = error.message?.toLowerCase() ?? '';
    if (msg.includes('already been registered') || msg.includes('already exists')) {
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in instead.',
      });
      return;
    }
    res.status(400).json({ error: error.message || 'Unable to register account.' });
    return;
  }

  res.status(201).json({
    userId: data.user?.id ?? null,
    email: data.user?.email ?? email,
  });
}
