-- Oasis City Life 0008: username-first Supabase Auth bridge.
-- Supabase Auth natively authenticates passwords with email/phone. The player-facing
-- identity remains username-only; the Auth email is an implementation detail.
-- A real recovery email is stored only when the player chooses to provide one.

CREATE TABLE IF NOT EXISTS public.account_identities (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  recovery_email text UNIQUE,
  auth_email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT account_identities_username_format CHECK (username ~ '^[a-z0-9_]{3,20}$'),
  CONSTRAINT account_identities_display_name_length CHECK (char_length(trim(display_name)) BETWEEN 2 AND 30),
  CONSTRAINT account_identities_recovery_email_format CHECK (
    recovery_email IS NULL OR recovery_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  )
);

ALTER TABLE public.account_identities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_identities FROM anon;
GRANT SELECT ON public.account_identities TO authenticated;
GRANT ALL ON public.account_identities TO service_role;
DROP POLICY IF EXISTS "Users can read own account identity" ON public.account_identities;
CREATE POLICY "Users can read own account identity"
ON public.account_identities FOR SELECT TO authenticated
USING (user_id=(select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_auth_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_username text := lower(trim(NEW.raw_user_meta_data ->> 'username'));
  v_display_name text := trim(COALESCE(NEW.raw_user_meta_data ->> 'display_name','Player'));
  v_recovery text := NULLIF(lower(trim(NEW.raw_user_meta_data ->> 'recovery_email')),'');
BEGIN
  IF v_username IS NULL OR v_username !~ '^[a-z0-9_]{3,20}$' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.account_identities(user_id,username,display_name,recovery_email,auth_email)
  VALUES(NEW.id,v_username,v_display_name,v_recovery,NEW.email)
  ON CONFLICT(user_id) DO UPDATE SET
    username=excluded.username,
    display_name=excluded.display_name,
    recovery_email=excluded.recovery_email,
    auth_email=excluded.auth_email,
    updated_at=now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_account_identity ON auth.users;
CREATE TRIGGER on_auth_user_created_account_identity
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_identity();

CREATE OR REPLACE FUNCTION public.resolve_login_email(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT ai.auth_email
  FROM public.account_identities ai
  WHERE ai.username=lower(trim(_username))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_login_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.resolve_recovery_email(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT ai.recovery_email
  FROM public.account_identities ai
  WHERE ai.username=lower(trim(_username))
    AND ai.recovery_email IS NOT NULL
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_recovery_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_recovery_email(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.username_available(_username text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.account_identities
    WHERE username=lower(trim(_username))
  );
$$;

REVOKE ALL ON FUNCTION public.username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.username_available(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_my_account_identity()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT jsonb_build_object(
      'username',ai.username,
      'display_name',ai.display_name,
      'has_recovery_email',ai.recovery_email IS NOT NULL
    ) FROM public.account_identities ai WHERE ai.user_id=(select auth.uid())),
    '{}'::jsonb
  );
$$;

REVOKE ALL ON FUNCTION public.get_my_account_identity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_account_identity() TO authenticated;

CREATE INDEX IF NOT EXISTS idx_account_identities_username_lower
ON public.account_identities(lower(username));

INSERT INTO public.account_identities(user_id,username,display_name,recovery_email,auth_email)
SELECT p.user_id,p.username,p.display_name,
  CASE WHEN u.email LIKE '%@accounts.oasiscitylife.com' THEN NULL ELSE u.email END,
  u.email
FROM public.profiles p
JOIN auth.users u ON u.id=p.user_id
ON CONFLICT(user_id) DO NOTHING;
