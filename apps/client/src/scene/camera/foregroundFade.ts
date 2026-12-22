/**
 * Furniture that would stand between the lens and the raccoon goes to a
 * ghost, and what hangs on a faded wall goes with the wall.
 *
 * The rule is `foregroundOpacity`, pure, on plain numbers. The pieces
 * register themselves (`watchForeground`) and the rig steps them all in one
 * pass a frame (`stepForegroundFade`), from the same eye and focus the wall
 * fade uses, so a wall and the picture on it leave together.
 */

import { CAMERA_FOREGROUND, CAMERA_INDOOR, CAMERA_READABILITY } from '@roomate/content';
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
 * fade's own: 0 at the map stops, where nothing fades. `sideSlope` is the
 * tangent of half the lens's sideways angle: how fast the frame widens with
 * distance, which is not the same on a phone held upright and one held
 * sideways.
 */
export function foregroundOpacity(
  thing: Standing,
  eye: Vec3,
  focus: Vec3,
  strength = 1,
  sideSlope = 0.35,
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

  /* Close under the lens and in view: gone, eased in over the last half metre. */
  const drop = Math.max(0, eye[1] - thing.top);
  const away = Math.hypot(Math.max(0, Math.hypot(px, pz) - thing.reach), drop);
  const clearWithin = Math.max(tuning.nearLens, thing.reach / tuning.nearSpread);
  const inView = aside < Math.max(along, 0) * sideSlope + thing.reach + 0.2;
  const cleared = inView ? smooth((clearWithin - away) / tuning.nearSoft) : 0;

  /* Between the lens and him, and over the line from the lens to his waist: a ghost. */
  const waist = CAMERA_READABILITY.characterHeight * tuning.coverShare;
  const waistLine = waist + (eye[1] - waist) * (before / span);
  const covers = thing.top > waistLine ? 1 - smooth((aside - thing.reach) / tuning.sideReach) : 0;

  const ghosted = 1 - (1 - tuning.ghost) * covers * strength;
  return Math.min(ghosted, 1 - cleared * strength);
}

/** True when any part of a piece is nearer the lens than he is, along the line between them. */
export function onLensSide(thing: Standing, eye: Vec3, focus: Vec3): boolean {
  const dx = focus[0] - eye[0];
  const dz = focus[2] - eye[2];
  const span = Math.hypot(dx, dz);
  if (span < 1e-3) return false;
  const along = ((thing.x - eye[0]) * dx + (thing.z - eye[2]) * dz) / span;
  return along - thing.reach < span;
}

interface Watched {
  readonly thing: Standing;
  readonly show: (opacity: number) => void;
  shown: number;
}

const watched = new Set<Watched>();

/** The piece he is using or walking to: never taken away, only let through. */
let kept: string | null = null;

/** Name the piece in use, or null when there is none. The rig calls this. */
export function keepForeground(id: string | null): void {
  kept = id;
}

/**
 * The piece a body is on, by where the body is: a bed is in use from the
 * first step towards it until he stands beside it again, which is longer
 * than the action the game knows about. Null when he is on nothing.
 */
let keptAt: { readonly x: number; readonly z: number } | null = null;

/** Name the spot of the piece the player's body is getting onto or off. His rig calls this, on change. */
export function keepForegroundAt(spot: { readonly x: number; readonly z: number } | null): void {
  keptAt = spot;
}

function underHim(thing: Standing): boolean {
  return keptAt !== null && Math.hypot(thing.x - keptAt.x, thing.z - keptAt.z) < thing.reach;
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
export function stepForegroundFade(
  eye: Vec3,
  focus: Vec3,
  strength: number,
  delta: number,
  sideSlope = 0.35,
): void {
  const ease = 1 - Math.exp((-delta * 1000) / CAMERA_FOREGROUND.easeMs);
  for (const entry of watched) {
    const ruled = foregroundOpacity(entry.thing, eye, focus, strength, sideSlope);
    /*
     * In use: never taken away. If any of it stands on the lens's side of
     * him (a sofa seen from behind, with him on it) he shows through it.
     */
    const wanted =
      kept !== null && entry.thing.id === kept && !entry.thing.hung
        ? onLensSide(entry.thing, eye, focus) && strength > 0
          ? CAMERA_FOREGROUND.inUse
          : 1
        : underHim(entry.thing) && !entry.thing.hung
          ? 1
          : ruled;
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
