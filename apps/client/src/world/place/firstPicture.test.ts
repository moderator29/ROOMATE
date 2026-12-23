/**
 * The first picture of every place there is, by every way into it, held
 * upright and sideways: him from behind, all of him, at a size that leaves
 * the place in the picture, and no front door standing open beside him.
 */
import { describe, expect, it } from 'vitest';
import { PORTALS, interiorAt, interiorSetting, type InteriorDef } from '@roomate/content';
import { UPRIGHT, Walk, type Frame } from '../../scene/camera/walkThrough.testkit.ts';
import { seesPast, solidBox, type SolidBox } from '../../scene/camera/clearance.ts';
import { doorways, inwardReach, opensOnApproach } from '../../scene/autoDoors.ts';
import { landingFor } from './arrive.ts';
import { findPath, navGridFor } from '@roomate/sim';

interface WayIn {
  readonly name: string;
  readonly place: InteriorDef;
  readonly at: ReturnType<typeof landingFor>;
}

const WAYS: readonly WayIn[] = PORTALS.flatMap((portal) => {
  const place = portal.to === null ? null : interiorAt(portal.to);
  if (place === null || interiorSetting(place.id).openAir === true) return [];
  return [{ name: `${place.id} by ${portal.objectId}`, place, at: landingFor(portal) }];
});

/** These have him bigger than a third: each by name, and the list only shrinks. */
const TIGHT: readonly string[] = [];

describe.each([
  ['upright', UPRIGHT, 0.17, 0.34],
  ['sideways', 844 / 390, 0.17, 0.42],
] as const)('the first picture, %s', (_, aspect, least, most) => {
  it.each(WAYS)('$name', ({ name, place, at }) => {
    const walk = new Walk(place, at, aspect);
    walk.stand(1);
    walk.done();
    for (const frame of [walk.frames[0], walk.frames.at(-1)]) {
      if (frame === undefined) throw new Error('no picture');
      expect(frame.seen).toBe(1);
      expect(frame.share).toBeGreaterThan(least);
      expect(frame.share).toBeLessThan(TIGHT.includes(name) ? 0.46 : most);
    }
  });
});

/** With the wall at his back the view could look from two sides: here it takes the one the ways on are on. */
const LOOKS_ON = ['tern-12-lift-12-1-down', 'tern-12-lift-12-2-down', 'street-mend'] as const;
/** The way he goes on is judged this far along it, in metres. */
const ON_METRES = 2.5;

/** The way to somewhere, in degrees, as he sets off for it. */
function waysOff(place: InteriorDef, at: WayIn['at'], to: { x: number; z: number }): number | null {
  const path = findPath(navGridFor(place), at, to);
  const on = path.find(({ x, z }) => Math.hypot(x - at.x, z - at.z) >= ON_METRES) ?? path.at(-1);
  return on === undefined ? null : (Math.atan2(on.x - at.x, on.z - at.z) * 180) / Math.PI;
}

describe.each([
  ['upright', UPRIGHT, 25],
  ['sideways', 844 / 390, 40],
] as const)('the first look goes the way the place goes on, %s', (_, aspect, most) => {
  it.each(LOOKS_ON)('%s', (id) => {
    const portal = PORTALS.find((one) => one.id === id);
    const place = interiorAt(portal?.to ?? '');
    if (portal === undefined || place === null) throw new Error(`no way in called ${id}`);
    const at = landingFor(portal);
    const walk = new Walk(place, at, aspect);
    walk.stand(1);
    walk.done();
    const ways = doorways(place.walls, place.objects).flatMap(
      (door) => waysOff(place, at, door) ?? [],
    );
    expect(ways.length).toBeGreaterThan(0);
    const turns = ways.map((way) => Math.abs(((way - walk.lens.looks + 540) % 360) - 180));
    /* And no leaves before the lens: what is soft is no wall to it, and hides him all the same. A tree's hang out. */
    const { eye } = walk.lens;
    const long = Math.hypot(at.x - eye.x, at.z - eye.z);
    for (const { id: plant, kind, x, z, width, depth } of place.objects) {
      if (!/plant|tree/.test(kind)) continue;
      const [dx, dz] = [x - eye.x, z - eye.z];
      const along = (dx * (at.x - eye.x) + dz * (at.z - eye.z)) / long;
      const aside = Math.abs(dx * (at.z - eye.z) - dz * (at.x - eye.x)) / long;
      const clear = aside - Math.max(width, depth) / 2;
      if (along > -0.8 && along < long)
        expect(clear, plant).toBeGreaterThan(kind === 'potted-tree' ? 0.5 : 0.25);
    }
    expect(turns.reduce((sum, turn) => sum + turn, 0) / turns.length).toBeLessThan(most);
  });
});

/** What stands on legs, and is seen under. */
const ON_LEGS = /table|desk|bench-low/;

/** Everything that stands in a place, as tall as it is. */
const furniture = (place: InteriorDef): readonly SolidBox[] =>
  place.objects
    .filter(({ kind, height }) => kind !== 'door' && height > 0.05)
    .map(({ kind, x, z, width, depth, height, rotation, elevation = 0 }) => {
      const turn = (rotation * Math.PI) / 180;
      const base = ON_LEGS.test(kind) ? elevation + height - 0.1 : elevation;
      return solidBox(x, z, width / 2, depth / 2, turn, base, elevation + height);
    });

/** How much of him is behind it, 0 to 1. */
function coveredBy(boxes: readonly SolidBox[], { x, z, eye }: Frame): number {
  const far = Math.hypot(eye.x - x, eye.z - z);
  const [sx, sz] = [(eye.z - z) / far, -(eye.x - x) / far];
  let covered = 0;
  let all = 0;
  for (let y = 0.1; y < 1.35; y += 0.1)
    for (const aside of [-0.27, -0.13, 0, 0.13, 0.27]) {
      all += 1;
      if (!seesPast(boxes, x + sx * aside, y, z + sz * aside, eye.x, eye.y, eye.z)) covered += 1;
    }
  return covered / all;
}

describe.each([
  ['upright', UPRIGHT],
  ['sideways', 844 / 390],
] as const)('no furniture stands before him in the first picture, %s', (_, aspect) => {
  it.each(WAYS)('$name', ({ place, at }) => {
    const walk = new Walk(place, at, aspect);
    walk.stand(1);
    walk.done();
    const boxes = furniture(place);
    for (const frame of [walk.frames[0], walk.frames.at(-1)]) {
      if (frame === undefined) throw new Error('no picture');
      expect(coveredBy(boxes, frame)).toBeLessThan(1 / 3);
    }
  });
});

it('counts a cupboard set down between them', () => {
  const [way] = WAYS;
  if (way === undefined) throw new Error('no way in');
  const walk = new Walk(way.place, way.at, UPRIGHT);
  walk.done();
  const [frame] = walk.frames;
  if (frame === undefined) throw new Error('no picture');
  const [x, z] = [(frame.x + frame.eye.x) / 2, (frame.z + frame.eye.z) / 2];
  expect(coveredBy([solidBox(x, z, 0.4, 0.4, 0, 0, 1.8)], frame)).toBeGreaterThan(0.9);
});

/** The stair door is two metres from the lifts, and opens for whoever steps out of one. */
const OPENS: readonly string[] = ['tern-house-12 by lift-lobby-1', 'tern-house-12 by lift-lobby-2'];

/** Whether the lens has a spot in the picture, however low or high. */
function inPicture({ eye, yaw }: Frame, x: number, z: number, aspect: number): boolean {
  const way = (Math.atan2(eye.x - x, eye.z - z) * 180) / Math.PI;
  const off = Math.abs(((((way - yaw) % 360) + 540) % 360) - 180);
  /* The middle of the picture; at the far edge of a wide one a door is a sliver. */
  return off < (aspect < 1 ? 26 : 38);
}

describe.each([
  ['upright', UPRIGHT],
  ['sideways', 844 / 390],
] as const)('no front door stands open in the first picture, %s', (_, aspect) => {
  it.each(WAYS.filter(({ name }) => !OPENS.includes(name)))('$name', ({ place, at }) => {
    const walk = new Walk(place, at, aspect);
    walk.stand(1);
    walk.done();
    const frame = walk.frames.at(-1);
    if (frame === undefined) throw new Error('no picture');
    const open = place.objects
      .filter((object) => opensOnApproach(object, null))
      .filter((door) => Math.hypot(door.x - at.x, door.z - at.z) < inwardReach(door).reach)
      .filter((door) => inPicture(frame, door.x, door.z, aspect))
      .map(({ id }) => id);
    expect(open).toEqual([]);
  });
});
