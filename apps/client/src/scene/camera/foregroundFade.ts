/**
 * Furniture that would stand between the lens and the raccoon goes to a
 * ghost, and what hangs on a faded wall goes with the wall.
 *
 * The rule is `foregroundOpacity`, pure, on plain numbers. The pieces
 * register themselves (`watchForeground`) and the rig steps them all in one
 * pass a frame (`stepForegroundFade`), from the same eye and focus the wall
 * fade uses, so a wall and the picture on it leave together.
 */

import { CAMERA_FOREGROUND, CAMERA_INDOOR } from '@roomate/content';
import { wallFadeAt } from './wallFade.ts';

type Vec3 = readonly [number, number, number];

/** A piece of furniture, as the rule sees it. */
export interface Standing {
  /** The object's id, so the piece he is using is never ghosted under him. */
  readonly id?: string;
  readonly x: number;
  readonly z: number;
  /** Half its footprint's diagonal, in metres. */
  readonly reach: number;
  /** The height of its top off the floor, in metres. */
  readonly top: number;
  /** Fixed to a wall: it goes when the wall does, and goes entirely. */
  readonly hung: boolean;
}

function smooth(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

/**
 * How solid a piece is drawn, 1 whole to 0 gone, with the lens at `eye`
 * watching the raccoon whose feet are under `focus`. `strength` is the wall
 * fade's own: 0 at the map stops, where nothing fades.
 */
export function foregroundOpacity(
  thing: Standing,
  eye: Vec3,
  focus: Vec3,
  strength = 1,
  tuning: typeof CAMERA_FOREGROUND = CAMERA_FOREGROUND,
): number {
  if (strength <= 0) return 1;
  if (thing.hung) {
    const gone = wallFadeAt([thing.x, thing.top, thing.z], eye, focus, strength);
    return 1 - gone / Math.max(CAMERA_INDOOR.fadeMost, 1e-6);
  }
  const dx = focus[0] - eye[0];
  const dz = focus[2] - eye[2];
  const span = Math.hypot(dx, dz);
  if (span < 1e-3) return 1;
  const ux = dx / span;
  const uz = dz / span;
  const px = thing.x - eye[0];
  const pz = thing.z - eye[2];
  /* How far from the lens toward him, and how far off that line. */
  const along = px * ux + pz * uz;
  const aside = Math.abs(px * uz - pz * ux);
  const before = span - along;
  if (before < tuning.margin || along < -thing.reach) return 1;

  /* Between the lens and him, and standing over the line from the lens to his feet. */
  const feetLine = eye[1] * (before / span);
  const covers =
    thing.top > feetLine + tuning.coverRise
      ? 1 - smooth((aside - thing.reach) / tuning.sideReach)
      : 0;
  /* Right under the lens, where anything in view is the bottom of the frame. */
  const under =
    along < tuning.nearLens + thing.reach * tuning.nearReachShare
      ? 1 - smooth((aside - thing.reach) / tuning.nearSideReach)
      : 0;
  const inTheWay = Math.max(covers, under) * strength;
  return 1 - (1 - tuning.ghost) * inTheWay;
}

interface Watched {
  readonly thing: Standing;
  readonly show: (opacity: number) => void;
  shown: number;
}

const watched = new Set<Watched>();

/** The piece he is using or walking to: a sofa he lies on stays a sofa. */
let kept: string | null = null;

/** Name the piece in use, or null when there is none. The rig calls this. */
export function keepForeground(id: string | null): void {
  kept = id;
}

/** Register a piece. `show` is called only when its opacity changes. Returns its unregister. */
export function watchForeground(thing: Standing, show: (opacity: number) => void): () => void {
  const entry: Watched = { thing, show, shown: 1 };
  watched.add(entry);
  return () => {
    watched.delete(entry);
    if (entry.shown !== 1) show(1);
  };
}

/** How many pieces are registered, for the cost note in the report. */
export function foregroundWatched(): number {
  return watched.size;
}

/** One pass over every registered piece. Called by the rig, once a frame. */
export function stepForegroundFade(eye: Vec3, focus: Vec3, strength: number, delta: number): void {
  const ease = 1 - Math.exp((-delta * 1000) / CAMERA_FOREGROUND.easeMs);
  for (const entry of watched) {
    const wanted =
      kept !== null && entry.thing.id === kept && !entry.thing.hung
        ? 1
        : foregroundOpacity(entry.thing, eye, focus, strength);
    if (Math.abs(wanted - entry.shown) < 0.004) {
      if (entry.shown !== wanted && (wanted === 1 || wanted === 0)) {
        entry.shown = wanted;
        entry.show(wanted);
      }
      continue;
    }
    entry.shown += (wanted - entry.shown) * ease;
    entry.show(entry.shown);
  }
}
