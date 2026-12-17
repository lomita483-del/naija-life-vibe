-- Preserve the existing permissive-policy OR semantics while reducing duplicate policy checks.
alter policy "Admins can read all announcements" on public.admin_announcements
using (has_role((select auth.uid()), 'admin'::app_role) or (active = true and starts_at <= now() and (ends_at is null or ends_at > now())));
drop policy "Authenticated can read active announcements" on public.admin_announcements;

alter policy "Admins can read all businesses" on public.admin_businesses
using (has_role((select auth.uid()), 'admin'::app_role) or open = true);
drop policy "Players can read open businesses" on public.admin_businesses;

alter policy "Admins can read all city events" on public.admin_events
using (has_role((select auth.uid()), 'admin'::app_role) or (status = any(array['scheduled'::text,'live'::text]) and starts_at <= now() and ends_at > now()));
drop policy "Authenticated can read active city events" on public.admin_events;

alter policy "Admins can read all jobs" on public.admin_jobs
using (has_role((select auth.uid()), 'admin'::app_role) or active = true);
drop policy "Players can read active jobs" on public.admin_jobs;

alter policy "Admins can read reports" on public.admin_reports
using (has_role((select auth.uid()), 'admin'::app_role) or reporter_user_id = (select auth.uid()));
drop policy "Reporters can read own reports" on public.admin_reports;

alter policy "Players can read own incidents" on public.crime_incidents
using (suspect_player_id in (select p.id from public.players p where p.user_id = (select auth.uid())) or has_role((select auth.uid()), 'admin'::app_role));
drop policy "Police admins can read incidents" on public.crime_incidents;

alter policy "Admins can read inventory" on public.inventory
using (has_role((select auth.uid()), 'admin'::app_role) or exists (select 1 from public.players p where p.id = inventory.player_id and p.user_id = (select auth.uid())));
drop policy "Players can read own inventory" on public.inventory;

alter policy "Admins can read legal cases" on public.legal_cases
using (has_role((select auth.uid()), 'admin'::app_role) or player_id in (select p.id from public.players p where p.user_id = (select auth.uid())));
drop policy "Players can read own legal cases" on public.legal_cases;

alter policy "Admins can read life origins" on public.player_life_origins
using (has_role((select auth.uid()), 'admin'::app_role) or exists (select 1 from public.players p where p.id = player_life_origins.player_id and p.user_id = (select auth.uid())));
drop policy "Players can read own life origin" on public.player_life_origins;

alter policy "Admins can read player presence" on public.player_presence
using (has_role((select auth.uid()), 'admin'::app_role) or (online = true and last_seen_at > (now() - interval '2 minutes')));
drop policy "lh_presence_read" on public.player_presence;

alter policy "Admins can read player records" on public.players
using (has_role((select auth.uid()), 'admin'::app_role) or user_id = (select auth.uid()));
drop policy "Players can read own record" on public.players;

alter policy "Admins can read police reports" on public.police_reports
using (has_role((select auth.uid()), 'admin'::app_role) or reporter_player_id in (select p.id from public.players p where p.user_id = (select auth.uid())));
drop policy "Players can read own police reports" on public.police_reports;

alter policy "Admins can read profiles" on public.profiles
using (has_role((select auth.uid()), 'admin'::app_role) or user_id = (select auth.uid()));
drop policy "Players can read own profile" on public.profiles;
