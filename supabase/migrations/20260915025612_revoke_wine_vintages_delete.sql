drop policy "Allowed users can delete wine_vintages" on public.wine_vintages;

revoke delete on public.wine_vintages from authenticated;
