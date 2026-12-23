/**
 * From the front door of 3B to the bathroom, down the hall and sharp into the
 * corridor, with one thumb that never leaves the glass and is put a little
 * right as the picture comes round. Three of five such runs ended in a bedroom.
 */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { FLAT_3B } from '@roomate/content';
import { findPath, navGridFor } from '@roomate/sim';
import { HeldBasis } from '../../input/useInput.ts';
import { aheadOn } from './aheadOn.ts';
import { drawnYaw } from './drawnYaw.ts';
import { UPRIGHT, Walk } from './walkThrough.testkit.ts';

const DEG = Math.PI / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
const BATHROOM = { x: 10.5, z: 7.4 } as const;
const STARTS = [
  [0.9, 2.5],
  [1, 2.5],
  [0.8, 2.5],
  [0.9, 2.62],
  [0.9, 2.38],
] as const;
/** He looks up from the thumb every so many frames, and puts it right when it is this far off, in degrees. */
const LOOKS = [
  [4, 5],
  [8, 5],
  [4, 10],
] as const;

/** How long he takes to the bathroom, in seconds; endless where he never comes there. */
function run(startX: number, startZ: number, every: number, off: number): number {
  const walk = new Walk(FLAT_3B, { x: startX, z: startZ, facing: 0 }, UPRIGHT);
  walk.stand(0.5);
  const camera = new PerspectiveCamera();
  const scratch = new Vector3();
  const yaw = (): number => {
    const { eye, look } = walk.lens;
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(look.x, look.y, look.z);
    camera.updateMatrixWorld();
    return drawnYaw(camera, walk.lens.yaw, scratch);
  };
  const held = new HeldBasis(yaw, () => 0);
  const start = { x: walk.mover.x, z: walk.mover.z };
  const way = [start, ...findPath(navGridFor(FLAT_3B), start, BATHROOM), BATHROOM];
  let thumb: number | null = null;
  let puts = 0;
  let frames = 0;
  while (Math.hypot(BATHROOM.x - walk.mover.x, BATHROOM.z - walk.mover.z) > 0.4) {
    if (frames > 60 * 15) break;
    if (frames % every === 0) {
      const { x, z } = aheadOn(way, walk.mover, 0.7);
      const wanted = wrap(Math.atan2(x - walk.mover.x, z - walk.mover.z) / DEG - yaw());
      if (thumb === null) thumb = wanted;
      if (Math.abs(wrap(wanted - thumb)) > off || frames === 0) puts = wanted;
    }
    const left = wrap(puts - (thumb ?? 0));
    thumb = (thumb ?? 0) + Math.sign(left) * Math.min(Math.abs(left), 12);
    walk.frame(held.worldOf(Math.sin(thumb * DEG), Math.cos(thumb * DEG), true));
    frames += 1;
  }
  walk.done();
  return frames > 60 * 15 ? Number.POSITIVE_INFINITY : frames / 60;
}

describe('from the front door to the bathroom with one thumb', () => {
  it.each(STARTS)('from %d, %d', (x, z) => {
    for (const [every, off] of LOOKS)
      expect(run(x, z, every, off), `looking every ${String(every)}`).toBeLessThan(6);
  });
});
