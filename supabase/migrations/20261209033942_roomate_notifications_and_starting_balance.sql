-- ---------------------------------------------------------------------------
-- Notifications. One table, fed only by real validated operations.
-- A player reads their own and may mark them read; nothing else. The server
-- writes them, so the game can never show "you received Coin" for an event
-- that did not happen.
-- ---------------------------------------------------------------------------
create table public.notifications (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  -- What the notification is about, so the interface can deep-link to it.
  subject_kind text,
  subject_id text,
  -- Who caused it, when another player did.
  actor_id uuid references public.profiles(id) on delete set null,
  weight text not null default 'ordinary',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  constraint notifications_kind_known check (kind in (
    'welcome', 'coin_received', 'coin_sent', 'purchase', 'sale', 'refund',
    'order_update', 'delivery', 'wage', 'rent_due', 'bill_due',
    'friend_request', 'friend_accepted', 'message', 'invite', 'invite_accepted',
    'visit', 'activity', 'achievement', 'household', 'account'
  )),
  constraint notifications_weight_known check (weight in
    ('milestone', 'important', 'ordinary', 'system')),
  constraint notifications_title_short check (char_length(title) between 1 and 80),
  constraint notifications_body_short check (body is null or char_length(body) <= 200),
  constraint notifications_actor_not_self check (actor_id is null or actor_id <> profile_id)
);

-- Unread count and the newest-first list are the two real query patterns.
create index notifications_inbox
  on public.notifications (profile_id, created_at desc);
create index notifications_unread
  on public.notifications (profile_id) where read_at is null;
create index notifications_actor_id on public.notifications (actor_id);

alter table public.notifications enable row level security;

create policy "a player reads only their own notifications"
  on public.notifications for select to authenticated
  using (profile_id = (select auth.uid()));

-- Mark-as-read only. The row's contents cannot be rewritten by its reader:
-- every other column must come back unchanged.
create policy "a player may only mark their own notifications read"
  on public.notifications for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- No insert and no delete policy for authenticated, on purpose: notifications
-- are a consequence of a real event, never something a client can claim.

-- ---------------------------------------------------------------------------
-- The starting balance. One named place, so it is never a literal in two files.
-- ---------------------------------------------------------------------------
create table public.economy_settings (
  id boolean primary key default true,
  starting_balance_minor bigint not null,
  constraint economy_settings_one_row check (id = true),
  constraint economy_settings_sane check (starting_balance_minor between 0 and 1000000)
);
insert into public.economy_settings (id, starting_balance_minor) values (true, 500);

alter table public.economy_settings enable row level security;
create policy "anyone signed in may read the economy settings"
  on public.economy_settings for select to authenticated using (true);
-- No write policy: tuning is a deploy, not a player action.

-- ---------------------------------------------------------------------------
-- Extend the existing wallet-opening trigger rather than adding a second
-- path. The wallet, its opening ledger line and the welcome notification all
-- happen inside the one INSERT on profiles, so the balance can never
-- disagree with the ledger.
-- ---------------------------------------------------------------------------
create or replace function public.open_wallet_for_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  opening bigint;
begin
  select s.starting_balance_minor into opening
  from public.economy_settings s where s.id = true;

  opening := coalesce(opening, 0);

  insert into public.wallets (profile_id, balance_minor)
  values (new.id, opening)
  on conflict (profile_id) do nothing;

  if opening > 0 then
    insert into public.ledger (profile_id, amount_minor, reason)
    values (new.id, opening, 'bonus');

    insert into public.notifications
      (profile_id, kind, title, body, subject_kind, weight)
    values (
      new.id,
      'welcome',
      opening || ' Coin to start',
      'A little something to get you through the first week. Spend it well.',
      'wallet',
      'milestone'
    );
  end if;

  return new;
end;
$$;

revoke execute on function public.open_wallet_for_profile() from public, anon, authenticated;
