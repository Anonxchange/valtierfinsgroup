import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://zktorxpxfmijvhdmapjh.supabase.co';

function normalizeSupabaseProjectUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const storageMatch = parsed.hostname.match(/^([a-z0-9-]+)\.storage\.supabase\.co$/i);
    if (storageMatch) {
      return `https://${storageMatch[1]}.supabase.co`;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return trimmed;
  }
}

const rawEnvUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_STORAGE_ENDPOINT as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_URL;

export const supabaseUrl = normalizeSupabaseProjectUrl(rawEnvUrl);

const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https?:\/\//i.test(supabaseUrl)
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
