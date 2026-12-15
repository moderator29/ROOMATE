import { describe, expect, it } from 'vitest';
import { Vector4 } from 'three';
import { FACE_DRAW, FACE_RIGS } from '@roomate/content';
import { FaceDriver } from './faceDriver.ts';
import type { FaceSlots } from './faceMesh.ts';

function slots(): FaceSlots {
  return {
    a: new Vector4(),
    b: new Vector4(),
    c: new Vector4(),
    d: new Vector4(),
    e: new Vector4(),
    f: new Vector4(),
    style: new Vector4(),
  };
}

/** The mouth bend a face settles on, close up or at the play camera's distance. */
function settledCurve(id: 'boss', far: number): number {
  const rig = FACE_RIGS[id];
  if (rig === undefined) throw new Error(`no face rig for ${id}`);
  const driver = new FaceDriver(rig, 1);
  const out = slots();
  for (let i = 0; i < 120; i += 1)
    driver.update(1 / 30, 'angry', out, null, 0, { talk: 0, burst: 0, far });
  return out.c.y;
}

describe('a shaded face at a distance', () => {
  it('pushes the mouth further from neutral when the head is small on screen', () => {
    const near = settledCurve('boss', 0);
    const far = settledCurve('boss', 1);
    const neutral = FACE_RIGS.boss?.neutral.mouthCurve ?? 0.15;
    expect(Math.abs(far - neutral)).toBeGreaterThan(Math.abs(near - neutral) * 1.3);
    expect(FACE_DRAW.shaded.far.gain).toBeGreaterThan(1);
  });
});
