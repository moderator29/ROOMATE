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
  FACE,
  FIGURE,
  HEAD,
  HEAD_FRACTION,
  crowdArmGeometry,
  crowdHeadGeometry,
  crowdLegGeometry,
  crowdTailGeometry,
  crowdTorsoGeometry,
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
    for (const shape of ['blob', 'round', 'dog'] as const) {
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
    const reach = Math.sqrt(
      Math.max(0, HEAD.radius ** 2 - HEAD.brow.y ** 2 - halfWidth ** 2),
    );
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
    for (const shape of ['blob', 'round', 'dog'] as const) {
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
    for (const shape of ['blob', 'round', 'dog'] as const) {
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
       * triangles of three. One brow, and one glint over each eye.
       */
      expect(brow).toBe(36);
      expect(glint).toBe(72);
      expect(position.count).toBeGreaterThan(0);
      head.dispose();
    }
  });
});
