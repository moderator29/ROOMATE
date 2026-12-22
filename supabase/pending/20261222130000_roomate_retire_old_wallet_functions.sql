-- DO NOT APPLY. NOT A MIGRATION YET.
--
-- This file is in supabase/pending, not supabase/migrations, on purpose:
-- everything in supabase/migrations is applied by CI (tools/db/test.sh) and by
-- `supabase db push`. Move it into supabase/migrations, with a timestamp later
-- than every migration there, ONLY when the client no longer calls:
--
--   apps/client/src/lib/economy.ts      rpc buy_item, sell_item, send_coin;
--                                       reads wallets, inventory, ledger, shop_items
--   apps/client/src/lib/wallet.ts       the store built on lib/economy.ts
--   apps/client/src/screens/account/LiveShop.tsx   the screen that buys through it
--   apps/client/src/lib/messages.ts     turns those functions' refusals into words
--   apps/client/src/net/play/SendCoinSheet.tsx     written for send_coin's balance
--   apps/client/src/lib/spin.ts         rpc spin_state, spin_begin, spin_reveal
--   tools/db/spin.test.sql              the SQL test of the older spin (delete with it)
--
-- Check before moving it:
--   grep -rn "buy_item\|sell_item\|send_coin\|spin_begin\|spin_reveal\|spin_state" apps packages
-- must find nothing outside apps/client/src/lib/database.types.ts.
--
-- NEVER RUN ANYWHERE. Written on 22 December 2026; not applied to the hosted
-- project, not applied by CI (it is outside the folder CI reads).
--
-- What it is for. The game server keeps one purse per player
-- (20261222120000_roomate_purse.sql, docs/team/purse-contract.md). The
-- functions below are the older purse and the older spin: a second way to
-- move coins on a different scale (whole Coin), and a second place a raccoon
-- is dealt. While they can be called there are two purses. The game server
-- stopped calling them on 22 December 2026.
--
-- What it does: revokes and drops the functions that MOVE coins or DEAL a
-- raccoon. Once they are gone no browser can change the old wallet.
--
-- What it does not do: drop a table. public.wallets, public.ledger,
-- public.inventory, public.shop_items and public.character_spins hold what
-- players had, and dropping a table cannot be undone by a later migration.
-- They become read-only history. Dropping them is a separate decision for
-- the user, after any balance worth keeping has been carried over.
--
-- keep_streak_day IS NOT READY AND MUST NOT BE SWITCHED ON AS IT IS.
-- (20261214230000_roomate_daily_streaks.sql.) It pays six prizes into
-- public.wallets, which no screen can spend from, any signed-in browser may
-- call it without playing, and no money switch of the game server covers it.
-- That file is recorded as never applied to the hosted project (docs/TODO.md,
-- 14 December), and that has not been looked at since, so it is treated as
-- applied: it is not edited, and the change is the revoke below. Counting
-- days and paying for them is the game server's (purse-contract.md). Before
-- this runs, apps/client/src/lib/streak.ts must no longer call it.
--
-- Rows in public.streak_milestones mean the OLD wallet was paid. Whether any
-- exist on the live project is the coordinator's to answer first.

revoke all on function public.buy_item(text) from public, anon, authenticated;
revoke all on function public.sell_item(text) from public, anon, authenticated;
revoke all on function public.send_coin(uuid, bigint) from public, anon, authenticated;

drop function if exists public.buy_item(text);
drop function if exists public.sell_item(text);
drop function if exists public.send_coin(uuid, bigint);

revoke all on function public.keep_streak_day(integer) from public, anon, authenticated;

-- The older spin. The exact signatures are in
-- 20261215020000_roomate_character_spin.sql; check them against that file
-- when this is moved, because a signature that does not match drops nothing
-- and says nothing.
drop function if exists public.spin_begin();
drop function if exists public.spin_reveal(bigint, text);
drop function if exists public.spin_state();

-- TEST PLAN, for whoever moves and applies this.
--   1. The grep above finds nothing.
--   2. Move the file into supabase/migrations and push the branch: CI applies
--      every migration to a throwaway Postgres and runs tools/db/*.test.sql.
--      Any SQL test that still calls one of these functions fails there;
--      delete that test with the function it tested, in the same commit.
--   3. On a Supabase branch: as an authenticated player,
--      `select public.buy_item('instant-noodles')` fails with "function does
--      not exist"; `select balance_minor from public.wallets` still reads
--      the player's own row.
--   4. Run the advisors and read every finding.
--   5. The live project only on the user's word.
