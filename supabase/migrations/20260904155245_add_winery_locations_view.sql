create view public.winery_locations
with (security_invoker = true) as
select
  id,
  st_y(location::geometry) as lat,
  st_x(location::geometry) as lng
from public.wineries
where location is not null;
