-- Nosy's shared per-player limits (copilot_take_question), proven against a
-- real Postgres with every migration applied (tools/db/test.sh): the minute
-- and day caps and the token budgets hold across calls, and only the server
-- secret can take a question.

\set ON_ERROR_STOP 1

begin;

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

-- The same arguments every call: 2 a minute, 3 a day, 100 tokens a player, 1000 for all.
create or replace function pg_temp.take(p_secret text, p_player text) returns text language sql as $$
  select public.copilot_take_question(p_secret, p_player, 2, 3, 100, 1000) ->> 'verdict'
$$;

insert into public.copilot_server_secret (id, secret_sha256)
  values (1, encode(sha256(convert_to('limit-secret', 'UTF8')), 'hex'))
  on conflict (id) do update set secret_sha256 = excluded.secret_sha256;

select pg_temp.as_anon();
select pg_temp.refused($$select pg_temp.take('wrong', 'device_limit_01')$$, '42501', 'taking a question needs the server secret');
select pg_temp.refused($$select public.copilot_secret_ok('limit-secret')$$, '42501', 'the secret check is not callable through the API');
select pg_temp.refused(
  $$select public.copilot_take_question('limit-secret', 'device_limit_01', 0, 3, 100, 1000)$$,
  '22023', 'a zero limit is refused');

select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_01') = 'ok', 'first question this minute is taken');
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_01') = 'ok', 'second question this minute is taken');
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_01') = 'rate-limited', 'the third this minute is refused');
select pg_temp.check(
  (public.copilot_take_question('limit-secret', 'device_limit_01', 2, 3, 100, 1000) ->> 'retryAfter')::int between 1 and 60,
  'a minute refusal says how long to wait');
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_02') = 'ok', 'another player has their own allowance');

-- A new minute: move the stored minute back, as if a minute passed.
select pg_temp.as_owner();
update public.copilot_usage set model_minute_start = model_minute_start - interval '1 minute'
  where player_key = 'device_limit_01';
select pg_temp.as_anon();
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_01') = 'ok', 'a new minute allows one more');
select pg_temp.as_owner();
update public.copilot_usage set model_minute_start = model_minute_start - interval '1 minute'
  where player_key = 'device_limit_01';
select pg_temp.as_anon();
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_01') = 'rate-limited', 'the day cap of three holds across minutes');

-- Tokens: the player's own budget, then everyone's.
select public.copilot_record_usage('limit-secret', 'device_limit_02', true, false, 90, 20, 0);
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_02') = 'budget', 'a player past their tokens gets local answers');
select public.copilot_record_usage('limit-secret', 'device_limit_03', true, false, 900, 0, 0);
select pg_temp.check(pg_temp.take('limit-secret', 'device_limit_04') = 'budget', 'everyone past the day''s tokens gets local answers');

select pg_temp.as_owner();
select pg_temp.check(
  (select model_taken from public.copilot_usage where player_key = 'device_limit_01') = 3,
  'the row counts the questions taken');

rollback;
