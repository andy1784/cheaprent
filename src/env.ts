import { z } from 'zod';

const publicEnvSchema = z.object({
  PUBLIC_SUPABASE_URL: z.url().optional(),
  PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
  // Kept for local deployments that have not yet rotated from the legacy public anon key.
  PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function validatePublicEnv(input: Record<string, unknown>): PublicEnv {
  const parsed = publicEnvSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid public environment configuration: ${z.treeifyError(parsed.error)}`);
  }
  const { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_PUBLISHABLE_KEY } =
    parsed.data;
  if (PUBLIC_SUPABASE_ANON_KEY && PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Set only PUBLIC_SUPABASE_PUBLISHABLE_KEY; do not configure both public keys.');
  }
  const publicKey = PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? PUBLIC_SUPABASE_ANON_KEY;
  if (Boolean(PUBLIC_SUPABASE_URL) !== Boolean(publicKey)) {
    throw new Error('Set PUBLIC_SUPABASE_URL and a public key together, or leave both unset.');
  }
  return parsed.data;
}

export const publicEnv = validatePublicEnv(import.meta.env);
