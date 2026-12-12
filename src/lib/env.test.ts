import { describe, expect, it } from 'vitest';
import { validatePublicEnv } from '../env';

describe('validatePublicEnv', () => {
  it('accepts an empty configuration while integrations are not connected', () => {
    expect(validatePublicEnv({})).toEqual({});
  });

  it('requires a Supabase URL and publishable key together', () => {
    expect(() => validatePublicEnv({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' })).toThrow(
      /Set PUBLIC_SUPABASE_URL/,
    );
  });

  it('accepts the recommended publishable key', () => {
    expect(
      validatePublicEnv({
        PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      }).PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ).toBe('sb_publishable_test');
  });

  it('rejects configuring both public key formats', () => {
    expect(() =>
      validatePublicEnv({
        PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
        PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
        PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon-test',
      }),
    ).toThrow(/Set only PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  it('rejects invalid project URLs', () => {
    expect(() =>
      validatePublicEnv({ PUBLIC_SUPABASE_URL: 'not-a-url', PUBLIC_SUPABASE_ANON_KEY: 'public' }),
    ).toThrow(/Invalid public/);
  });
});
