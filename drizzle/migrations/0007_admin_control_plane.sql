-- Oasis City Life: full game-master/admin control plane.
-- Keeps privileged operations behind SECURITY DEFINER RPCs and a server-side audit trail.

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS is_frozen boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_banned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS muted_until timestamptz,
  ADD COLUMN IF NOT EXISTS wanted_level smallint NOT NULL DEFAULT 0 CHECK (wanted_level BETWEEN 0 AND 5),
  ADD COLUMN IF NOT EXISTS status_note text NOT NULL DEFAULT '';

ALTER TABLE public.items
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.locations
  ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS opening_hour smallint NOT NULL DEFAULT 0 CHECK (opening_hour BETWEEN 0 AND 23),
  ADD COLUMN IF NOT EXISTS closing_hour smallint NOT NULL DEFAULT 23 CHECK (closing_hour BETWEEN 0 AND 23),
  ADD COLUMN IF NOT EXISTS activity_config jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.houses
  ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS capacity smallint NOT NULL DEFAULT 2 CHECK (capacity > 0);

ALTER TABLE public.home_catalog
  ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true;

ALTER TABLE public.city_npcs
  ADD COLUMN IF NOT EXISTS enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS schedule jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS dialogue jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.admin_staff_roles (
  user_id uuid PRIMARY KEY,
  staff_role text NOT NULL CHECK (staff_role IN ('owner','super_admin','admin','moderator','support')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_staff_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_staff_roles FROM anon, authenticated;
GRANT SELECT ON public.admin_staff_roles TO authenticated;
DROP POLICY IF EXISTS "Admin staff can read staff roles" ON public.admin_staff_roles;
CREATE POLICY "Admin staff can read staff roles" ON public.admin_staff_roles FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_action_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_action_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_action_log FROM anon, authenticated;
GRANT SELECT ON public.admin_action_log TO authenticated;
DROP POLICY IF EXISTS "Admins can read admin action log" ON public.admin_action_log;
CREATE POLICY "Admins can read admin action log" ON public.admin_action_log FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.game_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'general',
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.game_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_settings FROM anon, authenticated;
GRANT SELECT ON public.game_settings TO authenticated;
DROP POLICY IF EXISTS "Admins can read game settings" ON public.game_settings;
CREATE POLICY "Admins can read game settings" ON public.game_settings FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  audience text NOT NULL DEFAULT 'global' CHECK (audience IN ('global','location','clubhouse','police','job','players')),
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','critical')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_announcements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_announcements FROM anon, authenticated;
GRANT SELECT ON public.admin_announcements TO authenticated;
DROP POLICY IF EXISTS "Authenticated can read active announcements" ON public.admin_announcements;
CREATE POLICY "Authenticated can read active announcements" ON public.admin_announcements FOR SELECT TO authenticated USING (active = true AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now()));
DROP POLICY IF EXISTS "Admins can read all announcements" ON public.admin_announcements;
CREATE POLICY "Admins can read all announcements" ON public.admin_announcements FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  entry_fee bigint NOT NULL DEFAULT 0 CHECK (entry_fee >= 0),
  reward bigint NOT NULL DEFAULT 0 CHECK (reward >= 0),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('draft','scheduled','live','ended','cancelled')),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_events FROM anon, authenticated;
GRANT SELECT ON public.admin_events TO authenticated;
DROP POLICY IF EXISTS "Authenticated can read active city events" ON public.admin_events;
CREATE POLICY "Authenticated can read active city events" ON public.admin_events FOR SELECT TO authenticated USING (status IN ('scheduled','live') AND starts_at <= now() AND ends_at > now());
DROP POLICY IF EXISTS "Admins can read all city events" ON public.admin_events;
CREATE POLICY "Admins can read all city events" ON public.admin_events FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL,
  reported_player_id uuid REFERENCES public.players(id) ON DELETE SET NULL,
  category text NOT NULL,
  description text NOT NULL,
  evidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved','dismissed')),
  assigned_to uuid,
  resolution text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_reports FROM anon, authenticated;
GRANT SELECT ON public.admin_reports TO authenticated;
DROP POLICY IF EXISTS "Admins can read reports" ON public.admin_reports;
CREATE POLICY "Admins can read reports" ON public.admin_reports FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));
DROP POLICY IF EXISTS "Reporters can read own reports" ON public.admin_reports;
CREATE POLICY "Reporters can read own reports" ON public.admin_reports FOR SELECT TO authenticated USING (reporter_user_id = (select auth.uid()));

CREATE TABLE IF NOT EXISTS public.player_presence (
  player_id uuid PRIMARY KEY REFERENCES public.players(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.player_presence ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.player_presence FROM anon, authenticated;
GRANT SELECT ON public.player_presence TO authenticated;
DROP POLICY IF EXISTS "Admins can read player presence" ON public.player_presence;
CREATE POLICY "Admins can read player presence" ON public.player_presence FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.economy_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid REFERENCES public.players(id) ON DELETE SET NULL,
  amount bigint NOT NULL,
  balance_before bigint,
  balance_after bigint,
  kind text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.economy_transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.economy_transactions FROM anon, authenticated;
GRANT SELECT ON public.economy_transactions TO authenticated;
DROP POLICY IF EXISTS "Admins can read economy transactions" ON public.economy_transactions;
CREATE POLICY "Admins can read economy transactions" ON public.economy_transactions FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_system_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info','warning','error','critical')),
  source text NOT NULL,
  message text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_system_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_system_events FROM anon, authenticated;
GRANT SELECT ON public.admin_system_events TO authenticated;
DROP POLICY IF EXISTS "Admins can read system events" ON public.admin_system_events;
CREATE POLICY "Admins can read system events" ON public.admin_system_events FOR SELECT TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'general',
  salary bigint NOT NULL DEFAULT 0 CHECK (salary >= 0),
  hourly boolean NOT NULL DEFAULT false,
  requirements jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_jobs FROM anon, authenticated;
GRANT SELECT ON public.admin_jobs TO authenticated;
CREATE POLICY "Players can read active jobs" ON public.admin_jobs FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "Admins can read all jobs" ON public.admin_jobs FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

CREATE TABLE IF NOT EXISTS public.admin_businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'shop',
  owner_player_id uuid REFERENCES public.players(id) ON DELETE SET NULL,
  location_id uuid REFERENCES public.locations(id) ON DELETE SET NULL,
  description text NOT NULL DEFAULT '',
  prices jsonb NOT NULL DEFAULT '{}'::jsonb,
  employees jsonb NOT NULL DEFAULT '[]'::jsonb,
  revenue bigint NOT NULL DEFAULT 0,
  expenses bigint NOT NULL DEFAULT 0,
  open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_businesses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_businesses FROM anon, authenticated;
GRANT SELECT ON public.admin_businesses TO authenticated;
CREATE POLICY "Players can read open businesses" ON public.admin_businesses FOR SELECT TO authenticated USING (open = true);
CREATE POLICY "Admins can read all businesses" ON public.admin_businesses FOR SELECT TO authenticated USING (public.has_role((select auth.uid()), 'admin'::public.app_role));

INSERT INTO public.game_settings(key,value,description,category)
VALUES
('starting_cash','1000000','Default starting cash for new characters','economy'),
('walking_cost','0','Walking is free','transport'),
('bike_base_cost','100','Minimum bike fare','transport'),
('keke_base_cost','200','Minimum keke fare','transport'),
('bus_base_cost','300','Minimum bus fare','transport'),
('speed_boost_base_cost','1000','Minimum travel speed-up price','transport'),
('crime_detection_multiplier','1','Global crime detection multiplier','crime'),
('jail_duration_multiplier','1','Global jail duration multiplier','crime'),
('crime_reward_multiplier','1','Global crime reward multiplier','crime'),
('hospital_cost','5000','Default hospital interaction cost','economy'),
('job_salary_multiplier','1','Global job salary multiplier','jobs'),
('item_price_multiplier','1','Global item price multiplier','economy'),
('clubhouse_enabled','true','Whether The Clubhouse is open','clubhouse'),
('clubhouse_hype_enabled','true','Allow shared clubhouse hype effects','clubhouse'),
('clubhouse_money_drop_duration','20','Seconds money drops remain claimable','clubhouse'),
('phone_features','["messages","contacts","camera","social_feed","police_reports","emergency","banking","maps"]','Enabled Samsung phone features','phone'),
('social_reports_enabled','true','Allow player reports through the phone/social system','phone'),
('maintenance_mode','false','Temporarily block normal gameplay','system'),
('maintenance_message','"Oasis City Life is undergoing maintenance. Please check back shortly."','Message shown during maintenance','system')
ON CONFLICT(key) DO NOTHING;

INSERT INTO public.admin_jobs(name,description,category,salary,hourly,requirements)
VALUES
('Family Friend Organisation Trainee','Napo Baby starter opportunity from a family friend.','starter',50000,true,'{"origin":"napo-baby"}'),
('Independent Hustle Starter','Flexible starter work for new self-made players.','starter',25000,true,'{}'),
('Bakery Assistant','Prepare bread, pastries and local snacks.','food',35000,false,'{"energy":30}'),
('Dispatch Rider','Move orders around the city quickly.','transport',50000,false,'{"vehicle":"bike"}'),
('Market Trader','Buy and resell everyday goods.','commerce',45000,false,'{}'),
('Club Promoter','Bring energy and customers to nightlife.','entertainment',60000,false,'{"location":"clubhouse"}')
ON CONFLICT(name) DO NOTHING;

INSERT INTO public.admin_businesses(name,category,description)
VALUES
('Mama Nkechi Provision Store','shop','Everyday provisions and neighborhood essentials.'),
('Oasis Bakery','restaurant','Bread, meat pie, doughnuts and Nigerian pastries.'),
('Mainland Barbershop','salon','Cuts, fades, styling and grooming.'),
('Island Car Hire','transport','Premium vehicle rentals around Lagos Island.')
ON CONFLICT(name) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_admin_action_log_created ON public.admin_action_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_reports_status ON public.admin_reports(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_presence_seen ON public.player_presence(last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_economy_transactions_created ON public.economy_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_players_admin_state ON public.players(is_banned,is_frozen,wanted_level,jail_until);

CREATE OR REPLACE FUNCTION public.admin_actor_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT asr.staff_role FROM public.admin_staff_roles asr WHERE asr.user_id = (select auth.uid())),
    CASE
      WHEN public.has_role((select auth.uid()), 'admin'::public.app_role) THEN 'admin'
      WHEN public.has_role((select auth.uid()), 'moderator'::public.app_role) THEN 'moderator'
      ELSE 'player'
    END
  )
$$;
REVOKE ALL ON FUNCTION public.admin_actor_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_actor_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_can(_action text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE r text := public.admin_actor_role();
BEGIN
  IF r IN ('owner','super_admin','admin') THEN RETURN true; END IF;
  IF r='moderator' THEN
    RETURN _action IN ('player_read','player_moderation','reports','jail','announcements','events','npc');
  END IF;
  IF r='support' THEN
    RETURN _action IN ('reports','player_read');
  END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_can(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_can(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_log(_action text,_target_type text DEFAULT NULL,_target_id uuid DEFAULT NULL,_details jsonb DEFAULT '{}'::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.admin_action_log(actor_user_id,actor_role,action,target_type,target_id,details)
  VALUES((select auth.uid()),public.admin_actor_role(),_action,_target_type,_target_id,COALESCE(_details,'{}'::jsonb));
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_presence(_session_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE p uuid;
BEGIN
  SELECT id INTO p FROM public.players WHERE user_id=(select auth.uid());
  IF p IS NULL THEN RETURN false; END IF;
  INSERT INTO public.player_presence(player_id,session_id,location_id,last_seen_at,updated_at)
  SELECT p,_session_id,location_id,now(),now() FROM public.players WHERE id=p
  ON CONFLICT(player_id) DO UPDATE SET session_id=excluded.session_id,location_id=excluded.location_id,last_seen_at=now(),updated_at=now();
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.touch_presence(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.touch_presence(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_player_report(_reported_player_id uuid,_category text,_description text,_evidence jsonb DEFAULT '{}'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE id uuid;
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _description IS NULL OR char_length(trim(_description)) < 5 THEN RAISE EXCEPTION 'Please provide more detail'; END IF;
  INSERT INTO public.admin_reports(reporter_user_id,reported_player_id,category,description,evidence)
  VALUES((select auth.uid()),_reported_player_id,left(trim(_category),80),left(trim(_description),4000),COALESCE(_evidence,'{}'::jsonb))
  RETURNING public.admin_reports.id INTO id;
  RETURN id;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_player_report(uuid,text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_player_report(uuid,text,text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_console_snapshot()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE r text := public.admin_actor_role(); total_players bigint; online bigint; jailed bigint; wanted bigint; circulation numeric; open_reports bigint; club bigint;
BEGIN
  IF NOT public.admin_can('player_read') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  SELECT count(*) INTO total_players FROM public.players;
  SELECT count(*) INTO online FROM public.player_presence WHERE last_seen_at > now()-interval '90 seconds';
  SELECT count(*) INTO jailed FROM public.players WHERE jail_until IS NOT NULL AND jail_until>now();
  SELECT count(*) INTO wanted FROM public.players WHERE wanted_level>0;
  SELECT COALESCE(sum(balance),0) INTO circulation FROM public.players;
  SELECT count(*) INTO open_reports FROM public.admin_reports WHERE status IN ('open','investigating');
  SELECT count(*) INTO club FROM public.players p JOIN public.locations l ON l.id=p.location_id WHERE l.slug='clubhouse';

  IF r='support' THEN
    RETURN jsonb_build_object(
      'role',r,
      'stats',jsonb_build_object('players',total_players,'online',online,'jailed',jailed,'wanted',wanted,'open_reports',open_reports),
      'health',jsonb_build_object('database','connected','realtime','enabled','auth','enabled','checked_at',now()),
      'reports',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT ar.*,p.display_name reported_name FROM public.admin_reports ar LEFT JOIN public.players p ON p.id=ar.reported_player_id WHERE ar.reporter_user_id=(select auth.uid()) OR ar.status IN ('open','investigating') ORDER BY ar.created_at DESC LIMIT 100) x)
    );
  END IF;

  RETURN jsonb_build_object(
    'role',r,
    'stats',jsonb_build_object('players',total_players,'online',online,'jailed',jailed,'wanted',wanted,'money_circulating',circulation,'open_reports',open_reports,'clubhouse_players',club),
    'health',jsonb_build_object('database','connected','realtime','enabled','auth','enabled','checked_at',now()),
    'settings',(SELECT COALESCE(jsonb_agg(jsonb_build_object('key',gs.key,'value',gs.value,'description',gs.description,'category',gs.category) ORDER BY gs.category,gs.key),'[]'::jsonb) FROM public.game_settings gs),
    'players',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.updated_at DESC),'[]'::jsonb) FROM (SELECT p.id,p.username,p.display_name,p.gender,p.balance,p.health,p.energy,p.hunger,p.location_id,p.jail_until,p.wanted_level,p.is_frozen,p.is_banned,p.muted_until,p.created_at,p.updated_at,l.name location FROM public.players p LEFT JOIN public.locations l ON l.id=p.location_id ORDER BY p.updated_at DESC LIMIT 100) x),
    'locations',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.sort_order),'[]'::jsonb) FROM (SELECT l.*,count(p.id) player_count FROM public.locations l LEFT JOIN public.players p ON p.location_id=l.id GROUP BY l.id ORDER BY l.sort_order LIMIT 100) x),
    'items',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.category,x.price),'[]'::jsonb) FROM (SELECT id,name,description,category,price,stackable,is_active,created_at FROM public.items ORDER BY category,price LIMIT 100) x),
    'houses',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.entry_rent),'[]'::jsonb) FROM (SELECT id,slug,name,property_type,neighborhood,zone,entry_rent,weekly_rent,napo_free,debtor_starter,enabled,capacity FROM public.houses ORDER BY entry_rent LIMIT 100) x),
    'home_catalog',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.category,x.price),'[]'::jsonb) FROM (SELECT id,category,name,description,price,tier,value_reason,room,enabled FROM public.home_catalog ORDER BY category,price LIMIT 100) x),
    'npcs',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.name),'[]'::jsonb) FROM (SELECT n.id,n.name,n.role,n.location_id,n.personality,n.avatar,n.enabled,n.schedule,n.dialogue,l.name location FROM public.city_npcs n LEFT JOIN public.locations l ON l.id=n.location_id ORDER BY n.name LIMIT 100) x),
    'jobs',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.name),'[]'::jsonb) FROM (SELECT * FROM public.admin_jobs ORDER BY name LIMIT 100) x),
    'businesses',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.name),'[]'::jsonb) FROM (SELECT b.*,l.name location FROM public.admin_businesses b LEFT JOIN public.locations l ON l.id=b.location_id ORDER BY b.name LIMIT 100) x),
    'reports',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT ar.*,p.display_name reported_name FROM public.admin_reports ar LEFT JOIN public.players p ON p.id=ar.reported_player_id ORDER BY ar.created_at DESC LIMIT 100) x),
    'incidents',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT ci.*,p.display_name suspect_name,l.name location FROM public.crime_incidents ci JOIN public.players p ON p.id=ci.suspect_player_id LEFT JOIN public.locations l ON l.id=ci.location_id ORDER BY ci.created_at DESC LIMIT 100) x),
    'police_reports',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT pr.*,p.display_name reporter_name,l.name location FROM public.police_reports pr JOIN public.players p ON p.id=pr.reporter_player_id LEFT JOIN public.locations l ON l.id=pr.location_id ORDER BY pr.created_at DESC LIMIT 100) x),
    'legal_cases',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT lc.*,p.display_name player_name FROM public.legal_cases lc JOIN public.players p ON p.id=lc.player_id ORDER BY lc.created_at DESC LIMIT 100) x),
    'efcc_cases',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT e.*,p.display_name player_name FROM public.efcc_cases e JOIN public.players p ON p.id=e.player_id ORDER BY e.created_at DESC LIMIT 100) x),
    'clubhouse',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT na.*,p.display_name player_name FROM public.nightlife_actions na JOIN public.players p ON p.id=na.player_id WHERE na.created_at>now()-interval '24 hours' ORDER BY na.created_at DESC LIMIT 100) x),
    'events',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.starts_at),'[]'::jsonb) FROM (SELECT e.*,l.name location FROM public.admin_events e LEFT JOIN public.locations l ON l.id=e.location_id ORDER BY e.starts_at DESC LIMIT 100) x),
    'announcements',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT a.*,l.name location FROM public.admin_announcements a LEFT JOIN public.locations l ON l.id=a.location_id ORDER BY a.created_at DESC LIMIT 100) x),
    'audit',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT * FROM public.admin_action_log ORDER BY created_at DESC LIMIT 100) x),
    'transactions',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT et.*,p.display_name player_name FROM public.economy_transactions et LEFT JOIN public.players p ON p.id=et.player_id ORDER BY et.created_at DESC LIMIT 100) x),
    'system_events',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT * FROM public.admin_system_events ORDER BY created_at DESC LIMIT 100) x),
    'staff',(SELECT COALESCE(jsonb_agg(to_jsonb(x)),'[]'::jsonb) FROM public.admin_staff_roles x)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.admin_console_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_console_snapshot() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_public_game_settings()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(jsonb_object_agg(key,value),'{}'::jsonb)
  FROM public.game_settings
  WHERE key IN ('maintenance_mode','maintenance_message','clubhouse_enabled','clubhouse_hype_enabled','phone_features','social_reports_enabled');
$$;
REVOKE ALL ON FUNCTION public.get_public_game_settings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_game_settings() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_search_players(_query text DEFAULT '')
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.display_name),'[]'::jsonb)
  FROM (
    SELECT p.id,p.username,p.display_name,p.gender,p.balance,p.health,p.energy,p.hunger,p.location_id,p.jail_until,p.wanted_level,p.is_frozen,p.is_banned,p.muted_until,l.name location
    FROM public.players p LEFT JOIN public.locations l ON l.id=p.location_id
    WHERE public.admin_can('player_read')
      AND (trim(COALESCE(_query,''))='' OR p.username ILIKE '%'||trim(_query)||'%' OR p.display_name ILIKE '%'||trim(_query)||'%' OR p.id::text=trim(_query))
    ORDER BY p.updated_at DESC LIMIT 100
  ) x;
$$;
REVOKE ALL ON FUNCTION public.admin_search_players(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_search_players(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_player_detail(_player_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE WHEN public.admin_can('player_read') THEN jsonb_build_object(
    'player',to_jsonb(p),
    'location',(SELECT to_jsonb(l) FROM public.locations l WHERE l.id=p.location_id),
    'origin',(SELECT jsonb_build_object('name',lo.name,'slug',lo.slug,'description',lo.description,'debt_balance',plo.debt_balance) FROM public.player_life_origins plo JOIN public.life_origins lo ON lo.id=plo.origin_id WHERE plo.player_id=p.id),
    'phone',(SELECT to_jsonb(ph) FROM public.player_phones ph WHERE ph.player_id=p.id),
    'vehicles',(SELECT COALESCE(jsonb_agg(to_jsonb(v)),'[]'::jsonb) FROM public.owned_vehicles v WHERE v.player_id=p.id),
    'inventory',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',i.id,'item_id',i.item_id,'name',it.name,'quantity',i.quantity,'category',it.category)),'[]'::jsonb) FROM public.inventory i JOIN public.items it ON it.id=i.item_id WHERE i.player_id=p.id),
    'homes',(SELECT COALESCE(jsonb_agg(jsonb_build_object('id',ph.id,'house',h.name,'neighborhood',h.neighborhood,'primary',ph.is_primary,'rent_paid_until',ph.rent_paid_until)),'[]'::jsonb) FROM public.player_homes ph JOIN public.houses h ON h.id=ph.house_id WHERE ph.player_id=p.id),
    'legal_cases',(SELECT COALESCE(jsonb_agg(to_jsonb(lc)),'[]'::jsonb) FROM public.legal_cases lc WHERE lc.player_id=p.id),
    'efcc_cases',(SELECT COALESCE(jsonb_agg(to_jsonb(ec)),'[]'::jsonb) FROM public.efcc_cases ec WHERE ec.player_id=p.id),
    'incidents',(SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC),'[]'::jsonb) FROM (SELECT ci.* FROM public.crime_incidents ci WHERE ci.suspect_player_id=p.id ORDER BY ci.created_at DESC LIMIT 50) x),
    'transactions',(SELECT COALESCE(jsonb_agg(to_jsonb(et) ORDER BY et.created_at DESC),'[]'::jsonb) FROM (SELECT * FROM public.economy_transactions WHERE player_id=p.id ORDER BY created_at DESC LIMIT 50) et)
  ) ELSE NULL END
  FROM public.players p WHERE p.id=_player_id;
$$;
REVOKE ALL ON FUNCTION public.admin_player_detail(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_player_detail(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_mutation(_action text,_payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  actor uuid := (select auth.uid());
  role text := public.admin_actor_role();
  pid uuid := NULLIF(_payload->>'player_id','')::uuid;
  amount bigint;
  old_balance bigint;
  new_balance bigint;
  item_id uuid;
  qty integer;
  v_id uuid;
  v_location uuid;
BEGIN
  IF actor IS NULL OR role='player' THEN RAISE EXCEPTION 'Administrator access required'; END IF;

  IF role NOT IN ('owner','super_admin','admin') THEN
    IF role='moderator' AND _action IN ('player_read','player_freeze','player_unfreeze','player_ban','player_unban','player_mute','player_unmute','player_wanted','player_jail','player_release','player_stats','player_rename','player_teleport','report_update','announcement_upsert','event_upsert','npc_upsert') THEN
      NULL;
    ELSIF role='support' AND _action IN ('report_update') THEN
      NULL;
    ELSE
      RAISE EXCEPTION 'Your admin role cannot perform this action';
    END IF;
  END IF;

  CASE _action
    WHEN 'player_add_money' THEN
      amount := GREATEST(0,COALESCE((_payload->>'amount')::bigint,0));
      SELECT balance INTO old_balance FROM public.players WHERE id=pid FOR UPDATE;
      IF old_balance IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
      UPDATE public.players SET balance=balance+amount,updated_at=now() WHERE id=pid RETURNING balance INTO new_balance;
      PERFORM public.admin_log('player_add_money','player',pid,jsonb_build_object('amount',amount,'old_balance',old_balance,'new_balance',new_balance));
      RETURN jsonb_build_object('ok',true,'balance',new_balance);
    WHEN 'player_remove_money' THEN
      amount := GREATEST(0,COALESCE((_payload->>'amount')::bigint,0));
      SELECT balance INTO old_balance FROM public.players WHERE id=pid FOR UPDATE;
      IF old_balance IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
      UPDATE public.players SET balance=GREATEST(0,balance-amount),updated_at=now() WHERE id=pid RETURNING balance INTO new_balance;
      PERFORM public.admin_log('player_remove_money','player',pid,jsonb_build_object('amount',amount,'old_balance',old_balance,'new_balance',new_balance));
      RETURN jsonb_build_object('ok',true,'balance',new_balance);
    WHEN 'player_set_money' THEN
      amount := GREATEST(0,COALESCE((_payload->>'amount')::bigint,0));
      SELECT balance INTO old_balance FROM public.players WHERE id=pid FOR UPDATE;
      IF old_balance IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
      UPDATE public.players SET balance=amount,updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_set_money','player',pid,jsonb_build_object('old_balance',old_balance,'new_balance',amount));
      RETURN jsonb_build_object('ok',true,'balance',amount);
    WHEN 'player_freeze' THEN
      UPDATE public.players SET is_frozen=true,status_note=COALESCE(_payload->>'note',status_note),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_freeze','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_unfreeze' THEN
      UPDATE public.players SET is_frozen=false,status_note=COALESCE(_payload->>'note',''),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_unfreeze','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_ban' THEN
      UPDATE public.players SET is_banned=true,status_note=COALESCE(_payload->>'note',status_note),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_ban','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_unban' THEN
      UPDATE public.players SET is_banned=false,updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_unban','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_mute' THEN
      UPDATE public.players SET muted_until=now()+make_interval(mins=>GREATEST(1,COALESCE((_payload->>'minutes')::int,60))),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_mute','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_unmute' THEN
      UPDATE public.players SET muted_until=NULL,updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_unmute','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_wanted' THEN
      UPDATE public.players SET wanted_level=LEAST(5,GREATEST(0,COALESCE((_payload->>'level')::int,0))),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_wanted','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_jail' THEN
      UPDATE public.players SET jail_until=now()+make_interval(mins=>GREATEST(1,COALESCE((_payload->>'minutes')::int,30))),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_jail','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_release' THEN
      UPDATE public.players SET jail_until=NULL,updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_release','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_stats' THEN
      UPDATE public.players SET health=LEAST(100,GREATEST(0,COALESCE((_payload->>'health')::int,health))),energy=LEAST(100,GREATEST(0,COALESCE((_payload->>'energy')::int,energy))),hunger=LEAST(100,GREATEST(0,COALESCE((_payload->>'hunger')::int,hunger))),updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_stats','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_teleport' THEN
      v_location:=NULLIF(_payload->>'location_id','')::uuid;
      IF NOT EXISTS(SELECT 1 FROM public.locations WHERE id=v_location) THEN RAISE EXCEPTION 'Location not found'; END IF;
      UPDATE public.players SET location_id=v_location,updated_at=now() WHERE id=pid;
      PERFORM public.admin_log('player_teleport','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_rename' THEN
      IF char_length(trim(_payload->>'display_name')) NOT BETWEEN 2 AND 30 THEN RAISE EXCEPTION 'Display name must be 2 to 30 characters'; END IF;
      IF EXISTS(SELECT 1 FROM public.players WHERE lower(display_name)=lower(trim(_payload->>'display_name')) AND id<>pid) THEN RAISE EXCEPTION 'That in-game name is already in use'; END IF;
      UPDATE public.players SET display_name=trim(_payload->>'display_name'),updated_at=now() WHERE id=pid;
      UPDATE public.profiles SET display_name=trim(_payload->>'display_name'),updated_at=now() WHERE user_id=(SELECT user_id FROM public.players WHERE id=pid);
      PERFORM public.admin_log('player_rename','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_inventory' THEN
      item_id:=NULLIF(_payload->>'item_id','')::uuid;
      qty:=GREATEST(1,COALESCE((_payload->>'quantity')::int,1));
      IF NOT EXISTS(SELECT 1 FROM public.items WHERE id=item_id) THEN RAISE EXCEPTION 'Item not found'; END IF;
      IF (_payload->>'mode')='remove' THEN
        UPDATE public.inventory SET quantity=quantity-qty,updated_at=now() WHERE player_id=pid AND public.inventory.item_id=item_id;
        DELETE FROM public.inventory WHERE player_id=pid AND public.inventory.item_id=item_id AND quantity<=0;
      ELSE
        INSERT INTO public.inventory(player_id,item_id,quantity) VALUES(pid,item_id,qty)
        ON CONFLICT(player_id,item_id) DO UPDATE SET quantity=public.inventory.quantity+excluded.quantity,updated_at=now();
      END IF;
      PERFORM public.admin_log('player_inventory','player',pid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'player_vehicle' THEN
      IF (_payload->>'mode')='remove' THEN
        DELETE FROM public.owned_vehicles WHERE id=NULLIF(_payload->>'vehicle_id','')::uuid AND player_id=pid;
      ELSE
        INSERT INTO public.owned_vehicles(player_id,name,estimated_value,condition)
        VALUES(pid,COALESCE(_payload->>'name','Admin Vehicle'),GREATEST(0,COALESCE((_payload->>'value')::bigint,0)),LEAST(100,GREATEST(0,COALESCE((_payload->>'condition')::int,100))))
        RETURNING id INTO v_id;
      END IF;
      PERFORM public.admin_log('player_vehicle','player',pid,_payload);
      RETURN jsonb_build_object('ok',true,'vehicle_id',v_id);
    WHEN 'item_upsert' THEN
      IF NULLIF(_payload->>'id','') IS NULL THEN
        INSERT INTO public.items(name,description,category,price,image,stackable,is_active)
        VALUES(trim(_payload->>'name'),COALESCE(_payload->>'description',''),COALESCE(_payload->>'category','general'),GREATEST(0,COALESCE((_payload->>'price')::bigint,0)),NULLIF(_payload->>'image',''),COALESCE((_payload->>'stackable')::boolean,true),COALESCE((_payload->>'is_active')::boolean,true))
        RETURNING id INTO v_id;
      ELSE
        v_id:=NULLIF(_payload->>'id','')::uuid;
        UPDATE public.items SET name=COALESCE(NULLIF(_payload->>'name',''),name),description=COALESCE(_payload->>'description',description),category=COALESCE(_payload->>'category',category),price=GREATEST(0,COALESCE((_payload->>'price')::bigint,price)),image=COALESCE(_payload->>'image',image),stackable=COALESCE((_payload->>'stackable')::boolean,stackable),is_active=COALESCE((_payload->>'is_active')::boolean,is_active) WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('item_upsert','item',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'item_toggle' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      UPDATE public.items SET is_active=COALESCE((_payload->>'enabled')::boolean,true) WHERE id=v_id;
      PERFORM public.admin_log('item_toggle','item',v_id,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'location_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config)
        VALUES(lower(regexp_replace(trim(_payload->>'name'),'[^a-zA-Z0-9]+','-','g')),trim(_payload->>'name'),COALESCE(_payload->>'description',''),COALESCE(_payload->>'icon','map-pin'),LEAST(100,GREATEST(0,COALESCE((_payload->>'map_x')::int,50))),LEAST(100,GREATEST(0,COALESCE((_payload->>'map_y')::int,50))),COALESCE((_payload->>'sort_order')::int,0),COALESCE((_payload->>'enabled')::boolean,true),LEAST(23,GREATEST(0,COALESCE((_payload->>'opening_hour')::int,0))),LEAST(23,GREATEST(0,COALESCE((_payload->>'closing_hour')::int,23))),COALESCE(_payload->'activity_config','{}'::jsonb))
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.locations SET name=COALESCE(NULLIF(_payload->>'name',''),name),description=COALESCE(_payload->>'description',description),icon=COALESCE(_payload->>'icon',icon),map_x=LEAST(100,GREATEST(0,COALESCE((_payload->>'map_x')::int,map_x))),map_y=LEAST(100,GREATEST(0,COALESCE((_payload->>'map_y')::int,map_y))),sort_order=COALESCE((_payload->>'sort_order')::int,sort_order),enabled=COALESCE((_payload->>'enabled')::boolean,enabled),opening_hour=LEAST(23,GREATEST(0,COALESCE((_payload->>'opening_hour')::int,opening_hour))),closing_hour=LEAST(23,GREATEST(0,COALESCE((_payload->>'closing_hour')::int,closing_hour))),activity_config=COALESCE(_payload->'activity_config',activity_config),updated_at=now() WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('location_upsert','location',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'house_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.houses(slug,name,property_type,neighborhood,zone,description,location_id,entry_rent,weekly_rent,napo_free,debtor_starter,map_x,map_y,enabled,capacity)
        VALUES(lower(regexp_replace(trim(_payload->>'name'),'[^a-zA-Z0-9]+','-','g')),trim(_payload->>'name'),COALESCE(_payload->>'property_type','Apartment'),COALESCE(_payload->>'neighborhood','Lagos'),COALESCE(_payload->>'zone','City'),COALESCE(_payload->>'description',''),NULLIF(_payload->>'location_id','')::uuid,GREATEST(0,COALESCE((_payload->>'entry_rent')::bigint,0)),GREATEST(0,COALESCE((_payload->>'weekly_rent')::bigint,0)),COALESCE((_payload->>'napo_free')::boolean,false),COALESCE((_payload->>'debtor_starter')::boolean,false),50,50,true,GREATEST(1,COALESCE((_payload->>'capacity')::int,2)))
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.houses SET name=COALESCE(NULLIF(_payload->>'name',''),name),property_type=COALESCE(_payload->>'property_type',property_type),neighborhood=COALESCE(_payload->>'neighborhood',neighborhood),zone=COALESCE(_payload->>'zone',zone),description=COALESCE(_payload->>'description',description),location_id=COALESCE(NULLIF(_payload->>'location_id','')::uuid,location_id),entry_rent=GREATEST(0,COALESCE((_payload->>'entry_rent')::bigint,entry_rent)),weekly_rent=GREATEST(0,COALESCE((_payload->>'weekly_rent')::bigint,weekly_rent)),napo_free=COALESCE((_payload->>'napo_free')::boolean,napo_free),debtor_starter=COALESCE((_payload->>'debtor_starter')::boolean,debtor_starter),enabled=COALESCE((_payload->>'enabled')::boolean,enabled),capacity=GREATEST(1,COALESCE((_payload->>'capacity')::int,capacity)) WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('house_upsert','house',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'home_item_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.home_catalog(category,name,description,price,tier,value_reason,room,icon,enabled)
        VALUES(COALESCE(_payload->>'category','decor'),trim(_payload->>'name'),COALESCE(_payload->>'description',''),GREATEST(0,COALESCE((_payload->>'price')::bigint,0)),COALESCE(_payload->>'tier','budget'),COALESCE(_payload->>'value_reason',''),COALESCE(_payload->>'room','sitting room'),COALESCE(_payload->>'icon','home'),true)
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.home_catalog SET category=COALESCE(_payload->>'category',category),name=COALESCE(NULLIF(_payload->>'name',''),name),description=COALESCE(_payload->>'description',description),price=GREATEST(0,COALESCE((_payload->>'price')::bigint,price)),tier=COALESCE(_payload->>'tier',tier),value_reason=COALESCE(_payload->>'value_reason',value_reason),room=COALESCE(_payload->>'room',room),icon=COALESCE(_payload->>'icon',icon),enabled=COALESCE((_payload->>'enabled')::boolean,enabled) WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('home_item_upsert','home_catalog',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'setting_set' THEN
      INSERT INTO public.game_settings(key,value,description,category,updated_by,updated_at)
      VALUES(_payload->>'key',COALESCE(_payload->'value','null'::jsonb),COALESCE(_payload->>'description',''),COALESCE(_payload->>'category','general'),actor,now())
      ON CONFLICT(key) DO UPDATE SET value=excluded.value,description=excluded.description,category=excluded.category,updated_by=actor,updated_at=now();
      PERFORM public.admin_log('setting_set','setting',NULL,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'announcement_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.admin_announcements(title,body,audience,location_id,priority,starts_at,ends_at,active,created_by)
        VALUES(trim(_payload->>'title'),trim(_payload->>'body'),COALESCE(_payload->>'audience','global'),NULLIF(_payload->>'location_id','')::uuid,COALESCE(_payload->>'priority','normal'),COALESCE(NULLIF(_payload->>'starts_at','')::timestamptz,now()),NULLIF(_payload->>'ends_at','')::timestamptz,COALESCE((_payload->>'active')::boolean,true),actor)
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.admin_announcements SET title=COALESCE(NULLIF(_payload->>'title',''),title),body=COALESCE(_payload->>'body',body),audience=COALESCE(_payload->>'audience',audience),location_id=COALESCE(NULLIF(_payload->>'location_id','')::uuid,location_id),priority=COALESCE(_payload->>'priority',priority),starts_at=COALESCE(NULLIF(_payload->>'starts_at','')::timestamptz,starts_at),ends_at=NULLIF(_payload->>'ends_at','')::timestamptz,active=COALESCE((_payload->>'active')::boolean,active) WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('announcement_upsert','announcement',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'event_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.admin_events(name,description,location_id,entry_fee,reward,starts_at,ends_at,status,config,created_by)
        VALUES(trim(_payload->>'name'),COALESCE(_payload->>'description',''),NULLIF(_payload->>'location_id','')::uuid,GREATEST(0,COALESCE((_payload->>'entry_fee')::bigint,0)),GREATEST(0,COALESCE((_payload->>'reward')::bigint,0)),COALESCE(NULLIF(_payload->>'starts_at','')::timestamptz,now()),COALESCE(NULLIF(_payload->>'ends_at','')::timestamptz,now()+interval '1 hour'),COALESCE(_payload->>'status','scheduled'),COALESCE(_payload->'config','{}'::jsonb),actor)
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.admin_events SET name=COALESCE(NULLIF(_payload->>'name',''),name),description=COALESCE(_payload->>'description',description),location_id=COALESCE(NULLIF(_payload->>'location_id','')::uuid,location_id),entry_fee=GREATEST(0,COALESCE((_payload->>'entry_fee')::bigint,entry_fee)),reward=GREATEST(0,COALESCE((_payload->>'reward')::bigint,reward)),starts_at=COALESCE(NULLIF(_payload->>'starts_at','')::timestamptz,starts_at),ends_at=COALESCE(NULLIF(_payload->>'ends_at','')::timestamptz,ends_at),status=COALESCE(_payload->>'status',status),config=COALESCE(_payload->'config',config) WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('event_upsert','event',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'report_update' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      UPDATE public.admin_reports SET status=COALESCE(_payload->>'status',status),assigned_to=NULLIF(_payload->>'assigned_to','')::uuid,resolution=COALESCE(_payload->>'resolution',resolution),updated_at=now() WHERE id=v_id;
      PERFORM public.admin_log('report_update','report',v_id,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'staff_set_role' THEN
      IF role NOT IN ('owner','super_admin') THEN RAISE EXCEPTION 'Only owner or super admin can manage staff roles'; END IF;
      INSERT INTO public.admin_staff_roles(user_id,staff_role,updated_at) VALUES(NULLIF(_payload->>'user_id','')::uuid,COALESCE(_payload->>'staff_role','admin'),now())
      ON CONFLICT(user_id) DO UPDATE SET staff_role=excluded.staff_role,updated_at=now();
      PERFORM public.admin_log('staff_set_role','staff',NULLIF(_payload->>'user_id','')::uuid,_payload);
      RETURN jsonb_build_object('ok',true);
    WHEN 'job_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.admin_jobs(name,description,category,salary,hourly,requirements,active)
        VALUES(trim(_payload->>'name'),COALESCE(_payload->>'description',''),COALESCE(_payload->>'category','general'),GREATEST(0,COALESCE((_payload->>'salary')::bigint,0)),COALESCE((_payload->>'hourly')::boolean,false),COALESCE(_payload->'requirements','{}'::jsonb),COALESCE((_payload->>'active')::boolean,true))
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.admin_jobs SET name=COALESCE(NULLIF(_payload->>'name',''),name),description=COALESCE(_payload->>'description',description),category=COALESCE(_payload->>'category',category),salary=GREATEST(0,COALESCE((_payload->>'salary')::bigint,salary)),hourly=COALESCE((_payload->>'hourly')::boolean,hourly),requirements=COALESCE(_payload->'requirements',requirements),active=COALESCE((_payload->>'active')::boolean,active),updated_at=now() WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('job_upsert','job',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'business_upsert' THEN
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.admin_businesses(name,category,owner_player_id,location_id,description,prices,employees,revenue,expenses,open)
        VALUES(trim(_payload->>'name'),COALESCE(_payload->>'category','shop'),NULLIF(_payload->>'owner_player_id','')::uuid,NULLIF(_payload->>'location_id','')::uuid,COALESCE(_payload->>'description',''),COALESCE(_payload->'prices','{}'::jsonb),COALESCE(_payload->'employees','[]'::jsonb),GREATEST(0,COALESCE((_payload->>'revenue')::bigint,0)),GREATEST(0,COALESCE((_payload->>'expenses')::bigint,0)),COALESCE((_payload->>'open')::boolean,true))
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.admin_businesses SET name=COALESCE(NULLIF(_payload->>'name',''),name),category=COALESCE(_payload->>'category',category),owner_player_id=NULLIF(_payload->>'owner_player_id','')::uuid,location_id=NULLIF(_payload->>'location_id','')::uuid,description=COALESCE(_payload->>'description',description),prices=COALESCE(_payload->'prices',prices),employees=COALESCE(_payload->'employees',employees),revenue=GREATEST(0,COALESCE((_payload->>'revenue')::bigint,revenue)),expenses=GREATEST(0,COALESCE((_payload->>'expenses')::bigint,expenses)),open=COALESCE((_payload->>'open')::boolean,open),updated_at=now() WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('business_upsert','business',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'npc_upsert' THEN
      IF NOT public.admin_can('npc') THEN RAISE EXCEPTION 'Your admin role cannot manage NPCs'; END IF;
      v_id:=NULLIF(_payload->>'id','')::uuid;
      IF v_id IS NULL THEN
        INSERT INTO public.city_npcs(name,role,location_id,personality,avatar,enabled,schedule,dialogue)
        VALUES(trim(_payload->>'name'),COALESCE(_payload->>'role','Citizen'),NULLIF(_payload->>'location_id','')::uuid,COALESCE(_payload->>'personality','friendly'),NULLIF(_payload->>'avatar',''),COALESCE((_payload->>'enabled')::boolean,true),COALESCE(_payload->'schedule','{}'::jsonb),COALESCE(_payload->'dialogue','{}'::jsonb))
        RETURNING id INTO v_id;
      ELSE
        UPDATE public.city_npcs SET name=COALESCE(NULLIF(_payload->>'name',''),name),role=COALESCE(_payload->>'role',role),location_id=COALESCE(NULLIF(_payload->>'location_id','')::uuid,location_id),personality=COALESCE(_payload->>'personality',personality),avatar=COALESCE(_payload->>'avatar',avatar),enabled=COALESCE((_payload->>'enabled')::boolean,enabled),schedule=COALESCE(_payload->'schedule',schedule),dialogue=COALESCE(_payload->'dialogue',dialogue) WHERE id=v_id;
      END IF;
      PERFORM public.admin_log('npc_upsert','npc',v_id,_payload);
      RETURN jsonb_build_object('ok',true,'id',v_id);
    WHEN 'maintenance' THEN
      INSERT INTO public.game_settings(key,value,description,category,updated_by,updated_at)
      VALUES('maintenance_mode',COALESCE(_payload->'enabled','false'::jsonb),'Maintenance mode','system',actor,now())
      ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=actor,updated_at=now();
      INSERT INTO public.game_settings(key,value,description,category,updated_by,updated_at)
      VALUES('maintenance_message',to_jsonb(COALESCE(_payload->>'message','Oasis City Life is under maintenance.')),'Maintenance message','system',actor,now())
      ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=actor,updated_at=now();
      PERFORM public.admin_log('maintenance','system',NULL,_payload);
      RETURN jsonb_build_object('ok',true);
    ELSE
      RAISE EXCEPTION 'Unknown admin action: %',_action;
  END CASE;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_mutation(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mutation(text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.log_balance_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP='UPDATE' AND NEW.balance IS DISTINCT FROM OLD.balance THEN
    INSERT INTO public.economy_transactions(player_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
    VALUES(NEW.id,NEW.balance-OLD.balance,OLD.balance,NEW.balance,'balance_change',jsonb_build_object('source',TG_TABLE_NAME),(select auth.uid()));
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS players_balance_audit ON public.players;
CREATE TRIGGER players_balance_audit
AFTER UPDATE OF balance ON public.players
FOR EACH ROW
WHEN (OLD.balance IS DISTINCT FROM NEW.balance)
EXECUTE FUNCTION public.log_balance_change();

CREATE OR REPLACE FUNCTION public.assert_player_playable(_player_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE p public.players; maintenance boolean := false;
BEGIN
  SELECT * INTO p FROM public.players WHERE id=_player_id;
  IF p IS NULL THEN RAISE EXCEPTION 'Player not found'; END IF;
  SELECT COALESCE(((SELECT value #>> '{}' FROM public.game_settings WHERE key='maintenance_mode')::boolean),false) INTO maintenance;
  IF maintenance AND NOT public.has_role((select auth.uid()), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Oasis City Life is currently under maintenance';
  END IF;
  IF p.is_banned THEN RAISE EXCEPTION 'This account is banned'; END IF;
  IF p.is_frozen THEN RAISE EXCEPTION 'This account is frozen by an administrator'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.assert_player_playable(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assert_player_playable(uuid) TO authenticated;

DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_announcements; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_events; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_reports; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.player_presence; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_system_events; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
