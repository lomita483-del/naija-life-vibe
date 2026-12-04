-- The admin-drawn "NEW CASINO" land (city_edits id c08813ab-989c-4bda-83f8-ebc7c62d8b56, 39-point outline spanning about x 216..298, z 28..121)
-- is now a real, solid, enlarged compound land in the static city map (islands.ts COMPOUNDS "casino": land x 222..340, z 34..150).
-- The editor sheet bypassed collision (editorCanStand ran before building solids), so it is removed to avoid walking through walls.
delete from public.city_edits where id = 'c08813ab-989c-4bda-83f8-ebc7c62d8b56' and kind = 'land';
