-- What the staff page reads about the caller and the team (staff_me,
-- staff_list), proven against a real Postgres with every migration applied
-- (tools/db/test.sh). Runs before support.test.sql in the same database, so
-- it uses its own people, grants staff as the owner would and removes them.

\set ON_ERROR_STOP 1

create or replace function pg_temp.as_user(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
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
  ('20000000-0000-0000-0000-00000000000a', 'player@staffpage.test'),
  ('20000000-0000-0000-0000-00000000005e', 'support@staffpage.test'),
  ('20000000-0000-0000-0000-00000000000c', 'community@staffpage.test'),
  ('20000000-0000-0000-0000-0000000000ad', 'admin@staffpage.test');

insert into public.staff_members (user_id, role) values
  ('20000000-0000-0000-0000-00000000005e', 'support'),
  ('20000000-0000-0000-0000-00000000000c', 'community_manager'),
  ('20000000-0000-0000-0000-0000000000ad', 'admin');

select pg_temp.as_user('20000000-0000-0000-0000-00000000000a');
select pg_temp.check(public.staff_me() is null, 'a player is not staff');
select pg_temp.refused($q$select * from public.staff_list()$q$, '42501', 'a player cannot list the team');

select pg_temp.as_user('20000000-0000-0000-0000-00000000000c');
select pg_temp.check(
  (select public.staff_me() ->> 'role' = 'community_manager'
     and (public.staff_me() -> 'can' ->> 'tickets.read')::boolean
     and not (public.staff_me() -> 'can' ->> 'players.read')::boolean
     and not (public.staff_me() -> 'can' ->> 'copilot.read')::boolean),
  'staff_me says what a community manager may do, from the same rules');
select pg_temp.refused($q$select * from public.staff_list()$q$, '42501', 'nor the staff list');

select pg_temp.as_user('20000000-0000-0000-0000-00000000005e');
select pg_temp.check(
  (select (public.staff_me() -> 'can' ->> 'players.read')::boolean
     and not (public.staff_me() -> 'can' ->> 'economy.read')::boolean),
  'support reads players, not the economy');

select pg_temp.as_user('20000000-0000-0000-0000-0000000000ad');
select pg_temp.check(
  (select (public.staff_me() -> 'can' ->> 'copilot.manage')::boolean
     and (public.staff_me() -> 'can' ->> 'staff.manage')::boolean),
  'an administrator may manage the copilot and the team');
select pg_temp.check(
  (select count(*) >= 3 from public.staff_list()), 'the administrator lists the team');
select pg_temp.check(
  (select role in ('super_admin', 'admin') from public.staff_list() limit 1), 'highest role first');
select pg_temp.check(
  (select count(*) = 8 from jsonb_object_keys(public.staff_me() -> 'can')),
  'every permission is answered');

select pg_temp.as_owner();
set role anon;
select pg_temp.refused($q$select public.staff_me()$q$, '42501', 'a visitor cannot ask for a staff role');
reset role;

delete from public.staff_members where user_id::text like '20000000-%';

\echo 'staff page reads: every check passed'
