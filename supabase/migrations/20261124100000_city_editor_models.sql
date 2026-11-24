alter table public.city_edits drop constraint if exists city_edits_kind_check;
alter table public.city_edits add constraint city_edits_kind_check check (kind in ('road','car','npc','construction','land','bridge','model'));
create or replace function public.city_edit_save(_id uuid, _kind text, _data jsonb, _city text default 'michael_city') returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._ce_admin(); rid uuid;
begin
  if _kind not in ('road','car','npc','construction','land','bridge','model') then raise exception 'Unknown edit kind.'; end if;
  if jsonb_typeof(_data)<>'object' or length(_data::text)>12000 then raise exception 'Invalid edit data.'; end if;
  if _id is not null and exists(select 1 from public.city_edits where id=_id) then
    update public.city_edits set data=_data,kind=_kind where id=_id returning id into rid;
  else
    insert into public.city_edits(city,kind,data,created_by) values(_city,_kind,_data,me) returning id into rid;
  end if;
  return rid;
end $$;
