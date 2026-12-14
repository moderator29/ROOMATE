-- ROOMATE: what the staff screens read (the staff page, /admin.html).
--
-- * staff_me tells the page which role the caller holds and what it may do,
--   from the same staff_role_can every policy uses, so the screen never
--   keeps its own copy of the rules.
-- * staff_list names the team for an administrator.
--
-- The copilot's switch and usage are 20261214190000_roomate_copilot_controls.sql
-- (Lane 24b); this file adds nothing to them.

-- ---------------------------------------------------------------------------
-- What the caller is, for the admin screen
-- ---------------------------------------------------------------------------

create or replace function public.staff_me()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when r.role is null then null else jsonb_build_object(
    'role', r.role,
    'can', (
      select jsonb_object_agg(p, public.staff_role_can(r.role, p))
      from unnest(array[
        'tickets.read', 'tickets.update', 'players.read', 'economy.read',
        'audit.read', 'staff.manage', 'copilot.read', 'copilot.manage'
      ]) as p
    )
  ) end
  from (select public.staff_role_of_caller() as role) r
$$;

create or replace function public.staff_list()
returns table (user_id uuid, role text, handle text, display_name text, granted_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.staff_can('staff.manage') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select m.user_id, m.role, p.handle, coalesce(p.display_name, ''), m.granted_at
    from public.staff_members m
    left join public.profiles p on p.id = m.user_id
    order by case m.role
      when 'super_admin' then 0 when 'admin' then 1 when 'moderator' then 2
      when 'support' then 3 else 4 end,
      m.granted_at;
end;
$$;


revoke execute on function public.staff_me() from public, anon;
revoke execute on function public.staff_list() from public, anon;
grant execute on function public.staff_me() to authenticated;
grant execute on function public.staff_list() to authenticated;
