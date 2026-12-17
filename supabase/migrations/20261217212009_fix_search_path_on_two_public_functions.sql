-- Pin search_path for functions flagged by the Supabase advisor.
alter function public._gov_immutable() set search_path = '';
alter function public.lagos_current_prices() set search_path = '';
