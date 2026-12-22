-- Days played (20261222160000_roomate_days_played.sql over
-- 20261214230000_roomate_daily_streaks.sql), proven against a real Postgres
-- with every migration applied (tools/db/test.sh): the day is the database's,
-- a day kept twice counts once, days away take nothing off, nothing is paid
-- while the switch is off, each milepost pays once through the wallet and the
-- ledger, one paid under the old rule is never paid again, and players read
-- their rows but write none.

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
create or replace function pg_temp.set_row(p_days integer, p_back integer)
returns void language plpgsql as $$
declare
  today integer := floor(extract(epoch from now()) / 86400)::integer;
begin
  update public.streaks set days_played = p_days, last_day = today - p_back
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
  me constant uuid := '00000000-0000-0000-0000-00000057ea01';
  r jsonb;
  start bigint;
  lines bigint;
  today integer := floor(extract(epoch from now()) / 86400)::integer;
begin
  r := pg_temp.keep();
  perform pg_temp.check((r->>'daysPlayed')::int = 1 and (r->>'kept')::boolean, 'the first day counts one');
  perform pg_temp.check((r->>'today')::int = today, 'the day is the database''s, in UTC with a zero zone');
  r := pg_temp.keep();
  perform pg_temp.check((r->>'daysPlayed')::int = 1 and not (r->>'kept')::boolean, 'the same day twice counts once');
  perform pg_temp.set_row(1, 1);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'daysPlayed')::int = 2, 'the next day adds one');
  perform pg_temp.set_row(2, 400);
  r := pg_temp.keep();
  perform pg_temp.check((r->>'daysPlayed')::int = 3, 'a year away takes nothing off, and today adds one');

  start := pg_temp.balance();
  perform pg_temp.check(jsonb_array_length(r->'paid') = 0
    and not exists (select 1 from public.streak_milestones m where m.profile_id = me),
    'with the switch off, day three is reached and nothing is paid');

  -- Three was paid under the old rule: its row is there, and its ledger line.
  insert into public.ledger (profile_id, amount_minor, reason) values (me, 1500, 'bonus');
  insert into public.streak_milestones (profile_id, milestone, reward_minor, ledger_id)
    select me, 3, 1500, max(l.id) from public.ledger l where l.profile_id = me;
  select count(*) into lines from public.ledger l where l.profile_id = me;

  update public.streak_settings set pays = true;
  perform pg_temp.set_row(3, 1);
  r := pg_temp.keep();
  perform pg_temp.check(jsonb_array_length(r->'paid') = 0 and pg_temp.balance() = start
    and (select count(*) from public.ledger l where l.profile_id = me) = lines,
    'a milepost paid under the old rule is never paid again');
  begin
    insert into public.streak_milestones (profile_id, milestone, reward_minor, ledger_id)
      select me, 3, 1500, max(l.id) from public.ledger l where l.profile_id = me;
    raise exception 'FAILED: the once-key let a second row in';
  exception when unique_violation then
    raise notice 'ok: the once-key itself refuses a second row for the same milepost';
  end;

  perform pg_temp.set_row(15, 1);
  r := pg_temp.keep();
  perform pg_temp.check(jsonb_array_length(r->'paid') = 2 and (r->'paid'->0->>'days')::int = 7
    and (r->'paid'->1->>'days')::int = 14, 'mileposts passed while the switch was off are paid on the next day, once it is on');
  perform pg_temp.check(pg_temp.balance() = start + 13000 and (r->>'balanceMinor')::bigint = start + 13000,
    'the wallet holds both rewards');
  perform pg_temp.check((select count(*) = 2 from jsonb_array_elements(r->'paid') p
    join public.ledger l on l.id = (p->>'ledgerId')::bigint
      and l.amount_minor = (p->>'rewardMinor')::bigint and l.reason = 'bonus'), 'and the ledger has a line for each');

  perform pg_temp.set_row(16, 9);
  r := pg_temp.keep();
  perform pg_temp.check(jsonb_array_length(r->'paid') = 0 and pg_temp.balance() = start + 13000,
    'the day after pays nothing more');
end;
$$;

select pg_temp.as_user('00000000-0000-0000-0000-00000057ea01');
select pg_temp.check((select count(*) = 1 from public.streaks), 'a player reads their own count');
select pg_temp.refused($$update public.streaks set days_played = 99$$, '42501', 'a player cannot write the count');
select pg_temp.refused($$insert into public.streak_milestones (profile_id, milestone, reward_minor, ledger_id)
  values ('00000000-0000-0000-0000-00000057ea01', 7, 1, 1)$$, '42501', 'a player cannot grant a milestone');
select pg_temp.refused($$select pays from public.streak_settings$$, '42501', 'a player cannot read the switch');
select pg_temp.refused($$update public.streak_settings set pays = true$$, '42501', 'nor turn it on');
select pg_temp.refused($$select public.keep_streak_day(5000)$$, '22023', 'a made-up time zone is refused');

select pg_temp.as_anon();
select pg_temp.refused($$select public.keep_streak_day(0)$$, '42501', 'anon cannot keep a day');

select pg_temp.as_owner();
rollback;
