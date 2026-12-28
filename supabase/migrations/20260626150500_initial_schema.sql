-- The schema as it was before migrations were recorded. It was first created by
-- hand, so this file is rebuilt from the live database: with the migrations
-- after it, it produces the same schema. Production already has all of it.

create extension if not exists postgis with schema extensions;

-- New objects in public start without API access; each table grants what it needs.
-- Set explicitly because the defaults differ between Supabase projects.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant truncate, references, trigger, maintain on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;

-- Turns on RLS for every new table in public. Supabase adds this itself when
-- "automatic RLS" is chosen for a new project, so it may already exist.
create or replace function public.rls_auto_enable()
 returns event_trigger
 language plpgsql
 security definer
 set search_path to 'pg_catalog'
as $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

do $$
begin
  if not exists (select 1 from pg_event_trigger where evtname = 'ensure_rls') then
    create event trigger ensure_rls on ddl_command_end
      when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      execute function public.rls_auto_enable();
  end if;
end $$;

create type public.wine_type as enum ('white', 'rosé', 'sparkling', 'red', 'dessert', 'fortified');
create type public.grape_color as enum ('white', 'rosé', 'red', 'other');

create table public.allowed_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  created_at timestamptz default now()
);

create table public.wineries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  region text,
  country text,
  website text,
  notes text,
  location extensions.geography(Point, 4326),
  created_at timestamptz default now(),
  created_by uuid references auth.users (id)
);
create index wineries_location_idx on public.wineries using gist (location);

create table public.grapes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color public.grape_color not null default 'white',
  description text,
  created_at timestamptz default now()
);

create table public.wines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  winery_id uuid references public.wineries (id) on delete set null,
  wine_type public.wine_type not null default 'white',
  country text,
  region text,
  appellation text,
  lwin text,
  created_at timestamptz default now(),
  created_by uuid references auth.users (id)
);

create table public.wine_vintages (
  id uuid primary key default gen_random_uuid(),
  wine_id uuid not null references public.wines (id) on delete cascade,
  vintage_year integer,
  abv numeric(4, 1),
  drink_window_start integer,
  drink_window_end integer,
  label_image_url text,
  price_range text,
  created_at timestamptz default now()
);

create table public.wine_grapes (
  id uuid primary key default gen_random_uuid(),
  wine_id uuid not null references public.wines (id) on delete cascade,
  grape_id uuid not null references public.grapes (id) on delete cascade,
  percentage integer,
  unique (wine_id, grape_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  wine_vintage_id uuid not null references public.wine_vintages (id) on delete cascade,
  appearance integer check (appearance between 1 and 5),
  nose integer check (nose between 1 and 5),
  palate integer check (palate between 1 and 5),
  finish integer check (finish between 1 and 5),
  value integer check (value between 1 and 5),
  overall integer check (overall between 1 and 10),
  tasting_notes text,
  food_pairing text,
  occasion text,
  would_buy_again boolean,
  price_paid numeric(8, 2),
  currency text default 'USD',
  purchase_location text,
  tasted_on date default current_date,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, wine_vintage_id)
);

create function public.update_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger reviews_updated_at
  before update on public.reviews
  for each row execute function public.update_updated_at();

-- Dropped by harden_access_policies. The original SQL wasn't kept, so this is a
-- stand-in with the same columns, there only for that migration to drop.
create view public.wine_rankings with (security_invoker = true) as
select
  wv.id as wine_vintage_id,
  w.id as wine_id,
  w.name as wine_name,
  w.wine_type,
  wv.vintage_year,
  y.name as winery_name,
  count(r.id) as review_count,
  avg(r.appearance) as avg_appearance,
  avg(r.nose) as avg_nose,
  avg(r.palate) as avg_palate,
  avg(r.finish) as avg_finish,
  avg(r.value) as avg_value,
  avg(r.overall) as avg_overall
from public.wine_vintages wv
join public.wines w on w.id = wv.wine_id
left join public.wineries y on y.id = w.winery_id
left join public.reviews r on r.wine_vintage_id = wv.id
group by wv.id, w.id, y.id;

alter table public.allowed_users enable row level security;
alter table public.wineries enable row level security;
alter table public.grapes enable row level security;
alter table public.wines enable row level security;
alter table public.wine_vintages enable row level security;
alter table public.wine_grapes enable row level security;
alter table public.reviews enable row level security;

-- Policies replaced by later migrations are written as those migrations expect
-- to find them; their original wording wasn't kept.
grant select on public.allowed_users to authenticated;
create policy "Users can only see their own entry" on public.allowed_users
  for select to authenticated using (email = (auth.jwt() ->> 'email'));
create policy "Users can check their own allowlist status" on public.allowed_users
  for select to authenticated using (email = (auth.jwt() ->> 'email'));

create policy "Authenticated users can read wineries" on public.wineries for select to authenticated using (true);
create policy "Authenticated users can insert wineries" on public.wineries for insert to authenticated with check (true);
create policy "Authenticated users can update wineries" on public.wineries for update to authenticated using (true);

create policy "Authenticated users can read grapes" on public.grapes for select to authenticated using (true);
create policy "Authenticated users can insert grapes" on public.grapes for insert to authenticated with check (true);

create policy "Authenticated users can read wines" on public.wines for select to authenticated using (true);
create policy "Authenticated users can insert wines" on public.wines for insert to authenticated with check (true);
create policy "Authenticated users can update wines" on public.wines for update to authenticated using (true);

create policy "Authenticated users can read wine_vintages" on public.wine_vintages for select to authenticated using (true);
create policy "Authenticated users can insert wine_vintages" on public.wine_vintages for insert to authenticated with check (true);
create policy "Authenticated users can update wine_vintages" on public.wine_vintages for update to authenticated using (true);

create policy "Authenticated users can read wine_grapes" on public.wine_grapes for select to authenticated using (true);
create policy "Authenticated users can insert wine_grapes" on public.wine_grapes for insert to authenticated with check (true);

create policy "Users can read all reviews for rankings" on public.reviews for select to authenticated using (true);
create policy "Users can read their own reviews" on public.reviews for select to authenticated using (user_id = auth.uid());
create policy "Users can insert their own reviews" on public.reviews for insert to authenticated with check (user_id = auth.uid());
create policy "Users can update their own reviews" on public.reviews for update to authenticated using (user_id = auth.uid());
create policy "Users can delete their own reviews" on public.reviews for delete to authenticated using (user_id = auth.uid());

-- Starting grape list.
insert into public.grapes (name, color) values
  ('Albariño', 'white'),
  ('Chardonnay', 'white'),
  ('Chardonnay (sparkling)', 'white'),
  ('Chenin Blanc', 'white'),
  ('Cinsault', 'rosé'),
  ('Gewürztraminer', 'white'),
  ('Glera', 'white'),
  ('Grenache', 'rosé'),
  ('Grenache Blanc', 'white'),
  ('Grüner Veltliner', 'white'),
  ('Macabeo', 'white'),
  ('Marsanne', 'white'),
  ('Mourvèdre', 'rosé'),
  ('Muscat', 'white'),
  ('Parellada', 'white'),
  ('Pinot Grigio', 'white'),
  ('Pinot Gris', 'white'),
  ('Pinot Meunier', 'white'),
  ('Pinot Noir', 'rosé'),
  ('Riesling', 'white'),
  ('Roussanne', 'white'),
  ('Sangiovese', 'rosé'),
  ('Sauvignon Blanc', 'white'),
  ('Syrah', 'rosé'),
  ('Vermentino', 'white'),
  ('Viognier', 'white'),
  ('Xarel·lo', 'white');
