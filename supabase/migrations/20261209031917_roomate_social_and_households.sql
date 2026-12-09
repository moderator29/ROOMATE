-- ROOMATE: friends, and sharing a flat with them.
--
-- This is the multiplayer backbone: be someone's friend, invite them, share
-- a household, and let the right people through the door.

create table public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint friendships_not_self check (requester_id <> addressee_id),
  constraint friendships_status_known check (
    status in ('pending', 'accepted', 'blocked')
  )
);

comment on table public.friendships is
  'One row per pair, in either direction. The unique index below stops a
   second row being created the other way round.';

create unique index friendships_pair_idx on public.friendships (
  least(requester_id, addressee_id),
  greatest(requester_id, addressee_id)
);

create index friendships_addressee_idx on public.friendships (addressee_id);

alter table public.friendships enable row level security;

create policy friendships_read_own
  on public.friendships for select
  to authenticated
  using (
    (select auth.uid()) in (requester_id, addressee_id)
  );

-- You may ask. You may not create a friendship on someone else's behalf.
create policy friendships_request
  on public.friendships for insert
  to authenticated
  with check (
    (select auth.uid()) = requester_id
    and status = 'pending'
  );

-- Only the person who was asked may answer.
create policy friendships_respond
  on public.friendships for update
  to authenticated
  using ((select auth.uid()) = addressee_id)
  with check ((select auth.uid()) = addressee_id);

-- Either side may walk away.
create policy friendships_remove
  on public.friendships for delete
  to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));


create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'The Flat',
  owner_id uuid not null references public.profiles (id) on delete cascade,
  join_code text not null unique,
  district text,
  created_at timestamptz not null default now(),
  constraint households_name_len check (char_length(name) between 1 and 40),
  constraint households_join_code_shape check (join_code ~ '^[A-Z0-9]{6}$')
);

comment on table public.households is
  'A shared flat. join_code is what a friend types to come and live here.';

create index households_owner_idx on public.households (owner_id);

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'roommate',
  joined_at timestamptz not null default now(),
  primary key (household_id, profile_id),
  constraint household_members_role_known check (
    role in ('owner', 'roommate', 'guest')
  )
);

create index household_members_profile_idx
  on public.household_members (profile_id);

-- A policy on households that reads household_members, and a policy on
-- household_members that reads households, is infinite recursion. This
-- function is security definer so it runs outside RLS and breaks the loop.
create or replace function public.is_household_member(
  the_household uuid,
  the_profile uuid
)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = the_household
      and m.profile_id = the_profile
  );
$$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;

create policy households_read_if_member
  on public.households for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_household_member(id, (select auth.uid()))
  );

create policy households_create_own
  on public.households for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

create policy households_owner_updates
  on public.households for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy households_owner_deletes
  on public.households for delete
  to authenticated
  using (owner_id = (select auth.uid()));

create policy household_members_read
  on public.household_members for select
  to authenticated
  using (
    profile_id = (select auth.uid())
    or public.is_household_member(household_id, (select auth.uid()))
  );

-- You add yourself; the server or the owner adds anybody else.
create policy household_members_join_self
  on public.household_members for insert
  to authenticated
  with check (profile_id = (select auth.uid()));

create policy household_members_leave
  on public.household_members for delete
  to authenticated
  using (profile_id = (select auth.uid()));

-- The owner becomes a member of their own flat automatically.
create or replace function public.seat_household_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.household_members (household_id, profile_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (household_id, profile_id) do nothing;
  return new;
end;
$$;

create trigger households_seat_owner
  after insert on public.households
  for each row execute function public.seat_household_owner();
