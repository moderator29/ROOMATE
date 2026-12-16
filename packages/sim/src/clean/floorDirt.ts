/**
 * The floor's dirt, and the broom that moves it.
 *
 * Each patch of floor (`FLOOR_PATCHES`) keeps a level from 0 to 100 in the
 * household. Living in the flat raises it; a sweep takes it back to nothing
 * and gives the flat back cleanliness for every point swept, so the broom
 * changes the game and not only the picture.
 *
 * The crumbs themselves are a pure function of the patch, its level and the
 * house seed: crumb `i` lies in the same spot every time and appears once
 * the level passes its own threshold, so a floor fills up crumb by crumb
 * rather than reshuffling. During a sweep, where each crumb is is a pure
 * function of how far through the action it is (`sweptCrumbs`): the broom
 * runs from the patch's far end to the pile, each crumb moves once the
 * broom reaches it and travels in front of it, then the pile goes into the
 * dustpan. No clock, no timer, no `Math.random`.
 */

import { FLOOR_DIRT, FLOOR_PATCHES, type FloorPatchDef, type InteriorDef } from '@roomate/content';
import { createRng, nextRandom, seedFromString, type RngState } from '../core/rng.js';

/** Each patch's dirt, by patch id. */
export type FloorDirt = Readonly<Record<string, number>>;

export interface Crumb {
  readonly x: number;
  readonly z: number;
  /** Metres across. */
  readonly size: number;
  /** Radians about y, so no two crumbs lie the same way. */
  readonly turn: number;
  /** 0 to 1: dust to crumb, for the shade it is drawn in. */
  readonly tone: number;
  /** 0 to 1 while the dustpan takes it; 1 is gone. */
  readonly binned: number;
}

function clampLevel(level: number): number {
  return Math.min(FLOOR_DIRT.maxLevel, Math.max(0, level));
}

/** A new flat's floors: lived in, not filthy. */
export function createFloorDirt(): FloorDirt {
  return Object.fromEntries(FLOOR_PATCHES.map((patch) => [patch.id, FLOOR_DIRT.startLevel]));
}

/** The level on a patch; a household saved before the floor existed reads as new. */
export function dirtOn(floor: FloorDirt | undefined, patchId: string): number {
  return floor?.[patchId] ?? FLOOR_DIRT.startLevel;
}

/** The floors after `dtHours` with `occupants` at home: each patch gathers its share. */
export function dirtyFloor(
  floor: FloorDirt | undefined,
  occupants: number,
  dtHours: number,
): FloorDirt {
  const gain = FLOOR_DIRT.perOccupantHour * Math.max(0, occupants) * Math.max(0, dtHours);
  return Object.fromEntries(
    FLOOR_PATCHES.map((patch) => [
      patch.id,
      clampLevel(dirtOn(floor, patch.id) + gain * patch.share * FLOOR_PATCHES.length),
    ]),
  );
}

/** The patch a sweep from this object cleans: the one nearest where he stands. */
export function patchForObject(
  apartment: InteriorDef,
  objectId: string,
): FloorPatchDef | undefined {
  const object = apartment.objects.find((o) => o.id === objectId);
  if (object === undefined) return undefined;
  const at = object.interactAt ?? { x: object.x, z: object.z };
  let best: FloorPatchDef | undefined;
  let bestDistance = Infinity;
  for (const patch of FLOOR_PATCHES) {
    const d = Math.hypot(patch.x - at.x, patch.z - at.z);
    if (d < bestDistance) {
      best = patch;
      bestDistance = d;
    }
  }
  return best;
}

export interface SweepResult {
  readonly floor: FloorDirt;
  /** Points of dirt swept up. */
  readonly swept: number;
  /** What that is worth to the flat's cleanliness. */
  readonly cleanlinessGain: number;
}

/** A patch swept clean: its level to nothing, and the flat cleaner by what it held. */
export function sweepFloor(floor: FloorDirt | undefined, patchId: string): SweepResult {
  const swept = dirtOn(floor, patchId);
  const next: Record<string, number> = { ...createFloorDirt(), ...(floor ?? {}) };
  next[patchId] = 0;
  return { floor: next, swept, cleanlinessGain: swept * FLOOR_DIRT.cleanlinessPerDirt };
}

/** The level at which crumb `index` of a patch first shows. */
export function crumbThreshold(index: number): number {
  const span = FLOOR_DIRT.maxLevel - FLOOR_DIRT.visibleFrom;
  return FLOOR_DIRT.visibleFrom + (index * span) / FLOOR_DIRT.crumbsAtFull;
}

function roll(rng: { state: RngState }): number {
  const next = nextRandom(rng.state);
  rng.state = next.state;
  return next.value;
}

/** Every crumb lying on a patch at this level, in its own fixed spot. */
export function crumbsOn(patch: FloorPatchDef, level: number, houseSeed: number): Crumb[] {
  const rng = { state: createRng(seedFromString(`${String(houseSeed)}:${patch.id}`)) };
  const crumbs: Crumb[] = [];
  for (let i = 0; i < FLOOR_DIRT.crumbsAtFull; i += 1) {
    /* Rolled whether or not it shows, so crumb i is always in the same place. */
    const u = roll(rng) * 2 - 1;
    const v = roll(rng) * 2 - 1;
    const size = FLOOR_DIRT.crumbMinM + roll(rng) * (FLOOR_DIRT.crumbMaxM - FLOOR_DIRT.crumbMinM);
    const turn = roll(rng) * Math.PI * 2;
    const tone = roll(rng);
    if (level < crumbThreshold(i)) continue;
    /* Gathered a little towards the middle, the way dirt collects where people walk. */
    crumbs.push({
      x: patch.x + u * Math.abs(u) ** 0.3 * patch.halfX,
      z: patch.z + v * Math.abs(v) ** 0.3 * patch.halfZ,
      size,
      turn,
      tone,
      binned: 0,
    });
  }
  return crumbs;
}

/** The way along a patch's sweep, from its pile towards where the broom starts. */
interface SweepAxis {
  /** Unit vector from the pile to the start. */
  readonly ux: number;
  readonly uz: number;
  /** Metres from the pile to the start. */
  readonly length: number;
}

function sweepAxis(patch: FloorPatchDef): SweepAxis {
  const dx = patch.fromX - patch.pileX;
  const dz = patch.fromZ - patch.pileZ;
  const length = Math.max(Math.hypot(dx, dz), 1e-6);
  return { ux: dx / length, uz: dz / length, length };
}

/**
 * How far from the pile the broom's head is, `progress` of the way through
 * a sweep, in metres along the axis. It runs at an even pace from the start
 * to a little past the pile, so the last crumbs are caught too, then waits
 * at the pile while the dustpan works.
 */
function frontAt(axis: SweepAxis, progress: number): number {
  const strokes = Math.min(1, Math.max(0, progress) / FLOOR_DIRT.sweepShare);
  return axis.length - (axis.length + FLOOR_DIRT.catchM) * strokes;
}

/** Where the sweeper stands and faces, `progress` of the way through a sweep. */
export interface SweepStand {
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 is +z: towards the pile. */
  readonly facing: number;
}

/**
 * Where a sweeper stands so the broom's head is on the line of crumbs:
 * `broomAheadM` behind the head, facing the pile. The film blocks a
 * sweeper to this, so the broom and the crumbs it moves are never apart.
 */
export function sweepStand(patch: FloorPatchDef, progress: number): SweepStand {
  const axis = sweepAxis(patch);
  const head = Math.max(0, frontAt(axis, progress));
  const behind = head + FLOOR_DIRT.broomAheadM;
  return {
    x: patch.pileX + axis.ux * behind,
    z: patch.pileZ + axis.uz * behind,
    facing: (Math.atan2(-axis.ux, -axis.uz) * 180) / Math.PI,
  };
}

/**
 * The crumbs as they lie `progress` of the way through a sweep (0 to 1).
 * Over the first `sweepShare` the broom's head runs from the patch's far
 * end to the pile: a crumb lies still until the head reaches it, is caught
 * over `catchM`, then travels in a broom-wide line just in front of the
 * head, so the pile grows as it goes and arrives with it. After that the
 * dustpan takes the pile, crumb by crumb, until none is left.
 */
export function sweptCrumbs(
  crumbs: readonly Crumb[],
  patch: FloorPatchDef,
  progress: number,
): Crumb[] {
  const p = Math.min(1, Math.max(0, progress));
  const axis = sweepAxis(patch);
  const front = frontAt(axis, p);
  const head = Math.max(0, front);
  const pan =
    p <= FLOOR_DIRT.sweepShare ? 0 : (p - FLOOR_DIRT.sweepShare) / (1 - FLOOR_DIRT.sweepShare);
  return crumbs.map((crumb, i) => {
    const dx = crumb.x - patch.pileX;
    const dz = crumb.z - patch.pileZ;
    /* Along the sweep (0 at the pile) and across it. */
    const along = dx * axis.ux + dz * axis.uz;
    const across = dx * -axis.uz + dz * axis.ux;
    const caught = Math.min(1, Math.max(0, (along - front) / FLOOR_DIRT.catchM));
    const eased = caught * caught * (3 - 2 * caught);
    /* Each crumb keeps its own place in the line, so the line has depth. */
    const place = (i * 0.618034) % 1;
    const lineAlong = head - place * FLOOR_DIRT.gatherDepthM;
    const lineAcross =
      Math.sign(across) * Math.min(Math.abs(across) * 0.35, FLOOR_DIRT.gatherHalfM);
    const nowAlong = along + (lineAlong - along) * eased;
    const nowAcross = across + (lineAcross - across) * eased;
    const into = crumbs.length <= 1 ? 0 : i / (crumbs.length - 1);
    const binned = Math.min(1, Math.max(0, (pan - into * 0.7) / 0.3));
    return {
      ...crumb,
      x: patch.pileX + axis.ux * nowAlong - axis.uz * nowAcross,
      z: patch.pileZ + axis.uz * nowAlong + axis.ux * nowAcross,
      turn: crumb.turn + eased * (along - nowAlong) * 3,
      binned,
    };
  });
}
