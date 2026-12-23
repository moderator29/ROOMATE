import { describe, expect, it } from 'vitest';
import { CHARACTERS, FOOD_PROPS, carryStyleOf, catalogueItem } from '@roomate/content';
import { Vector3 } from 'three';
import { loadBody } from '../clips/posedBody.testkit.ts';
import { armfulOn } from './armful.ts';

const styleOf = (id: string): string => carryStyleOf(id, catalogueItem(id)?.category ?? 'oddment');

describe('what he carries', () => {
  /* The box of cereal was a pink tin in one paw (22 December). */
  it('is in both arms when no paw closes round it, and in one when it does', () => {
    for (const id of ['breakfast-cereal', 'bread-loaf', 'eggs-dozen']) {
      expect(styleOf(id), id).toBe('both-arms');
    }
    for (const id of ['fizz-can', 'jam-jar', 'tinned-beans', 'chocolate-bar']) {
      expect(styleOf(id), id).toBe('one-hand');
    }
  });

  const box = FOOD_PROPS['breakfast-cereal'];
  it('is held clear of him, under his chin, with a paw either side', () => {
    if (box === undefined) throw new Error('no cereal');
    const size = [box.width, box.height, box.depth] as const;
    const chest = [0, 0, 0.2] as const;
    const { base, wrists } = armfulOn(chest, 0.4, size);
    expect(base[2] - box.depth / 2).toBeGreaterThan(chest[2]);
    expect(base[1] + box.height).toBeLessThanOrEqual(0.2);
    for (const [x, y] of wrists) {
      expect(Math.abs(x)).toBeGreaterThan(box.width / 2);
      expect(y).toBeGreaterThan(base[1]);
      expect(y).toBeLessThan(base[1] + box.height);
    }
    expect(Math.sign(wrists[0][0])).toBe(1);
    expect(Math.sign(wrists[1][0])).toBe(-1);
  });

  it('is within reach of every pair of arms in the cast', async () => {
    if (box === undefined) throw new Error('no cereal');
    for (const { id, model } of CHARACTERS) {
      if (model === null) continue;
      const body = (await loadBody(model)).pose('idle', 0);
      const at = (bone: string): Vector3 => {
        const joint = body.joint(`mixamorig${bone}`);
        if (joint === undefined) throw new Error(`${id} has no ${bone}`);
        return new Vector3().setFromMatrixPosition(joint);
      };
      const [shoulder, elbow, wrist] = [at('LeftArm'), at('LeftForeArm'), at('LeftHand')];
      const reach = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
      const [low, high] = [at('Hips').y, at('Neck').y];
      const front = Math.max(
        ...body.points
          .filter(({ x, y }) => Math.abs(x) < 0.08 && y > low && y < (low + high) / 2)
          .map(({ z }) => z),
      );
      const { wrists } = armfulOn([0, (low + high) / 2, front], high - low, [
        box.width,
        box.height,
        box.depth,
      ]);
      /* The Boss's arms are the short ones: held lower, his paws came short of the box. */
      expect(shoulder.distanceTo(new Vector3(...wrists[0])) / reach, id).toBeLessThan(0.98);
    }
  }, 120_000);
});
