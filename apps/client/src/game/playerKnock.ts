/**
 * The player's own knock at a neighbour's door.
 *
 * Tapping the door used to play the sound and nothing else: the raccoon
 * stood where he was, facing wherever he had walked in from, while somebody
 * unseen knocked. Now he steps up to arm's length, squares to the leaf,
 * raps on the recording's beat, and the answer comes when he has finished.
 *
 * It never moves him by itself: `knockWalk` is offered to `resolveDrive`
 * (`input/drive.ts`) like any walk to a chosen thing, so a scene that holds
 * him or a push on the stick wins, and the push calls the knock off. One
 * mutable record, not React state: `LocalPlayer` steps it with the mover.
 */

import {
  DOOR_KNOCK_RAPS,
  KNOCK_REACH_DEFAULT_M,
  KNOCK_REACH_M,
  type CharacterId,
  type InteriorObjectDef,
} from '@roomate/content';
import type { MoveInput, MoverState } from '@roomate/sim';

/** Near enough to the spot, metres. */
const ARRIVED_M = 0.03;
/** Something is in his way: he knocks from where he got to. */
const GIVE_UP_S = 1.2;
/** How fast he squares up to the door, per second. */
const TURN_RATE = 12;

/** The door is opened to him: he stands and sees it for so long, and then goes in. */
export interface Welcome {
  readonly seconds: number;
  readonly goIn: () => void;
  /** He walked off instead. */
  readonly leave: () => void;
}

export interface Knock {
  readonly x: number;
  readonly z: number;
  /** Square to the leaf, radians. */
  readonly facing: number;
  readonly onRap: () => void;
  readonly onAnswer: () => Welcome | null;
  /** Seconds walking up, then seconds into the clip. */
  walked: number;
  knocking: number | null;
  welcome: Welcome | null;
  waited: number;
}

/** Where he stands to knock at a door object, from the side it is used from. */
export function knockSpot(
  door: InteriorObjectDef,
  who: CharacterId,
): { readonly x: number; readonly z: number; readonly facing: number } | null {
  const from = door.interactAt;
  if (from === undefined) return null;
  const facing = (from.facing * Math.PI) / 180;
  const off = Math.min(door.width, door.depth) / 2 + (KNOCK_REACH_M[who] ?? KNOCK_REACH_DEFAULT_M);
  return { x: door.x - Math.sin(facing) * off, z: door.z - Math.cos(facing) * off, facing };
}

let current: Knock | null = null;

export function startKnock(
  spot: { readonly x: number; readonly z: number; readonly facing: number },
  onRap: () => void,
  onAnswer: () => Welcome | null,
): void {
  if (current !== null) return;
  current = { ...spot, onRap, onAnswer, walked: 0, knocking: null, welcome: null, waited: 0 };
}

/** Calls it off: he was pushed away, or something else has him now. */
export function cancelKnock(): void {
  current?.welcome?.leave();
  current = null;
}

/** The walk up to the door and the standing still at it, or null when nobody is knocking. */
export function knockWalk(at: { readonly x: number; readonly z: number }): MoveInput | null {
  if (current === null) return null;
  const dx = current.x - at.x;
  const dz = current.z - at.z;
  const far = Math.hypot(dx, dz);
  if (current.knocking !== null || far < ARRIVED_M) return { x: 0, z: 0, run: false };
  /* Easing in over the last stretch, so he does not overshoot into the wood. */
  const push = Math.min(1, 0.25 + far) / far;
  return { x: dx * push, z: dz * push, run: false };
}

/** Moves the knock on. Gives back the body squared to the door while the clip is on him. */
export function stepKnock(body: MoverState, dt: number): MoverState | null {
  const knock = current;
  if (knock === null) return null;
  if (knock.welcome !== null) {
    knock.waited += dt;
    if (knock.waited < knock.welcome.seconds) return null;
    current = null;
    knock.welcome.goIn();
    return null;
  }
  if (knock.knocking === null) {
    knock.walked += dt;
    const far = Math.hypot(knock.x - body.x, knock.z - body.z);
    if (far >= ARRIVED_M && knock.walked < GIVE_UP_S) return null;
    knock.knocking = 0;
  }
  const was = knock.knocking;
  knock.knocking += dt;
  if (was < DOOR_KNOCK_RAPS.soundAt && knock.knocking >= DOOR_KNOCK_RAPS.soundAt) knock.onRap();
  if (knock.knocking >= DOOR_KNOCK_RAPS.seconds) {
    knock.welcome = knock.onAnswer();
    if (knock.welcome === null) current = null;
    return null;
  }
  const turn = Math.atan2(
    Math.sin(knock.facing - body.facing),
    Math.cos(knock.facing - body.facing),
  );
  return { ...body, facing: body.facing + turn * (1 - Math.exp(-TURN_RATE * dt)), speed: 0 };
}
