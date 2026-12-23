/**
 * The doors that ask something of him before they open, and what they say
 * when it is not done. Null: this door has nothing against him.
 */

import { OVERNIGHT_COPY, OVERNIGHT_KEYED_DOORS, type PortalDef } from '@roomate/content';
import { simMinute, type SimClock } from '@roomate/sim';
import { playSound } from '../../audio/bus.ts';
import { useMend } from '../../state/mend.ts';
import { useStay } from '../../state/stay.ts';

export function doorSaysNo(portal: PortalDef, { inMend, clock, say }: InFrontOfIt): string | null {
  /*
   * The Mend's door asks the stay first: an unpaid bill holds it, and a
   * place in the queue is given up on the way out, out loud.
   */
  if (inMend) {
    const leaving = useMend.getState().leave(simMinute(clock));
    if (!leaving.ok) return leaving.line;
    if (leaving.line !== '') say(leaving.line);
  }
  /*
   * A hotel room's door asks the key card first: its own room, during the
   * stay, and nothing else (`packages/sim/src/stay`). A refused card rattles
   * the handle and says why; a live one lets the door open.
   */
  const keyed = OVERNIGHT_KEYED_DOORS[portal.id];
  if (keyed === undefined) return null;
  const stays = useStay.getState();
  const at = { day: clock.day, minuteOfDay: clock.minuteOfDay };
  if (stays.opens(keyed, at)) return null;
  playSound('latch');
  return stays.live(at) === null ? OVERNIGHT_COPY.noStay : OVERNIGHT_COPY.noKey;
}

export interface InFrontOfIt {
  readonly inMend: boolean;
  readonly clock: SimClock;
  /** Something he is told on his way out, with the door open. */
  readonly say: (line: string) => void;
}
