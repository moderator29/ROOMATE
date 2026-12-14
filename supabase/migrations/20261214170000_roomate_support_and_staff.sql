-- ROOMATE: help, support tickets, staff roles and the audit log.
--
-- The founder, 14 December: "Do not make a button that only displays a
-- success message without saving the report." "Use permission checks on the
-- server, not merely hidden frontend buttons." "Record sensitive actions in
-- audit logs. Make it clear who performed an action, when it happened and
-- what changed." "Do not give every moderator full administrator access."
--
-- So:
--
-- * A player writes a ticket only through submit_support_ticket, which
--   checks who they are, the shape of what they sent and how often they
--   have sent it. They read their own tickets and the public history of
--   each one (opened, status changes, replies), and nobody else's.
-- * Staff are rows in staff_members with one of five roles, the ones the
--   founder listed on 14 December (master directive, section 19): super
--   administrator, administrator, moderator, support and community manager.
--   What a role may do is two functions, staff_role_can (actions) and
--   staff_role_handles (which tickets), read by every policy and every staff
--   function. The browser may hide a button; this is what refuses.
-- * Every staff action that changes something, or reads a player's private
--   records, writes a line to staff_audit_log: who, in which role, when,
--   what, and the before and after. Only an administrator reads it, and
--   nobody can edit or delete a line of it through the API.
--
-- There are no insert, update or delete policies on any table here. Every
-- write goes through a security definer function with an empty search path.
--
-- The first super administrator cannot be made through the API, on purpose:
-- it is one insert run by the project owner in the SQL editor
-- (docs/design/ADMIN.md).

-- ---------------------------------------------------------------------------
-- Staff and what each role may do
-- ---------------------------------------------------------------------------

create table public.staff_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  constraint staff_members_role_known check (
    role in ('super_admin', 'admin', 'moderator', 'support', 'community_manager')
  )
);

comment on table public.staff_members is
  'Who is staff, in which one role. Written only by staff_grant_role / staff_revoke_role.';

alter table public.staff_members enable row level security;

-- One function answers "may this role do this". Granular on purpose, with
-- clear boundaries:
--
--   community_manager  answers questions and feedback; no player records
--   support            every ticket but reports about another player
--   moderator          every ticket, reports about players included
--   admin              all of that, the economy, the audit log, and staff
--                      below administrator
--   super_admin        all of that, and administrators themselves
create or replace function public.staff_role_can(p_role text, p_permission text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(case p_permission
    when 'tickets.read' then
      p_role in ('community_manager', 'support', 'moderator', 'admin', 'super_admin')
    when 'tickets.update' then
      p_role in ('community_manager', 'support', 'moderator', 'admin', 'super_admin')
    when 'players.read' then p_role in ('support', 'moderator', 'admin', 'super_admin')
    when 'economy.read' then p_role in ('admin', 'super_admin')
    when 'audit.read' then p_role in ('admin', 'super_admin')
    when 'staff.manage' then p_role in ('admin', 'super_admin')
    else false
  end, false)
$$;

-- Which tickets a role works on. A report about another player's behaviour
-- reaches only moderators and above; a community manager sees the
-- questions and the feedback, not the bug queue or anyone's conduct.
create or replace function public.staff_role_handles(p_role text, p_kind text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(case p_role
    when 'super_admin' then true
    when 'admin' then true
    when 'moderator' then true
    when 'support' then p_kind <> 'behaviour'
    when 'community_manager' then p_kind in ('question', 'feedback')
    else false
  end, false)
$$;

-- Which roles a role may hand out or take away. An administrator manages
-- the team below them; only a super administrator makes or removes an
-- administrator.
create or replace function public.staff_role_manages(p_role text, p_target text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(case p_role
    when 'super_admin' then
      p_target in ('super_admin', 'admin', 'moderator', 'support', 'community_manager')
    when 'admin' then p_target in ('moderator', 'support', 'community_manager')
    else false
  end, false)
$$;

-- The caller's role, or null. Security definer so a policy can ask it
-- without the caller being able to read staff_members wholesale.
create or replace function public.staff_role_of_caller()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.staff_members m where m.user_id = (select auth.uid())
$$;

create or replace function public.staff_can(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.staff_role_can(public.staff_role_of_caller(), p_permission), false)
$$;

create or replace function public.staff_handles(p_kind text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.staff_role_handles(public.staff_role_of_caller(), p_kind), false)
$$;

-- A staff member sees their own row, which is how the game knows to show
-- the admin screen at all. An administrator sees every row.
create policy staff_members_read_own_or_manage
  on public.staff_members for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.staff_can('staff.manage')));

-- ---------------------------------------------------------------------------
-- The audit log
-- ---------------------------------------------------------------------------

create table public.staff_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references auth.users (id) on delete set null,
  actor_role text not null,
  action text not null,
  target_kind text not null,
  target_id text not null,
  before jsonb,
  after jsonb,
  constraint staff_audit_log_action_len check (char_length(action) between 1 and 60)
);

comment on table public.staff_audit_log is
  'Every sensitive staff action: who, in which role, when, what, before and after. Append only.';

alter table public.staff_audit_log enable row level security;

create policy staff_audit_log_read_admin
  on public.staff_audit_log for select
  to authenticated
  using ((select public.staff_can('audit.read')));

create index staff_audit_log_at on public.staff_audit_log (at desc);

-- Not callable through the API: only the staff functions below write here.
create or replace function public.staff_audit(
  p_action text,
  p_target_kind text,
  p_target_id text,
  p_before jsonb,
  p_after jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.staff_audit_log (actor_id, actor_role, action, target_kind, target_id, before, after)
  values (
    (select auth.uid()),
    coalesce(public.staff_role_of_caller(), 'none'),
    p_action,
    p_target_kind,
    p_target_id,
    p_before,
    p_after
  )
$$;

-- ---------------------------------------------------------------------------
-- Support tickets
-- ---------------------------------------------------------------------------

create table public.support_tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  summary text not null,
  detail text not null default '',
  -- What the game knew when the player pressed send, only the fields they
  -- agreed to share: version, device class, place, interaction. Never a
  -- balance, a token or anything typed elsewhere.
  context jsonb not null default '{}'::jsonb,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_tickets_kind_known check (
    kind in ('bug', 'interaction', 'visual', 'question', 'feedback', 'behaviour', 'assistance')
  ),
  constraint support_tickets_status_known check (
    status in ('open', 'in_review', 'waiting_on_player', 'resolved', 'closed')
  ),
  constraint support_tickets_summary_len check (char_length(summary) between 3 and 120),
  constraint support_tickets_detail_len check (char_length(detail) <= 2000),
  constraint support_tickets_context_object check (jsonb_typeof(context) = 'object'),
  constraint support_tickets_context_size check (octet_length(context::text) <= 4096)
);

comment on table public.support_tickets is
  'Help requests and reports. Written only by submit_support_ticket and staff_set_ticket_status.';

alter table public.support_tickets enable row level security;

-- The player reads their own. Staff read the part of the queue their role
-- works on (staff_role_handles).
create policy support_tickets_read
  on public.support_tickets for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or ((select public.staff_can('tickets.read')) and public.staff_handles(kind))
  );

create index support_tickets_user on public.support_tickets (user_id, created_at desc);
create index support_tickets_queue on public.support_tickets (status, created_at);

create trigger support_tickets_touch_updated_at
  before update on public.support_tickets
  for each row execute function public.touch_updated_at();

-- The public history of a ticket: what the player is shown under it.
create table public.support_ticket_events (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references public.support_tickets (id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null,
  from_status text,
  to_status text,
  note text not null default '',
  by_staff boolean not null default false,
  constraint support_ticket_events_kind_known check (kind in ('opened', 'status', 'reply')),
  constraint support_ticket_events_note_len check (char_length(note) <= 1000)
);

alter table public.support_ticket_events enable row level security;

create policy support_ticket_events_read
  on public.support_ticket_events for select
  to authenticated
  using (
    exists (select 1 from public.support_tickets t where t.id = ticket_id)
  );

create index support_ticket_events_ticket on public.support_ticket_events (ticket_id, at);

-- ---------------------------------------------------------------------------
-- The player's side
-- ---------------------------------------------------------------------------

create or replace function public.submit_support_ticket(
  p_kind text,
  p_summary text,
  p_detail text,
  p_context jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_summary text := btrim(coalesce(p_summary, ''));
  v_detail text := btrim(coalesce(p_detail, ''));
  v_context jsonb := coalesce(p_context, '{}'::jsonb);
  v_id bigint;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in
    ('bug', 'interaction', 'visual', 'question', 'feedback', 'behaviour', 'assistance') then
    raise exception 'unknown kind' using errcode = '22023';
  end if;
  if char_length(v_summary) < 3 or char_length(v_summary) > 120 then
    raise exception 'summary length' using errcode = '22023';
  end if;
  if char_length(v_detail) > 2000 then
    raise exception 'detail length' using errcode = '22023';
  end if;
  if jsonb_typeof(v_context) <> 'object' or octet_length(v_context::text) > 4096 then
    raise exception 'context shape' using errcode = '22023';
  end if;
  -- A flood guard, not a quota a real player meets: five in an hour.
  if (
    select count(*) from public.support_tickets t
    where t.user_id = v_user and t.created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'too many' using errcode = 'P0001', hint = 'rate';
  end if;

  insert into public.support_tickets (user_id, kind, summary, detail, context)
  values (v_user, p_kind, v_summary, v_detail, v_context)
  returning id into v_id;

  insert into public.support_ticket_events (ticket_id, kind, to_status)
  values (v_id, 'opened', 'open');

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- The staff side
-- ---------------------------------------------------------------------------

create or replace function public.staff_set_ticket_status(
  p_ticket bigint,
  p_status text,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ticket public.support_tickets;
  v_note text := btrim(coalesce(p_note, ''));
begin
  if not public.staff_can('tickets.update') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into v_ticket from public.support_tickets where id = p_ticket for update;
  if not found then
    raise exception 'no such ticket' using errcode = 'P0002';
  end if;
  if not public.staff_handles(v_ticket.kind) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in
    ('open', 'in_review', 'waiting_on_player', 'resolved', 'closed') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  if char_length(v_note) > 1000 then
    raise exception 'note length' using errcode = '22023';
  end if;
  if p_status = v_ticket.status and v_note = '' then
    raise exception 'nothing to change' using errcode = '22023';
  end if;

  if p_status <> v_ticket.status then
    update public.support_tickets set status = p_status where id = p_ticket;
    insert into public.support_ticket_events (ticket_id, kind, from_status, to_status, note, by_staff)
    values (p_ticket, 'status', v_ticket.status, p_status, v_note, true);
  else
    insert into public.support_ticket_events (ticket_id, kind, note, by_staff)
    values (p_ticket, 'reply', v_note, true);
  end if;

  perform public.staff_audit(
    'ticket.status',
    'support_ticket',
    p_ticket::text,
    jsonb_build_object('status', v_ticket.status),
    jsonb_build_object('status', p_status, 'note', v_note)
  );
end;
$$;

-- What needs attention, from real rows only.
create or replace function public.staff_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role text := public.staff_role_of_caller();
  v_result jsonb;
begin
  if not public.staff_can('tickets.read') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'role', v_role,
    'byStatus', coalesce((
      select jsonb_object_agg(status, n) from (
        select t.status, count(*) as n from public.support_tickets t
        where public.staff_role_handles(v_role, t.kind)
        group by t.status
      ) s
    ), '{}'::jsonb),
    'byKindOpen', coalesce((
      select jsonb_object_agg(kind, n) from (
        select t.kind, count(*) as n from public.support_tickets t
        where t.status in ('open', 'in_review') and public.staff_role_handles(v_role, t.kind)
        group by t.kind
      ) k
    ), '{}'::jsonb),
    'oldestOpenAt', (
      select min(t.created_at) from public.support_tickets t
      where t.status = 'open' and public.staff_role_handles(v_role, t.kind)
    ),
    'players', (select count(*) from public.profiles)
  ) into v_result;
  return v_result;
end;
$$;

-- Player search: a name or handle in, public profile fields out. Logged,
-- because it is staff looking a player up.
create or replace function public.staff_find_players(p_query text)
returns table (id uuid, handle text, display_name text, created_at timestamptz, last_seen_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_query text := btrim(coalesce(p_query, ''));
begin
  if not public.staff_can('players.read') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if char_length(v_query) < 2 or char_length(v_query) > 40 then
    raise exception 'query length' using errcode = '22023';
  end if;
  perform public.staff_audit('players.search', 'query', v_query, null, null);
  return query
    select p.id, p.handle, p.display_name, p.created_at, p.last_seen_at
    from public.profiles p
    where p.handle ilike '%' || replace(replace(v_query, '%', ''), '_', '\_') || '%'
       or p.display_name ilike '%' || replace(replace(v_query, '%', ''), '_', '\_') || '%'
    order by p.handle nulls last
    limit 25;
end;
$$;

-- Economy oversight: read only, administrators only, logged. Totals and the last
-- day's movements by reason; one player's recent ledger on request.
create or replace function public.staff_economy_overview()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.staff_can('economy.read') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'wallets', (select count(*) from public.wallets),
    'totalMinor', (select coalesce(sum(w.balance_minor), 0) from public.wallets w),
    'lastDayByReason', coalesce((
      select jsonb_object_agg(reason, jsonb_build_object('count', n, 'sumMinor', s)) from (
        select l.reason, count(*) as n, sum(l.amount_minor) as s
        from public.ledger l
        where l.created_at > now() - interval '1 day'
        group by l.reason
      ) r
    ), '{}'::jsonb)
  ) into v_result;
  perform public.staff_audit('economy.overview', 'economy', 'all', null, null);
  return v_result;
end;
$$;

create or replace function public.staff_player_ledger(p_player uuid)
returns table (id bigint, amount_minor bigint, reason text, counterparty_id uuid, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.staff_can('economy.read') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform public.staff_audit('economy.ledger', 'player', p_player::text, null, null);
  return query
    select l.id, l.amount_minor, l.reason, l.counterparty_id, l.created_at
    from public.ledger l
    where l.profile_id = p_player
    order by l.created_at desc
    limit 100;
end;
$$;

-- Who is staff. An administrator manages the roles below them, a super
-- administrator manages everyone, and there is always one super
-- administrator left.
create or replace function public.staff_grant_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mine text := public.staff_role_of_caller();
  v_before text;
begin
  if not public.staff_can('staff.manage') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_role is null
    or p_role not in ('super_admin', 'admin', 'moderator', 'support', 'community_manager') then
    raise exception 'unknown role' using errcode = '22023';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then
    raise exception 'no such player' using errcode = 'P0002';
  end if;
  select m.role into v_before from public.staff_members m where m.user_id = p_user for update;
  if not public.staff_role_manages(v_mine, p_role)
    or (v_before is not null and not public.staff_role_manages(v_mine, v_before)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_before = 'super_admin' and p_role <> 'super_admin'
    and (select count(*) from public.staff_members m where m.role = 'super_admin') <= 1 then
    raise exception 'last super admin' using errcode = 'P0001';
  end if;
  insert into public.staff_members (user_id, role, granted_by)
  values (p_user, p_role, (select auth.uid()))
  on conflict (user_id) do update
    set role = excluded.role, granted_by = excluded.granted_by, granted_at = now();
  perform public.staff_audit(
    'staff.grant', 'user', p_user::text,
    case when v_before is null then null else jsonb_build_object('role', v_before) end,
    jsonb_build_object('role', p_role)
  );
end;
$$;

create or replace function public.staff_revoke_role(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before text;
begin
  if not public.staff_can('staff.manage') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select m.role into v_before from public.staff_members m where m.user_id = p_user for update;
  if v_before is null then
    raise exception 'not staff' using errcode = 'P0002';
  end if;
  if not public.staff_role_manages(public.staff_role_of_caller(), v_before) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_before = 'super_admin'
    and (select count(*) from public.staff_members m where m.role = 'super_admin') <= 1 then
    raise exception 'last super admin' using errcode = 'P0001';
  end if;
  delete from public.staff_members where user_id = p_user;
  perform public.staff_audit(
    'staff.revoke', 'user', p_user::text, jsonb_build_object('role', v_before), null
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke execute on function public.staff_role_can(text, text) from public, anon, authenticated;
revoke execute on function public.staff_role_handles(text, text) from public, anon, authenticated;
revoke execute on function public.staff_role_manages(text, text) from public, anon, authenticated;
revoke execute on function public.staff_handles(text) from public, anon;
revoke execute on function public.staff_role_of_caller() from public, anon, authenticated;
revoke execute on function public.staff_can(text) from public, anon;
revoke execute on function public.staff_audit(text, text, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.submit_support_ticket(text, text, text, jsonb) from public, anon;
revoke execute on function public.staff_set_ticket_status(bigint, text, text) from public, anon;
revoke execute on function public.staff_overview() from public, anon;
revoke execute on function public.staff_find_players(text) from public, anon;
revoke execute on function public.staff_economy_overview() from public, anon;
revoke execute on function public.staff_player_ledger(uuid) from public, anon;
revoke execute on function public.staff_grant_role(uuid, text) from public, anon;
revoke execute on function public.staff_revoke_role(uuid) from public, anon;

-- staff_can is granted so the policies above can call it as the caller.
grant execute on function public.staff_can(text) to authenticated;
grant execute on function public.staff_handles(text) to authenticated;
grant execute on function public.submit_support_ticket(text, text, text, jsonb) to authenticated;
grant execute on function public.staff_set_ticket_status(bigint, text, text) to authenticated;
grant execute on function public.staff_overview() to authenticated;
grant execute on function public.staff_find_players(text) to authenticated;
grant execute on function public.staff_economy_overview() to authenticated;
grant execute on function public.staff_player_ledger(uuid) to authenticated;
grant execute on function public.staff_grant_role(uuid, text) to authenticated;
grant execute on function public.staff_revoke_role(uuid) to authenticated;

-- Reads go through RLS; writes have no path but the functions.
revoke insert, update, delete, truncate on public.staff_members from anon, authenticated;
revoke insert, update, delete, truncate on public.staff_audit_log from anon, authenticated;
revoke insert, update, delete, truncate on public.support_tickets from anon, authenticated;
revoke insert, update, delete, truncate on public.support_ticket_events from anon, authenticated;
revoke all on public.staff_members, public.staff_audit_log, public.support_tickets,
  public.support_ticket_events from anon;
grant select on public.staff_members, public.staff_audit_log, public.support_tickets,
  public.support_ticket_events to authenticated;
