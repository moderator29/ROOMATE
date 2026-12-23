/**
 * The first picture of every place there is, by every way into it, held
 * upright and sideways: him from behind, all of him, at a size that leaves
 * the place in the picture, and no front door standing open beside him.
 */
import { describe, expect, it } from 'vitest';
import { PORTALS, interiorAt, interiorSetting, type InteriorDef } from '@roomate/content';
import { UPRIGHT, Walk, type Frame } from '../../scene/camera/walkThrough.testkit.ts';
import { inwardReach, opensOnApproach } from '../../scene/autoDoors.ts';
import { landingFor } from './arrive.ts';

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
      .filter(opensOnApproach)
      .filter((door) => Math.hypot(door.x - at.x, door.z - at.z) < inwardReach(door).reach)
      .filter((door) => inPicture(frame, door.x, door.z, aspect))
      .map(({ id }) => id);
    expect(open).toEqual([]);
  });
});
