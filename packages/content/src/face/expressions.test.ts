import { describe, expect, it } from 'vitest';
import { EXPRESSION_POSTURE } from '../clips/actingFeel.js';
import {
  EXPRESSIONS,
  EXPRESSION_DIALS,
  FACE_FEEL,
  NEUTRAL_DIALS,
  type Expression,
  type FaceDials,
} from './expressions.js';
import { FACE_EVENTS, FACE_REACTIONS } from './reactions.js';

const FULL = (id: Expression): FaceDials => ({ ...NEUTRAL_DIALS, ...EXPRESSION_DIALS[id] });

/** The ranges each dial is drawn in (`FaceDials`). */
const RANGE: Readonly<Record<keyof FaceDials, readonly [number, number]>> = {
  lid: [0, 1.35],
  lidTilt: [-1, 1],
  squint: [0, 1],
  pupil: [0.5, 1.4],
  browRaise: [-1, 1],
  browTilt: [-1, 1],
  mouthCurve: [-1, 1],
  mouthOpen: [0, 1],
  mouthWidth: [0.5, 1.25],
  mouthSkew: [-1, 1],
  mouthWobble: [0, 1],
  teeth: [0, 1],
  tongue: [0, 1],
  blush: [0, 1],
  sweat: [0, 1],
  sauce: [0, 1],
  tears: [0, 1],
  cheeksIn: [0, 1],
  sparkle: [0, 1],
};

describe('every expression', () => {
  it('has the range the founder asked for: the first fifteen and at least twelve more', () => {
    expect(EXPRESSIONS.length).toBeGreaterThanOrEqual(27);
    expect(new Set(EXPRESSIONS).size).toBe(EXPRESSIONS.length);
  });

  it.each(EXPRESSIONS)('%s has dials inside their drawn ranges', (id) => {
    const dials = FULL(id);
    for (const [key, [lo, hi]] of Object.entries(RANGE) as [
      keyof FaceDials,
      readonly [number, number],
    ][]) {
      expect(dials[key], `${id}.${key}`).toBeGreaterThanOrEqual(lo);
      expect(dials[key], `${id}.${key}`).toBeLessThanOrEqual(hi);
    }
  });

  it.each(EXPRESSIONS)('%s has a body posture', (id) => {
    const posture = EXPRESSION_POSTURE[id];
    expect(posture).toBeDefined();
    if (id !== 'neutral' && id !== 'deadpan')
      expect(Math.abs(posture?.tilt ?? 0) + Math.abs(posture?.head ?? 0)).toBeGreaterThan(0);
  });

  it('gives each face its own brow, lid and mouth: no two read the same', () => {
    /* The dials that carry a face at game distance. */
    const sign = (d: FaceDials): number[] => [
      d.lid,
      d.lidTilt,
      d.squint,
      d.browRaise,
      d.browTilt,
      d.mouthCurve,
      d.mouthOpen,
      d.mouthWidth,
      d.mouthSkew,
    ];
    for (const a of EXPRESSIONS) {
      for (const b of EXPRESSIONS) {
        if (a >= b) continue;
        const sa = sign(FULL(a));
        const sb = sign(FULL(b));
        const distance = sa.reduce((sum, value, i) => sum + Math.abs(value - (sb[i] ?? 0)), 0);
        expect(distance, `${a} and ${b} read alike`).toBeGreaterThan(0.6);
      }
    }
  });

  it('names only real expressions in the feel tables', () => {
    for (const id of FACE_FEEL.take.expressions) expect(EXPRESSIONS).toContain(id);
    for (const id of Object.keys(FACE_FEEL.asymmetry)) expect(EXPRESSIONS).toContain(id);
    for (const id of Object.keys(FACE_FEEL.heldGaze)) expect(EXPRESSIONS).toContain(id);
    for (const id of Object.keys(FACE_FEEL.downcast)) expect(EXPRESSIONS).toContain(id);
    for (const id of Object.keys(EXPRESSION_POSTURE)) expect(EXPRESSIONS).toContain(id);
  });
});

describe('faces from game events', () => {
  it.each(FACE_EVENTS)('%s gives the doer and the witnesses short, real beats', (event) => {
    for (const role of ['doer', 'witness'] as const) {
      const beats = FACE_REACTIONS[event][role];
      expect(beats.length).toBeGreaterThan(0);
      const total = beats.reduce((sum, beat) => sum + beat.seconds, 0);
      /* Long enough to read, short enough that his own face comes back. */
      expect(total).toBeGreaterThanOrEqual(1);
      expect(total).toBeLessThanOrEqual(4.5);
      for (const beat of beats) {
        expect(EXPRESSIONS).toContain(beat.expression);
        /* Each beat outlasts the blend into it. */
        expect(beat.seconds).toBeGreaterThan(FACE_FEEL.blendSeconds * 3);
      }
    }
  });
});
