-- A flat's household between rooms (20261222140000_roomate_homes.sql),
-- proven against a real Postgres with every migration applied
-- (tools/db/test.sh): no browser role can read or write a home, a write
-- lands only from the version it read, and a jar is never in debt.

\set ON_ERROR_STOP 1

-- One transaction, rolled back at the end, so the other test files see a clean database.
begin;

create or replace function pg_temp.check(p_ok boolean, p_what text) returns void language plpgsql as $$
begin
  if p_ok is distinct from true then
    raise exception 'FAILED: %', p_what;
  end if;
  raise notice 'ok: %', p_what;
end;
$$;

-- True when the statement fails with the given SQLSTATE.
create or replace function pg_temp.fails(p_sql text, p_state text) returns boolean language plpgsql as $$
begin
  execute p_sql;
  return false;
exception when others then
  return sqlstate = p_state;
end;
$$;

create or replace function pg_temp.home(p_jar bigint) returns jsonb language sql as $$
  select jsonb_build_object(
    'household', jsonb_build_object(
      'balance', p_jar, 'cleanliness', 72, 'rentPaidThroughDay', 0,
      'choresDone', 0, 'lateFeesMinor', 0, 'rentMinor', 120000),
    'clock', jsonb_build_object('day', 1, 'minuteOfDay', 420),
    'paidIn', '[]'::jsonb, 'lease', null, 'savedAt', 1798000000000)
$$;

-- Saving a home for the first time.
select pg_temp.check(
  public.home_write('h_g_aaaaaaaaaaaa', null, 1, pg_temp.home(25000)),
  'a new home is written from no version');
select pg_temp.check(
  not public.home_write('h_g_aaaaaaaaaaaa', null, 1, pg_temp.home(99999)),
  'saving the same home as new again changes nothing and says so');
select pg_temp.check(
  (public.home_read('h_g_aaaaaaaaaaaa') ->> 'version')::int = 1
    and public.home_read('h_g_aaaaaaaaaaaa') ->> 'homeId' = 'h_g_aaaaaaaaaaaa'
    and (public.home_read('h_g_aaaaaaaaaaaa') -> 'household' ->> 'balance')::bigint = 25000,
  'the home reads back whole, with its id and version');
select pg_temp.check(public.home_read('h_g_nobodyatall') is null, 'no such home reads as null');

-- Writing from the version that was read.
select pg_temp.check(
  public.home_write('h_g_aaaaaaaaaaaa', 1, 2, pg_temp.home(31000)),
  'a write from the current version lands');
select pg_temp.check(
  not public.home_write('h_g_aaaaaaaaaaaa', 1, 2, pg_temp.home(1)),
  'a write from a stale version changes nothing and says so');
select pg_temp.check(
  (public.home_read('h_g_aaaaaaaaaaaa') -> 'household' ->> 'balance')::bigint = 31000,
  'the stale write left the jar alone');
select pg_temp.check(
  pg_temp.fails($q$select public.home_write('h_g_aaaaaaaaaaaa', 2, 4, pg_temp.home(31000))$q$, '22023'),
  'a version cannot be skipped');

-- What the table itself refuses.
select pg_temp.check(
  pg_temp.fails($q$select public.home_write('h_g_aaaaaaaaaaaa', 2, 3, pg_temp.home(-1))$q$, '23514'),
  'a jar cannot be written in debt');
select pg_temp.check(
  pg_temp.fails($q$select public.home_write('not-a-home', null, 1, pg_temp.home(1))$q$, '23514'),
  'a home id must be an owner''s purse id with h_ in front');
select pg_temp.check(
  pg_temp.fails($q$select public.home_write('h_g_bbbbbbbbbbbb', null, 1, '[]'::jsonb)$q$, '23514'),
  'a home''s body must be an object');

-- Who may touch it.
set local role anon;
select pg_temp.check(
  pg_temp.fails($q$select * from public.homes$q$, '42501'),
  'anon cannot read the table');
select pg_temp.check(
  pg_temp.fails($q$select public.home_read('h_g_aaaaaaaaaaaa')$q$, '42501'),
  'anon cannot call home_read');
select pg_temp.check(
  pg_temp.fails($q$select public.home_write('h_g_cccccccccccc', null, 1, '{}'::jsonb)$q$, '42501'),
  'anon cannot call home_write');
reset role;

set local role authenticated;
select pg_temp.check(
  pg_temp.fails($q$select * from public.homes$q$, '42501'),
  'a signed-in player cannot read the table');
select pg_temp.check(
  pg_temp.fails($q$insert into public.homes (home_id, version, body) values ('h_g_dddddddddddd', 1, '{}')$q$, '42501'),
  'a signed-in player cannot write the table');
select pg_temp.check(
  pg_temp.fails($q$select public.home_read('h_g_aaaaaaaaaaaa')$q$, '42501'),
  'a signed-in player cannot call home_read');
reset role;

set local role roomate_game;
select pg_temp.check(
  (public.home_read('h_g_aaaaaaaaaaaa') ->> 'version')::int = 2,
  'the game server''s role reads a home through the function');
select pg_temp.check(
  public.home_write('h_g_aaaaaaaaaaaa', 2, 3, pg_temp.home(32000)),
  'the game server''s role writes a home through the function');
select pg_temp.check(
  pg_temp.fails($q$select * from public.homes$q$, '42501'),
  'the game server''s role cannot read the table itself');
reset role;

select pg_temp.check(
  (select relrowsecurity from pg_class where oid = 'public.homes'::regclass)
    and not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'homes'),
  'row level security is on, with no policy to let anybody in');

rollback;
