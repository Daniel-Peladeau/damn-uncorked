create function public.winery_bounds()
returns table (west double precision, south double precision, east double precision, north double precision)
language sql stable security invoker set search_path to ''
as $function$
  select min(l.lng), min(l.lat), max(l.lng), max(l.lat) from public.winery_locations l
$function$;

create function public.wineries_in_view(p_west double precision, p_south double precision, p_east double precision, p_north double precision)
returns table (id uuid, name text, region text, country text, lat double precision, lng double precision, wine_count bigint, wines jsonb)
language sql stable security invoker set search_path to ''
as $function$
  with pins as (
    select l.id, l.lat, l.lng
    from public.winery_locations l
    where l.lat between p_south and p_north
      and case
        when p_west <= p_east then l.lng between p_west and p_east
        else l.lng >= p_west or l.lng <= p_east
      end
    order by l.id
    limit 500
  )
  select y.id, y.name, y.region, y.country, p.lat, p.lng, v.wine_count, v.wines
  from pins p
  join public.wineries y on y.id = p.id
  cross join lateral (
    select count(*) as wine_count,
      coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'name', n.name, 'year', n.vintage_year) order by n.position)
        filter (where n.position <= 10), '[]'::jsonb) as wines
    from (
      select wv.id, w.name, wv.vintage_year,
        row_number() over (order by wv.created_at desc nulls last, wv.id) as position
      from public.wines w
      join public.wine_vintages wv on wv.wine_id = w.id
      where w.winery_id = p.id
    ) n
  ) v
  order by y.id
$function$;

revoke all on function public.winery_bounds() from public, anon;
revoke all on function public.wineries_in_view(double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.winery_bounds() to authenticated;
grant execute on function public.wineries_in_view(double precision, double precision, double precision, double precision) to authenticated;
