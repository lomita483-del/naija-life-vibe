-- Trigger and audit helper functions are internal implementation details.
-- Existing triggers continue to fire; SECURITY DEFINER owners can still call admin_log.
revoke execute on function public.admin_log(text,text,uuid,jsonb) from public, anon, authenticated;
revoke execute on function public.guard_player_jail_location() from public, anon, authenticated;
revoke execute on function public.log_balance_change() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
