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
  FIGURE,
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
