-- Add lightweight B-tree indexes for foreign-key columns flagged by the advisor.
-- These tables are currently small; the indexes avoid parent-delete scans as they grow.
create index if not exists idx_dm_contacts_contact on public.dm_contacts (contact);
create index if not exists idx_dm_msgs_reply_to on public.dm_msgs (reply_to);
create index if not exists idx_fac_posts_author on public.fac_posts (author);
create index if not exists idx_home_likes_liker_id on public.home_likes (liker_id);
create index if not exists idx_home_party_guests_guest_id on public.home_party_guests (guest_id);
create index if not exists idx_nc_bookings_type_slug on public.nc_bookings (type_slug);
create index if not exists idx_nc_table_reservations_player_id on public.nc_table_reservations (player_id);
create index if not exists idx_nc_tickets_type_slug on public.nc_tickets (type_slug);
create index if not exists idx_nc_visits_player_id on public.nc_visits (player_id);
create index if not exists idx_player_children_catalog_id on public.player_children (catalog_id);
create index if not exists idx_player_encounters_location_id on public.player_encounters (location_id);
create index if not exists idx_player_encounters_other_player_id on public.player_encounters (other_player_id);
create index if not exists idx_player_location_visits_location_id on public.player_location_visits (location_id);
create index if not exists idx_player_staff_staff_id on public.player_staff (staff_id);
create index if not exists idx_players_jail_return_location_id on public.players (jail_return_location_id);
