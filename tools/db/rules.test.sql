-- The player-writable tables, proven against a real Postgres with every
-- migration applied (tools/db/test.sh). Each block is one hole the
-- 16 December audit found (MP-055 to MP-059, and the sweep after them):
-- a player may change what is theirs to change and nothing beside it.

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

-- Three players: Ash and Bo are ordinary, Cy hosts the flat and the party.
insert into auth.users (id, email) values
  ('20000000-0000-0000-0000-0000000000a1', 'ash@rules.test'),
  ('20000000-0000-0000-0000-0000000000b2', 'bo@rules.test'),
  ('20000000-0000-0000-0000-0000000000c3', 'cy@rules.test');

insert into public.inventory (profile_id, item_id, count)
  values ('20000000-0000-0000-0000-0000000000a1', 'rules_sofa', 1);
insert into public.households (id, owner_id, join_code) values
  ('20000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000c3', 'RULES1');
insert into public.events (id, host_id, title, starts_at) values
  ('20000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000c3', 'Cy''s party', now()),
  ('20000000-0000-0000-0000-0000000000e2', '20000000-0000-0000-0000-0000000000c3', 'Cy''s secret dinner', now()),
  ('20000000-0000-0000-0000-0000000000e3', '20000000-0000-0000-0000-0000000000c3', 'Cy''s other dinner', now());
insert into public.friendships (requester_id, addressee_id) values
  ('20000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000b2');
-- A self-invite already sitting in the table, the way one could on a
-- database that ran without these rules: Ash asked Bo to Cy's dinner.
insert into public.invites (event_id, from_id, to_id) values
  ('20000000-0000-0000-0000-0000000000e3', '20000000-0000-0000-0000-0000000000a1',
   '20000000-0000-0000-0000-0000000000b2');


-- MP-055: what a player owns is not theirs to write. Only what they wear is.
select pg_temp.as_user('20000000-0000-0000-0000-0000000000a1');
select pg_temp.refused(
  'update public.inventory set count = 99 where item_id = ''rules_sofa''',
  '42501', 'a player cannot change how many of a thing they own');
select pg_temp.refused(
  'update public.inventory set item_id = ''rules_crown'' where item_id = ''rules_sofa''',
  '42501', 'nor turn one thing into another');
select pg_temp.refused(
  'insert into public.inventory (profile_id, item_id) values (''20000000-0000-0000-0000-0000000000a1'', ''rules_crown'')',
  '42501', 'nor give themselves a thing');
update public.inventory set equipped = true where item_id = 'rules_sofa';
select pg_temp.check(
  (select equipped and count = 1 from public.inventory where item_id = 'rules_sofa'),
  'a player can still put on what they own');


-- MP-056: answering a friend request cannot rewrite who asked.
select pg_temp.as_user('20000000-0000-0000-0000-0000000000b2');
select pg_temp.refused(
  'update public.friendships set requester_id = ''20000000-0000-0000-0000-0000000000c3''
     where addressee_id = ''20000000-0000-0000-0000-0000000000b2''',
  '42501', 'the person asked cannot swap in someone else as the asker');
update public.friendships set status = 'accepted', responded_at = now()
  where addressee_id = '20000000-0000-0000-0000-0000000000b2';
select pg_temp.check(
  (select status = 'accepted' and requester_id = '20000000-0000-0000-0000-0000000000a1'
     from public.friendships where addressee_id = '20000000-0000-0000-0000-0000000000b2'),
  'the person asked can still say yes');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000a1');
select pg_temp.refused(
  'insert into public.friendships (requester_id, addressee_id, status)
     values (''20000000-0000-0000-0000-0000000000a1'', ''20000000-0000-0000-0000-0000000000c3'', ''accepted'')',
  '42501', 'nobody can send a friendship that is already accepted');


-- MP-057: only the host invites people to an event, and only a host's
-- invite opens the event to the guest.
select pg_temp.as_user('20000000-0000-0000-0000-0000000000a1');
select pg_temp.refused(
  'insert into public.invites (event_id, from_id, to_id) values
     (''20000000-0000-0000-0000-0000000000e2'', ''20000000-0000-0000-0000-0000000000a1'',
      ''20000000-0000-0000-0000-0000000000b2'')',
  '42501', 'a guest cannot invite a friend to someone else''s event');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000b2');
select pg_temp.check(
  not exists (select 1 from public.events where id = '20000000-0000-0000-0000-0000000000e3'),
  'an invite the host never sent opens nothing');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000c3');
insert into public.invites (event_id, from_id, to_id) values
  ('20000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000c3',
   '20000000-0000-0000-0000-0000000000b2');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000b2');
select pg_temp.check(
  exists (select 1 from public.events where id = '20000000-0000-0000-0000-0000000000e1'),
  'the host''s guest sees the party');
select pg_temp.refused(
  'update public.invites set event_id = ''20000000-0000-0000-0000-0000000000e2''
     where to_id = ''20000000-0000-0000-0000-0000000000b2''',
  '42501', 'the guest cannot point their invite at another event');
select pg_temp.check(
  not exists (select 1 from public.events where id = '20000000-0000-0000-0000-0000000000e2'),
  'so the secret dinner stays secret');
select pg_temp.refused(
  'update public.invites set status = ''withdrawn''
     where event_id = ''20000000-0000-0000-0000-0000000000e1''',
  '42501', 'the guest answers yes or no, they do not withdraw the host''s invite');
update public.invites set status = 'accepted', responded_at = now()
  where event_id = '20000000-0000-0000-0000-0000000000e1';
select pg_temp.check(
  (select status = 'accepted' from public.invites where event_id = '20000000-0000-0000-0000-0000000000e1'),
  'the guest can still say yes');


-- MP-058: nobody joins a flat as its owner, and joining needs the code.
select pg_temp.as_user('20000000-0000-0000-0000-0000000000a1');
select pg_temp.refused(
  'insert into public.household_members (household_id, profile_id, role) values
     (''20000000-0000-0000-0000-0000000000f1'', ''20000000-0000-0000-0000-0000000000a1'', ''owner'')',
  '42501', 'a stranger cannot move in as the owner');
select pg_temp.refused(
  'insert into public.household_members (household_id, profile_id) values
     (''20000000-0000-0000-0000-0000000000f1'', ''20000000-0000-0000-0000-0000000000a1'')',
  '42501', 'nor move in at all without the code');
select pg_temp.refused(
  'insert into public.events (host_id, household_id, title, starts_at) values
     (''20000000-0000-0000-0000-0000000000a1'', ''20000000-0000-0000-0000-0000000000f1'', ''Gatecrash'', now())',
  '42501', 'nor put an event on a flat they do not live in');
select pg_temp.refused('select public.join_household(''NOPE00'')', 'P0002', 'a wrong code opens nothing');
select pg_temp.check(
  public.join_household('rules1') = '20000000-0000-0000-0000-0000000000f1',
  'the right code lets a friend in');
select pg_temp.check(
  (select role = 'roommate' from public.household_members
     where profile_id = '20000000-0000-0000-0000-0000000000a1'),
  'as a roommate, not an owner');
select pg_temp.check(
  (select count(*) = 1 from public.households where id = '20000000-0000-0000-0000-0000000000f1'),
  'and the new roommate can see the flat');
select pg_temp.check(
  (select count(*) = 2 from public.household_members
     where household_id = '20000000-0000-0000-0000-0000000000f1'),
  'and who else lives there');

-- An invite from someone who lives there is the other way in.
select pg_temp.as_user('20000000-0000-0000-0000-0000000000b2');
select pg_temp.refused(
  'insert into public.invites (household_id, from_id, to_id) values
     (''20000000-0000-0000-0000-0000000000f1'', ''20000000-0000-0000-0000-0000000000b2'',
      ''20000000-0000-0000-0000-0000000000a1'')',
  '42501', 'only someone who lives in a flat invites people to it');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000c3');
insert into public.invites (household_id, from_id, to_id) values
  ('20000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000c3',
   '20000000-0000-0000-0000-0000000000b2');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000b2');
select pg_temp.check(
  public.accept_household_invite(
    (select id from public.invites where household_id = '20000000-0000-0000-0000-0000000000f1'
       and to_id = '20000000-0000-0000-0000-0000000000b2')
  ) = '20000000-0000-0000-0000-0000000000f1',
  'a flatmate''s invite lets a friend in');
select pg_temp.check(
  (select role = 'roommate' from public.household_members
     where profile_id = '20000000-0000-0000-0000-0000000000b2'),
  'also as a roommate');


-- MP-059: level and xp are the server's to write, never the player's.
select pg_temp.as_user('20000000-0000-0000-0000-0000000000a1');
insert into public.save_states (profile_id, level, xp, day)
  values ('20000000-0000-0000-0000-0000000000a1', 999, 1000000, 3);
select pg_temp.check(
  (select level = 1 and xp = 0 and day = 3 from public.save_states),
  'a new save cannot start at level 999');
update public.save_states set level = 500, xp = 9999, day = 4;
select pg_temp.check(
  (select level = 1 and xp = 0 and day = 4 from public.save_states),
  'nor be bumped there later, while the rest of the save still saves');
select pg_temp.as_owner();
update public.save_states set level = 7, xp = 700
  where profile_id = '20000000-0000-0000-0000-0000000000a1';
select pg_temp.check(
  (select level = 7 and xp = 700 from public.save_states
     where profile_id = '20000000-0000-0000-0000-0000000000a1'),
  'the server can still set them');
select pg_temp.as_user('20000000-0000-0000-0000-0000000000a1');
update public.save_states set level = 1, day = 5;
select pg_temp.check(
  (select level = 7 and xp = 700 and day = 5 from public.save_states),
  'and a player''s next save keeps what the server set');


-- Sweep: a notification is the player's to mark read, not to rewrite.
select pg_temp.refused(
  'update public.notifications set title = ''You received 1000000 Coin''',
  '42501', 'a player cannot rewrite what their post says');
update public.notifications set read_at = now();
select pg_temp.check(
  (select bool_and(read_at is not null) from public.notifications),
  'a player can still mark their post read');

-- Sweep: a memory can only point at an event its owner could see.
select pg_temp.refused(
  'insert into public.memories (profile_id, event_id, is_private) values
     (''20000000-0000-0000-0000-0000000000a1'', ''20000000-0000-0000-0000-0000000000e2'', false)',
  '42501', 'a public memory cannot claim a party its owner was never at');


-- The money test harness is gone and stays gone.
select pg_temp.as_owner();
select pg_temp.check(
  not exists (select 1 from pg_proc where proname = '__test_money'),
  'the money test harness does not exist');


select pg_temp.as_owner();
delete from auth.users where email like '%@rules.test';

\echo 'player rules: every check passed'
