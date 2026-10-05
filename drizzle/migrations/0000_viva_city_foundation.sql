CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'player');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE POLICY "Users can read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  avatar text NOT NULL,
  gender text NOT NULL,
  date_of_birth date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[A-Za-z0-9_]{3,20}$'),
  CONSTRAINT profiles_display_name_length CHECK (char_length(trim(display_name)) BETWEEN 2 AND 30),
  CONSTRAINT profiles_gender_valid CHECK (gender IN ('woman', 'man', 'non_binary', 'prefer_not_to_say'))
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own profile" ON public.profiles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Admins can read profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  map_x smallint NOT NULL CHECK (map_x BETWEEN 0 AND 100),
  map_y smallint NOT NULL CHECK (map_y BETWEEN 0 AND 100),
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.locations TO authenticated;
GRANT ALL ON public.locations TO service_role;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in players can read locations" ON public.locations FOR SELECT TO authenticated USING (true);

CREATE TABLE public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  avatar text NOT NULL,
  gender text NOT NULL,
  date_of_birth date NOT NULL,
  balance bigint NOT NULL DEFAULT 50000 CHECK (balance >= 0),
  energy smallint NOT NULL DEFAULT 100 CHECK (energy BETWEEN 0 AND 100),
  health smallint NOT NULL DEFAULT 100 CHECK (health BETWEEN 0 AND 100),
  hunger smallint NOT NULL DEFAULT 100 CHECK (hunger BETWEEN 0 AND 100),
  location_id uuid NOT NULL REFERENCES public.locations(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT players_username_format CHECK (username ~ '^[A-Za-z0-9_]{3,20}$'),
  CONSTRAINT players_display_name_length CHECK (char_length(trim(display_name)) BETWEEN 2 AND 30),
  CONSTRAINT players_gender_valid CHECK (gender IN ('woman', 'man', 'non_binary', 'prefer_not_to_say'))
);
GRANT SELECT ON public.players TO authenticated;
GRANT ALL ON public.players TO service_role;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own record" ON public.players FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Admins can read player records" ON public.players FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  price bigint NOT NULL DEFAULT 0 CHECK (price >= 0),
  image text,
  stackable boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.items TO authenticated;
GRANT ALL ON public.items TO service_role;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in players can read item catalog" ON public.items FOR SELECT TO authenticated USING (true);

CREATE TABLE public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (player_id, item_id)
);
GRANT SELECT ON public.inventory TO authenticated;
GRANT ALL ON public.inventory TO service_role;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own inventory" ON public.inventory FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.players p WHERE p.id = inventory.player_id AND p.user_id = (select auth.uid()))
);
CREATE POLICY "Admins can read inventory" ON public.inventory FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

INSERT INTO public.locations (id, slug, name, description, icon, map_x, map_y, sort_order) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'city-centre', 'City Centre', 'The bright pulse of VIVA CITY, where the avenues meet and the skyline opens up.', 'landmark', 50, 43, 1),
  ('a1000000-0000-4000-8000-000000000002', 'residential-area', 'Residential Area', 'Quiet streets, courtyard homes and the familiar rhythm of a neighbourhood.', 'house', 31, 37, 2),
  ('a1000000-0000-4000-8000-000000000003', 'market', 'Market', 'A lively open-air quarter filled with colourful stalls and everyday essentials.', 'shopping-bag', 68, 49, 3),
  ('a1000000-0000-4000-8000-000000000004', 'bus-terminal', 'Bus Terminal', 'The city interchange, connecting VIVA CITY to everywhere beyond.', 'bus-front', 41, 65, 4),
  ('a1000000-0000-4000-8000-000000000005', 'beach', 'Beach', 'A breezy stretch of shoreline for a slower moment by the water.', 'waves', 83, 69, 5),
  ('a1000000-0000-4000-8000-000000000006', 'nightlife-district', 'Nightlife District', 'Lantern-lit streets and lively late evenings at the edge of downtown.', 'music-2', 72, 27, 6),
  ('a1000000-0000-4000-8000-000000000007', 'hospital', 'Hospital', 'The city medical centre, a trusted landmark along the eastern avenue.', 'hospital', 22, 68, 7),
  ('a1000000-0000-4000-8000-000000000008', 'police-station', 'Police Station', 'The civic safety hub serving the neighbourhoods of VIVA CITY.', 'shield', 22, 18, 8),
  ('a1000000-0000-4000-8000-000000000009', 'bank', 'Bank', 'The central financial house overlooking the city’s main square.', 'landmark', 56, 20, 9);

CREATE OR REPLACE FUNCTION public.create_player_character(
  _username text,
  _display_name text,
  _avatar text,
  _gender text,
  _date_of_birth date
)
RETURNS public.players
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_player public.players;
  v_username text := lower(trim(_username));
  v_display_name text := trim(_display_name);
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF v_username !~ '^[a-z0-9_]{3,20}$' THEN RAISE EXCEPTION 'Username must be 3 to 20 letters, numbers, or underscores'; END IF;
  IF char_length(v_display_name) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'Display name must be 2 to 30 characters'; END IF;
  IF _gender NOT IN ('woman', 'man', 'non_binary', 'prefer_not_to_say') THEN RAISE EXCEPTION 'Choose a valid gender option'; END IF;
  IF _avatar NOT IN ('avatar-coral', 'avatar-emerald', 'avatar-cobalt', 'avatar-gold', 'avatar-violet', 'avatar-sunset') THEN RAISE EXCEPTION 'Choose a valid avatar'; END IF;
  IF _date_of_birth IS NULL OR _date_of_birth > CURRENT_DATE OR _date_of_birth < CURRENT_DATE - INTERVAL '120 years' THEN RAISE EXCEPTION 'Enter a valid date of birth'; END IF;
  IF EXISTS (SELECT 1 FROM public.players WHERE user_id = v_user_id) THEN RAISE EXCEPTION 'Character already exists'; END IF;

  INSERT INTO public.profiles (user_id, username, display_name, avatar, gender, date_of_birth)
  VALUES (v_user_id, v_username, v_display_name, _avatar, _gender, _date_of_birth);

  INSERT INTO public.players (user_id, username, display_name, avatar, gender, date_of_birth, balance, health, energy, hunger, location_id)
  VALUES (v_user_id, v_username, v_display_name, _avatar, _gender, _date_of_birth, 50000, 100, 100, 100,
          'a1000000-0000-4000-8000-000000000001')
  RETURNING * INTO v_player;

  RETURN v_player;
END;
$$;
REVOKE ALL ON FUNCTION public.create_player_character(text, text, text, text, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_player_character(text, text, text, text, date) TO authenticated;

CREATE OR REPLACE FUNCTION public.travel_to_location(_location_id uuid)
RETURNS public.players
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_player public.players;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.locations WHERE id = _location_id) THEN RAISE EXCEPTION 'Location does not exist'; END IF;
  UPDATE public.players SET location_id = _location_id, updated_at = now()
  WHERE user_id = v_user_id
  RETURNING * INTO v_player;
  IF NOT FOUND THEN RAISE EXCEPTION 'Create a character before travelling'; END IF;
  RETURN v_player;
END;
$$;
REVOKE ALL ON FUNCTION public.travel_to_location(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.travel_to_location(uuid) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.locations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.players;