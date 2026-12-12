import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { env } from 'cloudflare:workers';
import type { APIContext } from 'astro';
import { publicEnv, validatePublicEnv } from '@/env';

interface CheapRentBindings {
  PUBLIC_SUPABASE_URL?: string;
  PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
}

/** Request-scoped Supabase client; uses only the public key and the visitor's cookies. */
export function createSupabaseServerClient(context: APIContext, responseHeaders: Headers) {
  const bindings = env as CheapRentBindings;
  const runtimeEnv = validatePublicEnv({
    PUBLIC_SUPABASE_URL: bindings.PUBLIC_SUPABASE_URL ?? publicEnv.PUBLIC_SUPABASE_URL,
    PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      bindings.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? publicEnv.PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    PUBLIC_SUPABASE_ANON_KEY: publicEnv.PUBLIC_SUPABASE_ANON_KEY,
  });
  const { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_PUBLISHABLE_KEY } =
    runtimeEnv;
  const publishableKey = PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? PUBLIC_SUPABASE_ANON_KEY;
  if (!PUBLIC_SUPABASE_URL || !publishableKey) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key.');
  }

  return createServerClient(PUBLIC_SUPABASE_URL, publishableKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(context.request.headers.get('Cookie') ?? '');
      },
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value, options } of cookiesToSet) {
          context.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(cacheHeaders)) {
          responseHeaders.set(name, value);
        }
      },
    },
  });
}
