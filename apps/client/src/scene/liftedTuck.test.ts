import { describe, expect, it } from 'vitest';
import { openEdges } from './liftedFit.ts';
import { drapeHems } from './liftedHem.ts';
import { tuck, type TuckBody } from './liftedTuck.ts';

/** A square tube along Y with a ring at each of the given heights, faces outward, open at both ends. */
function tube(half: number, ...heights: number[]): { position: Float32Array; index: Uint32Array } {
  const ring = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  const position = heights.flatMap((y) => ring.flatMap(([x, z]) => [x ?? 0, y, z ?? 0]));
  const index: number[] = [];
  for (let row = 0; row + 1 < heights.length; row += 1)
    for (let side = 0; side < 4; side += 1) {
      const a = row * 4 + side;
      const b = row * 4 + ((side + 1) % 4);
      index.push(a, a + 4, b, b, a + 4, b + 4);
    }
  return { position: Float32Array.from(position), index: Uint32Array.from(index) };
}

const skin = (count: number, joint: number) => {
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let v = 0; v < count; v += 1) {
    skinIndex[v * 4] = joint;
    skinWeight[v * 4] = 1;
  }
  return { skinIndex, skinWeight };
};

/* A sleeve the length of the forearm, from the elbow at 0 to the wrist at 1. */
const sleeveTube = tube(0.1, 0, 0.5, 1);
const sleeve = { ...sleeveTube, ...skin(12, 0), joints: ['LeftForeArm'] };
const rim = openEdges(sleeve.position, sleeve.index);

/** Something of his on one joint. The hips and legs stand well behind: nothing here is a tail. */
function part(half: number, joint: string, ...heights: number[]): TuckBody {
  const made = tube(half, ...heights);
  const joints = [joint, 'Hips', 'LeftUpLeg', 'LeftForeArm', 'LeftHand'];
  return {
    ...made,
    ...skin(made.position.length / 3, 0),
    uv: new Float32Array((made.position.length / 3) * 2),
    joints,
    jointPosition: [0, 0, 0, 0, 0, -5, 0, 0, -5, 0, 0, 0, 0, 1, 0],
  };
}
const open = { closed: false };
const hidden = (body: TuckBody): number =>
  tuck(body, sleeve, rim, open).hides.reduce((sum, on) => sum + on, 0);

describe('the wearer tucked under a sleeve', () => {
  it('leaves out an arm inside the sleeve', () => {
    expect(hidden(part(0.06, 'LeftForeArm', 0.2, 0.8))).toBe(8);
  });

  it('draws a paw that comes out of the cuff whole: no hole behind its fingers', () => {
    /* Half its triangles have their middle inside the sleeve. All of them reach out of it. */
    expect(hidden(part(0.06, 'LeftHand', 0.7, 1.25))).toBe(0);
  });

  it('brings in an arm fatter than the sleeve and leaves it out', () => {
    const body = part(0.14, 'LeftForeArm', 0.2, 0.8);
    const { hides, position } = tuck(body, sleeve, rim, open);
    expect(hides.reduce((sum, on) => sum + on, 0)).toBe(8);
    for (let i = 0; i < position.length; i += 3)
      expect(Math.max(Math.abs(position[i] ?? 0), Math.abs(position[i + 2] ?? 0))).toBeLessThan(
        0.1 + 1e-6,
      );
  });

  it('gives a strip between his own cuff and his paw the colour of the paw', () => {
    /* His jumper to just past the cuff, then the paw. */
    const body = part(0.12, 'LeftForeArm', 0.8, 1.02, 1.1, 1.3);
    const uv = body.uv as Float32Array;
    for (let i = 0; i < uv.length; i += 1) uv[i] = i < 16 ? 0.25 : 0.75;
    for (let v = 8; v < 16; v += 1) (body.skinIndex as Uint16Array)[v * 4] = 4;
    const clothes = Uint8Array.from({ length: 24 }, (_, t) => (t < 16 ? 1 : 0));
    const { flat, hides } = tuck(body, sleeve, rim, { closed: false, clothes });
    expect(Array.from(hides.slice(0, 8))).toEqual(new Array(8).fill(1));
    expect(flat.length).toBeGreaterThan(0);
    for (let i = 0; i < flat.length; i += 3) expect(flat[i + 1]).toBeCloseTo(0.75, 5);
  });

  it('leaves alone what is far outside the cloth', () => {
    expect(hidden(part(0.5, 'Hips', 0.2, 0.8))).toBe(0);
  });
});

describe('a hem over a shoe', () => {
  it('stands clear of a shoe wider than the trouser it was cut for', () => {
    const joints = ['LeftLeg', 'LeftFoot'];
    const jointPosition = [0, 0.6, 0, 0, 0, 0];
    const leg = tube(0.1, 0.6, 0.2, -0.05);
    const cloth = { index: leg.index, ...skin(12, 0), joints };
    const rows = Array.from({ length: 12 }, (_, row) => 0.1 - row * 0.02);
    const shoe = { ...tube(0.13, ...rows), ...skin(48, 1), joints, jointPosition };
    const position = Float32Array.from(leg.position);
    drapeHems(position, cloth, shoe, undefined);
    for (let v = 8; v < 12; v += 1) expect(Math.abs(position[v * 3] ?? 0)).toBeGreaterThan(0.13);
    /* The knee is not moved. */
    expect(Array.from(position.slice(0, 12))).toEqual(Array.from(leg.position.slice(0, 12)));
  });
});
