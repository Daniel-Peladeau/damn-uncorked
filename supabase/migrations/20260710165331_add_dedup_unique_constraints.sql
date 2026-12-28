-- Case-insensitive dedup for shared reference rows (wineries/wines are matched
-- by name across users; find-or-create needs a real constraint to upsert
-- against, since concurrent submissions of the same wine are expected).

alter table public.wineries
  add column name_normalized text generated always as (lower(name)) stored;

alter table public.wineries
  add constraint wineries_name_normalized_key unique (name_normalized);

alter table public.wines
  add column name_normalized text generated always as (lower(name)) stored;

alter table public.wines
  add constraint wines_name_normalized_winery_id_wine_type_key
  unique (name_normalized, winery_id, wine_type);

alter table public.wine_vintages
  add constraint wine_vintages_wine_id_vintage_year_key
  unique (wine_id, vintage_year);
