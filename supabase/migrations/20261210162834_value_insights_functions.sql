-- Dashboard value insights (#135). SECURITY INVOKER so RLS applies; scoped
-- to the caller's own reviews, one currency at a time (null counts as USD).

create or replace function public.value_spend_by_type(p_currency text default 'USD')
returns table(wine_type public.wine_type, priced_count bigint, total_spent numeric)
language sql
stable
set search_path to ''
as $$
  select w.wine_type, count(*), sum(r.price_paid)
  from public.reviews r
  join public.wine_vintages wv on wv.id = r.wine_vintage_id
  join public.wines w on w.id = wv.wine_id
  where r.user_id = (select auth.uid())
    and r.price_paid is not null
    and coalesce(r.currency, 'USD') = p_currency
  group by w.wine_type
$$;

create or replace function public.best_value_wines(
  p_max_price numeric default 25,
  p_currency text default 'USD',
  p_limit integer default 3
)
returns table(
  vintage_id uuid,
  vintage_year integer,
  wine_name text,
  winery_name text,
  wine_type public.wine_type,
  overall numeric,
  price_paid numeric
)
language sql
stable
set search_path to ''
as $$
  select wv.id, wv.vintage_year, w.name, wy.name, w.wine_type, r.overall, r.price_paid
  from public.reviews r
  join public.wine_vintages wv on wv.id = r.wine_vintage_id
  join public.wines w on w.id = wv.wine_id
  left join public.wineries wy on wy.id = w.winery_id
  where r.user_id = (select auth.uid())
    and r.overall is not null
    and r.price_paid is not null
    and r.price_paid <= p_max_price
    and coalesce(r.currency, 'USD') = p_currency
  order by r.overall desc, r.price_paid asc, wv.id
  limit least(greatest(p_limit, 1), 20)
$$;

revoke execute on function public.value_spend_by_type(text) from public, anon;
revoke execute on function public.best_value_wines(numeric, text, integer) from public, anon;
grant execute on function public.value_spend_by_type(text) to authenticated;
grant execute on function public.best_value_wines(numeric, text, integer) to authenticated;
