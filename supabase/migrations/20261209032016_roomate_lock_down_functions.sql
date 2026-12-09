-- Close what Supabase's own security advisor found.
--
-- 1. Every function above is reached by PostgREST at /rest/v1/rpc/<name>
--    because EXECUTE is granted to PUBLIC by default. The three trigger
--    functions have no business being callable by anyone, and
--    is_household_member would let a signed-in player probe who lives
--    where. They are called by triggers and by RLS policies, both of which
--    run as the table owner and are unaffected by these revokes.
--
-- 2. touch_updated_at had a mutable search_path, which is a privilege
--    escalation route in a function that runs as its definer.

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.open_wallet_for_profile() from public, anon, authenticated;
revoke execute on function public.seat_household_owner() from public, anon, authenticated;
revoke execute on function public.is_household_member(uuid, uuid) from public, anon, authenticated;
