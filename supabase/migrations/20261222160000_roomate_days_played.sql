-- streak_settings.pays MUST NOT BE SWITCHED ON: it pays the old wallet,
-- public.wallets, which play cannot spend. Who pays the purse in play is being
-- agreed with the backend.
--
-- ROOMATE: days played, a count that never falls (docs/DECISIONS.md, 22
-- December: "Days played are counted and never fall. Prizes come at total
-- days").
--
-- WRITTEN, NOT APPLIED, and the backend lane must review it before anybody
-- does. Nothing here goes to the hosted project without the founder's word.
--
-- Beside 20261214230000_roomate_daily_streaks.sql, which it does not edit.
-- That one kept days in a row and started again at one after two missed days.
--
--   * streaks.days_played is the total, and only goes up. current, best and
--     rest_week stay as they stood and are not written again.
--   * The same six rewards, once each, now by the total. The once-key is the
--     one there always was: streak_milestones (profile_id, milestone). Who was
--     paid one under the old rule has that row, and is never paid it again.
--   * Nothing is paid while streak_settings.pays is false, and it starts
--     false. The days still count. Once it is true, a player's next day pays
--     every milepost he has passed and not been paid for.
--
-- For the reviewer: this pays public.wallets and public.ledger, as the old
-- one did. If players' coins are on public.purses by then, this payment must
-- become the game server's, on a purse, with one intent id per milepost; and
-- players who have streak_milestones rows must not be offered those again.

alter table public.streaks add column days_played integer not null default 0;

-- An old row starts from the larger of its two counts. best is never less
-- than current (streaks_counts_sane), so that is best.
update public.streaks set days_played = greatest(best, current);

alter table public.streaks
  add constraint streaks_days_played_sane check (days_played >= 0);

comment on column public.streaks.days_played is
  'Real days played, in all. Only ever goes up.';

-- One row: whether the mileposts pay. Only the owner can change it.
create table public.streak_settings (
  only_row boolean primary key default true check (only_row),
  pays boolean not null default false
);

comment on table public.streak_settings is
  'Whether days-played mileposts pay coins. Off until money is live; no player can read or write it.';

insert into public.streak_settings default values;

alter table public.streak_settings enable row level security;
revoke all on public.streak_settings from public, anon, authenticated;

-- Count today. p_zone_minutes is the device's offset from UTC in minutes; it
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
  due record;
  new_ledger bigint;
  paid jsonb := '[]'::jsonb;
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

  -- Held to the end, so two calls at once cannot both count or both pay.
  select * into row_ from public.streaks s where s.profile_id = player for update;

  if row_.zone_minutes <> p_zone_minutes
     and (row_.zone_changed_day < 0 or utc_day - row_.zone_changed_day >= 7) then
    row_.zone_minutes := p_zone_minutes;
    row_.zone_changed_day := utc_day;
  end if;

  today := floor((extract(epoch from now()) + row_.zone_minutes * 60) / 86400)::integer;

  if today > row_.last_day then
    kept := true;
    row_.days_played := row_.days_played + 1;
    row_.last_day := today;

    if (select s.pays from public.streak_settings s) then
      for due in
        select m.days, m.reward
        from (values (3, 1500::bigint), (7, 4000::bigint), (14, 9000::bigint), (30, 20000::bigint), (60, 45000::bigint), (100, 80000::bigint)) as m (days, reward)
        where m.days <= row_.days_played
          and not exists (
            select 1 from public.streak_milestones done
            where done.profile_id = player and done.milestone = m.days
          )
        order by m.days
      loop
        perform 1 from public.wallets w where w.profile_id = player for update;
        update public.wallets set balance_minor = balance_minor + due.reward
        where profile_id = player;
        insert into public.ledger (profile_id, amount_minor, reason)
        values (player, due.reward, 'bonus')
        returning id into new_ledger;
        insert into public.streak_milestones (profile_id, milestone, reward_minor, ledger_id)
        values (player, due.days, due.reward, new_ledger);
        paid := paid || jsonb_build_object(
          'days', due.days, 'rewardMinor', due.reward, 'ledgerId', new_ledger);
      end loop;
    end if;
  end if;

  update public.streaks s set
    days_played = row_.days_played,
    last_day = row_.last_day,
    zone_minutes = row_.zone_minutes,
    zone_changed_day = row_.zone_changed_day
  where s.profile_id = player;

  return jsonb_build_object(
    'daysPlayed', row_.days_played,
    'lastDay', row_.last_day,
    'today', today,
    'kept', kept,
    'paid', paid,
    'balanceMinor', (select w.balance_minor from public.wallets w where w.profile_id = player)
  );
end;
$$;

comment on function public.keep_streak_day(integer) is
  'Count today as a day played. While streak_settings.pays is on, pays each milepost passed once, in the same transaction.';

-- create or replace keeps the grants; said again so this file stands alone.
revoke execute on function public.keep_streak_day(integer) from public, anon;
grant execute on function public.keep_streak_day(integer) to authenticated;
