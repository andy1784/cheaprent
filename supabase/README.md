# CheapRent database

## Migrations

Apply local changes with `npx supabase start` and `npx supabase db reset`; reset applies all files in `migrations/`. Then run `npx supabase test db` for the database tests.

| Migration                           | Purpose                                                                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261212023014_cheaprent_core.sql` | Creates the nine application tables, indexes, RLS policies, profile signup trigger, daily search counter trigger, fixed-search-path private functions, restricted grants, and table comments. |

The migration intentionally does not create rental listing records or fake seed data. `favorites` stores provider/listing identifiers only.

## Security model

- `profiles`: users can read their own row and update only `display_name` and `avatar_url`. The `role` column has no authenticated update grant. Signup inserts a default `user` profile.
- `search_usage`: users can read their own daily totals. Authenticated users have no INSERT/UPDATE/DELETE permission; a private trigger increments the total atomically when a user creates a `search_history` row. Users cannot set a counter value.
- `guest_usage`, `payment_events`, and `api_usage`: RLS is enabled and application roles have no access. A trusted server integration can write these with a server credential after one is provisioned. No service or secret key is included in the app.
- `subscriptions`: users can read their own subscription row but cannot create or mutate payment status. A verified payment webhook should be the only writer.
- `search_history` and `favorites`: row ownership is enforced by grants and RLS. Favorites refer to external IDs and do not imply a real listing exists.
- `admin_audit_logs`: authenticated users can query only when `private.is_admin()` finds a server-assigned admin role. Clients cannot write audit records.
- Security-definer functions use an empty fixed `search_path`; trigger functions are not executable by client roles. `private` is not an exposed PostgREST schema.

The `service_role` grants are for trusted server-side operations only. Never place a service/secret key in a `PUBLIC_*` variable, browser bundle, or committed environment file. The current Cloudflare app uses only the Supabase publishable key and does not implement payment or guest-counter writes without a trusted webhook/server credential.

## Database tests

`tests/database/security.test.sql` uses pgTAP to assert RLS is enabled for every table and that user roles cannot change profile roles, search counters, subscription/payment state, or guest counters. Run it against the local Supabase stack:

```sh
npx supabase start
npx supabase db reset
npx supabase test db
```

To promote, review the generated migration, run the test suite against a clean local stack, then use the Supabase CLI's hosted migration workflow against the intended project. The connected dashboard integration currently lacks permission for the CheapRent project, so no hosted database has been modified by this repository change.
