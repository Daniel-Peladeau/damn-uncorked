grant delete on public.wine_grapes to authenticated;

create policy "Allowed users can delete wine_grapes"
  on public.wine_grapes
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.allowed_users au where au.email = auth.email()
    )
  );
