/**
 * The figure's proportions, held to our own approved cast.
 *
 * `docs/GRAPHICS.md` §0: this is the art direction we already have,
 * executed — so the test that matters is not "does it look nice" but
 * "does it stand in the same proportion as the eight T-poses in
 * `docs/refs/characters/roster`". The measurement that produced
 * `HEAD_FRACTION` is written out beside it in `body.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  BUILD_SCALE,
  COMMONEST_BUILD,
  CROWD_KINDS,
  CROWD_LOOKS,
  FIGURE_HEIGHT_M,
  TOWNSPERSON_HEIGHT_M,
} from '@roomate/content';
import {
  CROWD_COMPACTED,
  CROWD_MESHES,
  FACE,
  FIGURE,
  HEAD,
  HEAD_FRACTION,
  crowdArmGeometry,
  crowdHairGeometry,
  crowdHeadGeometry,
  crowdLegGeometry,
  crowdTailGeometry,
  crowdTorsoGeometry,
  crowdWorkGeometry,
  seatSettle,
} from './body.ts';

/**
 * Soles to crown, in metres at scale 1.
 *
 * The soles are on the paving by construction (`bodyY` is `-soleY`), so
 * the figure's height is the crown of the skull and nothing else.
 */
const HEIGHT = FIGURE.headY + FIGURE.headRadius;

function span(geometry: ReturnType<typeof crowdTorsoGeometry>): {
  low: number;
  high: number;
  wide: number;
} {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (box === null) throw new Error('no bounding box');
  return { low: box.min.y, high: box.max.y, wide: box.max.x - box.min.x };
}

describe('the crowd figure', () => {
  /*
   * The city's ruler is set in `packages/content`, which is pure and cannot
   * see this file's geometry, so it carries the figure's height as a written
   * number (`FIGURE_HEIGHT_M`). This is what stops the two drifting: move the
   * figure and the ruler is wrong until this is made to agree again.
   */
  it("stands at the height the city's ruler was set against", () => {
    expect(HEIGHT).toBeCloseTo(FIGURE_HEIGHT_M, 2);
  });

  it('puts the commonest townsperson on the ruler, at their median build', () => {
    const commonest = [...CROWD_KINDS].sort((a, b) => b.weight - a.weight)[0];
    expect(commonest?.heightScale).toBeCloseTo(COMMONEST_BUILD, 3);
    const mid = (CROWD_LOOKS.height.min + CROWD_LOOKS.height.max) / 2;
    expect(HEIGHT * COMMONEST_BUILD * BUILD_SCALE).toBeCloseTo(TOWNSPERSON_HEIGHT_M, 2);
    /* And the median person on the pavement is within a hand of the ruler. */
    expect(HEIGHT * mid * COMMONEST_BUILD * BUILD_SCALE).toBeGreaterThan(
      TOWNSPERSON_HEIGHT_M * 0.95,
    );
  });

  it('gives the head the share of the figure our own cast gives it', () => {
    const head = FIGURE.headRadius * 2;
    expect(head / HEIGHT).toBeGreaterThan(HEAD_FRACTION - 0.04);
    expect(head / HEIGHT).toBeLessThan(HEAD_FRACTION + 0.04);
  });

  it('stands the soles on the paving, not above it', () => {
    // `bodyY` lifts the body by exactly its own drop, at every height the
    // build roll produces, because the two are the same number. The leg is
    // built about its hip, so its own bottom plus the hip is the sole.
    expect(FIGURE.bodyY).toBe(-FIGURE.soleY);
    expect(FIGURE.hipY + span(crowdLegGeometry(1)).low).toBeCloseTo(FIGURE.soleY, 2);
  });

  it('hangs each limb from its own joint, so a swing turns about it', () => {
    // The joint is the origin of the geometry: everything is below it, or
    // the hip of a walking figure would travel in a circle.
    for (const limb of [crowdLegGeometry(-1), crowdLegGeometry(1)]) {
      const reach = span(limb);
      expect(reach.high).toBeLessThan(0.02);
      expect(reach.low).toBeLessThan(-0.3);
    }
    for (const limb of [crowdArmGeometry(-1), crowdArmGeometry(1)]) {
      const reach = span(limb);
      expect(reach.high).toBeLessThan(0.02);
      expect(reach.low).toBeLessThan(-0.25);
    }
  });

  it('keeps the head wider than the shoulders, as the cast does', () => {
    // The torso's own widest, which is the hips: the cast's head is about
    // 1.4 times the width of its shirt, arms not counted.
    const shoulders = span(crowdTorsoGeometry()).wide;
    const skull = FIGURE.headRadius * 2;
    expect(skull).toBeGreaterThan(shoulders * 0.9);
  });

  it('leaves no daylight between the shoulders and the chin', () => {
    const top = span(crowdTorsoGeometry()).high;
    const chin = FIGURE.headY - FIGURE.bodyY - FIGURE.headRadius;
    expect(top).toBeGreaterThan(chin);
  });

  it('hangs the tail below where it is hung, and clear of the paving', () => {
    const tail = span(crowdTailGeometry());
    // Its root is buried in the hips, so the top of it is a radius above
    // the attachment; what matters is that the far end is well below.
    expect(tail.low).toBeLessThan(-0.2);
    expect(tail.high).toBeLessThan(FIGURE.headRadius);
    expect(FIGURE.tailY + tail.low).toBeGreaterThan(0);
  });

  it('builds a head for every shape without a stray part', () => {
    for (const shape of ['blob', 'human', 'dog'] as const) {
      const head = span(crowdHeadGeometry(shape));
      expect(head.wide).toBeGreaterThan(FIGURE.headRadius);
      expect(head.wide).toBeLessThan(FIGURE.headRadius * 3);
    }
  });
});

describe('the face', () => {
  it('sets the eyes under a brow rather than on a bare ball', () => {
    const browFront = HEAD.brow.z + HEAD.brow.depth / 2;
    const eyeFront = HEAD.eye.z + HEAD.eye.depth / 2;
    expect(browFront).toBeGreaterThan(eyeFront);
    /* Above the eyes, not over them: a brow across an eye is a blindfold. */
    expect(HEAD.brow.y - HEAD.brow.height / 2).toBeGreaterThanOrEqual(
      HEAD.eye.y + HEAD.eye.size / 2,
    );
    expect(FACE.brow).toBeLessThan(FACE.skull);
  });

  it('buries the ends of the brow in the skull', () => {
    const halfWidth = HEAD.brow.width / 2;
    /* How deep a sphere of this radius still is, out at the brow's corner. */
    const reach = Math.sqrt(Math.max(0, HEAD.radius ** 2 - HEAD.brow.y ** 2 - halfWidth ** 2));
    expect(HEAD.brow.z - HEAD.brow.depth / 2).toBeLessThan(reach);
  });

  it('spans both eyes', () => {
    expect(HEAD.brow.width / 2).toBeGreaterThanOrEqual(HEAD.eye.x);
  });

  it('catches a light in front of each eye, brighter than the skull', () => {
    expect(HEAD.glint.z).toBeGreaterThan(HEAD.eye.z + HEAD.eye.depth / 2);
    expect(Math.abs(HEAD.glint.x)).toBeLessThan(HEAD.eye.x + HEAD.eye.size / 2);
    expect(HEAD.glint.y).toBeGreaterThan(HEAD.eye.y);
    expect(HEAD.glint.y).toBeLessThan(HEAD.eye.y + HEAD.eye.size / 2);
    expect(FACE.glint).toBeGreaterThan(FACE.skull);
  });

  it('puts a dark nose on every shape, proud of its own face front', () => {
    for (const shape of ['blob', 'human', 'dog'] as const) {
      const head = crowdHeadGeometry(shape);
      const colour = head.getAttribute('color');
      let nose = 0;
      for (let i = 0; i < colour.count; i += 1) {
        if (Math.abs(colour.getX(i) - FACE.nose) < 0.001) nose += 1;
      }
      expect(nose).toBe(36);
      head.dispose();
    }
    expect(FACE.nose).toBeLessThan(FACE.skull);
  });

  it('gives every head shape a brow and two glints', () => {
    for (const shape of ['blob', 'human', 'dog'] as const) {
      const head = crowdHeadGeometry(shape);
      const position = head.getAttribute('position');
      const colour = head.getAttribute('color');
      let brow = 0;
      let glint = 0;
      for (let i = 0; i < colour.count; i += 1) {
        const shade = colour.getX(i);
        if (Math.abs(shade - FACE.brow) < 0.001) brow += 1;
        if (Math.abs(shade - FACE.glint) < 0.001) glint += 1;
      }
      /*
       * The parts are merged non-indexed, so a box is 36 vertices: twelve
       * triangles of three. One ridge for the animals; the human's two
       * eyebrows are hair-shaded and counted in their own test.
       */
      expect(brow).toBe(shape === 'human' ? 0 : 36);
      expect(glint).toBe(72);
      expect(position.count).toBeGreaterThan(0);
      head.dispose();
    }
  });
});

/**
 * The human head.
 *
 * `docs/DIRECTIVE.md` §1.1 and §10: the raccoons are who you can be and
 * the world is everyone else, humans first among them. There is no
 * approved human anywhere in `docs/refs/characters` — all eight T-poses,
 * all three sheets and all four cast images are raccoons — so what is
 * asserted here is not a likeness. It is the three things that decide
 * whether a head reads as a person rather than as another animal.
 */
function shadeCount(shape: 'blob' | 'human' | 'dog', shade: number): number {
  const head = crowdHeadGeometry(shape);
  const colour = head.getAttribute('color');
  let found = 0;
  for (let i = 0; i < colour.count; i += 1) {
    if (Math.abs(colour.getX(i) - shade) < 0.001) found += 1;
  }
  head.dispose();
  return found;
}

describe('a head that reads as human', () => {
  it('has no muzzle: that is what made the last one an animal', () => {
    expect(shadeCount('human', FACE.muzzle)).toBe(0);
    expect(shadeCount('blob', FACE.muzzle)).toBeGreaterThan(0);
    expect(shadeCount('dog', FACE.muzzle)).toBeGreaterThan(0);
  });

  it('wears its eyebrows, and the animals wear a ridge instead', () => {
    /*
     * Two boxes of 36 vertices each, shaded as hair rather than as skull:
     * the shared ridge, lit head-on, came out lighter than the face and
     * read as a headband.
     */
    expect(shadeCount('human', FACE.brows)).toBe(72);
    expect(shadeCount('blob', FACE.brows)).toBe(0);
    expect(shadeCount('dog', FACE.brows)).toBe(0);
    expect(FACE.brows).toBeLessThan(FACE.skull);
  });

  it('keeps the hair out of the head, so it can have its own colour', () => {
    /*
     * Merged into the head, hair could only ever be a darker shade of that
     * person's own skin — three browns and no fair or grey hair anywhere
     * in the city. In its own mesh it carries its own instance colour, at
     * a cost of one draw call for the whole crowd.
     */
    for (const shape of ['blob', 'human', 'dog'] as const) {
      /*
       * `FACE.hair` is 1, the same as `FACE.skull`, so only the darker
       * back shade can be counted apart: no head carries it.
       */
      expect(shadeCount(shape, FACE.hairBack)).toBe(0);
    }
    const hair = crowdHairGeometry();
    const colour = hair.getAttribute('color');
    let crown = 0;
    let fall = 0;
    for (let i = 0; i < colour.count; i += 1) {
      if (Math.abs(colour.getX(i) - FACE.hair) < 0.001) crown += 1;
      if (Math.abs(colour.getX(i) - FACE.hairBack) < 0.001) fall += 1;
    }
    expect(crown).toBeGreaterThan(0);
    expect(fall).toBeGreaterThan(0);
    expect(crown + fall).toBe(colour.count);
    expect(FACE.hairBack).toBeLessThan(FACE.hair);
    hair.dispose();
  });

  it('leaves the face bare: the hair stops short of the front of the skull', () => {
    const hair = crowdHairGeometry();
    const position = hair.getAttribute('position');
    const fall = hair.getAttribute('color');
    /* The fall hangs behind and beside the head, never across the eyes. */
    let frontOfFall = -Infinity;
    for (let i = 0; i < position.count; i += 1) {
      if (Math.abs(fall.getX(i) - FACE.hairBack) > 0.001) continue;
      frontOfFall = Math.max(frontOfFall, position.getZ(i));
    }
    expect(frontOfFall).toBeLessThan(HEAD.radius);
    hair.dispose();
  });

  it('has a flatter face than either animal', () => {
    const front = (shape: 'blob' | 'human' | 'dog'): number => {
      const head = crowdHeadGeometry(shape);
      const position = head.getAttribute('position');
      let most = -Infinity;
      for (let i = 0; i < position.count; i += 1) most = Math.max(most, position.getZ(i));
      head.dispose();
      return most;
    };
    expect(front('human')).toBeLessThan(front('blob'));
    expect(front('human')).toBeLessThan(front('dog'));
  });

  it('has smaller eyes under two separate brows', () => {
    expect(HEAD.humanEye.width).toBeLessThan(HEAD.eye.size);
    expect(HEAD.humanEye.height).toBeLessThan(HEAD.eye.size);
    /* A gap between them: one bar across both reads as a visor. */
    expect(HEAD.humanBrow.x - HEAD.humanBrow.width / 2).toBeGreaterThan(0);
    /* Above the eyes, and over them rather than out at the temples. */
    expect(HEAD.humanBrow.y - HEAD.humanBrow.height / 2).toBeGreaterThanOrEqual(
      HEAD.humanEye.y + HEAD.humanEye.height / 2,
    );
    expect(Math.abs(HEAD.humanBrow.x - HEAD.humanEye.x)).toBeLessThan(HEAD.humanEye.width / 2);
  });

  it('hangs the dog ears from high on the skull, not out at the eyes', () => {
    expect(HEAD.earDrop.y + HEAD.earDrop.height / 2).toBeGreaterThan(HEAD.eye.y + 0.05);
    expect(HEAD.earDrop.y - HEAD.earDrop.height / 2).toBeLessThan(HEAD.eye.y);
    expect(HEAD.earDrop.lean).toBeGreaterThan(0);
  });
});

/**
 * What the crowd costs, as arithmetic rather than as a guess.
 *
 * `docs/FEEL.md` §6: batching is by shape **and** material together, so a
 * feature's price is the number of distinct (shape, material) pairs it
 * adds and nothing else. Every figure on the pavement is drawn out of the
 * same meshes, so these numbers do not move when the district's population
 * does — which is the only reason a street can hold a hundred people
 * inside a budget of forty calls.
 */
describe('the crowd, priced', () => {
  it('costs one draw call per mesh, and names every mesh it draws', () => {
    /* One instanced mesh per head shape some kind actually wears. */
    const shapes = new Set(CROWD_KINDS.map((kind) => kind.head));
    const calls = CROWD_MESHES.length + shapes.size;
    /*
     * Ten per-person meshes and three head shapes: thirteen calls for
     * every person in the district. The street's whole budget is forty
     * (`docs/FEEL.md` §6) and the measured district is 26 to 29 with the
     * crowd in it.
     */
    expect(CROWD_MESHES.length).toBe(10);
    expect(shapes.size).toBe(3);
    expect(calls).toBe(13);
    /* No duplicate name: two refs under one key is one mesh never counted. */
    expect(new Set(CROWD_MESHES).size).toBe(CROWD_MESHES.length);
    /* The two the hair bug was about, and the garment that followed it. */
    expect(CROWD_MESHES).toContain('hair');
    expect(CROWD_MESHES).toContain('work');
  });

  it('only compacts meshes that some of the street wears', () => {
    /*
     * A compacted mesh is written at a running index and so can sit at a
     * count of zero, which costs no draw call at all. The body, the limbs
     * and the shade are worn by everybody and are written at the person's
     * own index; hair and the work garment are not.
     */
    for (const name of CROWD_COMPACTED) expect(CROWD_MESHES).toContain(name);
    expect(CROWD_COMPACTED).not.toContain('body');
    expect(CROWD_COMPACTED).not.toContain('shade');
  });
});

/**
 * The work garment.
 *
 * `docs/FEEL.md` §6 asks for a street a player can read at the distance
 * they see it from. One coat colour per person made the trader behind the
 * counter and the shopper in front of it the same figure.
 */
describe('the work garment', () => {
  it('sits over the torso and under the head, front and back', () => {
    const work = crowdWorkGeometry();
    const cloth = span(work);
    /* Below the base of the skull: a tabard is not a hood. */
    expect(cloth.high).toBeLessThan(FIGURE.headY - FIGURE.headRadius);
    /* Above the hips, and nowhere near the knees. */
    expect(cloth.low).toBeGreaterThan(FIGURE.hipY - 0.1);
    /* Clear of the torso's own surface, or it would z-fight with the coat. */
    const position = work.getAttribute('position');
    let front = -Infinity;
    let back = Infinity;
    for (let i = 0; i < position.count; i += 1) {
      front = Math.max(front, position.getZ(i));
      back = Math.min(back, position.getZ(i));
    }
    expect(front).toBeGreaterThan(0.1);
    expect(back).toBeLessThan(-0.1);
    /* Narrower than the shoulders are wide: cloth on a body, not a board. */
    expect(cloth.wide).toBeLessThan(FIGURE.shoulderX * 2 + 0.2);
    work.dispose();
  });

  it('carries two tones out of the one colour a garment is drawn in', () => {
    /*
     * The same vertex-colour trick the coat and the hair use: a hem band
     * lighter than the cloth and straps darker, for one instance colour,
     * one material and no second draw call.
     */
    const work = crowdWorkGeometry();
    const colour = work.getAttribute('color');
    const tones = new Set<number>();
    for (let i = 0; i < colour.count; i += 1) tones.add(Math.round(colour.getX(i) * 1000));
    expect(tones.size).toBe(3);
    expect(Math.max(...tones)).toBeGreaterThan(1000);
    expect(Math.min(...tones)).toBeLessThan(1000);
    work.dispose();
  });
});

/**
 * Sitting down, which the crowd has done since the benches went in and
 * which nobody had ever measured.
 */
describe('sitting on something', () => {
  const HIP = FIGURE.bodyY + FIGURE.hipY;
  /* A bench, as the kit builds one. */
  const SEAT = 0.34;

  it('puts the hip on the seat for the build most of the city has', () => {
    /*
     * Not a rise: this cast stands with its hip at 0.40 m and a bench is
     * 0.34, so sitting is a small settle. The first version of this clamped
     * the settle away at zero and drew everybody standing at the bench with
     * the slab through their shins, which the re-audit caught.
     */
    for (const tall of [0.9, 1, 1.05]) {
      const hip = HIP * tall - seatSettle(SEAT, tall);
      expect(Math.abs(hip - SEAT), `hip off the seat at ${tall}`).toBeLessThan(0.01);
    }
  });

  it('never buries more than a foot of anybody', () => {
    /*
     * The legs do not bend, so the sole goes under the paving by the
     * settle. Bounded by the thickness of the foot: past that the shins
     * would be buried, and a tall citizen perches on the edge instead.
     */
    for (const tall of [0.88, 1, 1.14, 1.3]) {
      expect(seatSettle(SEAT, tall)).toBeLessThanOrEqual(0.08);
      expect(seatSettle(SEAT, tall)).toBeGreaterThanOrEqual(0);
    }
    /* The old behaviour, for the record: a flat 0.3 m, whatever the seat. */
    expect(seatSettle(SEAT, 1)).toBeLessThan(0.3);
  });

  it('settles nobody at all on a seat that is on the floor', () => {
    expect(seatSettle(0.6, 1)).toBe(0);
  });
});
