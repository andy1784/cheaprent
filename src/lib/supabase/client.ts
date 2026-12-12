import { createBrowserClient } from '@supabase/ssr';
import { publicEnv } from '@/env';

export function createSupabaseClient() {
  const { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_PUBLISHABLE_KEY } =
    publicEnv;
  const publishableKey = PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? PUBLIC_SUPABASE_ANON_KEY;
  if (!PUBLIC_SUPABASE_URL || !publishableKey) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key.');
  }
  return createBrowserClient(PUBLIC_SUPABASE_URL, publishableKey);
}
