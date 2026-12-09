/**
 * The real economy, as the browser is allowed to touch it.
 *
 * The rules this file exists to keep, all of them enforced on the server as
 * well, because a rule a client keeps is a rule an attacker does not:
 *
 * - **The client never sends a price and never sends a balance.** It names an
 *   item, or a roommate and an amount. The price is read inside the same
 *   transaction that moves the Coin, by `buy_item`, `sell_item` and
 *   `send_coin`, which are the only three ways money moves.
 * - **The authoritative balance is whatever the function returned.** Nothing
 *   here works out what a balance ought to be after a purchase.
 * - **Money is integer minor units.** Every number off the wire is parsed as
 *   an integer and no floating point touches it.
 * - **A read answers with the player's own rows only.** `wallets`, `ledger`
 *   and `inventory` have no policy that lets anyone read another player's,
 *   and no insert, update or delete policy for a signed-in player at all.
 */

import { z } from 'zod';
import { t } from '@roomate/content';
import { supabase } from './supabase.ts';
import { moneyRefusal, unconfiguredRefusal, type Refusal } from './messages.ts';

/** Either the thing asked for, or one line saying why not. */
export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly refusal: Refusal };

/** How many ledger lines and notifications a screen reads at once. */
export const PAGE = 20;

const minorUnits = z.number().int();

const itemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  blurb: z.string().nullable(),
  category: z.string().min(1),
  price_minor: minorUnits.nonnegative(),
  sell_minor: minorUnits.nonnegative(),
  slot: z.string().nullable(),
  sort_order: z.number().int(),
});

const ledgerSchema = z.object({
  id: z.number().int(),
  amount_minor: minorUnits,
  reason: z.string(),
  created_at: z.string(),
});

const inventorySchema = z.object({
  item_id: z.string().min(1),
  count: z.number().int().nonnegative(),
});

const noticeSchema = z.object({
  id: z.number().int(),
  kind: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  weight: z.string(),
  read_at: z.string().nullable(),
  created_at: z.string(),
});

const tillSchema = z.object({
  new_balance_minor: minorUnits.nonnegative(),
  owned_count: z.number().int().nonnegative(),
});

/** One line of stock, in the shape a screen wants to draw. */
export interface LiveItem {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  readonly category: string;
  readonly priceMinor: number;
  readonly sellMinor: number;
  readonly slot: string | null;
}

/** One line of the ledger: what moved, which way, and when. */
export interface LedgerLine {
  readonly id: number;
  readonly amountMinor: number;
  readonly reason: string;
  readonly at: string;
}

/** One thing in the post. */
export interface Notice {
  readonly id: number;
  readonly kind: string;
  readonly title: string;
  readonly body: string;
  readonly weight: string;
  readonly read: boolean;
  readonly at: string;
}

/** What the till hands back: the only balance a screen is allowed to show. */
export interface Till {
  readonly balanceMinor: number;
  readonly ownedCount: number;
}

/** What a player owns, item id to how many. */
export type Holdings = Readonly<Record<string, number>>;

/** A read that failed. Reads are worth offering again; refusals are not. */
function readFailed(): Result<never> {
  return { ok: false, refusal: { message: t('account.error.generic'), retryable: true } };
}

/**
 * The shop's stock, in the order the shelves are laid out.
 *
 * `shop_items` is readable by a signed-in player only, so this is asked for
 * after a session exists. A player with no account shops the local
 * catalogue in `packages/content` instead, out of the purse their own
 * browser keeps.
 */
export async function fetchCatalogue(): Promise<Result<readonly LiveItem[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client
    .from('shop_items')
    .select('id, name, blurb, category, price_minor, sell_minor, slot, sort_order')
    .eq('is_listed', true)
    .order('sort_order', { ascending: true });
  if (error !== null) return readFailed();
  const parsed = z.array(itemSchema).safeParse(data);
  if (!parsed.success) return readFailed();
  return {
    ok: true,
    value: parsed.data.map((row) => ({
      id: row.id,
      name: row.name,
      blurb: row.blurb ?? '',
      category: row.category,
      priceMinor: row.price_minor,
      sellMinor: row.sell_minor,
      slot: row.slot,
    })),
  };
}

/** The player's balance in minor units, straight off their own wallet row. */
export async function fetchBalance(): Promise<Result<number>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.from('wallets').select('balance_minor').maybeSingle();
  if (error !== null) return readFailed();
  const parsed = z.object({ balance_minor: minorUnits.nonnegative() }).safeParse(data);
  if (!parsed.success) return readFailed();
  return { ok: true, value: parsed.data.balance_minor };
}

/** What the player owns, by item id. */
export async function fetchHoldings(): Promise<Result<Holdings>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.from('inventory').select('item_id, count');
  if (error !== null) return readFailed();
  const parsed = z.array(inventorySchema).safeParse(data);
  if (!parsed.success) return readFailed();
  const held: Record<string, number> = {};
  for (const row of parsed.data) held[row.item_id] = row.count;
  return { ok: true, value: held };
}

/** The newest lines of the player's ledger. History, never edited. */
export async function fetchLedger(limit = PAGE): Promise<Result<readonly LedgerLine[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client
    .from('ledger')
    .select('id, amount_minor, reason, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error !== null) return readFailed();
  const parsed = z.array(ledgerSchema).safeParse(data);
  if (!parsed.success) return readFailed();
  return {
    ok: true,
    value: parsed.data.map((row) => ({
      id: row.id,
      amountMinor: row.amount_minor,
      reason: row.reason,
      at: row.created_at,
    })),
  };
}

/** The player's post, newest first. The welcome note is the first one. */
export async function fetchNotices(limit = PAGE): Promise<Result<readonly Notice[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client
    .from('notifications')
    .select('id, kind, title, body, weight, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error !== null) return readFailed();
  const parsed = z.array(noticeSchema).safeParse(data);
  if (!parsed.success) return readFailed();
  return {
    ok: true,
    value: parsed.data.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body ?? '',
      weight: row.weight,
      read: row.read_at !== null,
      at: row.created_at,
    })),
  };
}

/** Read one row out of what a money function returned. */
function tillFrom(data: unknown): Result<Till> {
  const parsed = z.array(tillSchema).min(1).safeParse(data);
  if (!parsed.success) return readFailed();
  const row = parsed.data[0];
  /* `min(1)` above has already proved there is a first row. */
  if (row === undefined) return readFailed();
  return { ok: true, value: { balanceMinor: row.new_balance_minor, ownedCount: row.owned_count } };
}

/**
 * Buy one of something.
 *
 * The item's id goes up and a balance comes back. The price is never sent:
 * `buy_item` reads it from `shop_items` inside the transaction that debits
 * the wallet, writes the inventory line and appends the ledger line, so
 * there is no moment at which the three could disagree.
 */
export async function buyItem(itemId: string): Promise<Result<Till>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('buy_item', { the_item: itemId });
  if (error !== null) return { ok: false, refusal: moneyRefusal(error.message) };
  return tillFrom(data);
}

/** Sell one of something back, at the server's own trade-in price. */
export async function sellItem(itemId: string): Promise<Result<Till>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('sell_item', { the_item: itemId });
  if (error !== null) return { ok: false, refusal: moneyRefusal(error.message) };
  return tillFrom(data);
}

/** Send Coin to another roommate. Returns the sender's new balance. */
export async function sendCoin(toProfileId: string, amountMinor: number): Promise<Result<number>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('send_coin', {
    to_profile: toProfileId,
    amount_minor: amountMinor,
  });
  if (error !== null) return { ok: false, refusal: moneyRefusal(error.message) };
  const parsed = minorUnits.nonnegative().safeParse(data);
  if (!parsed.success) return readFailed();
  return { ok: true, value: parsed.data };
}
