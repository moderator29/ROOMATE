/**
 * The player at a friend's front door: a real knock, then whoever is there.
 *
 * In, and the door is opened to him, in his sight, before he is inside. Asleep or out, and he stays on the step
 * with a line. His own home, if he is playing the raccoon who lives there,
 * is walked into like any home of his.
 */

import {
  AUTO_DOOR,
  hostAtDoor,
  type CharacterId,
  type InteriorDef,
  type PortalDef,
} from '@roomate/content';
import { doorAnswer, type SimClock } from '@roomate/sim';
import { playSound } from '../../audio/index.ts';
import { answerDoor, shutAnswered } from '../../game/doorSwing.ts';
import { knockSpot, startKnock } from '../../game/playerKnock.ts';

const LET_IN = new Map<string, number>();

/** How many times he has been let in at this home since the game was opened. */
export function timesLetIn(home: string): number {
  return LET_IN.get(home) ?? 0;
}

export interface Caller {
  readonly who: CharacterId;
  readonly clock: () => SimClock;
  /** Nobody came: the line he gets on the step. */
  readonly refuse: (line: string) => void;
  /** The door is opened to him. */
  readonly enter: () => void;
}

/** Knocks, if this way in is a friend's front door. False: it is some other door. */
export function callOn(portal: PortalDef, outside: InteriorDef, caller: Caller): boolean {
  const host = hostAtDoor(portal.objectId);
  if (host === null || portal.to !== host.home || host.who === caller.who) return false;
  const door = outside.objects.find((object) => object.id === portal.objectId);
  const spot = door === undefined ? null : knockSpot(door, caller.who);
  if (spot === null) return false;
  startKnock(
    spot,
    () => {
      playSound('knock');
    },
    () => {
      const answer = doorAnswer(host, caller.clock());
      if (answer !== 'in') {
        caller.refuse(answer === 'asleep' ? host.lines.asleep : host.lines.away);
        return null;
      }
      answerDoor(portal.objectId);
      return {
        seconds: host.door.fixed === true ? 0 : AUTO_DOOR.answeredSeconds,
        goIn: () => {
          LET_IN.set(host.home, timesLetIn(host.home) + 1);
          caller.enter();
        },
        leave: () => {
          shutAnswered(portal.objectId);
        },
      };
    },
  );
  return true;
}
