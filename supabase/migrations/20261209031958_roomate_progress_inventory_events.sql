-- ROOMATE: what a player has done, owns, and will remember.

-- Where the game was left. One row per profile. The jsonb is the sim's own
-- save blob; the columns beside it are the things we query or rank by, so a
-- leaderboard never has to open the blob.
create table public.save_states (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  level integer not null default 1,
  xp integer not null default 0,
  day integer not null default 1,
  district text,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint save_states_level_sane check (level between 1 and 999),
  constraint save_states_xp_sane check (xp >= 0),
  constraint save_states_day_sane check (day >= 1)
);

comment on table public.save_states is
  'Where the game was left. Columns are what we rank and filter by; the
   jsonb holds the sim blob and is never queried into.';

alter table public.save_states enable row level security;

create policy save_states_read_own
  on public.save_states for select
  to authenticated
  using ((select auth.uid()) = profile_id);

create policy save_states_write_own
  on public.save_states for insert
  to authenticated
  with check ((select auth.uid()) = profile_id);

create policy save_states_update_own
  on public.save_states for update
  to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

create trigger save_states_touch_updated_at
  before update on public.save_states
  for each row execute function public.touch_updated_at();

-- Level and xp are read for a ranking across players, so index them.
create index save_states_rank_idx on public.save_states (level desc, xp desc);


-- The catalogue of things that can be achieved. Tuning data, not user data:
-- everyone may read it, nobody signed in may write it.
create table public.achievements (
  id text primary key,
  name text not null,
  blurb text not null,
  points integer not null default 10,
  sort_order integer not null default 0,
  constraint achievements_points_sane check (points between 0 and 1000)
);

alter table public.achievements enable row level security;

create policy achievements_read_all
  on public.achievements for select
  to authenticated
  using (true);


create table public.profile_achievements (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (profile_id, achievement_id)
);

create index profile_achievements_achievement_idx
  on public.profile_achievements (achievement_id);

alter table public.profile_achievements enable row level security;

-- Earned achievements are public, so a friend's profile can show them.
create policy profile_achievements_read_all
  on public.profile_achievements for select
  to authenticated
  using (true);

-- No insert policy for `authenticated`: the server awards these. A player
-- who could award their own would make the whole thing meaningless.


-- What a player owns. Count rather than a row per copy, because the game
-- asks "how many" far more often than it asks "which one".
create table public.inventory (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null,
  count integer not null default 1,
  equipped boolean not null default false,
  acquired_at timestamptz not null default now(),
  primary key (profile_id, item_id),
  constraint inventory_count_positive check (count > 0)
);

alter table public.inventory enable row level security;

create policy inventory_read_own
  on public.inventory for select
  to authenticated
  using ((select auth.uid()) = profile_id);

-- A player may change what is WORN, because that costs nothing. What they
-- OWN is bought through the server, so there is no insert or delete policy.
create policy inventory_equip_own
  on public.inventory for update
  to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);


-- Something happening somewhere, that people are asked to.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  household_id uuid references public.households (id) on delete cascade,
  title text not null,
  blurb text,
  kind text not null default 'party',
  starts_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint events_title_len check (char_length(title) between 1 and 60),
  constraint events_kind_known check (
    kind in ('party', 'dinner', 'visit', 'competition', 'performance', 'market')
  )
);

create index events_host_idx on public.events (host_id);
create index events_household_idx on public.events (household_id);
create index events_starts_idx on public.events (starts_at);

alter table public.events enable row level security;

create policy events_create_own
  on public.events for insert
  to authenticated
  with check (host_id = (select auth.uid()));

create policy events_host_updates
  on public.events for update
  to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()));

create policy events_host_deletes
  on public.events for delete
  to authenticated
  using (host_id = (select auth.uid()));


create table public.invites (
  id bigint generated always as identity primary key,
  event_id uuid references public.events (id) on delete cascade,
  household_id uuid references public.households (id) on delete cascade,
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint invites_not_self check (from_id <> to_id),
  constraint invites_status_known check (
    status in ('pending', 'accepted', 'declined', 'withdrawn')
  ),
  constraint invites_points_somewhere check (
    event_id is not null or household_id is not null
  )
);

create index invites_to_idx on public.invites (to_id, status);
create index invites_from_idx on public.invites (from_id);
create index invites_event_idx on public.invites (event_id);
create index invites_household_idx on public.invites (household_id);

alter table public.invites enable row level security;

create policy invites_read_own
  on public.invites for select
  to authenticated
  using ((select auth.uid()) in (from_id, to_id));

create policy invites_send
  on public.invites for insert
  to authenticated
  with check (
    from_id = (select auth.uid())
    and status = 'pending'
  );

-- The person invited answers; the sender may withdraw. Both are updates,
-- so both sides may update, and the status check keeps it honest.
create policy invites_respond
  on public.invites for update
  to authenticated
  using ((select auth.uid()) in (from_id, to_id))
  with check ((select auth.uid()) in (from_id, to_id));

-- An event may be read by its host and by anybody holding an invite to it.
create policy events_read_if_invited
  on public.events for select
  to authenticated
  using (
    host_id = (select auth.uid())
    or exists (
      select 1 from public.invites i
      where i.event_id = events.id
        and i.to_id = (select auth.uid())
    )
  );


-- A moment worth keeping. The image itself lives in Storage; this is the
-- record of it, so a character can refer to something that really happened.
create table public.memories (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'photo',
  caption text,
  image_path text,
  event_id uuid references public.events (id) on delete set null,
  taken_at timestamptz not null default now(),
  is_private boolean not null default true,
  constraint memories_caption_len check (
    caption is null or char_length(caption) <= 140
  ),
  constraint memories_kind_known check (
    kind in ('photo', 'milestone', 'party', 'friendship', 'achievement')
  )
);

create index memories_profile_taken_idx
  on public.memories (profile_id, taken_at desc);
create index memories_event_idx on public.memories (event_id);

alter table public.memories enable row level security;

-- Yours always; someone else's only when they chose to share it.
create policy memories_read_own_or_shared
  on public.memories for select
  to authenticated
  using (
    profile_id = (select auth.uid())
    or is_private = false
  );

create policy memories_create_own
  on public.memories for insert
  to authenticated
  with check (profile_id = (select auth.uid()));

create policy memories_update_own
  on public.memories for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy memories_delete_own
  on public.memories for delete
  to authenticated
  using (profile_id = (select auth.uid()));
