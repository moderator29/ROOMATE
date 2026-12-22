-- The real-day streak (20261214230000_roomate_daily_streaks.sql), proven
-- against a real Postgres with every migration applied (tools/db/test.sh):
-- the day is the database's, a day kept twice counts once, a rest day
-- carries one missed day a week, a milestone pays once through the wallet
-- and the ledger, and players read their rows but write none.

\set ON_ERROR_STOP 1

-- One transaction, rolled back at the end, so the other test files see a clean database.
begin;

create or replace function pg_temp.as_user(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
end;
$$;

create or replace function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, false);
  execute 'set role anon';
end;
$$;

create or replace function pg_temp.as_owner() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', false);
end;
$$;

create or replace function pg_temp.check(p_ok boolean, p_what text) returns void language plpgsql as $$
begin
  if p_ok is distinct from true then
    raise exception 'FAILED: %', p_what;
  end if;
  raise notice 'ok: %', p_what;
end;
$$;

create or replace function pg_temp.refused(p_sql text, p_state text, p_what text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlstate = p_state then
      raise notice 'ok: % (refused %)', p_what, sqlstate;
      return;
    end if;
    raise exception 'FAILED: % (refused with % "%", wanted %)', p_what, sqlstate, sqlerrm, p_state;
  end;
  raise exception 'FAILED: % (was allowed)', p_what;
end;
$$;


insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000057ea01', 'streak@test');

-- Move the row as the test's owner, to stand in for days passing.
create or replace function pg_temp.set_row(p_current integer, p_back integer, p_rest integer)
returns void language plpgsql as $$
declare
  today integer := floor(extract(epoch from now()) / 86400)::integer;
begin
  update public.streaks set current = p_current, best = greatest(best, p_current),
    last_day = today - p_back, rest_week = p_rest
  where profile_id = '00000000-0000-0000-0000-00000057ea01';
end;
$$;

create temp table result_ (r jsonb);
grant all on result_ to authenticated;

create or replace function pg_temp.keep() returns jsonb language plpgsql as $$
declare r jsonb;
begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000057ea01');
  r := public.keep_streak_day(0);
  perform pg_temp.as_owner();
  return r;
end;
$$;

create or replace function pg_temp.balance() returns bigint language sql as $$
  select balance_minor from public.wallets where profile_id = '00000000-0000-0000-0000-00000057ea01';
$$;

do $$
declare
  r jsonb;
  start bigint;
  today integer := floor(extract(epoch from now()) / 86400)::integer;
begin
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 1 and (r->>'kept')::boolean, 'the first day kept counts one');
  perform pg_temp.check((r->>'today')::int = today, 'the day is the database''s, in UTC with a zero zone');
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 1 and not (r->>'kept')::boolean, 'the same day twice counts once');

  perform pg_temp.set_row(1, 1, -1);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 2, 'the next day adds one');

  start := pg_temp.balance();
  perform pg_temp.set_row(2, 1, -1);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 3, 'day three');
  perform pg_temp.check(jsonb_array_length(r->'paid') = 1 and (r->'paid'->0->>'rewardMinor')::bigint = 1500,
    'the three-day milestone is paid with its ledger id');
  perform pg_temp.check(pg_temp.balance() = start + 1500 and (r->>'balanceMinor')::bigint = start + 1500,
    'the wallet holds the reward');
  perform pg_temp.check(exists (select 1 from public.ledger l
    where l.id = (r->'paid'->0->>'ledgerId')::bigint and l.amount_minor = 1500 and l.reason = 'bonus'),
    'the ledger line exists');

  perform pg_temp.set_row(2, 1, -1);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 3 and jsonb_array_length(r->'paid') = 0
    and pg_temp.balance() = start + 1500, 'reaching three again pays nothing');

  perform pg_temp.set_row(5, 2, -1);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 6 and (r->>'rested')::boolean, 'one missed day is a rest day');

  perform pg_temp.set_row(6, 2, floor((today - 1)::numeric / 7)::int);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 1 and (r->>'broke')::boolean, 'a second rest in the week starts again');
  perform pg_temp.check((r->>'best')::int = 6, 'the best never goes down');

  perform pg_temp.set_row(4, 3, -1);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'current')::int = 1, 'two missed days start again');
end;
$$;

select pg_temp.as_user('00000000-0000-0000-0000-00000057ea01');
select pg_temp.check((select count(*) = 1 from public.streaks), 'a player reads their own streak');
select pg_temp.refused($$update public.streaks set current = 99$$, '42501', 'a player cannot write the streak');
select pg_temp.refused($$insert into public.streak_milestones (profile_id, milestone, reward_minor, ledger_id)
  values ('00000000-0000-0000-0000-00000057ea01', 7, 1, 1)$$, '42501', 'a player cannot grant a milestone');
select pg_temp.refused($$select public.keep_streak_day(5000)$$, '22023', 'a made-up time zone is refused');

select pg_temp.as_anon();
select pg_temp.refused($$select public.keep_streak_day(0)$$, '42501', 'anon cannot keep a day');

select pg_temp.as_owner();
rollback;
