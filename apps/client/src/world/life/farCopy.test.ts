import { describe, expect, it } from 'vitest';
import { Group, Object3D, PerspectiveCamera, Vector3 } from 'three';
import { CROWD_LOD, GRAPHICS_TIERS } from '@roomate/content';
import { farSolid, lensIn } from './farCopy.ts';

const FRAME = 1 / 60;

/** Cause one: a place moved to sit on its plan (the mall: 40 m by 12 m, and down a floor or two). */
describe('the lens, from inside a place that has been moved', () => {
  it.each([0, 5.4, 10.8])('is two metres from a shopper beside it, %s m up', (y) => {
    const place = new Group();
    place.position.set(40, -y, 12);
    const crowd = new Object3D();
    place.add(crowd);
    place.updateMatrixWorld(true);
    const camera = new PerspectiveCamera();
    camera.position.set(32, 1.2, 13);
    camera.updateMatrixWorld(true);

    const shopper = new Vector3(-6, y + 1.2, 1);
    const away = lensIn(camera, crowd, new Vector3()).distanceTo(shopper);
    expect(away).toBeCloseTo(2);
    /* Past this he would be the lightest figure of all. */
    expect(away).toBeLessThan(GRAPHICS_TIERS.mid.crowdLiteM);
  });
});

/** Cause two: his full model is on its way, so the far copy is all there is of him. */
describe('the far copy near the lens', () => {
  const { neverM, leaveM, backM } = CROWD_LOD.farFromLens;

  it('is never drawn within six metres, whatever was there before', () => {
    expect(neverM).toBeGreaterThanOrEqual(6);
    for (const was of [undefined, 0, 0.5, 1]) {
      for (let d = 0.5; d < 6; d += 0.5) expect(farSolid(was, d, FRAME)).toBe(0);
    }
  });

  it('has gone before a walker reaches that line', () => {
    let solid: number | undefined;
    /* A brisk walk straight at the lens, 1.6 m/s. */
    for (let d = 12; d > neverM; d -= 1.6 * FRAME) solid = farSolid(solid, d, FRAME);
    expect(solid).toBe(0);
  });

  it('does not flicker for somebody standing on the edge, and is never left half drawn', () => {
    const middle = (leaveM + backM) / 2;
    for (const start of [0, 0.4, 0.6, 1]) {
      let solid = start;
      for (let i = 0; i < 60; i += 1) solid = farSolid(solid, middle, FRAME);
      expect([0, 1]).toContain(solid);
      const settled = solid;
      for (let i = 0; i < 60; i += 1)
        solid = farSolid(solid, middle + (i % 2 === 0 ? 0.1 : -0.1), FRAME);
      expect(solid).toBe(settled);
    }
  });

  it('comes up over a moment when he is first drawn, never all at once', () => {
    const first = farSolid(undefined, backM + 1, FRAME);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(0.2);
    let solid = first;
    for (let t = 0; t < CROWD_LOD.farFromLens.fadeS; t += FRAME)
      solid = farSolid(solid, backM + 1, FRAME);
    expect(solid).toBe(1);
  });
});
