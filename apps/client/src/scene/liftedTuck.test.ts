import { describe, expect, it } from 'vitest';
import { openEdges } from './liftedFit.ts';
import { hemLegs } from './liftedHem.ts';
import { standsOut, tuck } from './liftedTuck.ts';
import type { SkinnedSurface } from './liftedReach.ts';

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
function part(half: number, joint: string, ...heights: number[]): SkinnedSurface {
  const made = tube(half, ...heights);
  const joints = [joint, 'Hips', 'LeftUpLeg', 'LeftForeArm', 'LeftHand'];
  return {
    ...made,
    ...skin(made.position.length / 3, 0),
    joints,
    jointPosition: [0, 0, 0, 0, 0, -5, 0, 0, -5, 0, 0, 0, 0, 1, 0],
  };
}
const open = { closed: false };
const hidden = (body: SkinnedSurface): number =>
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

  it('runs the fur of a paw into the cuff where his own sleeve was, and repaints nothing', () => {
    /* His jumper to just past the cuff, then the paw. */
    const body = part(0.12, 'LeftForeArm', 0.8, 1.02, 1.1, 1.3);
    const skinIndex = Uint16Array.from(body.skinIndex);
    for (let v = 8; v < 16; v += 1) skinIndex[v * 4] = 4;
    const clothes = Uint8Array.from({ length: 24 }, (_, t) => (t < 16 ? 1 : 0));
    const { hides, position } = tuck({ ...body, skinIndex }, sleeve, rim, {
      closed: false,
      clothes,
    });
    /* No part of the jumper is drawn, and all of the paw is. */
    expect(Array.from(hides.slice(0, 16))).toEqual(new Array(16).fill(1));
    expect(Array.from(hides.slice(16))).toEqual(new Array(8).fill(0));
    /* The paw's near end is inside the cuff, its far end where it was. */
    for (let v = 8; v < 12; v += 1) {
      expect(position[v * 3 + 1]).toBeLessThan(1 + 1e-6);
      expect(Math.abs(position[v * 3] ?? 0)).toBeLessThan(0.1 + 1e-6);
    }
    expect(Array.from(position.slice(36))).toEqual(Array.from(body.position).slice(36));
  });

  it('leaves alone what is far outside the cloth', () => {
    expect(hidden(part(0.5, 'Hips', 0.2, 0.8))).toBe(0);
  });
});

describe('the wearer under a jacket worn open', () => {
  /* A jacket round a chest, its front (towards +Z) left out: three walls of a tube. */
  const walls = tube(0.3, 0, 0.5, 1);
  const jacket = {
    position: walls.position,
    index: walls.index.filter((_, at) => Math.floor(at / 6) % 4 !== 2),
    ...skin(12, 0),
    joints: ['Spine1'],
  };
  const edge = openEdges(jacket.position, jacket.index);
  const chest = (half: number): SkinnedSurface => part(half, 'Spine1', 0.2, 0.5, 0.8);

  it('draws the shirt its front shows, and leaves out his back', () => {
    const { hides } = tuck(chest(0.2), jacket, edge, open);
    /* Two triangles a side, two rows: the front is the third side of each row. */
    for (const row of [0, 1]) {
      const side = (n: number): number[] => [0, 1].map((k) => hides[row * 8 + n * 2 + k] ?? -1);
      expect(side(2)).toEqual([0, 0]);
      expect(side(0)).toEqual([1, 1]);
    }
  });

  it('squeezes a chest wider than it straight in, so a print keeps its shape', () => {
    const body = chest(0.4);
    const { position } = tuck(body, jacket, edge, open);
    for (let v = 0; v < position.length / 3; v += 1) {
      const [x = 0, y = 0, z = 0] = position.slice(v * 3, v * 3 + 3);
      expect(y).toBeCloseTo(body.position[v * 3 + 1] ?? 0, 6);
      expect(Math.hypot(x, z)).toBeLessThan(Math.hypot(0.3, 0.3));
      /* On the same line out from his spine as before. */
      expect(Math.abs(x)).toBeCloseTo(Math.abs(z), 5);
    }
  });

  it('puts an arm into its loose cuff thinner than the cuff, so no corner comes over the lip', () => {
    /* The same jacket with a sleeve on it, and an arm that fills the sleeve past its end. */
    const both = {
      position: Float32Array.from([...jacket.position, ...sleeve.position]),
      index: Uint32Array.from([...jacket.index, ...Array.from(sleeve.index, (v) => v + 12)]),
      skinIndex: Uint16Array.from([
        ...jacket.skinIndex,
        ...sleeve.skinIndex.map((_, at) => (at % 4 ? 0 : 1)),
      ]),
      skinWeight: Float32Array.from([...jacket.skinWeight, ...sleeve.skinWeight]),
      joints: ['Spine1', 'LeftForeArm'],
    };
    const arm = part(0.12, 'LeftForeArm', 0.8, 1.02, 1.1, 1.3);
    const body = {
      ...arm,
      joints: [...arm.joints, 'Spine1'],
      jointPosition: [...Array.from(arm.jointPosition), 0, 0.5, 0],
    };
    const { position } = tuck(body, both, openEdges(both.position, both.index), open);
    /* The ring just past the cuff has gone back up inside it. */
    for (let v = 4; v < 8; v += 1) {
      expect(position[v * 3 + 1]).toBeLessThan(0.95);
      expect(Math.abs(position[v * 3] ?? 1)).toBeLessThan(0.06);
    }
  });
});

describe('how far he stands out', () => {
  it('is nothing once he is tucked in, and something where he is left outside', () => {
    const fat = part(0.14, 'LeftForeArm', 0.2, 0.8);
    const tucked = tuck(fat, sleeve, rim, open);
    expect(standsOut(fat, sleeve, rim, tucked)).toBe(0);
    const none = { ...tucked, hides: new Uint8Array(8), position: Float32Array.from(fat.position) };
    expect(standsOut(fat, sleeve, rim, none)).toBeGreaterThan(0.5);
  });
});

describe('a trouser leg finished on its wearer', () => {
  const joints = ['LeftLeg', 'LeftFoot'];
  /* Knee at 1, ankle at 0, and trousers cut off just under the knee. */
  const jointPosition = [0.3, 1, 0, 0.3, 0, 0];
  const aside = (made: { position: Float32Array; index: Uint32Array }) => ({
    ...made,
    position: made.position.map((value, i) => (i % 3 === 0 ? value + 0.3 : value)),
  });
  const cut = aside(tube(0.1, 1, 0.9));
  const cloth = {
    position: cut.position,
    normal: new Float32Array(24).fill(1),
    uv: Float32Array.from({ length: 16 }, (_, i) => i / 16),
    ...skin(8, 0),
    index: cut.index,
  };
  const rows = Array.from({ length: 14 }, (_, row) => 0.14 - row * 0.02);
  const shoe = (half: number) => ({
    ...aside(tube(half, ...rows)),
    ...skin(56, 1),
    joints,
    jointPosition,
  });
  /** The corners of the hem: the lowest of the cloth. */
  const hemOf = (made: { position: ArrayLike<number> }): number[][] => {
    const points = Array.from({ length: made.position.length / 3 }, (_, v) => [
      (made.position[v * 3] ?? 0) - 0.3,
      made.position[v * 3 + 1] ?? 0,
      made.position[v * 3 + 2] ?? 0,
    ]);
    const low = Math.min(...points.map((p) => p[1] ?? 0));
    return points.filter((p) => (p[1] ?? 0) < low + 0.025);
  };

  it('reaches his ankle and stands clear of his shoe all round', () => {
    const hem = hemOf(hemLegs(cloth, joints, shoe(0.09), undefined, null));
    for (const [x = 0, y = 0, z = 0] of hem) {
      expect(y).toBeLessThan(0.13);
      expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(0.09);
    }
  });

  it('is moved as one: no corner of a hem is pulled another way in a stride', () => {
    const made = hemLegs(cloth, joints, shoe(0.09), undefined, null);
    const low = Math.min(...Array.from(made.position).filter((_, i) => i % 3 === 1));
    const pulls = new Set<string>();
    for (let v = 0; v < made.position.length / 3; v += 1) {
      if ((made.position[v * 3 + 1] ?? 0) > low + 0.025) continue;
      const of = [0, 1].map((j) =>
        [0, 1, 2, 3].reduce(
          (sum, k) =>
            sum + (made.skinIndex[v * 4 + k] === j ? (made.skinWeight[v * 4 + k] ?? 0) : 0),
          0,
        ),
      );
      pulls.add(of.map((share) => share.toFixed(3)).join());
    }
    expect([...pulls]).toEqual(['0.500,0.500']);
  });

  it('is closed all round: its only open edge is the hem', () => {
    const made = hemLegs(cloth, joints, shoe(0.09), undefined, null);
    const edges = openEdges(made.position, made.index);
    const low = Math.min(...Array.from(made.position).filter((_, i) => i % 3 === 1));
    edges.forEach((isOpen, i) => {
      if (isOpen !== 1) return;
      const y = made.position[(made.index[i] ?? 0) * 3 + 1] ?? 0;
      expect(y === 1 || y < low + 0.025).toBe(true);
    });
  });

  it('gives back cloth that has no leg cut in it', () => {
    const jacket = { ...cloth, position: cloth.position.map((v, i) => (i % 3 === 1 ? v + 1 : v)) };
    expect(hemLegs(jacket, joints, shoe(0.09), undefined, null)).toBe(jacket);
  });
});
