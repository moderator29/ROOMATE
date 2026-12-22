/** The loft's seats, measured off the drawn cushions: the raccoon cut, in metres. */

import { describe, expect, it } from 'vitest';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { LOFT_3B, LOFT_CUT } from '@roomate/content';
import { geometryFor, type Part } from '../../shapes.tsx';
import { clubChair, velvetSofa } from './seating.ts';

/** The highest cloth or hide over a point of the seat's own floor plan. */
function heightAt(parts: readonly Part[], x: number, z: number): number {
  let top = 0;
  const p = new Vector3();
  for (const part of parts) {
    if (part.surface !== 'cloth' && part.surface !== 'leather') continue;
    const turn = part.turn ?? [0, 0, 0];
    const world = new Matrix4().compose(
      new Vector3(...part.at),
      new Quaternion().setFromEuler(new Euler(turn[0], turn[1], turn[2])),
      new Vector3(...(part.scale ?? [1, 1, 1])),
    );
    const position = geometryFor(part.shape).getAttribute('position');
    for (let i = 0; i < position.count; i += 1) {
      p.fromBufferAttribute(position, i).applyMatrix4(world);
      if (Math.abs(p.x - x) < 0.06 && Math.abs(p.z - z) < 0.045) top = Math.max(top, p.y);
    }
  }
  return top;
}

const pieces = [
  ['loft-sofa', velvetSofa, 0.78],
  ['loft-club-chair', clubChair, 0],
] as const;

describe.each(pieces)('%s', (id, build, x) => {
  const object = LOFT_3B.objects.find((o) => o.id === id);
  if (object === undefined) throw new Error(`no ${id}`);
  const parts = build(object);
  const front = object.depth / 2;

  it('has its cushion at the cut', () => {
    expect(Math.abs(heightAt(parts, x, front - 0.2) - LOFT_CUT.seat)).toBeLessThan(0.02);
  });

  it('is as deep as the cut from its lip to what he leans on', () => {
    let depth = 0;
    while (depth < 0.8 && heightAt(parts, x, front - 0.04 - depth) < LOFT_CUT.seat + 0.09) {
      depth += 0.01;
    }
    expect(depth + 0.04).toBeGreaterThan(LOFT_CUT.seatDepth - 0.03);
    expect(depth + 0.04).toBeLessThan(0.42);
  });

  it('sits him over the cushion, not on its lip or in its back', () => {
    for (const seat of object.restAt ?? []) {
      const turn = (object.rotation * Math.PI) / 180;
      const dx = seat.x - object.x;
      const dz = seat.z - object.z;
      const ahead = dx * Math.sin(turn) + dz * Math.cos(turn);
      expect(ahead).toBeGreaterThan(front - 0.35);
      expect(ahead).toBeLessThan(front - 0.15);
    }
  });
});
