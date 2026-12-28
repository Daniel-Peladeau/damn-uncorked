alter policy "Users can check their own allowlist status" on public.allowed_users
  using (email = ((select auth.jwt()) ->> 'email'));
