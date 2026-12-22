-- DO NOT APPLY. NOT A MIGRATION YET. Run nowhere; CI does not read this folder.
--
-- The days a signed-in player had already played, for the game server to
-- carry into his purse once (docs/team/purse-contract.md).
--
-- The game server's role may run purse_read and purse_write and touch no
-- table. This gives it one more function, which reads two numbers of one
-- player's row and can write nothing. It is not given to browsers: a player
-- can already read his own row, and what a browser says he played is never
-- believed.
--
-- Before it is moved into supabase/migrations: 20261214230000_roomate_daily_
-- streaks.sql and 20261222120000_roomate_purse.sql must both be applied, and
-- it needs a SQL test beside tools/db/purse.test.sql: roomate_game may run
-- it, anon and authenticated may not, and a player with no row gives no row.

create function public.days_before(p_profile uuid)
returns table (days integer, last_day integer)
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(s.best, s.current), s.last_day
    from public.streaks s
    where s.profile_id = p_profile;
$$;

comment on function public.days_before(uuid) is
  'Days a player had played before the game server counted them, and the last one. Read once, by the game server.';

revoke all on function public.days_before(uuid) from public, anon, authenticated;
grant execute on function public.days_before(uuid) to service_role, roomate_game;
