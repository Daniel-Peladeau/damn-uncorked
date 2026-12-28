create table public.want_to_try (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  wine_name text not null check (char_length(btrim(wine_name)) between 1 and 200),
  winery text check (char_length(winery) <= 200),
  vintage int check (vintage between 1900 and 2100),
  wine_type public.wine_type,
  region text check (char_length(region) <= 200),
  country text check (char_length(country) <= 200),
  source text check (char_length(source) <= 200),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index want_to_try_created_at_idx on public.want_to_try (created_at desc);
create index want_to_try_created_by_idx on public.want_to_try (created_by);

alter table public.want_to_try enable row level security;

revoke all on public.want_to_try from anon;
revoke all on public.want_to_try from authenticated;
grant select, insert, delete on public.want_to_try to authenticated;

create policy "Allowlisted users can read want_to_try"
  on public.want_to_try for select to authenticated
  using ((select private.is_allowed_user()));

create policy "Allowlisted users can add to want_to_try"
  on public.want_to_try for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.is_allowed_user()));

create policy "Allowlisted users can remove from want_to_try"
  on public.want_to_try for delete to authenticated
  using ((select private.is_allowed_user()));
