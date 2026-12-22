-- A flat's household, kept between rooms (docs/team/backend-contract.md 3c,
-- docs/DECISIONS.md 22 Dec 2026).
--
-- NEVER RUN AGAINST THE HOSTED PROJECT. Written on 22 December 2026 and run
-- only where CI runs it: every migration applied to a throwaway Postgres 16,
-- then tools/db/homes.test.sql. A plain Postgres with a stub for Supabase's
-- auth is not Supabase. Apply it to the hosted project only on the user's
-- word, after the test plan at the bottom of this file.
--
-- What it is for. A flat's room on the game server keeps the household: the
-- rent jar, how clean the flat is, the rent day. A room closes a few minutes
-- after the last player leaves, and this table is where the household waits
-- for the next one. One row per home, keyed by the owner's purse id with an
-- 'h_' in front. The game server's file store keeps the same record as a
-- file (apps/server/src/home/store.ts); this is that record for more than
-- one machine.
--
-- Scale: minor units, 100 to a Coin, the same as public.purses.
--
-- What it does not do. It drops nothing and alters nothing that exists.
--
-- ROW LEVEL SECURITY, AND WHY THERE ARE NO POLICIES
--
-- The table has row level security switched on and not one policy, and the
-- anon and authenticated roles are given no privileges on it. Every browser,
-- signed in or not, can read no row and write no row. A player is not given
-- "read your own home" here, for the reasons the purse gives: a guest has no
-- auth.uid() for a policy to match, and one household has several flatmates,
-- of whom only one is in the key. Players read the household from the room's
-- state on the game server, which is where it is decided.
--
-- Who can use it: the two functions below and nothing else. They are
-- SECURITY DEFINER with an empty search_path; EXECUTE is revoked from PUBLIC,
-- anon and authenticated and granted to service_role and to roomate_game,
-- the no-login role the purse migration made so the game server can have a
-- least-privilege database user of its own. Never the service-role key on
-- the game server.

create table public.homes (
  -- 'h_' and the owner's purse id: 'h_u_<auth user id>' or 'h_g_<random>'.
  home_id text primary key,
  -- Goes up by one on every write. home_write refuses a stale one.
  version bigint not null,
  -- The record as the game server keeps it: household, clock, paidIn, lease,
  -- savedAt. The server checks its shape on every read.
  body jsonb not null,
  updated_at timestamptz not null default now(),
  constraint homes_home_id_shape check (home_id ~ '^h_[ug]_[A-Za-z0-9_-]{8,64}$'),
  constraint homes_version_positive check (version >= 1),
  constraint homes_body_is_object check (jsonb_typeof(body) = 'object'),
  -- The jar is never in debt: the rule the game keeps, kept here as well.
  constraint homes_jar_not_negative check (
    coalesce((body -> 'household' ->> 'balance')::bigint, 0) >= 0
  )
);

comment on table public.homes is
  'One household per home, kept by the game server between rooms. Read and written only through home_read and home_write.';

alter table public.homes enable row level security;
-- No policies, on purpose: see the header.

revoke all on public.homes from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'roomate_game') then
    create role roomate_game nologin noinherit;
  end if;
end;
$$;

-- One home as the game server reads it. Null when there is no such home.
create or replace function public.home_read(p_home text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select h.body || jsonb_build_object('homeId', h.home_id, 'version', h.version)
    from public.homes h
    where h.home_id = p_home
$$;

-- Write a home only from the version that was read. True when it was
-- written; false, with nothing changed, when somebody else wrote first.
-- p_expected is null for a home never saved.
create or replace function public.home_write(
  p_home text,
  p_expected bigint,
  p_version bigint,
  p_body jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if p_version is distinct from coalesce(p_expected, 0) + 1 then
    raise exception 'a home''s version goes up by one' using errcode = '22023';
  end if;

  if p_expected is null then
    insert into public.homes (home_id, version, body)
      values (p_home, p_version, p_body)
      on conflict (home_id) do nothing;
  else
    update public.homes
      set version = p_version, body = p_body, updated_at = now()
      where home_id = p_home and version = p_expected;
  end if;
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$$;

revoke all on function public.home_read(text) from public, anon, authenticated;
revoke all on function public.home_write(text, bigint, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.home_read(text) to service_role, roomate_game;
grant execute on function public.home_write(text, bigint, bigint, jsonb) to service_role, roomate_game;

-- TEST PLAN, for whoever applies this.
--
-- Before applying:
--   1. CI is green on the commit being applied: its database job applies
--      every migration to a fresh Postgres 16 and runs tools/db/homes.test.sql
--      and the game server's home store as the least-privilege role.
--   2. On a Supabase BRANCH or a scratch project, never the live one.
-- On that scratch database, as each role:
--   3. anon and authenticated: `select * from public.homes` returns no rows,
--      an insert fails, and `select public.home_read('h_u_...')` fails with
--      permission denied.
--   4. A login in roomate_game: home_write with p_expected null creates a
--      home; the same call again returns false.
--   5. home_write from the current version returns true; from a stale one
--      returns false and changes nothing; with a skipped version it raises.
--   6. Two sessions write one home from one version at once: exactly one
--      returns true.
-- To undo on a scratch database: drop function public.home_write(text,
-- bigint, bigint, jsonb); drop function public.home_read(text); drop table
-- public.homes. Nothing else refers to them.
