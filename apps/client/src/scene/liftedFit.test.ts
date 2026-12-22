import { describe, expect, it } from 'vitest';
import {
  capsOf,
  carry,
  covered,
  fitted,
  openEdges,
  under,
  withoutCaps,
  type FitSkeleton,
} from './liftedFit.ts';

/** A square tube along Y from 0 to `length`, `half` wide, open at both ends, faces outward. */
function tube(length: number, half: number): { position: Float32Array; index: Uint32Array } {
  const ring = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  const position: number[] = [];
  for (const y of [0, length]) for (const [x, z] of ring) position.push(x ?? 0, y, z ?? 0);
  const index: number[] = [];
  for (let side = 0; side < 4; side += 1) {
    const a = side;
    const b = (side + 1) % 4;
    index.push(a, a + 4, b, b, a + 4, b + 4);
  }
  return { position: Float32Array.from(position), index: Uint32Array.from(index) };
}

const skin = (
  count: number,
  joint: number,
): { skinIndex: Uint16Array; skinWeight: Float32Array } => {
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let v = 0; v < count; v += 1) {
    skinIndex[v * 4] = joint;
    skinWeight[v * 4] = 1;
  }
  return { skinIndex, skinWeight };
};

describe('carrying cloth from one skeleton to another', () => {
  const from: FitSkeleton = {
    joints: ['LeftArm', 'LeftForeArm'],
    jointPosition: [0, 0, 0, 0, 1, 0],
  };

  it('leaves the cloth alone on the raccoon it came off', () => {
    const cloth = tube(1, 0.1);
    const { position } = fitted(
      { ...cloth, normal: new Float32Array(cloth.position.length), ...skin(8, 0) },
      carry(from, from),
    );
    expect(Array.from(position)).toEqual(Array.from(cloth.position));
  });

  it('moves with the joint, lies along the bone and takes up its length, never its girth', () => {
    /* The wearer's arm starts two along X, points along X and is half as long. */
    const to: FitSkeleton = {
      joints: ['LeftArm', 'LeftForeArm'],
      jointPosition: [2, 0, 0, 2.5, 0, 0],
    };
    const cloth = tube(1, 0.1);
    const { position } = fitted(
      { ...cloth, normal: new Float32Array(cloth.position.length), ...skin(8, 0) },
      carry(from, to),
    );
    const xs = [...position].filter((_, i) => i % 3 === 0);
    const ys = [...position].filter((_, i) => i % 3 === 1);
    const zs = [...position].filter((_, i) => i % 3 === 2);
    expect(Math.min(...xs)).toBeCloseTo(2, 5);
    expect(Math.max(...xs)).toBeCloseTo(2.5, 5);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(0.2, 5);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.2, 5);
  });

  it('keeps a hand its own size', () => {
    const hands: FitSkeleton = {
      joints: ['LeftHand', 'LeftHandMiddle4'],
      jointPosition: [0, 0, 0, 0, 1, 0],
    };
    const longer: FitSkeleton = {
      joints: ['LeftHand', 'LeftHandMiddle4'],
      jointPosition: [0, 0, 0, 0, 2, 0],
    };
    const cloth = tube(1, 0.1);
    const { position } = fitted(
      { ...cloth, normal: new Float32Array(cloth.position.length), ...skin(8, 0) },
      carry(hands, longer),
    );
    expect(Math.max(...[...position].filter((_, i) => i % 3 === 1))).toBeCloseTo(1, 5);
  });
});

describe('the body under cloth', () => {
  /* A sleeve the whole length of the upper arm, from the shoulder at 0 to the elbow at 1. */
  const sleeve = { ...tube(1, 0.1), ...skin(8, 0), joints: ['LeftArm'] };
  const rim = openEdges(sleeve.position, sleeve.index);
  /** A limb of the given half width from `from` to `to` along Y, as a body on one joint. */
  const limb = (half: number, from: number, to: number, joint: string) => {
    const body = tube(to - from, half);
    const position = Float32Array.from(body.position, (value, i) =>
      i % 3 === 1 ? value + from : value,
    );
    return {
      position,
      index: body.index,
      ...skin(8, 0),
      joints: [joint, 'Hips', 'LeftUpLeg', 'LeftArm', 'LeftForeArm'],
      /*
       * The hips and legs stand well behind everything here: nothing is a
       * tail. The upper arm runs from 0 to 1 along Y, inside the sleeve.
       */
      jointPosition: [0, 0, 0, 0, 0, -5, 0, 0, -5, 0, 0, 0, 0, 1, 0],
    };
  };
  const all = (value: number): number[] => new Array<number>(8).fill(value);

  it('finds the cuff and the shoulder as open edges and nothing else', () => {
    expect(rim.reduce((sum, open) => sum + open, 0)).toBe(8);
  });

  it('hides an arm inside the sleeve', () => {
    expect(Array.from(covered(limb(0.06, 0.2, 0.8, 'LeftArm'), sleeve, rim))).toEqual(all(1));
  });

  it('hides an arm that is fatter than the sleeve rather than let it poke through', () => {
    expect(Array.from(covered(limb(0.14, 0.2, 0.8, 'LeftArm'), sleeve, rim))).toEqual(all(1));
  });

  it("hides the wearer's own sleeve past the end of the cloth's, along a limb it sleeves", () => {
    expect(Array.from(covered(limb(0.12, 1.0, 1.1, 'LeftArm'), sleeve, rim))).toEqual(all(1));
  });

  it('hides his trunk under cloth whichever joint moves the cloth', () => {
    /* Cloth all on the hips over a chest on the spine: a trunk shares its cloth between joints. */
    const closed = { ...sleeve, joints: ['Hips'] };
    expect(Array.from(covered(limb(0.06, 0.2, 0.8, 'Spine'), closed, rim))).toEqual(all(1));
  });

  it('leaves his own trousers alone below a hem that sleeves no leg', () => {
    /* The same cloth moved by the hips, as a jacket's hem is: the thigh below it is not in it. */
    const hem = { ...sleeve, joints: ['Hips'] };
    expect(Array.from(covered(limb(0.12, 1.0, 1.1, 'LeftUpLeg'), hem, rim))).toEqual(all(0));
  });

  it('leaves the paw past the cuff alone', () => {
    expect(Array.from(covered(limb(0.06, 1.05, 1.3, 'LeftHand'), sleeve, rim))).toEqual(all(0));
  });

  it('hides a neck only just under a collar', () => {
    expect(Array.from(covered(limb(0.08, 0.2, 0.8, 'Neck'), sleeve, rim))).toEqual(all(1));
    expect(Array.from(covered(limb(0.02, 0.2, 0.8, 'Neck'), sleeve, rim))).toEqual(all(0));
  });

  it('leaves alone what is far outside the cloth', () => {
    expect(Array.from(covered(limb(0.5, 0.2, 0.8, 'Hips'), sleeve, rim))).toEqual(all(0));
  });
});

describe('one garment under another', () => {
  const jacket = tube(1, 0.1);
  const rim = openEdges(jacket.position, jacket.index);
  const shirt = (half: number, from: number): { position: Float32Array; index: Uint32Array } => {
    const made = tube(0.6, half);
    return {
      position: Float32Array.from(made.position, (value, i) =>
        i % 3 === 1 ? value + from : value,
      ),
      index: made.index,
    };
  };
  const all = (value: number): number[] => new Array<number>(8).fill(value);

  it('draws a shirt sleeve whole inside a jacket sleeve: the picture sorts them', () => {
    expect(Array.from(under(shirt(0.06, 0.2), jacket, rim))).toEqual(all(0));
  });

  it('leaves out a shirt that would come through the jacket', () => {
    expect(Array.from(under(shirt(0.13, 0.2), jacket, rim))).toEqual(all(1));
    expect(Array.from(under(shirt(0.095, 0.2), jacket, rim))).toEqual(all(1));
  });

  it('draws the shirt where no jacket is near', () => {
    expect(Array.from(under(shirt(0.13, 2), jacket, rim))).toEqual(all(0));
  });
});

describe('caps and collars', () => {
  it('knows a cap by its one place on the colour map', () => {
    const index = [0, 1, 2, 3, 4, 5];
    const uv = [0, 0, 1, 0, 0, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
    expect(Array.from(withoutCaps(index, uv))).toEqual([0, 1, 2]);
    expect(Array.from(capsOf(index, uv))).toEqual([3, 4, 5]);
  });
});
