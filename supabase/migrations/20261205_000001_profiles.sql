-- ROOMATE player profiles.
--
-- One row per player, created by the client after anonymous sign-in. Row level
-- security is on from the first migration: a player reads and writes their own
-- row and nobody else's, and there is no public read.
--
-- Two shapes here are deliberate groundwork, not features:
--   * `home_location` names where in the world a player lives. Stage 0 has one
--     place, the demo flat, and every row says so.
--   * money is `balance_minor` (an integer, never a float) plus `currency`, a
--     three-letter code that is always 'RMC': the invented in-game Coin. No
--     real currency, no currency symbol, no exchange.
--
-- Not applied yet: creating the Supabase project needs an approval this
-- session does not have. See docs/DEPLOY.md.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  character_id text not null check (character_id in ('boss', 'billpayer', 'freeloader', 'ghost')),
  personality text not null default 'easygoing',
  home_location text not null default 'flat-3b',
  balance_minor integer not null default 0 check (balance_minor >= 0),
  currency char(3) not null default 'RMC' check (currency = 'RMC'),
  level integer not null default 1 check (level >= 1),
  xp integer not null default 0 check (xp >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.balance_minor is 'In-game Coins, minor units. Never a real currency.';
comment on column public.profiles.home_location is 'Where this raccoon lives. Stage 0: flat-3b.';

alter table public.profiles enable row level security;

create policy "profiles are readable by their owner"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "a player creates only their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "a player updates only their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();
