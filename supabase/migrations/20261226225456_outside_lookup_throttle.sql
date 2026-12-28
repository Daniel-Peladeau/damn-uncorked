create table private.lookup_throttle (
  provider text primary key,
  next_free_at timestamptz not null default '-infinity'
);
alter table private.lookup_throttle enable row level security;
revoke all on table private.lookup_throttle from public, anon, authenticated, service_role;
insert into private.lookup_throttle (provider) values ('nominatim'), ('open-food-facts');

create function private.reserve_lookup(p_provider text) returns integer
language plpgsql volatile security definer set search_path to '' as $f$
declare
  v_spacing interval; v_burst integer; v_max_wait interval;
  v_next timestamptz; v_now timestamptz; v_start timestamptz;
begin
  if not private.is_allowed_user() then return null; end if;
  case p_provider
    when 'nominatim' then v_spacing := '1.25 seconds'; v_burst := 1; v_max_wait := '4 seconds';
    when 'open-food-facts' then v_spacing := '10 seconds'; v_burst := 3; v_max_wait := '0';
    else raise exception 'Unknown lookup provider' using errcode = 'invalid_parameter_value';
  end case;
  select t.next_free_at into strict v_next from private.lookup_throttle t where t.provider = p_provider for update;
  v_now := clock_timestamp();
  v_next := greatest(v_next, v_now);
  v_start := greatest(v_next - (v_burst - 1) * v_spacing, v_now);
  if v_start - v_now > v_max_wait then return null; end if;
  update private.lookup_throttle set next_free_at = v_next + v_spacing where provider = p_provider;
  return ceil(extract(epoch from v_start - v_now) * 1000)::integer;
end $f$;

create function public.reserve_lookup(p_provider text) returns integer
language sql volatile security invoker set search_path to '' as $f$ select private.reserve_lookup(p_provider) $f$;
revoke all on function private.reserve_lookup(text), public.reserve_lookup(text) from public, anon, authenticated, service_role;
grant execute on function private.reserve_lookup(text), public.reserve_lookup(text) to authenticated;
