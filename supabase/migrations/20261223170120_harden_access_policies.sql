set local lock_timeout = '5s';

-- 1. Allowlist required on every app table. Restrictive policies are ANDed
--    with the existing permissive ones, which still decide who can do what.
do $$
declare t text;
begin
  foreach t in array array['reviews','wines','wineries','wine_vintages','wine_grapes','grapes','profiles','want_to_try'] loop
    execute format(
      'create policy "Allowlist required" on public.%I as restrictive for all to authenticated
         using ((select private.is_allowed_user())) with check ((select private.is_allowed_user()))', t);
  end loop;
end $$;

-- 2. allowed_users: one policy instead of two identical ones.
drop policy "Users can only see their own entry" on public.allowed_users;
drop policy "Users can check their own allowlist status" on public.allowed_users;
create policy "Users can check their own allowlist status" on public.allowed_users
  for select to authenticated using (email = (select auth.jwt() ->> 'email'));

-- 3. reviews
drop policy "Users can read their own reviews" on public.reviews;
drop policy "Users can insert their own reviews" on public.reviews;
drop policy "Users can update their own reviews" on public.reviews;
drop policy "Users can delete their own reviews" on public.reviews;
create policy "Users can insert their own reviews" on public.reviews
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users can update their own reviews" on public.reviews
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users can delete their own reviews" on public.reviews
  for delete to authenticated using (user_id = (select auth.uid()));

-- 4. Shared allowlist helper instead of inline lookups.
drop policy "Loggers can delete their own wine_vintages" on public.wine_vintages;
create policy "Loggers can delete their own wine_vintages" on public.wine_vintages
  for delete to authenticated
  using (created_by = (select auth.uid()) and (select private.is_allowed_user()));
drop policy "Allowed users can delete wine_grapes" on public.wine_grapes;
create policy "Allowed users can delete wine_grapes" on public.wine_grapes
  for delete to authenticated using ((select private.is_allowed_user()));

-- 5. Functions
alter function public.update_updated_at() set search_path = '';
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- 6. Unused view
drop view public.wine_rankings;

-- 7. Table privileges
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger, maintain on all tables in schema public from authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke truncate, references, trigger, maintain on tables from authenticated;
