import { describe, expect, it } from 'vitest';
import { cutGarment, type GarmentCutSpec, type SkinSource } from './skinnedGarment.ts';

/**
 * A body small enough to reason about: an open tube for the trunk, a foot
 * at the floor so the body is a metre tall, and one loose fur shingle
 * standing off the chest.
 */
function body(): SkinSource {
  const position: number[] = [];
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  const index: number[] = [];
  const add = (x: number, y: number, z: number, joint: number): number => {
    position.push(x, y, z);
    skinIndex.push(joint, 0, 0, 0);
    skinWeight.push(1, 0, 0, 0);
    return position.length / 3 - 1;
  };
  const sides = 16;
  const rings = 9;
  const first = position.length / 3;
  for (let r = 0; r < rings; r += 1) {
    const y = 0.3 + (0.7 * r) / (rings - 1);
    for (let s = 0; s < sides; s += 1) {
      const a = (2 * Math.PI * s) / sides;
      add(0.15 * Math.cos(a), y, 0.15 * Math.sin(a), y < 0.5 ? 0 : 1);
    }
  }
  for (let r = 0; r + 1 < rings; r += 1) {
    for (let s = 0; s < sides; s += 1) {
      const a = first + r * sides + s;
      const b = first + r * sides + ((s + 1) % sides);
      const c = a + sides;
      const d = b + sides;
      index.push(a, c, b, b, c, d);
    }
  }
  /* A foot on the floor, moved by the hips. */
  index.push(add(0, 0, 0, 0), add(0.05, 0, 0, 0), add(0, 0.05, 0, 0));
  /* A fur shingle on the chest, a few centimetres off the tube. */
  index.push(add(0.21, 0.7, 0, 1), add(0.21, 0.72, 0.01, 1), add(0.21, 0.71, -0.01, 1));
  return {
    position,
    skinIndex,
    skinWeight,
    index,
    joints: ['Hips', 'Spine'],
    jointHeight: [0.5, 0.7],
  };
}

const SPEC: GarmentCutSpec = {
  covers: ['Spine'],
  hemBelowHips: 0.05,
  thickness: 0.01,
  smooth: 2,
  trimWidth: 0.05,
  furCover: 0.1,
};

describe('a garment cut from his own body', () => {
  const cut = cutGarment(body(), SPEC);

  it('cuts something, and every number in it is a number', () => {
    expect(cut).not.toBeNull();
    for (const value of cut?.position ?? []) expect(Number.isFinite(value)).toBe(true);
    for (const value of cut?.normal ?? []) expect(Number.isFinite(value)).toBe(true);
  });

  it('keeps the tube above the hem and drops the foot and the shingle', () => {
    const count = (cut?.position.length ?? 0) / 3;
    /*
     * Rings from 0.475 up: the hips ring at 0.475 and the six Spine rings
     * above it, 112 points, then split once through the middle of each of
     * its 304 edges.
     */
    expect(count).toBe(16 * 7 + 304);
    for (let v = 0; v < count; v += 1) expect(cut?.position[v * 3 + 1]).toBeGreaterThan(0.4);
  });

  it('stands out over the shingle rather than letting it poke through', () => {
    const count = (cut?.position.length ?? 0) / 3;
    let nearest = Infinity;
    let reach = 0;
    for (let v = 0; v < count; v += 1) {
      const x = cut?.position[v * 3] ?? 0;
      const y = cut?.position[v * 3 + 1] ?? 0;
      const z = cut?.position[v * 3 + 2] ?? 0;
      const d = Math.hypot(x - 0.21, y - 0.71, z);
      if (d < nearest) {
        nearest = d;
        reach = Math.hypot(x, z);
      }
    }
    expect(reach).toBeGreaterThan(0.21);
  });

  it('draws the edges of the cut as trim and the middle as cloth', () => {
    const count = (cut?.position.length ?? 0) / 3;
    let top = 0;
    let middle = 0;
    for (let v = 0; v < count; v += 1) {
      const y = cut?.position[v * 3 + 1] ?? 0;
      if (y > 0.95) top += cut?.trim[v] ?? 0;
      if (y > 0.65 && y < 0.8) middle += cut?.trim[v] ?? 0;
    }
    expect(top).toBeGreaterThan(0);
    expect(middle).toBe(0);
  });

  it('moves with the joints the body moves with', () => {
    expect(new Set(cut?.skinIndex)).toEqual(new Set([0, 1]));
    expect(cut?.index.length).toBe(16 * 6 * 2 * 4 * 3);
  });

  it('is nothing when the body has none of what it covers', () => {
    expect(cutGarment(body(), { ...SPEC, covers: ['LeftArm'], hemBelowHips: -1 })).toBeNull();
  });
});
