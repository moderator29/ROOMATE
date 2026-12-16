-- Close what the 16 December rules audit found (MP-055 to MP-059, and the
-- sweep after them). The pattern every time: a player could UPDATE or
-- INSERT a row that was theirs, but the policy only pinned whose row it was,
-- not which columns they touched. So a player could write any column of
-- their own row, including the ones the game treats as earned.
--
-- The fix is the one profiles already uses (20261215020000): take the broad
-- write away from `authenticated` and grant back only the columns a player
-- may set. Where a write needs more than a column list can say (joining a
-- flat, accepting an invite), it moves into a security definer function that
-- checks its own preconditions.
--
-- Safe to run twice: every policy is dropped before it is made, every
-- function is create-or-replace, every grant and revoke repeats cleanly.
--
-- Proven in tools/db/rules.test.sql.

-- ---------------------------------------------------------------------------
-- Does the caller live in this flat? One question, about the caller only.
--
-- The household policies used is_household_member(), which
-- 20261209032016 revoked from `authenticated`. A policy calls its functions
-- as the player, so every read of households or household_members by a
-- signed-in player failed with "permission denied". This asks only about
-- auth.uid(), so it can be granted without letting anyone probe who lives
-- where.
-- ---------------------------------------------------------------------------
create or replace function public.i_live_in(p_household uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = p_household
      and m.profile_id = (select auth.uid())
  );
$$;

revoke execute on function public.i_live_in(uuid) from public, anon;
grant execute on function public.i_live_in(uuid) to authenticated;

-- Does the caller host this event? Also about the caller only. It is a
-- function, not a subquery, because the events read policy reads invites:
-- an invites policy that read events would loop back on itself.
create or replace function public.i_host(p_event uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.events e
    where e.id = p_event
      and e.host_id = (select auth.uid())
  );
$$;

revoke execute on function public.i_host(uuid) from public, anon;
grant execute on function public.i_host(uuid) to authenticated;


-- ---------------------------------------------------------------------------
-- MP-055. Inventory: a player wears what they own; the server decides what
-- they own. buy_item and sell_item run as the table owner and are untouched.
-- ---------------------------------------------------------------------------
revoke insert, update, delete, truncate on public.inventory from anon, authenticated;
grant update (equipped) on public.inventory to authenticated;


-- ---------------------------------------------------------------------------
-- MP-056. Friendships: the person asked answers; they cannot rewrite who
-- asked, which used to forge a friendship between any two players.
-- ---------------------------------------------------------------------------
revoke insert, update, truncate on public.friendships from anon, authenticated;
grant insert (requester_id, addressee_id, status) on public.friendships to authenticated;
grant update (status, responded_at) on public.friendships to authenticated;


-- ---------------------------------------------------------------------------
-- MP-057. Invites: only an event's host invites people to it, only someone
-- who lives in a flat invites people to the flat, and an invite opens an
-- event only when its host sent it. That last rule also disarms any
-- self-made invite already sitting in the table.
-- ---------------------------------------------------------------------------
drop policy if exists invites_send on public.invites;
create policy invites_send
  on public.invites for insert
  to authenticated
  with check (
    from_id = (select auth.uid())
    and status = 'pending'
    and (invites.event_id is null or public.i_host(invites.event_id))
    and (
      invites.household_id is null
      or public.i_live_in(invites.household_id)
    )
  );

-- The guest says yes or no to a pending invite; the sender may withdraw one.
-- Neither may point the invite at something else.
drop policy if exists invites_respond on public.invites;
drop policy if exists invites_answer on public.invites;
create policy invites_answer
  on public.invites for update
  to authenticated
  using (to_id = (select auth.uid()) and status = 'pending')
  with check (to_id = (select auth.uid()) and status in ('accepted', 'declined'));

drop policy if exists invites_withdraw on public.invites;
create policy invites_withdraw
  on public.invites for update
  to authenticated
  using (from_id = (select auth.uid()) and status in ('pending', 'accepted'))
  with check (from_id = (select auth.uid()) and status = 'withdrawn');

revoke insert, update, truncate on public.invites from anon, authenticated;
grant insert (event_id, household_id, from_id, to_id, status) on public.invites to authenticated;
grant update (status, responded_at) on public.invites to authenticated;

drop policy if exists events_read_if_invited on public.events;
create policy events_read_if_invited
  on public.events for select
  to authenticated
  using (
    host_id = (select auth.uid())
    or exists (
      select 1 from public.invites i
      where i.event_id = events.id
        and i.to_id = (select auth.uid())
        and i.from_id = events.host_id
        and i.status in ('pending', 'accepted')
    )
  );

-- An event may belong to a flat only if its host lives there.
drop policy if exists events_create_own on public.events;
create policy events_create_own
  on public.events for insert
  to authenticated
  with check (
    host_id = (select auth.uid())
    and (household_id is null or public.i_live_in(household_id))
  );

drop policy if exists events_host_updates on public.events;
create policy events_host_updates
  on public.events for update
  to authenticated
  using (host_id = (select auth.uid()))
  with check (
    host_id = (select auth.uid())
    and (household_id is null or public.i_live_in(household_id))
  );


-- ---------------------------------------------------------------------------
-- MP-058. Households: the owner row is made only by the creation trigger
-- (seat_household_owner). Everybody else comes in as a roommate, with the
-- flat's code or a flatmate's invite.
-- ---------------------------------------------------------------------------
drop policy if exists household_members_join_self on public.household_members;
revoke insert, update, truncate on public.household_members from anon, authenticated;

drop policy if exists households_read_if_member on public.households;
create policy households_read_if_member
  on public.households for select
  to authenticated
  using (owner_id = (select auth.uid()) or public.i_live_in(id));

drop policy if exists household_members_read on public.household_members;
create policy household_members_read
  on public.household_members for select
  to authenticated
  using (profile_id = (select auth.uid()) or public.i_live_in(household_id));

-- Nothing calls it any more: the policies above ask i_live_in instead.
drop function if exists public.is_household_member(uuid, uuid);

create or replace function public.join_household(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select h.id into v_household
  from public.households h
  where h.join_code = upper(btrim(p_code));

  if v_household is null then
    raise exception 'no flat has that code' using errcode = 'P0002';
  end if;

  insert into public.household_members (household_id, profile_id, role)
  values (v_household, v_user, 'roommate')
  on conflict (household_id, profile_id) do nothing;

  return v_household;
end;
$$;

create or replace function public.accept_household_invite(p_invite bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_household uuid;
  v_from uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select i.household_id, i.from_id into v_household, v_from
  from public.invites i
  where i.id = p_invite
    and i.to_id = v_user
    and i.household_id is not null
    and i.status = 'pending'
  for update;

  if v_household is null then
    raise exception 'no such invite' using errcode = 'P0002';
  end if;

  -- An invite from someone who has since moved out opens nothing.
  if not exists (
    select 1 from public.household_members m
    where m.household_id = v_household and m.profile_id = v_from
  ) then
    raise exception 'whoever asked no longer lives there' using errcode = 'P0002';
  end if;

  update public.invites
  set status = 'accepted', responded_at = now()
  where id = p_invite;

  insert into public.household_members (household_id, profile_id, role)
  values (v_household, v_user, 'roommate')
  on conflict (household_id, profile_id) do nothing;

  return v_household;
end;
$$;

revoke execute on function public.join_household(text) from public, anon;
revoke execute on function public.accept_household_invite(bigint) from public, anon;
grant execute on function public.join_household(text) to authenticated;
grant execute on function public.accept_household_invite(bigint) to authenticated;


-- ---------------------------------------------------------------------------
-- MP-059. save_states.level and .xp feed the ranking, so only the server
-- writes them. A player's save still saves: the trigger keeps the server's
-- values in place of whatever a player's write carried, rather than refusing
-- the whole write, so a client already out in the world that still sends
-- them keeps saving.
-- ---------------------------------------------------------------------------
create or replace function public.save_states_keep_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.level := 1;
      new.xp := 0;
    else
      new.level := old.level;
      new.xp := old.xp;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.save_states_keep_progress() from public, anon, authenticated;

drop trigger if exists save_states_keep_progress on public.save_states;
create trigger save_states_keep_progress
  before insert or update on public.save_states
  for each row execute function public.save_states_keep_progress();


-- ---------------------------------------------------------------------------
-- Sweep. Notifications: the reader marks them read; the words are the
-- server's. The policy's comment always said so; now the grants do.
-- ---------------------------------------------------------------------------
revoke insert, update, delete, truncate on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Sweep. A memory may name only an event its owner can see, so a public
-- memory cannot claim a party its owner was never at.
drop policy if exists memories_create_own on public.memories;
create policy memories_create_own
  on public.memories for insert
  to authenticated
  with check (
    profile_id = (select auth.uid())
    and (
      memories.event_id is null
      or exists (select 1 from public.events e where e.id = memories.event_id)
    )
  );

drop policy if exists memories_update_own on public.memories;
create policy memories_update_own
  on public.memories for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (
    profile_id = (select auth.uid())
    and (
      memories.event_id is null
      or exists (select 1 from public.events e where e.id = memories.event_id)
    )
  );

-- Sweep. Tables players only ever read. RLS already refuses every write
-- (none has a write policy); the grants now say the same, so a policy added
-- by mistake later cannot open them.
revoke insert, update, delete, truncate on
  public.wallets, public.ledger, public.shop_items, public.economy_settings,
  public.achievements, public.profile_achievements
  from anon, authenticated;


-- ---------------------------------------------------------------------------
-- The money test harness. 20261209034329 created public.__test_money() on
-- the live project; it was dropped there by hand, and 20261209034330 drops
-- it on a rebuild. That later file was never recorded on the live project,
-- so drop it here too: one migration that, applied anywhere, guarantees it
-- is gone.
-- ---------------------------------------------------------------------------
drop function if exists public.__test_money();
