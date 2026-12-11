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

function getHeader(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const value = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    res.status(501).json({
      error:
        'Server-side Supabase admin credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are not configured.',
    });
    return;
  }

  const authHeader = getHeader(req.headers, 'authorization');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty access token.' });
    return;
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Verify caller JWT cryptographically via Supabase Auth
  const { data: userData, error: authErr } = await adminClient.auth.getUser(token);
  if (authErr || !userData?.user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }

  // Enforce server-side admin role check against profiles table
  const { data: callerProfile, error: roleErr } = await adminClient
    .from('profiles')
    .select('role')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (roleErr || callerProfile?.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges are required.' });
    return;
  }

  const body = (typeof req.body === 'object' && req.body !== null
    ? req.body
    : {}) as Record<string, unknown>;

  if (req.method === 'POST') {
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
    const username = typeof body.username === 'string' ? body.username.trim() : '';

    if (!email || !email.includes('@') || password.length < 8) {
      res.status(400).json({
        error: 'A valid email and password (at least 8 characters) are required.',
      });
      return;
    }

    const { data, error } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        username,
      },
    });

    if (error) {
      res.status(400).json({ error: 'Unable to create auth user.' });
      return;
    }

    res.status(201).json({ authUserId: data.user.id, email: data.user.email });
    return;
  }

  if (req.method === 'DELETE') {
    const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
    if (!memberId) {
      res.status(400).json({ error: 'memberId is required.' });
      return;
    }

    const { data: targetProfile } = await adminClient
      .from('profiles')
      .select('auth_user_id')
      .eq('id', memberId)
      .maybeSingle();

    const { error: delProfileErr } = await adminClient
      .from('profiles')
      .delete()
      .eq('id', memberId);

    if (delProfileErr) {
      res.status(500).json({ error: 'Failed to delete member profile.' });
      return;
    }

    if (targetProfile?.auth_user_id) {
      await adminClient.auth.admin.deleteUser(targetProfile.auth_user_id);
    }

    res.status(200).json({ deleted: true });
    return;
  }

  res.status(405).json({ error: 'Method not allowed.' });
}
