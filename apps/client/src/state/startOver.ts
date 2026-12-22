/**
 * "Start again", whole: the raccoon goes, and what the purse holds stays.
 *
 * With no server purse this device's save is all there is, and all of it goes
 * (`wipeSave`): the next raccoon has the starting Coin.
 *
 * With one, the Coin and the things belong to the player and not to the
 * raccoon, so the new life begins with them. The server is asked before
 * anything is deleted: a raccoon wiped first and an answer that never came
 * would show 320 to somebody who has more, or less.
 */

import type { PurseLine } from '@roomate/shared';
import type { OwnedItem } from '@roomate/sim';
import { playsOnServer, purseLink } from './onePurse.ts';
import { useProfile } from './profile.ts';
import { useThings } from './things.ts';
import { wipeSave } from './wipe.ts';

/** `offline`: the server did not answer, and nothing at all was deleted. */
export type StartedOver = 'done' | 'offline';

/**
 * A thing as the new raccoon finds it: his from his first day. What the last
 * one had on is in the bag, and what stood in his flat is in the cupboard,
 * because the flat as it stood went with him.
 */
function handedOn(line: PurseLine): OwnedItem {
  const place = line.place === 'worn' ? 'carried' : line.place === 'flat' ? 'stored' : line.place;
  return { ...line, place, acquiredDay: 1 };
}

export async function startOver(): Promise<StartedOver> {
  if (!playsOnServer()) {
    wipeSave();
    return 'done';
  }
  const { transport, identity } = purseLink();
  const who = await identity();
  if (who === null) return 'offline';
  const held = await transport.view(who);
  if (!held.sent) return 'offline';
  wipeSave();
  useProfile.getState().holdCoins(held.body.balanceMinor);
  useThings.getState().takeOver(held.body.lines.map(handedOn));
  return 'done';
}
