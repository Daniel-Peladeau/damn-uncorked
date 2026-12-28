grant delete on public.wine_vintages to authenticated;

create policy "Authenticated users can delete wine_vintages"
  on public.wine_vintages
  for delete
  to authenticated
  using (true);
