import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/**
 * Публичные ключи Supabase безопасно использовать в браузере:
 * доступ к данным ограничен RLS. Service Role Key здесь использовать нельзя.
 */
export const isSupabaseConfigured =
  /^https?:\/\//i.test(rawUrl) &&
  rawKey.length > 10 &&
  !rawUrl.includes('your-project-ref') &&
  !rawKey.includes('your-anon');

const fallbackUrl = 'http://localhost:54321';
const fallbackKey = 'public-anon-key-placeholder';

export const supabase = createClient(
  isSupabaseConfigured ? rawUrl : fallbackUrl,
  isSupabaseConfigured ? rawKey : fallbackKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
      storageKey: 'us-two-auth',
    },
  },
);
