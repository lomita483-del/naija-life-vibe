-- economy_transactions has no user_id column: _uni_pay (club, university, ...) and _credit failed with
-- 'column "user_id" of relation "economy_transactions" does not exist', so every purchase through them was rejected.
-- The balance trigger already logs plain changes; explicit, kind-tagged rows set a flag so they are not logged twice.
create or replace function public.log_balance_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and new.balance is distinct from old.balance and coalesce(current_setting('app.skip_txlog',true),'')<>'1' then
    insert into public.economy_transactions(player_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
    values(new.id,new.balance-old.balance,old.balance,new.balance,'balance_change',jsonb_build_object('source',tg_table_name),(select auth.uid()));
  end if;
  return new;
end $$;

create or replace function public._uni_pay(_pid uuid,_uid uuid,_amount bigint,_kind text,_meta jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare v_before bigint; v_name text;
begin
  select balance,coalesce(display_name,username) into v_before,v_name from public.players where id=_pid for update;
  if v_before<_amount then raise exception 'Not enough money. You need %.', _amount; end if;
  perform set_config('app.skip_txlog','1',true);
  update public.players set balance=balance-_amount where id=_pid;
  perform set_config('app.skip_txlog','0',true);
  insert into public.economy_transactions(player_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
  values(_pid,-_amount,v_before,v_before-_amount,_kind,_meta,_uid);
  perform public._wallet_credit(_amount,_kind,v_name,_meta);
end $$;

create or replace function public._credit(_pid uuid,_uid uuid,_amount bigint,_kind text,_meta jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare v_before bigint;
begin
  select balance into v_before from public.players where id=_pid for update;
  perform set_config('app.skip_txlog','1',true);
  update public.players set balance=balance+_amount where id=_pid;
  perform set_config('app.skip_txlog','0',true);
  insert into public.economy_transactions(player_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
  values(_pid,_amount,v_before,v_before+_amount,_kind,_meta,_uid);
end $$;
