-- The support journey and the staff permissions, proven against a real
-- Postgres with every migration applied (tools/db/test.sh).
--
-- Each step plays one person through `as_user`, exactly as PostgREST would:
-- role `authenticated`, the user id in the JWT claims. A failed check raises
-- and stops the run.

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

-- Expect a statement to be refused with this SQLSTATE.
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

-- The cast: two players, and one of each of the five staff roles.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test'),
  ('00000000-0000-0000-0000-00000000005e', 'support@test'),
  ('00000000-0000-0000-0000-00000000000d', 'mod@test'),
  ('00000000-0000-0000-0000-00000000000c', 'community@test'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@test'),
  ('00000000-0000-0000-0000-000000000005', 'super@test');

-- The first super administrator is made by the owner in the SQL editor,
-- never through the API.
insert into public.staff_members (user_id, role) values
  ('00000000-0000-0000-0000-000000000005', 'super_admin');

-- ---------------------------------------------------------------- the player
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');

select pg_temp.refused(
  $q$insert into public.support_tickets (user_id, kind, summary) values ('00000000-0000-0000-0000-00000000000a', 'bug', 'direct')$q$,
  '42501', 'a player cannot write a ticket row directly');
select pg_temp.refused(
  $q$select public.submit_support_ticket('nonsense', 'The fridge', '', '{}')$q$,
  '22023', 'an unknown kind is refused');
select pg_temp.refused(
  $q$select public.submit_support_ticket('bug', 'x', '', '{}')$q$,
  '22023', 'a summary under three letters is refused');
select pg_temp.refused(
  $q$select public.submit_support_ticket('bug', 'Context too big', '', jsonb_build_object('blob', repeat('x', 5000)))$q$,
  '22023', 'an oversized context is refused');

select public.submit_support_ticket(
  'bug', 'The fridge door will not open', 'I pressed Open and nothing happened.',
  '{"version":"0.0.0","device":"phone","place":"flat-3b","interaction":"fridge.open"}'
) as ticket_a \gset

select pg_temp.check(
  (select count(*) = 1 from public.support_tickets where id = :ticket_a and status = 'open'),
  'the report is saved, open, and the player can read it');
select pg_temp.check(
  (select count(*) = 1 from public.support_ticket_events where ticket_id = :ticket_a and kind = 'opened'),
  'the player sees the opened line in its history');

select public.submit_support_ticket('behaviour', 'Somebody keeps shouting', '', '{}') as ticket_behaviour \gset
select public.submit_support_ticket('feedback', 'More hats please', '', '{}') as ticket_feedback \gset

select pg_temp.refused(
  $q$update public.support_tickets set status = 'resolved'$q$,
  '42501', 'a player cannot close their own ticket by writing to it');
select pg_temp.refused(
  format('select public.staff_set_ticket_status(%s, %L, %L)', :ticket_a, 'resolved', ''),
  '42501', 'a player cannot call the staff status function');
select pg_temp.refused(
  $q$select public.staff_overview()$q$, '42501', 'a player cannot read the staff overview');
select pg_temp.refused(
  $q$select public.staff_grant_role(auth.uid(), 'admin')$q$, '42501', 'a player cannot make themselves admin');
select pg_temp.refused(
  $q$insert into public.staff_members (user_id, role) values (auth.uid(), 'admin')$q$,
  '42501', 'a player cannot insert a staff row');
select pg_temp.check(
  (select count(*) = 0 from public.staff_audit_log), 'a player reads nothing of the audit log');

-- --------------------------------------------------------- another player
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.check(
  (select count(*) = 0 from public.support_tickets), 'another player cannot see the ticket');
select pg_temp.check(
  (select count(*) = 0 from public.support_ticket_events), 'nor its history');

-- ----------------------------- the super administrator makes an administrator
select pg_temp.as_user('00000000-0000-0000-0000-000000000005');
select public.staff_grant_role('00000000-0000-0000-0000-0000000000ad', 'admin');
select pg_temp.refused(
  $q$select public.staff_revoke_role('00000000-0000-0000-0000-000000000005')$q$,
  'P0001', 'the last super administrator cannot be removed');
select pg_temp.refused(
  $q$select public.staff_grant_role('00000000-0000-0000-0000-000000000005', 'admin')$q$,
  'P0001', 'nor stepped down while the only one');

-- ------------------------------------------- the administrator builds a team
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad');
select public.staff_grant_role('00000000-0000-0000-0000-00000000005e', 'support');
select public.staff_grant_role('00000000-0000-0000-0000-00000000000d', 'moderator');
select public.staff_grant_role('00000000-0000-0000-0000-00000000000c', 'community_manager');
select pg_temp.check(
  (select count(*) = 5 from public.staff_members), 'the administrator sees every staff row');
select pg_temp.refused(
  $q$select public.staff_grant_role('00000000-0000-0000-0000-00000000000b', 'admin')$q$,
  '42501', 'an administrator cannot make another administrator');
select pg_temp.refused(
  $q$select public.staff_grant_role('00000000-0000-0000-0000-0000000000ad', 'super_admin')$q$,
  '42501', 'nor promote themselves to super administrator');
select pg_temp.refused(
  $q$select public.staff_revoke_role('00000000-0000-0000-0000-000000000005')$q$,
  '42501', 'nor remove the super administrator');
select pg_temp.refused(
  $q$select public.staff_grant_role('00000000-0000-0000-0000-00000000000b', 'owner')$q$,
  '22023', 'a role that does not exist is refused');

-- --------------------------------------------------------- support agent
select pg_temp.as_user('00000000-0000-0000-0000-00000000005e');
select pg_temp.check(
  (select count(*) = 2 from public.support_tickets), 'support sees the bug and the feedback, not the behaviour report');
select pg_temp.check(
  (select count(*) = 1 from public.staff_members), 'support sees only their own staff row');
select pg_temp.refused(
  format('select public.staff_set_ticket_status(%s, %L, %L)', :ticket_behaviour, 'resolved', ''),
  '42501', 'support cannot act on a behaviour report');
select pg_temp.refused(
  $q$select public.staff_grant_role('00000000-0000-0000-0000-00000000000b', 'admin')$q$,
  '42501', 'support cannot grant roles');
select pg_temp.refused(
  $q$select public.staff_economy_overview()$q$, '42501', 'support cannot read the economy');
select pg_temp.check(
  (select count(*) = 0 from public.staff_audit_log), 'support cannot read the audit log');

select public.staff_set_ticket_status(:ticket_a, 'in_review', 'Looking at it now.');
select pg_temp.check(
  (select (public.staff_overview() -> 'byStatus' ->> 'in_review')::int = 1),
  'the overview counts the ticket from real rows');

-- ------------------------------------------------------- community manager
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select pg_temp.check(
  (select count(*) = 1 and bool_and(kind = 'feedback') from public.support_tickets),
  'a community manager sees the feedback, not the bug queue or anyone''s conduct');
select public.staff_set_ticket_status(:ticket_feedback, 'resolved', 'Noted for the next drop.');
select pg_temp.refused(
  format('select public.staff_set_ticket_status(%s, %L, %L)', :ticket_a, 'closed', ''),
  '42501', 'a community manager cannot act on a bug report');
select pg_temp.refused(
  $q$select * from public.staff_find_players('test')$q$, '42501',
  'a community manager cannot search player records');
select pg_temp.check(
  (select (public.staff_overview() -> 'byStatus' ->> 'resolved')::int = 1
      and (public.staff_overview() -> 'byStatus' ->> 'in_review') is null),
  'and their overview counts only the tickets their role works on');

-- -------------------------------------------------------------- moderator
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select pg_temp.check(
  (select count(*) = 3 from public.support_tickets), 'a moderator sees the behaviour report too');
select public.staff_set_ticket_status(:ticket_behaviour, 'resolved', 'Spoken to. Thanks for telling us.');
select pg_temp.refused(
  $q$select public.staff_grant_role('00000000-0000-0000-0000-00000000000b', 'support')$q$,
  '42501', 'a moderator is not an administrator');
select pg_temp.refused(
  $q$select public.staff_economy_overview()$q$, '42501', 'a moderator cannot read the economy');

-- ------------------------------------------------------- back to the player
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.check(
  (select status = 'in_review' from public.support_tickets where id = :ticket_a),
  'the player sees the status change');
select pg_temp.check(
  (select note = 'Looking at it now.' and by_staff and from_status = 'open' and to_status = 'in_review'
   from public.support_ticket_events where ticket_id = :ticket_a and kind = 'status'),
  'and the reply that came with it');

-- -------------------------------------------------------------- audit log
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad');
select pg_temp.check(
  (select count(*) = 1 from public.staff_audit_log
   where action = 'ticket.status' and target_id = :'ticket_a'
     and actor_id = '00000000-0000-0000-0000-00000000005e' and actor_role = 'support'
     and before ->> 'status' = 'open' and after ->> 'status' = 'in_review'),
  'the audit log says who changed what, in which role, from what to what');
select pg_temp.check(
  (select count(*) = 4 from public.staff_audit_log where action = 'staff.grant'),
  'every grant is in the audit log');
select pg_temp.check(
  (select count(*) = 1 from public.staff_audit_log
   where action = 'staff.grant' and actor_role = 'super_admin' and after ->> 'role' = 'admin'),
  'including who made the administrator');
select pg_temp.refused(
  $q$delete from public.staff_audit_log$q$, '42501', 'not even an admin can delete the audit log');
select pg_temp.refused(
  $q$update public.staff_audit_log set action = 'nothing'$q$, '42501', 'nor rewrite it');
select pg_temp.check(
  (select (public.staff_economy_overview() ->> 'wallets') is not null), 'the admin reads the economy');
select pg_temp.check(
  (select count(*) = 1 from public.staff_audit_log where action = 'economy.overview'),
  'and that read is logged');

-- ------------------------------------------------------------ flood guard
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select public.submit_support_ticket('question', 'Question one', '', '{}');
select public.submit_support_ticket('question', 'Question two', '', '{}');
select public.submit_support_ticket('question', 'Question three', '', '{}');
select public.submit_support_ticket('question', 'Question four', '', '{}');
select public.submit_support_ticket('question', 'Question five', '', '{}');
select pg_temp.refused(
  $q$select public.submit_support_ticket('question', 'Question six', '', '{}')$q$,
  'P0001', 'the sixth ticket in an hour is refused');

-- ------------------------------------------------------------- anonymous
select pg_temp.as_owner();
set role anon;
select pg_temp.refused(
  $q$select public.submit_support_ticket('bug', 'No account', '', '{}')$q$,
  '42501', 'a caller with no account cannot submit');
reset role;

\echo 'support and staff: every check passed'
