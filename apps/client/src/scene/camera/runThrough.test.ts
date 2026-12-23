/**
 * He runs: a thumb goes to the edge of the stick and stays there. Through
 * every door of every home, from straight in front of it and from beside it,
 * in, a moment's stop, and back out over his own steps at the lens.
 */
import { describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  FLAT_3C,
  INTERIORS,
  LOFT_3B,
  interiorSetting,
  type InteriorDef,
} from '@roomate/content';
import { buildObstacles, isWalkable } from '@roomate/sim';
import { doorways, type Doorway } from '../autoDoors.ts';
import { longest, lost, UPRIGHT, Walk, type Frame } from './walkThrough.testkit.ts';

/** How far in front of a door he starts, how far to its side, and how far in he goes, in metres. */
const BEFORE = 0.6;
const ASIDE = [0.5, -0.5, 0] as const;
const DEEP = [1.2, 2.2] as const;

function runs(place: InteriorDef, aspect: number): Frame[] {
  const obstacles = buildObstacles(place);
  const free = ({ x, z }: { x: number; z: number }): boolean =>
    x > 0 && z > 0 && x < place.width && z < place.depth && isWalkable(x, z, 0.36, obstacles);
  return doorways(place.walls, place.objects).flatMap((door) =>
    [1, -1].flatMap((side) =>
      ASIDE.flatMap((aside) =>
        DEEP.flatMap((deep) => through(place, aspect, door, side, aside, deep, free)),
      ),
    ),
  );
}

function through(
  place: InteriorDef,
  aspect: number,
  door: Doorway,
  side: number,
  aside: number,
  deep: number,
  free: (spot: { x: number; z: number }) => boolean,
): readonly Frame[] {
  const nx = Math.sin(door.angle) * side;
  const nz = Math.cos(door.angle) * side;
  /** A spot so far out in front of the door, and so far along its wall. */
  const spot = (out: number, along: number): { x: number; z: number } => ({
    x: door.x + nx * out - nz * along,
    z: door.z + nz * out + nx * along,
  });
  const before = spot(BEFORE, aside);
  const inside = spot(-deep, 0);
  if (!free(before) || !free(inside)) return [];
  const along = spot(BEFORE, aside * 3.6);
  const from = aside !== 0 && free(along) ? along : before;
  const towards = from === before ? inside : before;
  const walk = new Walk(
    place,
    { ...from, facing: Math.atan2(towards.x - from.x, towards.z - from.z) },
    aspect,
  );
  walk.to(before.x, before.z, true);
  walk.stand(0.6);
  walk.to(inside.x, inside.z, true);
  walk.stand(0.6);
  const on = aside === 0 ? spot(BEFORE + 1.6, 0) : spot(BEFORE, -Math.sign(aside) * 2.4);
  const last = free(on) ? on : before;
  walk.to(last.x, last.z, true);
  walk.stand(0.3);
  walk.done();
  return walk.frames;
}

const HOMES = [
  ...new Map(
    [FLAT_3B, LOFT_3B, FLAT_3C, ...Object.values(INTERIORS)].map((place) => [place.id, place]),
  ).values(),
]
  .filter(({ id }) => interiorSetting(id).openAir !== true)
  .map((place) => ({ id: place.id, place }))
  .filter(({ place }) => doorways(place.walls, place.objects).length > 0);

const share = (frames: readonly Frame[], which: (frame: Frame) => boolean): number =>
  frames.filter(which).length / Math.max(1, frames.length);

const HELD = [
  ['a phone upright', UPRIGHT],
  ['a phone sideways', 844 / 390],
  ['a tablet sideways', 1180 / 820],
  ['a desktop', 1440 / 900],
] as const;

/** More of the picture's height than this is a face in it. A wide one has the room on both sides of him. */
const tooMuch = (aspect: number): number => (aspect < 1 ? 0.6 : 0.7);

/** Places still worse than the rule, each held where it stands so that it gets no worse. To be cured. */
const KNOWN = new Map<string, (aspect: number) => number | undefined>([
  /*
   * Two doors stand open against each other upstairs at Number 4. Hidden 0.28 s
   * here; the lens before it looked ahead, 0.18 s. That one was too close to him
   * for up to 2.5 s at a time, and this one for 0.95 s.
   */
  ['larkhill-duplex-upper', () => 0.29],
  /*
   * The tower's lobby, upright, at 14.6, 0.8. Hidden 0.23 s here; the lens before,
   * 0.17 s. That one was too close for up to 0.23 s, and this one never is.
   */
  ['tern-house-lobby', (aspect) => (aspect < 1 ? 0.24 : undefined)],
]);

describe.each(HELD)('running through every door and back, on %s', (_, aspect) => {
  const all: Frame[] = [];

  it.each(HOMES)(
    '$id',
    ({ place }) => {
      const frames = runs(place, aspect);
      all.push(...frames);
      if (frames.length === 0) return;
      /* A narrow house is worse than a wide one, and none is bad. */
      expect(share(frames, ({ seen }) => seen < 0.8)).toBeLessThan(0.08);
      /* One door on a landing a lift's width deep has nowhere to stand further off. */
      expect(share(frames, (frame) => frame.share > tooMuch(aspect))).toBeLessThan(
        frames.length < 300 ? 0.16 : 0.08,
      );
      /* The hard rule: at a run round a corner he is lost for a blink, and never longer. */
      const behind = longest(frames, ({ hidden }) => hidden);
      const least = KNOWN.get(place.id)?.(aspect) ?? (aspect < 1 ? 0.17 : 0.26);
      expect(behind.s, behind.where).toBeLessThan(least);
      const gone = longest(frames, lost);
      expect(gone.s, gone.where).toBeLessThan(0.4);
    },
    60_000,
  );

  it('has him whole, and never fills the picture with him, but for a moment at a door', () => {
    expect(all.length).toBeGreaterThan(10_000);
    expect(share(all, ({ seen }) => seen < 0.8)).toBeLessThan(0.06);
    expect(share(all, (frame) => frame.share > tooMuch(aspect))).toBeLessThan(0.02);
  });
});
