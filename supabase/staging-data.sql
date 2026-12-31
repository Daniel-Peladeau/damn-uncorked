-- Made-up wineries, wines and reviews for the staging project. Never run on production.
--
-- Run it by hand in staging's SQL editor. Nothing loads it automatically.
-- Safe to run again: existing rows are left alone.
--
-- It stops unless the database is marked as staging, so pasting it into the
-- wrong project changes nothing. Mark staging once, and again after a rebuild:
--
--   comment on schema private is 'staging';
--
-- Reviews go to the two oldest accounts, so sign in to the app first. If a
-- second account joins later, run this again to add its reviews.
begin;

do $$
begin
  if obj_description('private'::regnamespace, 'pg_namespace') is distinct from 'staging' then
    raise exception 'Stopped: this database is not marked as staging. Nothing was changed.';
  end if;
  if not exists (select 1 from auth.users) then
    raise exception 'Stopped: sign in to the app once first, so the reviews have an owner.';
  end if;
end $$;

-- Two pins sit on either side of the date line, one name has an accent and one
-- has a percent sign, and one winery has no pin.
insert into public.wineries (id, name, region, country, location) values
  ('5a000000-0000-4000-8000-000000000001', 'Test Valley Cellars', 'Napa Valley', 'United States', 'SRID=4326;POINT(-122.30 38.35)'),
  ('5a000000-0000-4000-8000-000000000002', 'Domaine d''Essai', 'Champagne', 'France', 'SRID=4326;POINT(3.95 49.05)'),
  ('5a000000-0000-4000-8000-000000000003', 'Château Exemple', 'Provence', 'France', 'SRID=4326;POINT(6.25 43.45)'),
  ('5a000000-0000-4000-8000-000000000004', 'Weingut Beispiel', 'Mosel', 'Germany', 'SRID=4326;POINT(6.95 49.90)'),
  ('5a000000-0000-4000-8000-000000000005', 'Sample Bay Wines', 'Gisborne', 'New Zealand', 'SRID=4326;POINT(177.95 -38.65)'),
  ('5a000000-0000-4000-8000-000000000006', 'Date Line Test Vineyard', 'Test Island', 'Nowhere', 'SRID=4326;POINT(-176.50 -44.00)'),
  ('5a000000-0000-4000-8000-000000000007', '100% Placeholder Winery', null, null, null)
on conflict do nothing;

insert into public.wines (id, name, winery_id, wine_type) values
  ('5b000000-0000-4000-8000-000000000001', 'Test Chardonnay', '5a000000-0000-4000-8000-000000000001', 'white'),
  ('5b000000-0000-4000-8000-000000000002', 'Test Late Harvest', '5a000000-0000-4000-8000-000000000001', 'dessert'),
  ('5b000000-0000-4000-8000-000000000003', 'Brut d''Essai', '5a000000-0000-4000-8000-000000000002', 'sparkling'),
  ('5b000000-0000-4000-8000-000000000004', 'Rosé Exemple', '5a000000-0000-4000-8000-000000000003', 'rosé'),
  ('5b000000-0000-4000-8000-000000000005', 'Beispiel Riesling', '5a000000-0000-4000-8000-000000000004', 'white'),
  ('5b000000-0000-4000-8000-000000000006', 'Sample Sauvignon Blanc', '5a000000-0000-4000-8000-000000000005', 'white'),
  ('5b000000-0000-4000-8000-000000000007', 'Date Line Red', '5a000000-0000-4000-8000-000000000006', 'red'),
  ('5b000000-0000-4000-8000-000000000008', 'Placeholder Fortified', '5a000000-0000-4000-8000-000000000007', 'fortified')
on conflict do nothing;

insert into public.wine_vintages (id, wine_id, vintage_year, created_at) values
  ('5c000000-0000-4000-8000-000000000001', '5b000000-0000-4000-8000-000000000001', 2021, now() - interval '10 days'),
  ('5c000000-0000-4000-8000-000000000002', '5b000000-0000-4000-8000-000000000001', 2022, now() - interval '9 days'),
  ('5c000000-0000-4000-8000-000000000003', '5b000000-0000-4000-8000-000000000002', 2018, now() - interval '8 days'),
  ('5c000000-0000-4000-8000-000000000004', '5b000000-0000-4000-8000-000000000003', null, now() - interval '7 days'),
  ('5c000000-0000-4000-8000-000000000005', '5b000000-0000-4000-8000-000000000004', 2023, now() - interval '6 days'),
  ('5c000000-0000-4000-8000-000000000006', '5b000000-0000-4000-8000-000000000005', 2020, now() - interval '5 days'),
  ('5c000000-0000-4000-8000-000000000007', '5b000000-0000-4000-8000-000000000006', 2024, now() - interval '4 days'),
  ('5c000000-0000-4000-8000-000000000008', '5b000000-0000-4000-8000-000000000007', 2019, now() - interval '3 days'),
  ('5c000000-0000-4000-8000-000000000009', '5b000000-0000-4000-8000-000000000008', 2010, now() - interval '2 days')
on conflict do nothing;

insert into public.wine_grapes (wine_id, grape_id)
select link.wine_id::uuid, g.id
from (values
  ('5b000000-0000-4000-8000-000000000001', 'Chardonnay'),
  ('5b000000-0000-4000-8000-000000000003', 'Chardonnay'),
  ('5b000000-0000-4000-8000-000000000003', 'Pinot Noir'),
  ('5b000000-0000-4000-8000-000000000003', 'Pinot Meunier'),
  ('5b000000-0000-4000-8000-000000000004', 'Grenache'),
  ('5b000000-0000-4000-8000-000000000004', 'Cinsault'),
  ('5b000000-0000-4000-8000-000000000005', 'Riesling'),
  ('5b000000-0000-4000-8000-000000000006', 'Sauvignon Blanc')
) as link (wine_id, grape_name)
join public.grapes g on g.name = link.grape_name
on conflict do nothing;

-- The insert trigger leaves created_by empty here because nobody is signed in.
update public.wine_vintages
set created_by = (select id from auth.users order by created_at, id limit 1)
where id::text like '5c000000-0000-4000-8000-%' and created_by is null;

-- Both accounts score the first four; the last two each have one reviewer, and
-- one review has no scores. That covers agreeing, disagreeing and waiting.
insert into public.reviews
  (user_id, wine_vintage_id, appearance, nose, palate, finish, value, overall, tasting_notes, would_buy_again, price_paid, created_at)
select a.id, r.vintage_id::uuid, r.appearance, r.nose, r.palate, r.finish, r.value, r.overall, r.notes, r.buy_again, r.price,
       now() - make_interval(days => r.days_ago)
from (select id, row_number() over (order by created_at, id) as position from auth.users) a
join (values
  (1, '5c000000-0000-4000-8000-000000000001', 4, 4, 5, 4, 4, 9, 'Made-up note: butter and lemon.', true, 22.00, 10),
  (2, '5c000000-0000-4000-8000-000000000001', 4, 4, 4, 4, 4, 8, 'Made-up note: agrees.', true, null, 9),
  (1, '5c000000-0000-4000-8000-000000000004', 5, 4, 4, 5, 3, 8, 'Made-up note: toasty.', true, 48.50, 7),
  (2, '5c000000-0000-4000-8000-000000000004', 3, 2, 2, 2, 1, 3, 'Made-up note: disagrees.', false, null, 6),
  (1, '5c000000-0000-4000-8000-000000000005', 4, 3, 4, 3, 5, 7, 'Made-up note: strawberry.', true, 16.00, 6),
  (2, '5c000000-0000-4000-8000-000000000005', 4, 4, 4, 3, 4, 7, null, true, 16.00, 5),
  (1, '5c000000-0000-4000-8000-000000000006', 4, 5, 5, 5, 4, 10, 'Made-up note: petrol and lime.', true, 24.00, 5),
  (2, '5c000000-0000-4000-8000-000000000006', 4, 4, 5, 4, 3, 8, 'Made-up note: bright.', true, null, 4),
  (1, '5c000000-0000-4000-8000-000000000007', null, null, null, null, null, null, 'Made-up note: no scores yet.', null, null, 4),
  (2, '5c000000-0000-4000-8000-000000000008', 3, 3, 3, 2, 3, 5, 'Made-up note: waiting for the other person.', false, 30.00, 3)
) as r (position, vintage_id, appearance, nose, palate, finish, value, overall, notes, buy_again, price, days_ago)
  on r.position = a.position
on conflict do nothing;

commit;
