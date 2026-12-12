import { describe, expect, it } from 'vitest';
import { validatePublicEnv } from '../env';

describe('validatePublicEnv', () => {
  it('accepts an empty configuration while integrations are not connected', () => {
    expect(validatePublicEnv({})).toEqual({});
  });

  it('requires the Supabase URL and anon key together', () => {
    expect(() => validatePublicEnv({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' })).toThrow(
      /Set both/,
    );
  });

  it('rejects invalid project URLs', () => {
    expect(() =>
      validatePublicEnv({ PUBLIC_SUPABASE_URL: 'not-a-url', PUBLIC_SUPABASE_ANON_KEY: 'public' }),
    ).toThrow(/Invalid public/);
  });
});
