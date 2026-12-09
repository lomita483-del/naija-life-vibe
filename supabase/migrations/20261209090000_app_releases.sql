-- App releases: admins publish the newest Android app (download link + what's new) and the newest web notes.
-- Installed apps older than the newest Android release see a banner with the link; the web version gets its notes in the update banner.
create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('android','web')),
  version text not null check (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  url text check (url is null or url ~ '^https://'),
  whats_new text not null default '' check (length(whats_new) <= 1500),
  required boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid
);
alter table public.app_releases enable row level security;
revoke all on public.app_releases from anon, authenticated;
create index if not exists app_releases_plat_idx on public.app_releases(platform, created_at desc);

create or replace function public.app_release_latest() returns jsonb
language sql security definer stable set search_path='' as $$
  select jsonb_build_object(
    'android', (select to_jsonb(r) from (select version,url,whats_new,required,created_at from public.app_releases where platform='android' order by created_at desc limit 1) r),
    'web',     (select to_jsonb(r) from (select version,whats_new,created_at from public.app_releases where platform='web' order by created_at desc limit 1) r)) $$;
grant execute on function public.app_release_latest() to anon, authenticated;

create or replace function public.app_release_publish(_platform text,_version text,_url text,_whats_new text,_required boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid());
begin
  if uid is null or not public._is_game_admin() then raise exception 'Admins only'; end if;
  if _platform not in ('android','web') then raise exception 'Platform must be android or web'; end if;
  if _version !~ '^[0-9]+\.[0-9]+\.[0-9]+$' then raise exception 'Version must look like 1.0.1'; end if;
  if _platform='android' and coalesce(_url,'') !~ '^https://' then raise exception 'Android releases need a download link starting with https://'; end if;
  insert into public.app_releases(platform,version,url,whats_new,required,created_by)
  values(_platform,_version,case when _platform='android' then _url end,coalesce(trim(_whats_new),''),coalesce(_required,false) and _platform='android',uid);
  return public.app_release_latest();
end $$;
grant execute on function public.app_release_publish(text,text,text,text,boolean) to authenticated;

create or replace function public.app_release_history() returns jsonb
language plpgsql security definer stable set search_path='' as $$
begin
  if (select auth.uid()) is null or not public._is_game_admin() then raise exception 'Admins only'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r)) from (select id,platform,version,url,whats_new,required,created_at from public.app_releases order by created_at desc limit 20) r),'[]'::jsonb);
end $$;
grant execute on function public.app_release_history() to authenticated;

-- Public bucket for the APK files (private GitHub repos cannot serve downloads to players). Only admins can upload.
insert into storage.buckets(id,name,public,file_size_limit) values ('app-releases','app-releases',true,104857600) on conflict (id) do nothing;
drop policy if exists "app releases admin upload" on storage.objects;
create policy "app releases admin upload" on storage.objects for insert to authenticated
  with check (bucket_id='app-releases' and exists(select 1 from public.players p where p.user_id=(select auth.uid()) and p.is_admin));
