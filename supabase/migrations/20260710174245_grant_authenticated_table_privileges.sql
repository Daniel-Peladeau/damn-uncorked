-- The original manual schema setup created RLS policies but never granted
-- the base table privileges PostgREST/RLS require before policies are even
-- evaluated. Only allowed_users had SELECT granted (used by proxy.ts's
-- allowlist check on sign-in) — every other app table silently denied all
-- access to `authenticated`, surfacing as "permission denied for table X"
-- (42501) the first time Phase 2 tried to read/write real data.
--
-- Grants below match exactly the commands each table already has RLS
-- policies for (see pg_policies) — no broader than what RLS already intends
-- to allow.

grant select, insert on public.grapes to authenticated;
grant select, insert on public.wine_grapes to authenticated;
grant select, insert, update on public.wineries to authenticated;
grant select, insert, update on public.wines to authenticated;
grant select, insert, update on public.wine_vintages to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
