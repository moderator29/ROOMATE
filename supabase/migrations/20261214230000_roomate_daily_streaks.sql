-- ROOMATE: the real-day streak (docs/design/PHONE-AND-STREAKS.md §6).
--
-- WRITTEN, NOT APPLIED. Nothing here goes to the hosted project without the
-- founder's word (coordinator ruling, 14 December night).
--
-- The day is the database's: now() in UTC, shifted by the player's saved
-- time zone, in whole days since 1970-01-01. The client never sends a date.
-- The rules are the same steps as packages/sim/src/streak/daily.ts
-- (`keepDay`), and the milestone table is checked against
-- packages/content/src/profile/dailyStreak.ts by
-- packages/sim/src/streak/daily.test.ts.
--
-- Players read their own rows and write nothing. keep_streak_day() is the
-- only writer: it advances the streak and pays any milestone through the
-- wallet and the ledger in the same transaction, once per milestone (the
-- unique key), and returns the ledger ids so the game announces a reward
-- only after it exists.

create table public.streaks (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  current integer not null default 0,
  best integer not null default 0,
  last_day integer not null default -1,
  rest_week integer not null default -1,
  zone_minutes integer not null default 0,
  zone_changed_day integer not null default -1,
  updated_at timestamptz not null default now(),
  constraint streaks_counts_sane check (current >= 0 and best >= current),
  constraint streaks_zone_real check (zone_minutes between -720 and 840)
);

comment on table public.streaks is
  'Real-day play streak. Written only by keep_streak_day(); players read their own.';

alter table public.streaks enable row level security;

create policy streaks_read_own
  on public.streaks for select
  to authenticated
  using ((select auth.uid()) = profile_id);

create trigger streaks_touch_updated_at
  before update on public.streaks
  for each row execute function public.touch_updated_at();

create table public.streak_milestones (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  milestone integer not null,
  reward_minor bigint not null,
  ledger_id bigint not null references public.ledger (id) on delete restrict,
  granted_at timestamptz not null default now(),
  primary key (profile_id, milestone),
  constraint streak_milestones_known check (milestone in (3, 7, 14, 30, 60, 100)),
  constraint streak_milestones_paid check (reward_minor > 0)
);

comment on table public.streak_milestones is
  'Each streak milestone a player was paid for, once (the primary key).';

alter table public.streak_milestones enable row level security;

create policy streak_milestones_read_own
  on public.streak_milestones for select
  to authenticated
  using ((select auth.uid()) = profile_id);

create index streak_milestones_ledger_idx on public.streak_milestones (ledger_id);

-- No policy writes either table, and no grant does: a write is refused
-- outright, not silently filtered to nothing.
revoke insert, update, delete, truncate on public.streaks from public, anon, authenticated;
revoke insert, update, delete, truncate on public.streak_milestones from public, anon, authenticated;
revoke all on public.streaks, public.streak_milestones from anon;

-- Keep today. p_zone_minutes is the device's offset from UTC in minutes; it
-- is saved on the first call and may change at most once a week after that,
-- so a clock trick cannot turn one real day into two.
create or replace function public.keep_streak_day(p_zone_minutes integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  player uuid := auth.uid();
  row_ public.streaks;
  utc_day integer := floor(extract(epoch from now()) / 86400)::integer;
  today integer;
  gap integer;
  missed_week integer;
  can_rest boolean;
  carries boolean;
  next_current integer;
  reward bigint;
  new_ledger bigint;
  paid jsonb := '[]'::jsonb;
  rested boolean := false;
  broke boolean := false;
  kept boolean := false;
begin
  if player is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if p_zone_minutes is null or p_zone_minutes not between -720 and 840 then
    raise exception 'no such time zone' using errcode = '22023';
  end if;

  insert into public.streaks (profile_id, zone_minutes)
  values (player, p_zone_minutes)
  on conflict (profile_id) do nothing;

  select * into row_ from public.streaks s where s.profile_id = player for update;

  if row_.zone_minutes <> p_zone_minutes
     and (row_.zone_changed_day < 0 or utc_day - row_.zone_changed_day >= 7) then
    row_.zone_minutes := p_zone_minutes;
    row_.zone_changed_day := utc_day;
  end if;

  today := floor((extract(epoch from now()) + row_.zone_minutes * 60) / 86400)::integer;

  if today > row_.last_day then
    kept := true;
    gap := case when row_.last_day < 0 then null else today - row_.last_day end;
    missed_week := floor((row_.last_day + 1)::numeric / 7)::integer;
    can_rest := gap = 2 and row_.rest_week <> missed_week;
    carries := gap = 1 or coalesce(can_rest, false);
    next_current := case when carries then row_.current + 1 else 1 end;
    rested := coalesce(can_rest, false);
    broke := not carries and row_.current > 0;
    if rested then
      row_.rest_week := missed_week;
    end if;
    row_.current := next_current;
    row_.best := greatest(row_.best, next_current);
    row_.last_day := today;

    reward := case next_current
      when 3 then 1500 when 7 then 4000 when 14 then 9000
      when 30 then 20000 when 60 then 45000 when 100 then 80000
      else null end;

    if reward is not null
       and not exists (
         select 1 from public.streak_milestones m
         where m.profile_id = player and m.milestone = next_current
       ) then
      perform 1 from public.wallets w where w.profile_id = player for update;
      update public.wallets set balance_minor = balance_minor + reward
      where profile_id = player;
      insert into public.ledger (profile_id, amount_minor, reason)
      values (player, reward, 'bonus')
      returning id into new_ledger;
      insert into public.streak_milestones (profile_id, milestone, reward_minor, ledger_id)
      values (player, next_current, reward, new_ledger);
      paid := jsonb_build_array(jsonb_build_object(
        'days', next_current, 'rewardMinor', reward, 'ledgerId', new_ledger));
    end if;
  end if;

  update public.streaks s set
    current = row_.current,
    best = row_.best,
    last_day = row_.last_day,
    rest_week = row_.rest_week,
    zone_minutes = row_.zone_minutes,
    zone_changed_day = row_.zone_changed_day
  where s.profile_id = player;

  return jsonb_build_object(
    'current', row_.current,
    'best', row_.best,
    'lastDay', row_.last_day,
    'restWeek', row_.rest_week,
    'today', today,
    'kept', kept,
    'rested', rested,
    'broke', broke,
    'paid', paid,
    'balanceMinor', (select w.balance_minor from public.wallets w where w.profile_id = player)
  );
end;
$$;

comment on function public.keep_streak_day(integer) is
  'Keep today in the player''s real-day streak; pays a milestone once, in the same transaction.';

-- Called by the game server with the player's own token when they finish a
-- game day in the flat. A signed-in player could also call it directly and
-- keep a day without playing; the payout is bounded (each milestone once)
-- and closing that needs the service role on the game server, which is the
-- founder's key to give (docs/DECISIONS.md, 14 December night).
revoke execute on function public.keep_streak_day(integer) from public, anon;
grant execute on function public.keep_streak_day(integer) to authenticated;
