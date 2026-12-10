-- ROOMATE: who a player is.
-- One row per account. Created automatically when auth.users gains a row,
-- so a player exists the moment they sign in and never has a half state.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text unique,
  display_name text not null default 'New Roommate',
  character_id text,
  personality text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz,
  constraint profiles_handle_shape check (
    handle is null or handle ~ '^[a-z0-9_]{3,20}$'
  ),
  constraint profiles_display_name_len check (
    char_length(display_name) between 1 and 32
  ),
  constraint profiles_personality_known check (
    personality is null
    or personality in ('chill', 'messy', 'hustler', 'nightowl')
  )
);

comment on table public.profiles is
  'One row per account. handle is the stable public name; display_name is shown.';

alter table public.profiles enable row level security;

-- Anyone signed in may read a profile: this is how a friend list, a
-- household and a leaderboard show a name at all. Nothing sensitive lives
-- here by design.
create policy profiles_read_all
  on public.profiles for select
  to authenticated
  using (true);

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert policy and no delete policy on purpose. The trigger below
-- creates the row; deletion follows the auth user away by cascade.

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, 'New Roommate')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
