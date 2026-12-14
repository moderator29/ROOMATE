/**
 * What finding a place for the first time is worth.
 *
 * The founder's rule, recorded in `docs/AUDIT-2026-12-10-MASTER-PROMPT.md`
 * §10: per player, per location, granted once, stored persistently, and the
 * reward is **configuration here** rather than a number written into a
 * place. Nobody can make a street corner pay more by editing the world.
 *
 * The exploit he names — walking back and forth to a place for money — is
 * prevented by the record of what has already been paid, never by a
 * cooldown. The rules are in `packages/sim/src/world/discovery.ts`; this
 * file holds only the amounts, in minor units, as `CLAUDE.md` §8 requires.
 *
 * **Nought is a real answer.** Home pays nothing — a raccoon has not
 * discovered its own kitchen — and neither does an area, which is a part of
 * the map you open rather than a place you arrive at. A nought here means
 * nothing is granted and nothing is announced; it never means a reward that
 * quietly rounds to zero.
 *
 * The amounts are scaled against the purse a player starts with (320) and
 * the cab fares they will pay to reach these places: finding somewhere new
 * covers the ride and a little more, and the whole city discovered once
 * does not come close to a week's rent.
 */

import { coins } from '../money.js';
import type { PlacePurposeId } from './purpose.js';

export const DISCOVERY_REWARD: Readonly<Record<PlacePurposeId, number>> = {
  home: 0,
  area: 0,
  green: coins(20),
  food: coins(25),
  goods: coins(25),
  clothes: coins(25),
  tools: coins(25),
  homeware: coins(30),
  wheels: coins(30),
  care: coins(40),
  night: coins(40),
  travel: coins(30),
};

/** What finding a place of this purpose pays, in minor units. */
export function discoveryReward(purpose: PlacePurposeId): number {
  return DISCOVERY_REWARD[purpose];
}
