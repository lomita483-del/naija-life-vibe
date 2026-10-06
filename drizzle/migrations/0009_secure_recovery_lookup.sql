-- Oasis City Life 0009: keep recovery emails private while preserving username login.

CREATE OR REPLACE FUNCTION public.verify_recovery_email(_username text,_recovery_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.account_identities ai
    WHERE ai.username=lower(trim(_username))
      AND ai.recovery_email IS NOT NULL
      AND lower(trim(ai.recovery_email))=lower(trim(_recovery_email))
  );
$$;

REVOKE ALL ON FUNCTION public.verify_recovery_email(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_recovery_email(text,text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.resolve_recovery_email(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_auth_identity() FROM PUBLIC, anon, authenticated;

COMMENT ON FUNCTION public.resolve_login_email(text)
IS 'Internal bridge: resolves a username to its Supabase Auth identity email. The player-facing login identifier remains the username.';
