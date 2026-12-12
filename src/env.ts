import { z } from 'zod';

const publicEnvSchema = z.object({
  PUBLIC_SUPABASE_URL: z.url().optional(),
  PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function validatePublicEnv(input: Record<string, unknown>): PublicEnv {
  const parsed = publicEnvSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid public environment configuration: ${z.treeifyError(parsed.error)}`);
  }
  const { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } = parsed.data;
  if (Boolean(PUBLIC_SUPABASE_URL) !== Boolean(PUBLIC_SUPABASE_ANON_KEY)) {
    throw new Error(
      'Set both PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY, or leave both unset.',
    );
  }
  return parsed.data;
}

export const publicEnv = validatePublicEnv(import.meta.env);
