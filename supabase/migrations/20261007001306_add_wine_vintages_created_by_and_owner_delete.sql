-- Who logged each vintage, so deletion (#63) can be limited to them.
-- Nullable + ON DELETE SET NULL: removing an auth user must never cascade
-- into deleting wines (and the other person's reviews along with them).
alter table public.wine_vintages
  add column created_by uuid references auth.users (id) on delete set null;

create index wine_vintages_created_by_idx on public.wine_vintages (created_by);

-- Backfill: whoever reviewed the vintage first is the best available proxy
-- for who logged it (the add-wine flow creates the vintage and the logger's
-- review together).
update public.wine_vintages wv
set created_by = (
  select r.user_id
  from public.reviews r
  where r.wine_vintage_id = wv.id
  order by r.created_at
  limit 1
);

-- Owner is always the session user on insert and can never be changed on
-- update — clients can't claim or transfer ownership. Created after the
-- backfill above so that update isn't overwritten.
create function public.set_wine_vintage_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;

create trigger wine_vintages_set_created_by
  before insert or update on public.wine_vintages
  for each row execute function public.set_wine_vintage_created_by();

grant delete on public.wine_vintages to authenticated;

create policy "Loggers can delete their own wine_vintages"
  on public.wine_vintages
  for delete
  to authenticated
  using (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.allowed_users au where au.email = auth.email()
    )
  );
