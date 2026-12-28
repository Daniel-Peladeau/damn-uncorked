create function public.search_wine_index(p_query text default null, p_limit integer default 20)
returns table (id uuid, vintage_year integer, wine_name text, wine_type public.wine_type, winery_name text)
language sql stable security invoker set search_path to ''
as $function$
  with params as (
    select array(
      select '%' || replace(replace(replace(word, '\', '\\'), '%', '\%'), '_', '\_') || '%'
      from regexp_split_to_table(lower(public.f_unaccent(normalize(left(p_query, 100), NFC))), '\s+') as word
      where word <> ''
    ) as patterns
  )
  select wv.id, wv.vintage_year, w.name, w.wine_type, y.name
  from public.wine_vintages wv
  join public.wines w on w.id = wv.wine_id
  left join public.wineries y on y.id = w.winery_id
  cross join params p
  where cardinality(p.patterns) = 0
     or lower(public.f_unaccent(normalize(concat_ws(' ', w.name, y.name, wv.vintage_year, w.wine_type), NFC))) like all (p.patterns)
  order by wv.created_at desc nulls last, wv.id
  limit least(greatest(coalesce(p_limit, 20), 1), 20)
$function$;
revoke all on function public.search_wine_index(text, integer) from public, anon;
grant execute on function public.search_wine_index(text, integer) to authenticated;
