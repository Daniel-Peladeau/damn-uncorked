create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create or replace function public.f_unaccent(text)
returns text
language sql
immutable strict parallel safe
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

create index if not exists wines_name_trgm_idx
  on public.wines using gin (public.f_unaccent(name) extensions.gin_trgm_ops);
create index if not exists wineries_name_trgm_idx
  on public.wineries using gin (public.f_unaccent(name) extensions.gin_trgm_ops);
create index if not exists wineries_region_trgm_idx
  on public.wineries using gin (public.f_unaccent(region) extensions.gin_trgm_ops);
create index if not exists wineries_country_trgm_idx
  on public.wineries using gin (public.f_unaccent(country) extensions.gin_trgm_ops);
create index if not exists grapes_name_trgm_idx
  on public.grapes using gin (public.f_unaccent(name) extensions.gin_trgm_ops);
create index if not exists reviews_wine_vintage_id_idx
  on public.reviews (wine_vintage_id);

create or replace function public.search_wines(
  p_query text default null,
  p_sort text default 'recent',
  p_types public.wine_type[] default null,
  p_buy_again boolean default false,
  p_status text default null,
  p_limit integer default 24,
  p_cursor_null boolean default null,
  p_cursor_key text default null,
  p_cursor_id uuid default null
)
returns table (
  id uuid,
  vintage_year integer,
  created_at timestamptz,
  wine_name text,
  wine_type public.wine_type,
  winery_name text,
  region text,
  country text,
  grapes text[],
  appearance integer,
  nose integer,
  palate integer,
  finish integer,
  value integer,
  overall integer,
  tasting_notes text,
  food_pairing text,
  would_buy_again boolean,
  reviewed_by_me boolean,
  reviewed_by_partner boolean,
  sort_null boolean,
  sort_key text,
  match_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select case
      when nullif(btrim(p_query), '') is null then null
      else '%' || replace(replace(replace(
        public.f_unaccent(normalize(btrim(p_query), NFC)),
        '\', '\\'), '%', '\%'), '_', '\_') || '%'
    end as pattern
  ),
  matched_wines as (
    select w.id from public.wines w, params p
      where public.f_unaccent(w.name) ilike p.pattern
    union
    select w.id from public.wines w
      join public.wineries y on y.id = w.winery_id, params p
      where public.f_unaccent(y.name) ilike p.pattern
         or public.f_unaccent(y.region) ilike p.pattern
         or public.f_unaccent(y.country) ilike p.pattern
    union
    select wg.wine_id from public.wine_grapes wg
      join public.grapes g on g.id = wg.grape_id, params p
      where public.f_unaccent(g.name) ilike p.pattern
    union
    select w.id from public.wines w, params p
      where public.f_unaccent(w.wine_type::text) ilike p.pattern
  ),
  base as (
    select
      wv.id,
      wv.vintage_year,
      wv.created_at,
      w.name as wine_name,
      w.wine_type,
      y.name as winery_name,
      y.region,
      y.country,
      coalesce(
        (select array_agg(g.name order by g.name)
           from public.wine_grapes wg
           join public.grapes g on g.id = wg.grape_id
          where wg.wine_id = w.id),
        '{}'::text[]
      ) as grapes,
      r.appearance, r.nose, r.palate, r.finish, r.value, r.overall,
      r.tasting_notes, r.food_pairing, r.would_buy_again,
      r.id is not null as reviewed_by_me,
      exists (
        select 1 from public.reviews pr
         where pr.wine_vintage_id = wv.id
           and pr.user_id <> (select auth.uid())
      ) as reviewed_by_partner,
      (case p_sort
        when 'rating' then -r.overall
        when 'rating-low' then r.overall
        when 'vintage' then -wv.vintage_year
        when 'vintage-old' then wv.vintage_year
        else -extract(epoch from wv.created_at)
      end)::numeric as sort_num
    from public.wine_vintages wv
    join public.wines w on w.id = wv.wine_id
    left join public.wineries y on y.id = w.winery_id
    left join public.reviews r
      on r.wine_vintage_id = wv.id and r.user_id = (select auth.uid())
    cross join params p
    where (p.pattern is null or w.id in (select m.id from matched_wines m))
      and (coalesce(cardinality(p_types), 0) = 0 or w.wine_type = any (p_types))
      and (not coalesce(p_buy_again, false) or r.would_buy_again is true)
  ),
  filtered as (
    select b.*, b.sort_num is null as sort_null, count(*) over () as match_count
    from base b
    where p_status is null
       or (p_status = 'unreviewed' and not b.reviewed_by_me)
       or (p_status = 'both' and b.reviewed_by_me and b.reviewed_by_partner)
  )
  select
    f.id, f.vintage_year, f.created_at, f.wine_name, f.wine_type,
    f.winery_name, f.region, f.country, f.grapes,
    f.appearance, f.nose, f.palate, f.finish, f.value, f.overall,
    f.tasting_notes, f.food_pairing, f.would_buy_again,
    f.reviewed_by_me, f.reviewed_by_partner,
    f.sort_null, coalesce(f.sort_num, 0)::text as sort_key, f.match_count
  from filtered f
  where p_cursor_id is null
     or (f.sort_null, coalesce(f.sort_num, 0), f.id)
        > (p_cursor_null, p_cursor_key::numeric, p_cursor_id)
  order by f.sort_null, coalesce(f.sort_num, 0), f.id
  limit least(greatest(coalesce(p_limit, 24), 1), 100)
$$;

create or replace function public.wine_collection_summary()
returns table (
  total_count bigint,
  logged_types public.wine_type[],
  my_avg_overall numeric,
  buy_again_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    (select count(*) from public.wine_vintages),
    (select coalesce(array_agg(distinct w.wine_type), '{}'::public.wine_type[])
       from public.wine_vintages wv join public.wines w on w.id = wv.wine_id),
    (select avg(r.overall) from public.reviews r
      where r.user_id = (select auth.uid())),
    (select count(*) from public.reviews r
      where r.user_id = (select auth.uid()) and r.would_buy_again is true)
$$;

revoke execute on function public.search_wines(text, text, public.wine_type[], boolean, text, integer, boolean, text, uuid) from public, anon;
revoke execute on function public.wine_collection_summary() from public, anon;
grant execute on function public.search_wines(text, text, public.wine_type[], boolean, text, integer, boolean, text, uuid) to authenticated;
grant execute on function public.wine_collection_summary() to authenticated;
