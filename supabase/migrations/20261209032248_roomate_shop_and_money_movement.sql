-- ROOMATE: everything for sale, and the only four ways money ever moves.
--
-- THE RULE THESE FUNCTIONS EXIST TO ENFORCE: a client never states a price
-- and never states a balance. It names an item or a friend and an amount to
-- send. The price is read here, from this table, inside the same transaction
-- that moves the money and writes the ledger. A tampered client can ask to
-- buy a sofa; it cannot ask to buy a sofa for one Coin.

create table public.shop_items (
  id text primary key,
  name text not null,
  blurb text,
  category text not null,
  price_minor bigint not null,
  sell_minor bigint not null default 0,
  slot text,
  is_listed boolean not null default true,
  sort_order integer not null default 0,
  constraint shop_items_price_sane check (price_minor >= 0),
  constraint shop_items_sell_sane check (sell_minor >= 0 and sell_minor <= price_minor),
  constraint shop_items_category_known check (
    category in ('wearable', 'furniture', 'food', 'decor', 'tool', 'gift', 'ticket')
  )
);

comment on table public.shop_items is
  'The catalogue. price_minor is the only price the game recognises.';

create index shop_items_browse_idx
  on public.shop_items (category, sort_order)
  where is_listed = true;

alter table public.shop_items enable row level security;

-- Anyone signed in may browse. Nobody signed in may set a price.
create policy shop_items_read_listed
  on public.shop_items for select
  to authenticated
  using (is_listed = true);


-- Buy one thing. Atomic: balance checked, money taken, item added, ledger
-- written, or none of it happens.
create or replace function public.buy_item(the_item text)
returns table (new_balance_minor bigint, owned_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer uuid := auth.uid();
  price bigint;
  item_name text;
  balance bigint;
begin
  if buyer is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select s.price_minor, s.name into price, item_name
  from public.shop_items s
  where s.id = the_item and s.is_listed = true;

  if price is null then
    raise exception 'no such item for sale: %', the_item using errcode = '22023';
  end if;

  -- Lock this buyer's wallet so two taps cannot both pass the check.
  select w.balance_minor into balance
  from public.wallets w
  where w.profile_id = buyer
  for update;

  if balance is null then
    raise exception 'no wallet' using errcode = '22023';
  end if;

  if balance < price then
    raise exception 'not enough Coin: % needed, % held', price, balance
      using errcode = '23514';
  end if;

  update public.wallets
  set balance_minor = balance_minor - price
  where profile_id = buyer;

  insert into public.inventory (profile_id, item_id, count)
  values (buyer, the_item, 1)
  on conflict (profile_id, item_id)
  do update set count = public.inventory.count + 1;

  insert into public.ledger (profile_id, amount_minor, reason)
  values (buyer, -price, 'purchase');

  return query
    select w.balance_minor, i.count
    from public.wallets w
    join public.inventory i
      on i.profile_id = w.profile_id and i.item_id = the_item
    where w.profile_id = buyer;
end;
$$;


-- Sell one back. The refund is sell_minor, which the catalogue constrains to
-- be no greater than the price, so selling can never be a way to print Coin.
create or replace function public.sell_item(the_item text)
returns table (new_balance_minor bigint, owned_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  seller uuid := auth.uid();
  refund bigint;
  held integer;
begin
  if seller is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select s.sell_minor into refund
  from public.shop_items s
  where s.id = the_item;

  if refund is null then
    raise exception 'no such item: %', the_item using errcode = '22023';
  end if;

  select i.count into held
  from public.inventory i
  where i.profile_id = seller and i.item_id = the_item
  for update;

  if held is null or held < 1 then
    raise exception 'you do not own %', the_item using errcode = '23514';
  end if;

  if held = 1 then
    delete from public.inventory
    where profile_id = seller and item_id = the_item;
  else
    update public.inventory
    set count = count - 1
    where profile_id = seller and item_id = the_item;
  end if;

  update public.wallets
  set balance_minor = balance_minor + refund
  where profile_id = seller;

  insert into public.ledger (profile_id, amount_minor, reason)
  values (seller, refund, 'sale');

  return query
    select w.balance_minor,
           coalesce((select i.count from public.inventory i
                     where i.profile_id = seller and i.item_id = the_item), 0)
    from public.wallets w
    where w.profile_id = seller;
end;
$$;


-- Send Coin to another player. Both wallets move or neither does.
create or replace function public.send_coin(to_profile uuid, amount_minor bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  sender uuid := auth.uid();
  balance bigint;
  first_lock uuid;
  second_lock uuid;
begin
  if sender is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  if to_profile = sender then
    raise exception 'cannot send Coin to yourself' using errcode = '23514';
  end if;

  if amount_minor <= 0 then
    raise exception 'amount must be positive' using errcode = '23514';
  end if;

  if not exists (select 1 from public.profiles p where p.id = to_profile) then
    raise exception 'no such roommate' using errcode = '22023';
  end if;

  -- Lock both wallets in a fixed order, so two people sending to each
  -- other at the same moment cannot deadlock.
  first_lock := least(sender, to_profile);
  second_lock := greatest(sender, to_profile);
  perform 1 from public.wallets where profile_id = first_lock for update;
  perform 1 from public.wallets where profile_id = second_lock for update;

  select w.balance_minor into balance
  from public.wallets w where w.profile_id = sender;

  if balance is null or balance < amount_minor then
    raise exception 'not enough Coin: % needed, % held',
      amount_minor, coalesce(balance, 0) using errcode = '23514';
  end if;

  update public.wallets
  set balance_minor = balance_minor - amount_minor
  where profile_id = sender;

  update public.wallets
  set balance_minor = balance_minor + amount_minor
  where profile_id = to_profile;

  insert into public.ledger (profile_id, amount_minor, reason, counterparty_id)
  values
    (sender, -amount_minor, 'gift_sent', to_profile),
    (to_profile, amount_minor, 'gift_received', sender);

  return (select w.balance_minor from public.wallets w where w.profile_id = sender);
end;
$$;

comment on function public.send_coin(uuid, bigint) is
  'Send Coin between two players. Locks both wallets in a fixed order so
   simultaneous sends cannot deadlock.';


-- These three are the ONLY paths a signed-in player has to their own money,
-- and each one checks its own preconditions above.
grant execute on function public.buy_item(text) to authenticated;
grant execute on function public.sell_item(text) to authenticated;
grant execute on function public.send_coin(uuid, bigint) to authenticated;

-- NOTE: revoking from `anon` alone was not enough. anon inherits PUBLIC, and
-- PUBLIC keeps Postgres's default EXECUTE grant, so these stayed reachable at
-- /rest/v1/rpc/. Migration 20261209033227 revokes from PUBLIC as well.
revoke execute on function public.buy_item(text) from anon;
revoke execute on function public.sell_item(text) from anon;
revoke execute on function public.send_coin(uuid, bigint) from anon;
