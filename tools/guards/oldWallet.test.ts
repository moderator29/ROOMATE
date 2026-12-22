/**
 * Coin is paid into one place: the purse the game server keeps.
 *
 * The database has an older wallet (`public.wallets`) that no screen can
 * spend from. Paying into it is a prize a player is told of and never gets,
 * and no money switch covers it. The functions that still write to it are
 * named here and wait in `supabase/pending`; a migration that adds another,
 * or writes to it from a new version of one of these, fails.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const MIGRATIONS = new URL('../../supabase/migrations/', import.meta.url);

/** What writes to the old wallet today, and the newest file each is written in. */
const KNOWN: Readonly<Record<string, string>> = {
  // A trigger: the starting balance of a new account.
  open_wallet_for_profile: '20261209033942_roomate_notifications_and_starting_balance.sql',
  buy_item: '20261209032248_roomate_shop_and_money_movement.sql',
  sell_item: '20261209032248_roomate_shop_and_money_movement.sql',
  send_coin: '20261209032248_roomate_shop_and_money_movement.sql',
  // Installed on the live project, and never to be called: its prizes land where nobody can spend them.
  keep_streak_day: '20261214230000_roomate_daily_streaks.sql',
};

const FUNCTION =
  /create or replace function public\.(\w+)\s*\([\s\S]*?\bas\s+(\$\w*\$)([\s\S]*?)\2/gi;
const WRITES = /\b(?:update|insert\s+into)\s+(?:public\.)?wallets\b/i;

/** Every function that pays the old wallet, as the last migration to write it leaves it. */
function payers(): Record<string, string> {
  const found: Record<string, string> = {};
  for (const file of readdirSync(MIGRATIONS).sort()) {
    if (!file.endsWith('.sql')) continue;
    const sql = readFileSync(new URL(file, MIGRATIONS), 'utf8');
    for (const [, name = '', , body = ''] of sql.matchAll(FUNCTION)) {
      delete found[name];
      if (WRITES.test(body)) found[name] = file;
    }
  }
  return found;
}

describe('the old wallet', () => {
  it('is paid by nothing new: Coin goes to the purse, by the game server', () => {
    const now = Object.entries(payers());
    expect(now.length, 'found no function at all, so this guard is asleep').toBeGreaterThan(0);
    expect(now.filter(([name, file]) => KNOWN[name] !== file)).toEqual([]);
  });
});
