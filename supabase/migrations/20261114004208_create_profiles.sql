create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_allowed_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.allowed_users
    where email = (auth.jwt() ->> 'email')
  );
$$;
revoke execute on function private.is_allowed_user() from public, anon;
grant execute on function private.is_allowed_user() to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 50),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  favorite_wine_type public.wine_type,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Allowlisted users can read profiles"
  on public.profiles for select to authenticated
  using ((select private.is_allowed_user()));

create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and (select private.is_allowed_user()));

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select private.is_allowed_user()))
  with check (id = (select auth.uid()) and (select private.is_allowed_user()));

revoke all on public.profiles from anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant update (display_name, avatar_url, favorite_wine_type) on public.profiles to authenticated;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.update_updated_at();

insert into public.profiles (id, display_name)
select u.id, left(coalesce(nullif(btrim(a.name), ''), split_part(u.email, '@', 1)), 50)
from auth.users u
join public.allowed_users a on a.email = u.email
on conflict (id) do nothing;
