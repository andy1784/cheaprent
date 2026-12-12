begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), 'profiles enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.search_usage'::regclass), 'search_usage enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.guest_usage'::regclass), 'guest_usage enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.search_history'::regclass), 'search_history enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.favorites'::regclass), 'favorites enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.subscriptions'::regclass), 'subscriptions enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.payment_events'::regclass), 'payment_events enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.api_usage'::regclass), 'api_usage enables RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.admin_audit_logs'::regclass), 'admin_audit_logs enables RLS');

select ok(not has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE'), 'users cannot edit their profile role');
select ok(not has_table_privilege('authenticated', 'public.search_usage', 'UPDATE'), 'users cannot update search counters');
select ok(not has_table_privilege('authenticated', 'public.search_usage', 'INSERT'), 'users cannot insert search counters');
select ok(not has_table_privilege('authenticated', 'public.subscriptions', 'UPDATE'), 'users cannot change subscription status');
select ok(not has_table_privilege('authenticated', 'public.subscriptions', 'INSERT'), 'users cannot insert subscription state');
select ok(not has_table_privilege('authenticated', 'public.payment_events', 'SELECT'), 'payment events are not readable by users');
select ok(not has_table_privilege('authenticated', 'public.guest_usage', 'SELECT'), 'guest usage is not readable by users');
select ok(not has_function_privilege('authenticated', 'private.handle_new_user()', 'EXECUTE'), 'profile trigger function is not callable');
select ok(not has_function_privilege('authenticated', 'private.increment_search_usage()', 'EXECUTE'), 'search counter trigger function is not callable');
select ok(not has_function_privilege('authenticated', 'private.set_updated_at()', 'EXECUTE'), 'timestamp trigger function is not callable');
select ok(has_function_privilege('authenticated', 'private.is_admin()', 'EXECUTE'), 'admin policy helper is callable only for row policy evaluation');

select * from finish();
rollback;
