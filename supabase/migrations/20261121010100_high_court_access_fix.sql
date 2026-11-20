-- Fix: text[] || literal is ambiguous; use array_append. (Applied after 20261121010000_high_court.sql.)
create or replace function public.court_access() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); r text; rk int:=0; adm boolean; chief boolean; judge boolean; staff boolean; lawyer boolean; legal boolean; sec boolean; lbl text; z text[]:=array['public'];
begin
  select role,rank_level into r,rk from public.rp_roles where player_id=me;
  rk:=coalesce(rk,0);
  adm:=public._is_admin_pid(me); chief:=public._office(me,'chief_judge');
  judge:=adm or chief or coalesce(r,'')='judge'; staff:=coalesce(r,'')='court_staff';
  lawyer:=coalesce(r,'') in ('legal','prosecutor','public_defender'); legal:=coalesce(r,'') in ('prosecutor','public_defender') or (coalesce(r,'')='legal' and rk>=1);
  sec:=(staff and rk>=1) or coalesce(r,'')='police';
  if lawyer or judge or staff then z:=array_append(z,'lawyer'); end if;
  if legal or judge then z:=array_append(z,'legal'); end if;
  if staff or judge then z:=array_append(z,'admin'); end if;
  if sec or judge then z:=array_append(z,'security'); end if;
  if judge then z:=array_append(z,'chambers'); end if;
  lbl:=case when chief then 'Chief Judge' when adm then 'Administrator' else coalesce((select title from public.rp_role_defs d where d.role=r and d.rank_level=rk),'Citizen') end;
  return json_build_object('label',lbl,'role',coalesce(r,'citizen'),'rank',rk,'judge',judge,'staff',staff,'registrar',(staff and rk>=3) or judge,'prosecutor',coalesce(r,'')='prosecutor' or adm,
    'defender',coalesce(r,'')='public_defender','lawyer',lawyer,'police',coalesce(r,'')='police','chief',chief or adm,'zones',to_json(z));
end $$;

