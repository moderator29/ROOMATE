-- The character spin, proven against a real Postgres with every migration
-- applied (tools/db/test.sh): one pending commitment per account, nothing
-- to grind, a secret nobody can read early, a draw that matches
-- packages/sim/src/spin/draw.ts to the digit, the seven-day re-spin wait,
-- and profiles.character_id out of the player's reach.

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
  ('10000000-0000-0000-0000-0000000005b1', 'dealt@spin.test'),
  ('10000000-0000-0000-0000-0000000005b2', 'fresh@spin.test');

-- The arithmetic, at every band edge: the digest's number mod 1000, walked in order.
select pg_temp.check(public.spin_pick('0') = 'boss', 'landing 0 is the first entrant');
select pg_temp.check(public.spin_pick('3b') = 'influencer', 'landing 59 is the last rare');
select pg_temp.check(public.spin_pick('3c') = 'cryptodegen', 'landing 60 is the first uncommon');
select pg_temp.check(public.spin_pick('167') = 'musician', 'landing 359 is the last uncommon');
select pg_temp.check(public.spin_pick('168') = 'billpayer', 'landing 360 is the first common');
select pg_temp.check(public.spin_pick('3e7') = 'freeloader', 'landing 999 is the last entrant');
select pg_temp.check(public.spin_pick('3E8') = 'boss', 'landing 1000 wraps, upper case read the same');
select pg_temp.check((select sum(weight) from public.spin_pool()) = 1000, 'the pool weighs 1000');
select pg_temp.check(
  public.spin_pick('320bff3a3a116acfb65aa0dc3332bce027309f1bc3569e07c1df2423f771c372') = 'billpayer',
  'a full 256-bit digest lands where the TypeScript draw lands');

-- Signed out: nothing.
select pg_temp.refused('select public.spin_begin()', '42501', 'a signed-out caller cannot spin');

select pg_temp.as_user('10000000-0000-0000-0000-0000000005b2');
select pg_temp.check((public.spin_state() ->> 'spins')::int = 0, 'a fresh account has not spun');
select pg_temp.check(public.spin_state() -> 'characterId' = 'null'::jsonb, 'and has no character yet');

-- Begin: a commitment and nothing else.
create temp table began as select public.spin_begin() as b;
grant select on began to authenticated;
select pg_temp.check((select (b ->> 'ordinal')::int from began) = 1, 'the first spin is spin one');
select pg_temp.check((select b ->> 'commit' from began) ~ '^[0-9a-f]{64}$', 'the commitment is a sha256');
select pg_temp.check((select not (b ? 'secret') from began), 'the secret is not handed out with it');
select pg_temp.check(
  public.spin_begin() ->> 'commit' = (select b ->> 'commit' from began),
  'asking again gives the same commitment: there is nothing to grind');
select pg_temp.check(not (public.spin_state() -> 'pending' ? 'secret'), 'the state never carries the secret');
select pg_temp.refused('select secret_hex from public.character_spins', '42501',
  'the table cannot be read directly');
select pg_temp.refused('update public.profiles set character_id = ''boss''
  where id = ''10000000-0000-0000-0000-0000000005b2''', '42501',
  'a player cannot write their own character');
update public.profiles set display_name = 'Fresh Spin' where id = '10000000-0000-0000-0000-0000000005b2';
select pg_temp.check(
  (select display_name from public.profiles where id = '10000000-0000-0000-0000-0000000005b2') = 'Fresh Spin',
  'but still changes their own name');

-- The seed is checked.
select pg_temp.refused(format('select public.spin_reveal(%s, ''xyz'')', (select b ->> 'spinId' from began)),
  '22023', 'a seed that is not hex is refused');
select pg_temp.refused(format('select public.spin_reveal(%s, ''abcd'')', (select b ->> 'spinId' from began)),
  '22023', 'a seed shorter than 64 bits is refused');

-- Somebody else's spin is not yours to reveal.
select pg_temp.as_user('10000000-0000-0000-0000-0000000005b1');
select pg_temp.refused(
  format('select public.spin_reveal(%s, ''00112233445566778899aabbccddeeff'')', (select b ->> 'spinId' from began)),
  'P0002', 'another account cannot reveal your spin');

-- A planted secret, so the outcome can be checked against the TypeScript draw.
select pg_temp.as_owner();
insert into public.character_spins (user_id, ordinal, secret_hex, commit_hex) values (
  '10000000-0000-0000-0000-0000000005b1', 1,
  '2b659a63befe9dd13d39b9b15ae6493ecfc7af9e79dd49443aac62207eeecc0a',
  public.spin_sha256('2b659a63befe9dd13d39b9b15ae6493ecfc7af9e79dd49443aac62207eeecc0a'));

select pg_temp.as_user('10000000-0000-0000-0000-0000000005b1');
create temp table revealed as select public.spin_reveal(
  (select (public.spin_state() -> 'pending' ->> 'spinId')::bigint),
  '0x00112233445566778899AABBCCDDEEFF') as r;
grant select on revealed to authenticated;
select pg_temp.check((select r ->> 'characterId' from revealed) = 'nurse',
  'the reveal deals exactly what draw.ts computes for the same secret, seed and account');
select pg_temp.check((select r ->> 'digest' from revealed)
  = '07f8e4dfe26fd4e98a46fa3b465cd2811be587280ae57349f3a5a0012a715a80', 'with the same digest');
select pg_temp.check((select r ->> 'clientSeed' from revealed) = '00112233445566778899aabbccddeeff',
  'the seed is stored lower-case without its 0x');
select pg_temp.check(
  (select encode(sha256(convert_to(r ->> 'secret', 'UTF8')), 'hex') = r ->> 'commit' from revealed),
  'the revealed secret hashes to the commitment given first');
select pg_temp.check(public.spin_state() ->> 'characterId' = 'nurse', 'the state shows the dealt character');
select pg_temp.check(
  (select character_id from public.profiles where id = '10000000-0000-0000-0000-0000000005b1') = 'nurse',
  'and the profile carries it');
select pg_temp.check((select count(*) from public.spin_proofs()) = 1, 'the proof is there to check');
select pg_temp.refused(
  format('select public.spin_reveal(%s, ''00112233445566778899aabbccddeeff'')', (select r ->> 'spinId' from revealed)),
  'P0002', 'a spin is revealed once');

-- Re-spin: the same rule, after the wait.
select pg_temp.refused('select public.spin_begin()', 'P0001', 'a re-spin waits seven days');
select pg_temp.as_owner();
update public.character_spins set revealed_at = now() - interval '7 days 1 minute'
  where user_id = '10000000-0000-0000-0000-0000000005b1';
select pg_temp.as_user('10000000-0000-0000-0000-0000000005b1');
select pg_temp.check((public.spin_begin() ->> 'ordinal')::int = 2, 'after the wait the re-spin is spin two');
select pg_temp.check(public.spin_state() ->> 'characterId' = 'nurse',
  'and the character stays until the re-spin is revealed');

-- Anyone may read the odds; nobody else may call the arithmetic or the hash.
select pg_temp.as_owner();
set role anon;
select pg_temp.check((select count(*) from public.spin_pool()) = 18, 'the odds are public');
select pg_temp.refused('select public.spin_state()', '42501', 'a visitor has no spin state');
select pg_temp.as_owner();

delete from public.character_spins where user_id::text like '10000000-0000-0000-0000-0000000005b%';
drop table began;
drop table revealed;

\echo 'character spin: every check passed'
