drop policy "Authenticated users can delete wine_vintages" on public.wine_vintages;

create policy "Allowed users can delete wine_vintages"
  on public.wine_vintages
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.allowed_users au where au.email = auth.email()
    )
  );
