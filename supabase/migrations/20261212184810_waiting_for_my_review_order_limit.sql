create or replace function public.waiting_for_my_review(p_limit integer default 20)
returns table(
  vintage_id uuid,
  vintage_year integer,
  wine_name text,
  winery_name text,
  wine_type public.wine_type,
  reviewer_id uuid,
  overall numeric,
  reviewed_at timestamptz
)
language sql
stable
set search_path to ''
as $$
  select * from (
    select distinct on (wv.id)
           wv.id, wv.vintage_year, w.name, wy.name, w.wine_type,
           r.user_id, r.overall, coalesce(r.created_at, r.updated_at) as reviewed_at
    from public.reviews r
    join public.wine_vintages wv on wv.id = r.wine_vintage_id
    join public.wines w on w.id = wv.wine_id
    left join public.wineries wy on wy.id = w.winery_id
    where r.user_id <> (select auth.uid())
      and not exists (
        select 1 from public.reviews mine
        where mine.wine_vintage_id = r.wine_vintage_id
          and mine.user_id = (select auth.uid())
      )
    order by wv.id, r.created_at desc nulls last
  ) waiting
  order by waiting.reviewed_at desc nulls last, waiting.id
  limit least(greatest(p_limit, 1), 50)
$$;
