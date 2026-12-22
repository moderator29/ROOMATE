# Handoff: the backend lane (`t22-backend`)

**First commit for whoever takes this up:** move `supabase/migrations/20261222140000_roomate_homes.sql` to
`supabase/pending/`, beside the other two, and fix whatever names its old path. It has not been applied to the hosted
project. The coordinator's rule: nothing sits in `migrations` that the founder has not approved. This branch does not
land before that is done.

Written 22 December 2026, as the lane was wound down. The readable contract is `docs/team/purse-contract.md`; the reasons are in `docs/DECISIONS.md` under 22 December. Nothing is half built: there is no work in progress on the branch.

**Do not edit, rename or move `supabase/migrations/20261214230000_roomate_daily_streaks.sql`.** It has been applied to the live project since 17 December. Its function `keep_streak_day` pays the old wallet, which nobody can spend, and is dropped by a later migration that waits in `supabase/pending`. The tables were empty when they were looked at on 22 December.

## Done

- **Work wages settled by the server**, once a run, from its own count: two shifts, four odd jobs and one Roster day in a day of the purse (36 real minutes). The device pays when the server does not.
- **What a job earns, before it starts**: `useWorkPay('shift' | 'odd')` answers `paid`, `practice` or `score-only`; `useWorkLeft()` has the counts.
- **A life has its own number**, given by the server, so a new raccoon's first day is not refused as the old one's.
- **Start again** asks the server first, keeps the Coin and shop things it holds, and says what goes and what stays. A test holds the words to what is kept.
- **Days played** counted by the server (`days`, `pays` on the purse answer; `POST /purse/minute`), with six prizes, each `played:<days>` once for the purse.
- **One balance on every screen**: `useBalance()`, held by `tools/guards/oneBalance.test.ts`.
- **A flat's room is told which home it is**, and says so; one it cannot serve opens as Flat 3B.
- Earlier: Coin between players and gifts behind a switch, one payer for chores and the day bonus, seats and driving as holds, the `outer` slot, the claim cap as its own number.
- **A fault of this lane's, found and fixed**: the Postgres store wrote a list of fields and `lives` was not on it, so on a database a third life would have counted as the second. It writes everything a purse holds now, and a test fills every field.

## Elsewhere

- The client side of days played (reads `days` and `pays` in one place, never calls `keep_streak_day`) is on `t23-games2`; the three card states are on `t23-games`. What each needs from this branch is in `docs/team/handoff/` on those two branches.

## Next step

**Selling on the server**, with the rent jar and Coin to housemates. Give an earning rule for a sold thing that names the purse's own line and takes the thing and pays for it in one write (`sellItem` in `packages/sim/src/items/purchase.ts` has the price), send it from `state/things.ts` through the server first, and add `selling` to `PURSE_PAYS`. Three ids go random in the same step, because they are made from a day and a minute and can repeat after starting over: `ticket-` in `NightSheet.tsx`, `door-` in `DoorSheet.tsx`, `buy-` in `ForecourtScreen.tsx`. Use `newIntentId()`.

## Not done, in order

1. Selling, the rent jar and housemates, as above.
2. Spending: vehicles, fares, counters, bills. A spend must fail kindly when the line is down.
3. Prizes, story, life events and first visits.
4. Vehicles stay when a player starts over, once the server keeps them. `den.wipe.body.kept` changes with them, and the test in `tools/net/oneShiftWage.test.ts` will say so.
5. The comedy tick told who is busy from the room's holds, by the shared rule in `packages/sim/src/comedy`, when it is on the base.
6. The action contract's server half, behind `ROOM_SERVER_ACTIONS`.
7. A guest who makes an account: his purse, Coin and days alike, does not follow him yet.
8. After the switches: experience counted by the server. Until then levels, the practice count and best scores are the device's word, and nothing worth Coin may hang on them.
9. A passenger's seat that travels with the car; numbers beyond `/health`.

## Every open money path

From `COIN_PATHS` in `packages/shared/src/coinPaths.ts`, which a guard holds to the code. Coin still moves on the device in:

| Path                                              | Files under `apps/client/src`                                                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Selling things and vehicles                       | `state/things.ts`, `state/garage.ts`                                                                                                                        |
| The rent jar                                      | `game/localGame.ts`                                                                                                                                         |
| Coin to a housemate the game plays                | `state/jar.ts`                                                                                                                                              |
| Buying vehicles                                   | `state/garage.ts`                                                                                                                                           |
| Tickets, fares, flights                           | `world/nightlife/tickets/ticketStore.ts`, `world/nightlife/tickets/nightOutStore.ts`, `state/flight.ts`, `map/travelStore.ts`, `screens/transit/useKerb.ts` |
| Shops, counters, bars, rooms, meals               | `state/things.ts`, `state/counterOrder.ts`, `state/stay.ts`, `world/nightlife/tickets/nightOutStore.ts`, `game/localGame.ts`                                |
| Life bills, the hospital                          | `screens/life/lifeStore.ts`, `state/mend.ts`                                                                                                                |
| Activity prizes, story, life events, first visits | `state/activity.ts`, `story/missions/runner.ts`, `screens/life/lifeStore.ts`, `state/discoveries.ts`                                                        |

Closed: work, and chores with the day bonus.

## The switches, all off

On a live server the five `PURSE_` switches are ignored while any path above is open (`apps/server/src/purse/moneySwitches.ts`). Leave that guard in place.

| Switch                                         | Turns on                                            | Needs first                                                                          |
| ---------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `PURSE_SERVER_COINS`                           | the server settles work, and prizes for days played | every path closed                                                                    |
| `PURSE_SERVER_CHORES`                          | the room pays the chores it saw                     | every path closed; the device's count checked against the room's (recommendation 39) |
| `PURSE_SERVER_HOUSEHOLD`                       | the room's jar, rent and day bonus                  | every path closed, the rent jar above all                                            |
| `PURSE_SEND_COIN`                              | sending Coin, and gifts with a price                | every path closed; `VITE_SEND_COIN` in the client at the same time                   |
| `PURSE_CLAIM_OPEN`                             | the one-time claim of a browser's old save          | every path closed; a client that sends the whole save, wardrobe too                  |
| `VITE_PURSE=server` (client build)             | play spends the server's purse                      | the switches above; never one without the other                                      |
| `ROOM_SERVER_FLATMATES`, `ROOM_SERVER_DEVICES` | the room runs the flatmates and the devices         | no Coin in them; flatmates to be measured again on the loft                          |

Purses must also outlive a restart: `PURSE_DATABASE_URL` (`docs/DEPLOY.md`). An account is told no count of days, and is paid no prize for them, until `days_before` in `supabase/pending` is applied, on the founder's word.

## The rulings

- **Wages**: Coin follows what the server can count, a set wage for the shift and the rank, never the phone's word on how well it was played. No raise for the best players. He is told what is left before he starts. A purse's day does not move on with work done.
- **Hourly ceiling**: 3,200 Coin, tied by a test to three times the best day.
- **Claim cap**: 2,260.01 Coin, a number of its own; raising a wage does not raise it.
- **Practice**: half the experience, rounded up, as often in a day of the purse as there is pay (two and four); after that the score alone. Starting over does not reopen it. The Roster teaches once in a day of the purse.
- **Start over**: the purse keeps its Coin and things, and the new raccoon starts with them. With no server, 320 as before. He is told what goes and what stays, and presses twice.
- **Days played**: counted by the server, guests included, by dates in UTC. One settled shift, odd job or watched chore makes a day, or ten minutes seen. A changed browser can sit out the ten minutes: accepted, for 1,595 Coin in all over a hundred real days. Prizes come at total days, once for the purse for ever.
- **Gifts and sending**: refused by the server and hidden by the client while the switch is off.
- **A home the server cannot serve** never opens half working.

## Loft 3B, for the homes lane

What the server needs before `loft-3b` can be served:

1. The id is `loft-3b`, and the home is in `INTERIORS`.
2. It is an `ApartmentDef`: add `sleeps`, and add its room ids to `RoomId`. On `t22-world` it was an `InteriorDef` without either.
3. At least as many spawn points as it sleeps, all on open floor.
4. A `fridge`, a `sink`, a `sofa` and a `bed` among its objects, and everything with an `interactAt` reachable from the first spawn point.

Then add `loft-3b` to `SERVED_HOMES` in `apps/server/src/rooms/servedHomes.ts` and run `servedHomes.test.ts`, which walks a bot to every thing and lives a day of flatmates there.

## Seen in the pictures, for others

- The work screen and the Den are still on the old navy, not the `--rm-` tokens (design).
- A new raccoon gets The Inspection within twenty seconds of moving in, with its choices cut off under the tour card (controls, comedy).

Pictures: `docs/screens/t22-backend`, at 390x844 and 360x740.

## Tests

On the last code commit, `52a9bfcf3`:

- Whole-repo typecheck and lint of everything changed: clean.
- `packages` and `tools`: 4,461 pass, 1 fails. The one is the unused-exports guard naming `buildPresetFor` and `lookIn`, which are design's and end when design lands.
- `apps/server`: 512 pass, 9 skipped (some want a Postgres).

**The full suite did not run on the tip: `apps/client` was not run whole.** Its `state`, `hud` and `screens` folders passed one commit earlier, and that last commit changed no client file. No browser spec and no build was run. The Postgres store was not tried against a real database here, and neither file in `supabase/pending` has been run anywhere.

The newest base is not merged: it moved after the last merge, and the walk's commits were being resolved by the motion lane.
