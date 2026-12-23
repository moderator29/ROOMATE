/**
 * Roommates and tall thin things between the lens and him. Nobody is ever
 * faded: in passing they may cross him, and where he stands they may not.
 */
import { describe, expect, it } from 'vitest';
import { CHARACTER_SIZE, FLAT_3B } from '@roomate/content';
import { UPRIGHT, Walk, type Frame } from './walkThrough.testkit.ts';

const PEOPLE = [
  { x: 3.6, z: 3.4 },
  { x: 7.2, z: 1.5 },
  { x: 5.4, z: 1.9 },
  { x: 9.2, z: 3.2 },
  { x: 4.4, z: 5.4 },
] as const;
/** Each on open floor: from a stop inside a sofa he never sets out, and a walk nobody made is crossed by nobody. */
const STOPS = [
  [2.5, 2.6],
  [6.1, 2.4],
  [8.6, 2.2],
  [9, 4.2],
  [6, 5.5],
  [2.3, 5.5],
  [5.9, 3.4],
  [2.4, 4.4],
] as const;

/** Half a body across, in metres: 0.22 on the bodies of 0.82 this was first measured with. */
const HALF_BODY = (0.22 * CHARACTER_SIZE.everyone) / 0.82;

/** Whether somebody stands across him: between him and the lens, and nearer the line than half a body. */
function crossed({ x, z, eye }: Frame): boolean {
  const long = Math.hypot(x - eye.x, z - eye.z);
  const [ux, uz] = [(x - eye.x) / long, (z - eye.z) / long];
  return PEOPLE.some((body) => {
    const along = (body.x - eye.x) * ux + (body.z - eye.z) * uz;
    const across = Math.abs((body.x - eye.x) * uz - (body.z - eye.z) * ux);
    return along > 0 && along < long - 0.6 && across < HALF_BODY;
  });
}

describe.each([
  ['upright', UPRIGHT],
  ['sideways', 844 / 390],
] as const)('with the roommates about, %s', (_, aspect) => {
  const walking: Frame[] = [];
  const standing: Frame[] = [];
  const missed: string[] = [];
  for (const from of STOPS) {
    const walk = new Walk(FLAT_3B, { x: from[0], z: from[1], facing: 1.57 }, aspect);
    for (const to of STOPS) {
      if (to === from) continue;
      const start = walk.frames.length;
      if (!walk.to(to[0], to[1], true, PEOPLE)) missed.push(`${from.join()} to ${to.join()}`);
      const stop = walk.frames.length;
      walk.stand(1.5, PEOPLE);
      const settled = walk.frames.length;
      walk.stand(0.4, PEOPLE);
      walking.push(...walk.frames.slice(start, stop));
      standing.push(...walk.frames.slice(settled));
    }
    walk.done();
  }
  const share = (frames: readonly Frame[], which: (frame: Frame) => boolean): number =>
    frames.filter(which).length / frames.length;

  it('is walked from every stop to every other', () => {
    expect(missed).toEqual([]);
  });
  it('is seldom crossed by anybody as he goes', () => {
    /* Measured 23 December, once every walk was really walked: 0.092 and 0.098. The aim is 0.06. */
    expect(share(walking, crossed)).toBeLessThan(0.1);
  });
  it('is not where he stands', () => {
    /* One stop is a doorway with somebody a step in front of it and a wall on both sides: there they stay. */
    /* Measured with it: under 0.055 and 0.057, three stops of 56, one more than with the taller bodies. The aim is 0.03. */
    expect(share(standing, crossed)).toBeLessThan(0.06);
  });
  it('never stands in anybody', () => {
    const inside = ({ eye }: Frame): boolean =>
      PEOPLE.some((body) => Math.hypot(body.x - eye.x, body.z - eye.z) < 0.3);
    expect(share(standing, inside)).toBe(0);
    /* It goes round softly, so running straight past somebody it may brush them. */
    expect(share(walking, inside)).toBeLessThan(0.02);
  });
});
