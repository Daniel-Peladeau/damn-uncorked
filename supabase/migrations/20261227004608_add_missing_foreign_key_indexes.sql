set local lock_timeout = '3s';
create index wine_grapes_grape_id_idx on public.wine_grapes (grape_id);
create index wines_winery_id_idx on public.wines (winery_id);
create index wines_created_by_idx on public.wines (created_by);
create index wineries_created_by_idx on public.wineries (created_by);
