-- Android release links must point at an .apk file (not an image or web page).
create or replace function public.app_release_publish(_platform text,_version text,_url text,_whats_new text,_required boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid());
begin
  if uid is null or not public._is_game_admin() then raise exception 'Admins only'; end if;
  if _platform not in ('android','web') then raise exception 'Platform must be android or web'; end if;
  if _version !~ '^[0-9]+\.[0-9]+\.[0-9]+$' then raise exception 'Version must look like 1.0.1'; end if;
  if _platform='android' and coalesce(_url,'') !~* '^https://.+\.apk(\?.*)?$' then raise exception 'The download link must be a link to the .apk file itself (https://…/OasisCity-1.0.3.apk)'; end if;
  insert into public.app_releases(platform,version,url,whats_new,required,created_by)
  values(_platform,_version,case when _platform='android' then _url end,coalesce(trim(_whats_new),''),coalesce(_required,false) and _platform='android',uid);
  return public.app_release_latest();
end $$;
