-- Remove redundant permissive policies; the remaining policies express the same access.
drop policy if exists lagos_chat_insert on public.lagos_hustle_chat;
drop policy if exists lagos_chat_read on public.lagos_hustle_chat;
