-- Nosy's admin controls, proven against a real Postgres with every
-- migration applied (tools/db/test.sh): the kill switch and the per-player
-- usage view are role-checked on the server, need a reason, are logged, and
-- usage can only be written with the server secret.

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

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000c0a01', 'copilot-player@test'),
  ('00000000-0000-0000-0000-0000000c0a0d', 'copilot-mod@test'),
  ('00000000-0000-0000-0000-0000000c0aad', 'copilot-admin@test');
insert into public.staff_members (user_id, role) values
  ('00000000-0000-0000-0000-0000000c0a0d', 'moderator'),
  ('00000000-0000-0000-0000-0000000c0aad', 'admin');
insert into public.copilot_server_secret (id, secret_sha256)
  values (1, encode(sha256(convert_to('test-server-secret', 'UTF8')), 'hex'));

-- The route reads the switch with the public key.
select pg_temp.as_anon();
select pg_temp.check(public.copilot_model_enabled(), 'the model starts enabled, readable with the anon key');
select pg_temp.refused($$select * from public.copilot_config$$, '42501', 'anon cannot read the config row');
select pg_temp.refused($$select * from public.copilot_server_secret$$, '42501', 'anon cannot read the secret hash');

-- Usage needs the server secret.
select pg_temp.refused(
  $$select public.copilot_record_usage('wrong', 'device_abc123', true, false, 10, 5, 0)$$,
  '42501', 'usage with the wrong secret is refused');
select public.copilot_record_usage('test-server-secret', 'device_abc123', true, false, 120, 40, 1);
select public.copilot_record_usage('test-server-secret', 'device_abc123', false, true, 0, 0, 0);
select pg_temp.refused(
  $$select public.copilot_record_usage('test-server-secret', 'x', true, false, 1, 1, 0)$$,
  '22023', 'a malformed player key is refused');
select pg_temp.refused(
  $$select public.copilot_record_usage('test-server-secret', 'device_abc123', true, false, -5, 1, 0)$$,
  '22023', 'negative tokens are refused');
select pg_temp.refused($$select * from public.copilot_usage$$, '42501', 'anon cannot read usage');

-- A player and a moderator can do neither.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c0a01');
select pg_temp.refused($$select public.staff_set_copilot_model(false, 'cost spike')$$, '42501', 'a player cannot flip the switch');
select pg_temp.refused($$select public.staff_copilot_usage()$$, '42501', 'a player cannot read usage');
select pg_temp.refused($$select * from public.copilot_usage$$, '42501', 'a player cannot read the usage table');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c0a0d');
select pg_temp.refused($$select public.staff_set_copilot_model(false, 'cost spike')$$, '42501', 'a moderator cannot flip the switch');
select pg_temp.refused($$select public.staff_copilot_usage()$$, '42501', 'a moderator cannot read usage');

-- An administrator can, with a reason, and it is logged.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c0aad');
select pg_temp.refused($$select public.staff_set_copilot_model(false, '')$$, '22023', 'turning it off needs a reason');
select public.staff_set_copilot_model(false, 'cost spike');
select pg_temp.as_anon();
select pg_temp.check(not public.copilot_model_enabled(), 'the route reads the switch as off');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c0aad');
select pg_temp.check(
  (select (u -> 'totals' ->> 'questions')::int = 2
      and (u -> 'players' -> 0 ->> 'modelQuestions')::int = 1
      and (u -> 'players' -> 0 ->> 'fallbacks')::int = 1
      and (u -> 'players' -> 0 ->> 'inputTokens')::int = 120
      and (u -> 'config' ->> 'modelEnabled')::boolean = false
   from (select public.staff_copilot_usage() as u) s),
  'an administrator reads today''s counts and the switch state');
select pg_temp.check(
  (select count(*) = 1 from public.staff_audit_log
    where action = 'copilot.model' and (before ->> 'modelEnabled')::boolean = true
      and (after ->> 'modelEnabled')::boolean = false and after ->> 'reason' = 'cost spike'),
  'the switch is in the audit log with before and after');
select pg_temp.check(
  (select count(*) >= 1 from public.staff_audit_log where action = 'copilot.usage.read'),
  'reading usage is in the audit log');
select pg_temp.refused($$update public.copilot_config set model_enabled = true$$, '42501', 'an administrator cannot write the row directly');
select pg_temp.check(public.staff_can('copilot.read'), 'an administrator may read the live counters');

-- The live counters' role check, as the route asks it: the caller's own session.
select pg_temp.as_user('00000000-0000-0000-0000-0000000c0a0d');
select pg_temp.check(not public.staff_can('copilot.read'), 'a moderator may not read the live counters');
select pg_temp.as_user('00000000-0000-0000-0000-0000000c0a01');
select pg_temp.check(not public.staff_can('copilot.read'), 'a player may not read the live counters');
select pg_temp.as_anon();
select pg_temp.refused($$select public.staff_can('copilot.read')$$, '42501', 'no session cannot even ask');

select pg_temp.as_owner();
rollback;
