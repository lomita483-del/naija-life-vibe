-- Oasis City Life: Nigerian life-simulation identity, phone, social-crime and legal foundation.
-- This migration is designed for Lovable Cloud's managed database.

CREATE TABLE IF NOT EXISTS public.life_origins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  starter_balance bigint NOT NULL DEFAULT 1000000 CHECK (starter_balance >= 0),
  starter_rent_months integer NOT NULL DEFAULT 1 CHECK (starter_rent_months >= 0),
  starter_rent_value bigint NOT NULL DEFAULT 0 CHECK (starter_rent_value >= 0),
  starter_vehicle_value bigint NOT NULL DEFAULT 0 CHECK (starter_vehicle_value >= 0),
  starter_debt bigint NOT NULL DEFAULT 0 CHECK (starter_debt >= 0),
  weekly_debt_payment bigint NOT NULL DEFAULT 0 CHECK (weekly_debt_payment >= 0),
  starter_job_name text,
  starter_job_hourly bigint NOT NULL DEFAULT 0 CHECK (starter_job_hourly >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.life_origins TO authenticated;
ALTER TABLE public.life_origins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Signed-in players can read life origins" ON public.life_origins;
CREATE POLICY "Signed-in players can read life origins" ON public.life_origins FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.player_life_origins (
  player_id uuid PRIMARY KEY REFERENCES public.players(id) ON DELETE CASCADE,
  origin_id uuid NOT NULL REFERENCES public.life_origins(id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  rent_expires_at timestamptz,
  debt_balance bigint NOT NULL DEFAULT 0 CHECK (debt_balance >= 0),
  next_debt_payment_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.player_life_origins TO authenticated;
ALTER TABLE public.player_life_origins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own life origin" ON public.player_life_origins FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.players p WHERE p.id = player_id AND p.user_id = (select auth.uid())));
CREATE POLICY "Admins can read life origins" ON public.player_life_origins FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.owned_vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  name text NOT NULL,
  estimated_value bigint NOT NULL DEFAULT 0 CHECK (estimated_value >= 0),
  condition smallint NOT NULL DEFAULT 100 CHECK (condition BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.owned_vehicles TO authenticated;
ALTER TABLE public.owned_vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own vehicles" ON public.owned_vehicles FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.players p WHERE p.id = player_id AND p.user_id = (select auth.uid())));

CREATE TABLE IF NOT EXISTS public.player_phones (
  player_id uuid PRIMARY KEY REFERENCES public.players(id) ON DELETE CASCADE,
  model text NOT NULL DEFAULT 'Samsung Galaxy',
  phone_number text NOT NULL UNIQUE,
  battery smallint NOT NULL DEFAULT 100 CHECK (battery BETWEEN 0 AND 100),
  data_balance bigint NOT NULL DEFAULT 0 CHECK (data_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.player_phones TO authenticated;
ALTER TABLE public.player_phones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own phone" ON public.player_phones FOR SELECT TO authenticated
USING (player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));

CREATE TABLE IF NOT EXISTS public.crime_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  suspect_player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  crime_type text NOT NULL CHECK (crime_type IN ('pickpocket','bank_robbery','vip_sneak','counterfeit_goods')),
  location_id uuid REFERENCES public.locations(id),
  severity smallint NOT NULL DEFAULT 1 CHECK (severity BETWEEN 1 AND 5),
  detected boolean NOT NULL DEFAULT false,
  escaped boolean NOT NULL DEFAULT false,
  arrested boolean NOT NULL DEFAULT false,
  fine_amount bigint NOT NULL DEFAULT 0 CHECK (fine_amount >= 0),
  jail_minutes integer NOT NULL DEFAULT 0 CHECK (jail_minutes >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.crime_incidents TO authenticated;
ALTER TABLE public.crime_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own incidents" ON public.crime_incidents FOR SELECT TO authenticated
USING (suspect_player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));
CREATE POLICY "Police admins can read incidents" ON public.crime_incidents FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.police_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  incident_id uuid REFERENCES public.crime_incidents(id) ON DELETE SET NULL,
  location_id uuid REFERENCES public.locations(id),
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.police_reports TO authenticated;
ALTER TABLE public.police_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can create police reports" ON public.police_reports FOR INSERT TO authenticated
WITH CHECK (reporter_player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));
CREATE POLICY "Players can read own police reports" ON public.police_reports FOR SELECT TO authenticated
USING (reporter_player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));
CREATE POLICY "Admins can read police reports" ON public.police_reports FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.legal_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  incident_id uuid REFERENCES public.crime_incidents(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','fine_paid','reduced','jailed','closed')),
  original_fine bigint NOT NULL DEFAULT 0,
  current_fine bigint NOT NULL DEFAULT 0,
  original_jail_minutes integer NOT NULL DEFAULT 0,
  current_jail_minutes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.legal_cases TO authenticated;
ALTER TABLE public.legal_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own legal cases" ON public.legal_cases FOR SELECT TO authenticated
USING (player_id IN (SELECT p.id FROM public.players p WHERE p.user_id = (select auth.uid())));
CREATE POLICY "Admins can read legal cases" ON public.legal_cases FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.lawyer_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.legal_cases(id) ON DELETE CASCADE,
  service_name text NOT NULL,
  fee bigint NOT NULL CHECK (fee >= 0),
  fine_reduction_percent smallint NOT NULL DEFAULT 0 CHECK (fine_reduction_percent BETWEEN 0 AND 100),
  jail_reduction_percent smallint NOT NULL DEFAULT 0 CHECK (jail_reduction_percent BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lawyer_services TO authenticated;
ALTER TABLE public.lawyer_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players can read own lawyer services" ON public.lawyer_services FOR SELECT TO authenticated
USING (case_id IN (SELECT lc.id FROM public.legal_cases lc JOIN public.players p ON p.id = lc.player_id WHERE p.user_id = (select auth.uid())));

INSERT INTO public.life_origins
(slug,name,description,starter_balance,starter_rent_months,starter_rent_value,starter_vehicle_value,starter_debt,weekly_debt_payment,starter_job_name,starter_job_hourly)
VALUES
('napo-baby','Napo Baby','Daddy has put you on your feet. A furnished apartment is covered for one month, a family car is waiting, a family friend has opened a job opportunity, and your first million is already in your bank account.',1000000,1,350000,10000000,0,0,'Family Friend Organisation Trainee',50000),
('debtor','Debtor','Your family left you with a ₦500,000 debt. You start with ₦1,000,000 and must clear ₦100,000 every week while paying your own rent.',1000000,0,0,0,500000,100000,'Independent Hustle Starter',0),
('self-made','Self-Made Starter','Nobody handed you a shortcut. You receive ₦1,000,000 to establish yourself and decide how your story begins.',1000000,0,0,0,0,0,'Independent Starter',0),
('family-home','Family Home','You have a family roof over your head for your first month while you build your own income and independence.',1000000,1,200000,0,0,0,'Family Business Assistant',25000)
ON CONFLICT (slug) DO NOTHING;

-- Add origin and identity fields to the player.
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS background text NOT NULL DEFAULT 'Nigerian';
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS state_of_origin text NOT NULL DEFAULT 'Lagos';
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS neighborhood text NOT NULL DEFAULT 'City Centre';

-- Secure server-side random identity assignment.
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
  v_origin public.life_origins;
  v_background text;
  v_state text;
  v_neighborhood text;
  v_vehicle text;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF v_username !~ '^[a-z0-9_]{3,20}$' THEN RAISE EXCEPTION 'Username must be 3 to 20 letters, numbers, or underscores'; END IF;
  IF char_length(v_display_name) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'Display name must be 2 to 30 characters'; END IF;
  IF _gender NOT IN ('woman', 'man', 'non_binary', 'prefer_not_to_say') THEN RAISE EXCEPTION 'Choose a valid gender option'; END IF;
  IF _avatar NOT IN ('avatar-coral', 'avatar-emerald', 'avatar-cobalt', 'avatar-gold', 'avatar-violet', 'avatar-sunset') THEN RAISE EXCEPTION 'Choose a valid avatar'; END IF;
  IF _date_of_birth IS NULL OR _date_of_birth > CURRENT_DATE OR _date_of_birth < CURRENT_DATE - INTERVAL '120 years' THEN RAISE EXCEPTION 'Enter a valid date of birth'; END IF;
  IF EXISTS (SELECT 1 FROM public.players WHERE user_id = v_user_id) THEN RAISE EXCEPTION 'Character already exists'; END IF;

  SELECT * INTO v_origin FROM public.life_origins ORDER BY random() LIMIT 1;

  v_background := (ARRAY['Lagosian','Igbo','Yoruba','Hausa','Edo','Efik','Ibibio','Delta','Ijaw','Tiv','Kanuri','Itsekiri'])[1 + floor(random()*12)::int];
  v_state := CASE v_background
    WHEN 'Lagosian' THEN 'Lagos'
    WHEN 'Igbo' THEN (ARRAY['Abia','Anambra','Ebonyi','Enugu','Imo'])[1+floor(random()*5)::int]
    WHEN 'Yoruba' THEN (ARRAY['Lagos','Oyo','Osun','Ogun','Ondo','Ekiti'])[1+floor(random()*6)::int]
    WHEN 'Hausa' THEN (ARRAY['Kano','Kaduna','Katsina','Sokoto','Kebbi'])[1+floor(random()*5)::int]
    WHEN 'Edo' THEN 'Edo'
    WHEN 'Efik' THEN 'Cross River'
    WHEN 'Ibibio' THEN 'Akwa Ibom'
    WHEN 'Delta' THEN 'Delta'
    WHEN 'Ijaw' THEN (ARRAY['Bayelsa','Rivers','Delta'])[1+floor(random()*3)::int]
    WHEN 'Tiv' THEN 'Benue'
    WHEN 'Kanuri' THEN 'Borno'
    WHEN 'Itsekiri' THEN 'Delta'
    ELSE 'Lagos'
  END;
  v_neighborhood := (ARRAY['Mainland','Island','GRA','New Estate','Market Quarter','University Quarter','Waterfront','Old Town'])[1+floor(random()*8)::int];

  INSERT INTO public.profiles (user_id, username, display_name, avatar, gender, date_of_birth)
  VALUES (v_user_id, v_username, v_display_name, _avatar, _gender, _date_of_birth);

  INSERT INTO public.players (user_id, username, display_name, avatar, gender, date_of_birth, balance, health, energy, hunger, location_id, background, state_of_origin, neighborhood)
  VALUES (v_user_id, v_username, v_display_name, _avatar, _gender, _date_of_birth, v_origin.starter_balance, 100, 100, 100,
          'a1000000-0000-4000-8000-000000000001', v_background, v_state, v_neighborhood)
  RETURNING * INTO v_player;

  INSERT INTO public.player_life_origins(player_id, origin_id, rent_expires_at, debt_balance, next_debt_payment_at)
  VALUES (
    v_player.id,
    v_origin.id,
    CASE WHEN v_origin.starter_rent_months > 0 THEN now() + make_interval(months => v_origin.starter_rent_months) END,
    v_origin.starter_debt,
    CASE WHEN v_origin.weekly_debt_payment > 0 THEN now() + interval '7 days' END
  );

  IF v_origin.starter_vehicle_value > 0 THEN
    v_vehicle := CASE floor(random()*4)::int
      WHEN 0 THEN 'Toyota Camry'
      WHEN 1 THEN 'Lexus ES'
      WHEN 2 THEN 'Honda Accord'
      ELSE 'Toyota Corolla'
    END;
    INSERT INTO public.owned_vehicles(player_id,name,estimated_value) VALUES(v_player.id,v_vehicle,v_origin.starter_vehicle_value);
  END IF;

  INSERT INTO public.player_phones(player_id,model,phone_number,data_balance)
  VALUES(v_player.id,'Samsung Galaxy', '+234' || lpad((floor(random()*100000000))::text,9,'0'), 0);

  RETURN v_player;
END;
$$;

REVOKE ALL ON FUNCTION public.create_player_character(text,text,text,text,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_player_character(text,text,text,text,date) TO authenticated;

-- Secure identity summary for the player UI.
CREATE OR REPLACE FUNCTION public.get_my_life_identity()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'background', p.background,
    'state_of_origin', p.state_of_origin,
    'neighborhood', p.neighborhood,
    'origin', jsonb_build_object(
      'name', lo.name,
      'description', lo.description,
      'starter_balance', lo.starter_balance,
      'starter_rent_value', lo.starter_rent_value,
      'starter_vehicle_value', lo.starter_vehicle_value,
      'starter_debt', lo.starter_debt,
      'weekly_debt_payment', lo.weekly_debt_payment,
      'starter_job_name', lo.starter_job_name,
      'starter_job_hourly', lo.starter_job_hourly
    ),
    'phone', jsonb_build_object(
      'model', ph.model,
      'phone_number', ph.phone_number,
      'battery', ph.battery,
      'data_balance', ph.data_balance
    ),
    'vehicle', (
      SELECT jsonb_build_object('name', ov.name, 'estimated_value', ov.estimated_value, 'condition', ov.condition)
      FROM public.owned_vehicles ov WHERE ov.player_id = p.id ORDER BY ov.created_at LIMIT 1
    ),
    'debt', COALESCE(plo.debt_balance,0),
    'next_debt_payment_at', plo.next_debt_payment_at
  )
  FROM public.players p
  LEFT JOIN public.player_life_origins plo ON plo.player_id = p.id
  LEFT JOIN public.life_origins lo ON lo.id = plo.origin_id
  LEFT JOIN public.player_phones ph ON ph.player_id = p.id
  WHERE p.user_id = auth.uid()
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.get_my_life_identity() TO authenticated;

-- Replace the original starter balance for any player who has not yet created a character.
-- Existing characters are deliberately not reset.


-- Crime attempts are deliberately randomized server-side. Detection can come from
-- police presence, nearby players reporting, or the city's own investigation roll.
CREATE OR REPLACE FUNCTION public.attempt_crime(_crime_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_player public.players;
  v_severity int;
  v_detected boolean;
  v_escape boolean;
  v_fine bigint;
  v_jail int;
  v_incident uuid;
BEGIN
  SELECT * INTO v_player FROM public.players WHERE user_id=v_user FOR UPDATE;
  IF v_player.id IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
  IF _crime_type NOT IN ('pickpocket','bank_robbery','vip_sneak','counterfeit_goods') THEN RAISE EXCEPTION 'Unknown crime'; END IF;

  v_severity := CASE _crime_type WHEN 'pickpocket' THEN 1 WHEN 'vip_sneak' THEN 2 WHEN 'counterfeit_goods' THEN 3 ELSE 5 END;
  v_detected := random() < CASE _crime_type WHEN 'pickpocket' THEN .28 WHEN 'vip_sneak' THEN .38 WHEN 'counterfeit_goods' THEN .48 ELSE .62 END;
  v_escape := NOT v_detected OR random() < .32;
  IF v_detected AND NOT v_escape THEN
    v_fine := (20000 * v_severity) + floor(random()*50000)::bigint;
    v_jail := 30 * v_severity + floor(random()*90)::int;
  ELSE
    v_fine := 0; v_jail := 0;
  END IF;

  INSERT INTO public.crime_incidents(suspect_player_id,location_id,crime_type,severity,detected,escaped,arrested,fine_amount,jail_minutes)
  VALUES(v_player.id,v_player.location_id,_crime_type,v_severity,v_detected,v_escape,v_detected AND NOT v_escape,v_fine,v_jail)
  RETURNING id INTO v_incident;

  IF v_detected AND NOT v_escape THEN
    INSERT INTO public.legal_cases(player_id,incident_id,status,original_fine,current_fine,original_jail_minutes,current_jail_minutes)
    VALUES(v_player.id,v_incident,'open',v_fine,v_fine,v_jail,v_jail);
  END IF;

  RETURN jsonb_build_object('incident_id',v_incident,'detected',v_detected,'escaped',v_escape,'arrested',v_detected AND NOT v_escape,'fine',v_fine,'jail_minutes',v_jail);
END;
$$;
GRANT EXECUTE ON FUNCTION public.attempt_crime(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.report_crime(_incident_id uuid,_description text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user uuid := auth.uid(); v_reporter uuid; v_loc uuid;
BEGIN
  SELECT id, location_id INTO v_reporter,v_loc FROM public.players WHERE user_id=v_user;
  IF v_reporter IS NULL THEN RAISE EXCEPTION 'Create a character first'; END IF;
  INSERT INTO public.police_reports(reporter_player_id,incident_id,location_id,description)
  VALUES(v_reporter,_incident_id,v_loc,trim(_description));
  UPDATE public.crime_incidents SET detected=true WHERE id=_incident_id AND NOT detected;
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.report_crime(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.pay_legal_fine(_case_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user uuid:=auth.uid(); v_player uuid; v_amount bigint;
BEGIN
  SELECT p.id,lc.current_fine INTO v_player,v_amount
  FROM public.legal_cases lc JOIN public.players p ON p.id=lc.player_id
  WHERE lc.id=_case_id AND p.user_id=v_user AND lc.status='open' FOR UPDATE;
  IF v_player IS NULL THEN RAISE EXCEPTION 'Legal case not found'; END IF;
  UPDATE public.players SET balance=balance-v_amount WHERE id=v_player AND balance>=v_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient funds'; END IF;
  UPDATE public.legal_cases SET status='fine_paid' WHERE id=_case_id;
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.pay_legal_fine(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.hire_city_lawyer(_case_id uuid,_tier text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user uuid:=auth.uid(); v_player uuid; v_fee bigint; v_reduce int; v_jail_reduce int;
BEGIN
  SELECT p.id INTO v_player FROM public.legal_cases lc JOIN public.players p ON p.id=lc.player_id WHERE lc.id=_case_id AND p.user_id=v_user AND lc.status='open';
  IF v_player IS NULL THEN RAISE EXCEPTION 'Legal case not found'; END IF;
  IF _tier='standard' THEN v_fee:=50000; v_reduce:=20; v_jail_reduce:=15;
  ELSIF _tier='senior' THEN v_fee:=150000; v_reduce:=40; v_jail_reduce:=35;
  ELSIF _tier='elite' THEN v_fee:=350000; v_reduce:=65; v_jail_reduce:=60;
  ELSE RAISE EXCEPTION 'Unknown lawyer tier'; END IF;
  UPDATE public.players SET balance=balance-v_fee WHERE id=v_player AND balance>=v_fee;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient funds for lawyer'; END IF;
  UPDATE public.legal_cases SET current_fine=greatest(0,current_fine-(current_fine*v_reduce/100)),current_jail_minutes=greatest(0,current_jail_minutes-(current_jail_minutes*v_jail_reduce/100)),status='reduced' WHERE id=_case_id;
  INSERT INTO public.lawyer_services(case_id,service_name,fee,fine_reduction_percent,jail_reduction_percent) VALUES(_case_id,_tier||' city lawyer',v_fee,v_reduce,v_jail_reduce);
  RETURN jsonb_build_object('fee',v_fee,'fine_reduction_percent',v_reduce,'jail_reduction_percent',v_jail_reduce);
END;
$$;
GRANT EXECUTE ON FUNCTION public.hire_city_lawyer(uuid,text) TO authenticated;
