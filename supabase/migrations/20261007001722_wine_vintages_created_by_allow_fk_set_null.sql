-- The ON DELETE SET NULL action on created_by runs as an UPDATE, which the
-- previous version of this trigger reverted — leaving created_by dangling
-- at a deleted auth user. Only lock the column for API roles; FK actions
-- run as the table owner and must be allowed to null it.
create or replace function public.set_wine_vintage_created_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  elsif current_user in ('authenticated', 'anon') then
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;
