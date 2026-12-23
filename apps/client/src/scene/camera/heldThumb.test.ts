/**
 * The thumb held straight down the glass: he runs at the lens. He keeps his
 * line while the view comes round behind him, once, and nothing spins
 * (`HeldBasis`, `input/useInput.ts`).
 */
import { describe, expect, it } from 'vitest';
import { INTERIORS, type InteriorDef } from '@roomate/content';
import { HeldBasis } from '../../input/useInput.ts';
import { UPRIGHT, Walk } from './walkThrough.testkit.ts';

const place = (id: string): InteriorDef => {
  const found = Object.values(INTERIORS).find((one) => one.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};
const turned = (from: number, to: number): number =>
  ((((to - from + 180) % 360) + 360) % 360) - 180;

/* Long clear lanes: the airport's hall, the food hall, the club's poolside. */
const LANES = [
  ['riverside-intl', 20, 26, 90],
  ['forkyard', 12, 25, 90],
  ['the-deep-end', 14, 13, 90],
] as const;

describe.each([
  ['upright', UPRIGHT],
  ['sideways', 844 / 390],
] as const)('a thumb held straight down for three seconds, %s', (_, aspect) => {
  it.each(LANES)('%s', (id, x, z, facing) => {
    const walk = new Walk(place(id), { x, z, facing: (facing * Math.PI) / 180 }, aspect);
    walk.stand(0.5);
    const start = walk.frames.length;
    const held = new HeldBasis(
      () => walk.lens.yaw,
      () => 0,
    );
    for (let i = 0; i < 180; i += 1) walk.frame(held.worldOf(0, 1, true));
    walk.done();
    const frames = walk.frames.slice(start);
    const [first, last] = [frames[0], frames.at(-1)];
    if (first === undefined || last === undefined) throw new Error('nothing walked');

    /* A straight line: nowhere further off it than a step aside. */
    const long = Math.hypot(last.x - first.x, last.z - first.z);
    expect(long).toBeGreaterThan(5);
    for (const at of frames) {
      const off =
        Math.abs((at.x - first.x) * (last.z - first.z) - (at.z - first.z) * (last.x - first.x)) /
        long;
      expect(off, `${at.x.toFixed(1)}, ${at.z.toFixed(1)}`).toBeLessThan(0.35);
    }
    /* Round once, and one way: what it turns in all is what it has turned by the end. */
    let all = 0;
    let net = 0;
    frames.forEach((at, i) => {
      const by = i === 0 ? 0 : turned(frames[i - 1]?.yaw ?? at.yaw, at.yaw);
      all += Math.abs(by);
      net += by;
    });
    expect(all).toBeLessThan(200);
    expect(all - Math.abs(net)).toBeLessThan(12);
  });
});
