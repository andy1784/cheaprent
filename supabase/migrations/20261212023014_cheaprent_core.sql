-- CheapRent application schema. Run with `supabase db reset` before promoting.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.search_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null default (timezone('utc', now()))::date,
  search_count integer not null default 0 check (search_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);
create table public.guest_usage (
  guest_key_hash bytea not null check (octet_length(guest_key_hash) = 32),
  usage_date date not null default (timezone('utc', now()))::date,
  search_count integer not null default 0 check (search_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (guest_key_hash, usage_date)
);
create table public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  filters jsonb not null default '{}'::jsonb check (jsonb_typeof(filters) = 'object'),
  created_at timestamptz not null default now()
);
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (char_length(source) between 1 and 80),
  listing_id text not null check (char_length(listing_id) between 1 and 200),
  created_at timestamptz not null default now(),
  unique (user_id, source, listing_id)
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('stripe')),
  provider_customer_id text,
  provider_subscription_id text unique,
  status text not null check (status in ('incomplete', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('stripe')),
  provider_event_id text not null,
  event_type text not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);
create table public.api_usage (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  endpoint text not null,
  status_code smallint not null check (status_code between 100 and 599),
  recorded_at timestamptz not null default now()
);
create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index search_history_user_created_idx on public.search_history (user_id, created_at desc);
create index favorites_user_created_idx on public.favorites (user_id, created_at desc);
create index subscriptions_user_status_idx on public.subscriptions (user_id, status);
create index payment_events_created_idx on public.payment_events (created_at desc);
create index api_usage_recorded_idx on public.api_usage (recorded_at desc);
create index api_usage_user_recorded_idx on public.api_usage (user_id, recorded_at desc) where user_id is not null;
create index admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_actor_created_idx on public.admin_audit_logs (actor_user_id, created_at desc);

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function private.set_updated_at();
create trigger subscriptions_set_updated_at before update on public.subscriptions
for each row execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80), ''));
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();

create or replace function private.increment_search_usage()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() <> new.user_id then
    raise exception 'Search history owner does not match the authenticated user' using errcode = '42501';
  end if;
  insert into public.search_usage (user_id, usage_date, search_count)
  values (new.user_id, (timezone('utc', now()))::date, 1)
  on conflict (user_id, usage_date)
  do update set search_count = public.search_usage.search_count + 1, updated_at = now();
  return new;
end;
$$;
revoke all on function private.increment_search_usage() from public, anon, authenticated;
create trigger search_history_increment_usage after insert on public.search_history
for each row execute function private.increment_search_usage();

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.user_id = (select auth.uid()) and p.role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.search_usage enable row level security;
alter table public.guest_usage enable row level security;
alter table public.search_history enable row level security;
alter table public.favorites enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_events enable row level security;
alter table public.api_usage enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Remove Supabase/Postgres default grants before adding the minimal Data API surface.
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;

grant select on public.profiles, public.search_usage, public.search_history, public.favorites, public.subscriptions to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
grant insert (user_id, filters) on public.search_history to authenticated;
grant delete on public.search_history to authenticated;
grant insert (user_id, source, listing_id) on public.favorites to authenticated;
grant delete on public.favorites to authenticated;
grant select on public.admin_audit_logs to authenticated;
grant all on public.guest_usage, public.payment_events, public.api_usage, public.subscriptions,
  public.profiles, public.search_usage, public.search_history, public.favorites,
  public.admin_audit_logs to service_role;
grant usage, select on sequence public.api_usage_id_seq, public.admin_audit_logs_id_seq to service_role;

create policy profiles_select_own on public.profiles for select to authenticated
using ((select auth.uid()) = user_id);
create policy profiles_update_own on public.profiles for update to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy search_usage_select_own on public.search_usage for select to authenticated
using ((select auth.uid()) = user_id);
create policy search_history_select_own on public.search_history for select to authenticated
using ((select auth.uid()) = user_id);
create policy search_history_insert_own on public.search_history for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy search_history_delete_own on public.search_history for delete to authenticated
using ((select auth.uid()) = user_id);
create policy favorites_select_own on public.favorites for select to authenticated
using ((select auth.uid()) = user_id);
create policy favorites_insert_own on public.favorites for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy favorites_delete_own on public.favorites for delete to authenticated
using ((select auth.uid()) = user_id);
create policy subscriptions_select_own on public.subscriptions for select to authenticated
using ((select auth.uid()) = user_id);
create policy admin_audit_logs_select_admin on public.admin_audit_logs for select to authenticated
using ((select private.is_admin()));

comment on table public.profiles is 'Authenticated users may edit display_name and avatar_url only; role is server controlled.';
comment on table public.search_usage is 'Daily user counter updated only by the search history trigger.';
comment on table public.guest_usage is 'Guest counters; inaccessible to anon/authenticated and intended for trusted server writers.';
comment on table public.search_history is 'User search filters only; does not store rental listing records.';
comment on table public.favorites is 'External listing references; does not create or represent rental listings.';
comment on table public.subscriptions is 'Provider managed payment state; authenticated clients are read-only.';
comment on table public.payment_events is 'Minimal provider event identifiers and status; raw payment payloads are not stored.';
comment on table public.api_usage is 'Server managed operational request telemetry.';
comment on table public.admin_audit_logs is 'Server managed administrative audit records; admins may read.';
