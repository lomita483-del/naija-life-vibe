-- Oasis City username-first authentication for Lovable Cloud.
-- Lovable Cloud uses managed Auth underneath, so password identities still
-- require an email-shaped auth identity. The app hides that implementation
-- detail and exposes username + password to players.

CREATE OR REPLACE FUNCTION public.resolve_login_email(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.email
  FROM auth.users AS u
  INNER JOIN public.profiles AS p
    ON p.user_id = u.id
  WHERE lower(p.username) = lower(trim(_username))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_login_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(text) TO anon, authenticated;

COMMENT ON FUNCTION public.resolve_login_email(text)
IS 'Resolves an Oasis City username to the managed Lovable Cloud Auth identity used for password sign-in.';
