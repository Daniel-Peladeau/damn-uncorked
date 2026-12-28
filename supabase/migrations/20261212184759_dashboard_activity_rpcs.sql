-- #142: dashboard "Recent activity" and "Waiting for your review".
-- SECURITY INVOKER (the default) so the caller's RLS still applies.

create or replace function public.recent_activity(p_limit integer default 10)
returns table(
  kind text,
  occurred_at timestamptz,
  actor_id uuid,
  vintage_id uuid,
  vintage_year integer,
  wine_name text,
  wine_type public.wine_type,
  edited boolean
)
language sql
stable
set search_path to ''
as $$
  select e.kind, e.occurred_at, e.actor_id, wv.id, wv.vintage_year, w.name, w.wine_type, e.edited
  from (
    select 'added'::text as kind, v.created_at as occurred_at, v.created_by as actor_id,
           v.id as vintage_id, false as edited
    from public.wine_vintages v
    union all
    select 'reviewed', coalesce(r.updated_at, r.created_at), r.user_id,
           r.wine_vintage_id,
           coalesce(r.updated_at > r.created_at + interval '5 minutes', false)
    from public.reviews r
  ) e
  join public.wine_vintages wv on wv.id = e.vintage_id
  join public.wines w on w.id = wv.wine_id
  where e.occurred_at is not null
    and e.actor_id is not null
  order by e.occurred_at desc, e.kind, wv.id
  limit least(greatest(p_limit, 1), 50)
$$;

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
  select distinct on (wv.id)
         wv.id, wv.vintage_year, w.name, wy.name, w.wine_type,
         r.user_id, r.overall, coalesce(r.created_at, r.updated_at)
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
$$;

revoke all on function public.recent_activity(integer) from public, anon;
revoke all on function public.waiting_for_my_review(integer) from public, anon;
grant execute on function public.recent_activity(integer) to authenticated;
grant execute on function public.waiting_for_my_review(integer) to authenticated;
