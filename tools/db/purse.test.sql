-- The server purse (20261222120000_roomate_purse.sql), proven against a real
-- Postgres with every migration applied (tools/db/test.sh): no browser role
-- can read or write a purse, a write lands only from the version it read,
-- a press is written once for ever, and a balance must be its ledger's.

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

create or replace function pg_temp.line(p_id int, p_kind text, p_amount bigint, p_after bigint, p_intent text)
returns jsonb language sql as $$
  select jsonb_build_object(
    'id', p_id, 'kind', p_kind, 'amountMinor', p_amount, 'balanceAfter', p_after,
    'day', 1, 'minuteOfDay', 0, 'counterparty', '', 'note', 'test',
    'intentId', p_intent, 'markType', 'item', 'markId', 'noodles', 'markCount', 1,
    'at', 1798000000000
  )
$$;

-- Opening a purse.
select pg_temp.check(
  public.purse_write('g_aaaaaaaaaaaa', null, 1, now(), 32000, '{"owned":{}}'::jsonb,
    jsonb_build_array(pg_temp.line(1, 'earn', 32000, 32000, 'open-g_aaaaaaaaaaaa'))),
  'a new purse is written from no version');
select pg_temp.check(
  not public.purse_write('g_aaaaaaaaaaaa', null, 1, now(), 32000, '{}'::jsonb,
    jsonb_build_array(pg_temp.line(1, 'earn', 32000, 32000, 'open-again'))),
  'opening the same purse again changes nothing and says so');
select pg_temp.check(
  (public.purse_read('g_aaaaaaaaaaaa') ->> 'version')::int = 1
    and jsonb_array_length(public.purse_read('g_aaaaaaaaaaaa') -> 'ledger') = 1,
  'the purse reads back whole, with its one line');
select pg_temp.check(public.purse_read('g_nobodyatall') is null, 'no such purse reads as null');

-- Writing from the version that was read.
select pg_temp.check(
  public.purse_write('g_aaaaaaaaaaaa', 1, 2, now(), 28500, '{"owned":{"noodles":1}}'::jsonb,
    jsonb_build_array(pg_temp.line(2, 'spend', 3500, 28500, 'press-0001'))),
  'a write from the current version lands');
select pg_temp.check(
  not public.purse_write('g_aaaaaaaaaaaa', 1, 2, now(), 25000, '{}'::jsonb,
    jsonb_build_array(pg_temp.line(3, 'spend', 3500, 25000, 'press-0002'))),
  'a write from a stale version changes nothing and says so');
select pg_temp.check(
  (public.purse_read('g_aaaaaaaaaaaa') ->> 'balanceMinor')::bigint = 28500
    and jsonb_array_length(public.purse_read('g_aaaaaaaaaaaa') -> 'ledger') = 2,
  'the stale write left the balance and the ledger alone');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('g_aaaaaaaaaaaa', 2, 4, now(), 28500, '{}'::jsonb, '[]'::jsonb)$q$, '22023'),
  'a version cannot be skipped');

-- One press, once.
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('g_aaaaaaaaaaaa', 2, 3, now(), 25000, '{}'::jsonb,
    jsonb_build_array(pg_temp.line(3, 'spend', 3500, 25000, 'press-0001')))$q$, '23505'),
  'a press the purse already has is refused');
select pg_temp.check(
  (public.purse_read('g_aaaaaaaaaaaa') ->> 'version')::int = 2,
  'and the refused write left the version alone');
select pg_temp.check(
  public.purse_write('g_aaaaaaaaaaaa', 2, 3, now(), 27500, '{}'::jsonb,
    jsonb_build_array(
      pg_temp.line(3, 'spend', 500, 28000, 'bit-run-7'),
      pg_temp.line(4, 'spend', 500, 27500, 'bit-run-7'))),
  'one press may write two lines in one write');

-- The newest lines may be sent again; only the new ones are written.
select pg_temp.check(
  public.purse_write('g_aaaaaaaaaaaa', 3, 4, now(), 27000, '{}'::jsonb,
    jsonb_build_array(
      pg_temp.line(3, 'spend', 500, 28000, 'bit-run-7'),
      pg_temp.line(4, 'spend', 500, 27500, 'bit-run-7'),
      pg_temp.line(5, 'spend', 500, 27000, 'press-0005'))),
  'lines already stored are skipped, the new one is written');
select pg_temp.check(
  jsonb_array_length(public.purse_read('g_aaaaaaaaaaaa') -> 'ledger') = 5,
  'and the ledger has each line once');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('g_aaaaaaaaaaaa', 4, 5, now(), 26000, '{}'::jsonb,
    jsonb_build_array(pg_temp.line(7, 'spend', 500, 26000, 'press-0007')))$q$, '23514'),
  'a write that would leave a gap in the ledger is refused');

-- The balance is the ledger's.
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('g_aaaaaaaaaaaa', 4, 5, now(), 99999999, '{}'::jsonb, '[]'::jsonb)$q$, '23514'),
  'a balance that is not the newest line''s is refused');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('g_aaaaaaaaaaaa', 4, 5, now(), -1, '{}'::jsonb,
    jsonb_build_array(pg_temp.line(6, 'spend', 27001, -1, 'press-0009')))$q$, '23514'),
  'a balance below nothing is refused');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('not a player id', null, 1, now(), 0, '{}'::jsonb, '[]'::jsonb)$q$, '23514'),
  'a player id that is not one is refused');

-- No browser role reads or writes a purse, with or without a signed-in player.
select set_config('request.jwt.claims', '{"role":"anon"}', false);
set role anon;
select pg_temp.check(pg_temp.fails('select count(*) from public.purses', '42501'), 'anon cannot read purses');
select pg_temp.check(pg_temp.fails('select count(*) from public.purse_ledger', '42501'), 'anon cannot read the ledger');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_read('g_aaaaaaaaaaaa')$q$, '42501'), 'anon cannot call purse_read');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_write('g_bbbbbbbbbbbb', null, 1, now(), 0, '{}'::jsonb, '[]'::jsonb)$q$, '42501'),
  'anon cannot call purse_write');
reset role;

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', false);
set role authenticated;
select pg_temp.check(pg_temp.fails('select count(*) from public.purses', '42501'), 'a signed-in player cannot read purses');
select pg_temp.check(
  pg_temp.fails($q$update public.purses set balance_minor = 99999999$q$, '42501'), 'a signed-in player cannot write a balance');
select pg_temp.check(
  pg_temp.fails($q$insert into public.purse_ledger (player_id, txn_id, kind, amount_minor, balance_after, day, minute_of_day, intent_id, mark_type, mark_id, mark_count, at) values ('g_aaaaaaaaaaaa', 99, 'earn', 1, 1, 1, 0, 'x', 'x', 'x', 1, now())$q$, '42501'),
  'a signed-in player cannot write a ledger line');
select pg_temp.check(
  pg_temp.fails($q$select public.purse_read('g_aaaaaaaaaaaa')$q$, '42501'), 'a signed-in player cannot call purse_read');
reset role;
select set_config('request.jwt.claims', '', false);

-- The game server's own role can, and only through the functions.
set role roomate_game;
select pg_temp.check((public.purse_read('g_aaaaaaaaaaaa') ->> 'version')::int = 4, 'the game server role reads through the function');
select pg_temp.check(pg_temp.fails('select count(*) from public.purses', '42501'), 'and cannot read the table directly');
reset role;

select pg_temp.check(
  (select relrowsecurity from pg_class where oid = 'public.purses'::regclass)
    and (select relrowsecurity from pg_class where oid = 'public.purse_ledger'::regclass),
  'row level security is on for both tables');
select pg_temp.check(
  (select count(*) from pg_policies where schemaname = 'public' and tablename in ('purses', 'purse_ledger')) = 0,
  'and there is no policy that lets a browser in');

rollback;
