-- Access policy tests. Any failure raises an error; everything is rolled back.
-- Run the whole file as `postgres` (SQL editor or psql with ON_ERROR_STOP=1).
begin;

-- Schema-wide rules, so a new table that skips them fails here.
do $$
declare bad text;
begin
  select string_agg(c.relname, ', ') into bad from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity;
  if bad is not null then raise exception 'TEST FAILED: RLS is off on: %', bad; end if;

  -- allowed_users is exempt: sign-in reads it to make the allowlist decision.
  select string_agg(c.relname, ', ') into bad from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and c.relname <> 'allowed_users'
     and not exists (
       select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = c.relname and p.permissive = 'RESTRICTIVE' and p.cmd = 'ALL'
          and p.qual like '%is_allowed_user()%' and p.with_check like '%is_allowed_user()%');
  if bad is not null then raise exception 'TEST FAILED: no restrictive allowlist policy on: %', bad; end if;

  select string_agg(c.relname, ', ') into bad from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
     and (has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate, references, trigger, maintain')
          or has_table_privilege('authenticated', c.oid, 'truncate, references, trigger, maintain'));
  if bad is not null then raise exception 'TEST FAILED: unexpected table privileges on: %', bad; end if;

  select string_agg(c.relname, ', ') into bad from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
     and not coalesce(c.reloptions, '{}') @> array['security_invoker=true'];
  if bad is not null then raise exception 'TEST FAILED: view without security_invoker: %', bad; end if;
end $$;

-- Made-up accounts: 01 and 02 are allowlisted, 03 is not.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'member-one@example.test'),
  ('00000000-0000-4000-8000-000000000002', 'member-two@example.test'),
  ('00000000-0000-4000-8000-000000000003', 'outsider@example.test');
insert into public.allowed_users (email, name) values
  ('member-one@example.test', 'Member One'), ('member-two@example.test', 'Member Two');
insert into public.profiles (id, display_name) values
  ('00000000-0000-4000-8000-000000000002', 'Member Two'), ('00000000-0000-4000-8000-000000000003', 'Outsider');
insert into public.wineries (id, name, location) values
  ('00000000-0000-4000-8000-000000000010', 'Policy Test Winery', extensions.st_setsrid(extensions.st_makepoint(178, -38), 4326)::extensions.geography);
insert into public.wines (id, name, winery_id, wine_type) values
  ('00000000-0000-4000-8000-000000000020', 'Policy Test Wine', '00000000-0000-4000-8000-000000000010', 'white');
insert into public.grapes (id, name) values ('00000000-0000-4000-8000-000000000030', 'Policy Test Grape');
insert into public.wine_grapes (wine_id, grape_id) values
  ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030');

-- wine_vintages.created_by comes from the claims, via a trigger. The outsider
-- owns rows too, to prove that ownership alone gives no access.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000002","email":"member-two@example.test","role":"authenticated"}', true);
insert into public.wine_vintages (id, wine_id, vintage_year) values
  ('00000000-0000-4000-8000-000000000040', '00000000-0000-4000-8000-000000000020', 2020);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","email":"outsider@example.test","role":"authenticated"}', true);
insert into public.wine_vintages (id, wine_id, vintage_year) values
  ('00000000-0000-4000-8000-000000000041', '00000000-0000-4000-8000-000000000020', 2021);
insert into public.reviews (user_id, wine_vintage_id, overall, price_paid, currency) values
  ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000040', 8, 20, 'USD'),
  ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000041', 7, 20, 'USD');
insert into public.want_to_try (created_by, wine_name) values
  ('00000000-0000-4000-8000-000000000002', 'Policy Test Wish'), ('00000000-0000-4000-8000-000000000003', 'Outsider Wish');

-- Signed in, not allowlisted
set local role authenticated;
do $$
declare t text; stmt text; n bigint; summary jsonb;
begin
  if (select auth.uid()) is distinct from '00000000-0000-4000-8000-000000000003'::uuid then
    raise exception 'TEST FAILED: the test session is not the outsider';
  end if;

  foreach t in array array['allowed_users','reviews','wines','wineries','wine_vintages','wine_grapes','grapes','profiles','want_to_try','winery_locations'] loop
    execute format('select count(*) from public.%I', t) into n;
    if n <> 0 then raise exception 'TEST FAILED: outsider can read % (% rows)', t, n; end if;
  end loop;

  foreach stmt in array array[
    $q$insert into public.wineries (name) values ('Outsider Winery')$q$,
    $q$insert into public.wines (name, wine_type) values ('Outsider Wine', 'white')$q$,
    $q$insert into public.grapes (name) values ('Outsider Grape')$q$,
    $q$insert into public.wine_vintages (wine_id, vintage_year) values ('00000000-0000-4000-8000-000000000020', 2022)$q$,
    $q$insert into public.wine_grapes (wine_id, grape_id) values ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000030')$q$,
    $q$insert into public.reviews (user_id, wine_vintage_id, overall) values ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000040', 5)$q$,
    $q$insert into public.want_to_try (created_by, wine_name) values ('00000000-0000-4000-8000-000000000003', 'Another')$q$,
    $q$insert into public.profiles (id, display_name) values ('00000000-0000-4000-8000-000000000003', 'Again')$q$,
    $q$insert into public.allowed_users (email, name) values ('outsider@example.test', 'Outsider')$q$
  ] loop
    begin
      execute stmt;
      raise exception 'TEST FAILED: outsider ran: %', stmt;
    exception when insufficient_privilege then null;
    end;
  end loop;

  foreach stmt in array array[
    'update public.wineries set name = name', 'update public.wines set name = name',
    'update public.wine_vintages set vintage_year = vintage_year', 'update public.reviews set overall = overall',
    'update public.profiles set display_name = display_name', 'update public.allowed_users set name = name',
    'delete from public.wine_vintages', 'delete from public.wine_grapes', 'delete from public.reviews',
    'delete from public.want_to_try', 'delete from public.allowed_users'
  ] loop
    begin
      execute stmt;
      get diagnostics n = row_count;
      if n <> 0 then raise exception 'TEST FAILED: outsider changed % rows: %', n, stmt; end if;
    exception when insufficient_privilege then null;
    end;
  end loop;

  foreach stmt in array array[
    'public.search_wines(null, null, null, null, null, 24, null, null, null)', $q$public.search_wine_index('')$q$, 'public.recent_activity(50)', 'public.wineries_in_view(-180, -90, 180, 90)',
    'public.waiting_for_my_review(50)', $q$public.value_spend_by_type('USD')$q$, $q$public.best_value_wines(1000, 'USD', 20)$q$
  ] loop
    execute 'select count(*) from ' || stmt into n;
    if n <> 0 then raise exception 'TEST FAILED: outsider got % rows from %', n, stmt; end if;
  end loop;
  select to_jsonb(s) into summary from public.wine_collection_summary() s;
  if exists (select 1 from jsonb_each_text(summary) where value not in ('0', '[]')) then
    raise exception 'TEST FAILED: outsider got a collection summary: %', summary;
  end if;
  if exists (select 1 from public.winery_bounds() where west is not null) then
    raise exception 'TEST FAILED: outsider got the winery bounds';
  end if;
  if public.reserve_lookup('nominatim') is not null then
    raise exception 'TEST FAILED: outsider reserved an outside lookup';
  end if;
end $$;
reset role;

-- Allowlisted member
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","email":"member-one@example.test","role":"authenticated"}', true);
set local role authenticated;
do $$
declare t text; n bigint; new_winery uuid; new_wine uuid; new_vintage uuid; new_grape uuid;
begin
  foreach t in array array['reviews','wines','wineries','wine_vintages','wine_grapes','grapes','profiles','want_to_try'] loop
    execute format('select count(*) from public.%I', t) into n;
    if n = 0 then raise exception 'TEST FAILED: member cannot read %', t; end if;
  end loop;
  select count(*) into n from public.allowed_users;
  if n <> 1 then raise exception 'TEST FAILED: member sees % allowlist rows, expected 1', n; end if;
  select count(*) into n from public.search_wines('Policy Test Wine', null, null, null, null, 24, null, null, null);
  if n <> 2 then raise exception 'TEST FAILED: member search returned % rows, expected 2', n; end if;
  -- Words can match different fields, in any order and without accents.
  select count(*) into n from public.search_wine_index('2020  WINÉRY policy white');
  if n <> 1 then raise exception 'TEST FAILED: member palette search returned % rows, expected 1', n; end if;
  select count(*) into n from public.search_wine_index('policy%wine');
  if n <> 0 then raise exception 'TEST FAILED: palette search treats a percent sign as a wildcard'; end if;
  -- West greater than east means the view crosses the date line.
  select wine_count into n from public.wineries_in_view(175, -40, -175, -36) where name = 'Policy Test Winery';
  if n is distinct from 2 then raise exception 'TEST FAILED: map view across the date line found % wines, expected 2', n; end if;
  if exists (select 1 from public.wineries_in_view(-175, -40, 175, -36) where name = 'Policy Test Winery') then
    raise exception 'TEST FAILED: map view returned a winery outside it';
  end if;

  insert into public.profiles (id, display_name) values ('00000000-0000-4000-8000-000000000001', 'Member One');
  update public.profiles set display_name = 'Member 1' where id = '00000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'TEST FAILED: member cannot update own profile'; end if;
  update public.profiles set display_name = 'Changed' where id = '00000000-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: member changed another profile'; end if;

  insert into public.wineries (name) values ('Member Winery') returning id into new_winery;
  insert into public.wines (name, winery_id, wine_type) values ('Member Wine', new_winery, 'white') returning id into new_wine;
  insert into public.grapes (name) values ('Member Grape') returning id into new_grape;
  insert into public.wine_grapes (wine_id, grape_id) values (new_wine, new_grape);
  insert into public.wine_vintages (wine_id, vintage_year) values (new_wine, 2023) returning id into new_vintage;

  -- Same upsert shape as the review form.
  for i in 1..2 loop
    insert into public.reviews (user_id, wine_vintage_id, overall)
      values ('00000000-0000-4000-8000-000000000001', new_vintage, 8 + i)
      on conflict (user_id, wine_vintage_id) do update set overall = excluded.overall;
  end loop;
  select overall into n from public.reviews where wine_vintage_id = new_vintage;
  if n is distinct from 10 then raise exception 'TEST FAILED: member review upsert did not save'; end if;

  begin
    insert into public.reviews (user_id, wine_vintage_id, overall)
      values ('00000000-0000-4000-8000-000000000002', new_vintage, 1);
    raise exception 'TEST FAILED: member wrote a review as someone else';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.reviews set user_id = '00000000-0000-4000-8000-000000000002' where wine_vintage_id = new_vintage;
    raise exception 'TEST FAILED: member reassigned a review to someone else';
  exception when insufficient_privilege then null;
  end;
  update public.reviews set overall = 1 where user_id = '00000000-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: member changed another review'; end if;
  delete from public.reviews where user_id = '00000000-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: member deleted another review'; end if;
  delete from public.wine_vintages where id = '00000000-0000-4000-8000-000000000040';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'TEST FAILED: member deleted a vintage someone else logged'; end if;

  delete from public.reviews where wine_vintage_id = new_vintage;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'TEST FAILED: member cannot delete own review'; end if;
  delete from public.wine_grapes where wine_id = new_wine;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'TEST FAILED: member cannot unlink a grape'; end if;
  delete from public.wine_vintages where id = new_vintage;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'TEST FAILED: member cannot delete own vintage'; end if;
  insert into public.want_to_try (created_by, wine_name) values ('00000000-0000-4000-8000-000000000001', 'Member Wish');
  delete from public.want_to_try where wine_name = 'Policy Test Wish';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'TEST FAILED: member cannot remove a shared want-to-try entry'; end if;
end $$;
reset role;

-- Outside lookups: spaced out, skipped when the wait is too long, and the
-- table behind them is out of reach.
update private.lookup_throttle set next_free_at = '-infinity';
set local role authenticated;
do $$
declare waits integer[];
begin
  select array_agg(public.reserve_lookup('nominatim') order by i) into waits from generate_series(1, 5) i;
  if waits[1] <> 0 or waits[2] not between 1050 and 1250 or waits[4] not between 3500 and 3750 or waits[5] is not null then
    raise exception 'TEST FAILED: location lookup waits were %', waits;
  end if;
  select array_agg(public.reserve_lookup('open-food-facts') order by i) into waits from generate_series(1, 5) i;
  if waits is distinct from array[0, 0, 0, null, null] then
    raise exception 'TEST FAILED: photo lookup waits were %', waits;
  end if;
  begin
    perform public.reserve_lookup('other');
    raise exception 'TEST FAILED: unknown lookup provider accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform 1 from private.lookup_throttle;
    raise exception 'TEST FAILED: member can read the lookup throttle';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Signed out
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
do $$
declare t text; stmt text;
begin
  foreach t in array array['allowed_users','reviews','wines','wineries','wine_vintages','wine_grapes','grapes','profiles','want_to_try','winery_locations'] loop
    begin
      execute format('select 1 from public.%I limit 1', t);
      raise exception 'TEST FAILED: anon can query %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
  foreach stmt in array array['public.wine_collection_summary()', 'public.recent_activity(1)', 'public.rls_auto_enable()', $q$public.reserve_lookup('nominatim')$q$, $q$public.search_wine_index('')$q$, 'public.wineries_in_view(-180, -90, 180, 90)', 'public.winery_bounds()'] loop
    begin
      execute 'select ' || stmt;
      raise exception 'TEST FAILED: anon can call %', stmt;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;

do $$ begin raise exception 'TEST FAILED: temporary CI check'; end $$;
rollback;
