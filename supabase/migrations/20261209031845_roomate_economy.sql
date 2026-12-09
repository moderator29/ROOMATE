-- ROOMATE: money.
--
-- Coin is held in INTEGER MINOR UNITS. No floating point touches money.
--
-- The hard rule, enforced here and not only in application code: a signed-in
-- player may READ their own balance and their own ledger and may write
-- NEITHER. There is deliberately no insert, update or delete policy for the
-- `authenticated` role on either table, so RLS denies every such write even
-- if a client is compromised. Only the game server, holding the service role,
-- moves money. This is CLAUDE.md section 8: the server decides, the client
-- sends intents and never results.

create table public.wallets (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  balance_minor bigint not null default 0,
  updated_at timestamptz not null default now(),
  constraint wallets_never_negative check (balance_minor >= 0)
);

comment on table public.wallets is
  'Coin balance in integer minor units. Server-authoritative: no client writes.';

alter table public.wallets enable row level security;

create policy wallets_read_own
  on public.wallets for select
  to authenticated
  using ((select auth.uid()) = profile_id);

create trigger wallets_touch_updated_at
  before update on public.wallets
  for each row execute function public.touch_updated_at();

-- Every movement of money, append-only. A balance is a cache of this.
create table public.ledger (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  amount_minor bigint not null,
  reason text not null,
  counterparty_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint ledger_amount_not_zero check (amount_minor <> 0),
  constraint ledger_reason_known check (
    reason in (
      'wage', 'gift_sent', 'gift_received', 'purchase', 'sale',
      'rent', 'bill', 'fine', 'refund', 'bonus', 'transfer', 'adjustment'
    )
  )
);

comment on table public.ledger is
  'Append-only record of every Coin movement. Positive credits, negative debits.';

alter table public.ledger enable row level security;

create policy ledger_read_own
  on public.ledger for select
  to authenticated
  using ((select auth.uid()) = profile_id);

-- Foreign keys get indexes: an unindexed FK makes every parent delete scan
-- the child table, and both of these are read by profile constantly.
create index ledger_profile_created_idx
  on public.ledger (profile_id, created_at desc);

create index ledger_counterparty_idx
  on public.ledger (counterparty_id)
  where counterparty_id is not null;

-- Give every new profile a wallet in the same breath, so a player can never
-- exist without somewhere for their money to be.
create or replace function public.open_wallet_for_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.wallets (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;
  return new;
end;
$$;

create trigger profiles_open_wallet
  after insert on public.profiles
  for each row execute function public.open_wallet_for_profile();
