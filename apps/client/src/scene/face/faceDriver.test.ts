import { describe, expect, it } from 'vitest';
import { Vector4 } from 'three';
import {
  EXPRESSIONS,
  FACE_DRAW,
  FACE_FEEL,
  FACE_RIGS,
  LIP_SHAPES,
  MOUTH_LIMITS,
  NEUTRAL_DIALS,
  dialsFor,
} from '@roomate/content';
import { FaceDriver, talkingMouth } from './faceDriver.ts';
import type { FaceSlots } from './faceMesh.ts';

function slots(): FaceSlots {
  return {
    a: new Vector4(),
    b: new Vector4(),
    c: new Vector4(),
    d: new Vector4(),
    e: new Vector4(),
    f: new Vector4(),
    g: new Vector4(),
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

/*
 * 16 December: the founder found the talking mouths "too big and too wide",
 * a flat pink oval across the muzzle. These pin the smaller, softer mouth.
 */
describe('a lovely talking mouth', () => {
  const ids = Object.keys(FACE_RIGS) as (keyof typeof FACE_RIGS)[];

  it('keeps the voice small: a syllable opens the jaw a little, never the whole way', () => {
    expect(FACE_FEEL.lip.open).toBeLessThanOrEqual(0.8);
    expect(FACE_DRAW.mouthDrop).toBeLessThanOrEqual(0.85);
    expect(FACE_DRAW.mouthDeepest).toBeLessThanOrEqual(1.25);
    expect(FACE_DRAW.mouthLift).toBeLessThanOrEqual(0.15);
    /* Behind shades the mouth is drawn bigger, but no longer half again as wide. */
    expect(FACE_DRAW.shaded.mouth).toBeLessThanOrEqual(1.25);
  });

  it('opens in the middle of the line and keeps its corners inside the muzzle', () => {
    expect(FACE_DRAW.mouthSpan).toBeLessThanOrEqual(0.66);
    expect(FACE_DRAW.mouthSpan * MOUTH_LIMITS.maxWidth).toBeLessThan(0.75);
    /* The widest line still sits inside the patch of muzzle laid over the painted mouth. */
    expect(MOUTH_LIMITS.maxWidth).toBeLessThan(FACE_DRAW.eraseWide * 0.8);
  });

  it('bounds every mouth any expression, burst and voice add up to', () => {
    for (const id of ids) {
      const rig = FACE_RIGS[id];
      if (rig === undefined) continue;
      for (const expression of EXPRESSIONS) {
        const dials = dialsFor(expression, { ...NEUTRAL_DIALS, ...rig.neutral }, rig.expressions);
        for (const shape of LIP_SHAPES) {
          for (const level of [0, 0.5, 1]) {
            const mouth = talkingMouth(dials, level, shape);
            expect(mouth.width).toBeGreaterThanOrEqual(MOUTH_LIMITS.minWidth);
            expect(mouth.width).toBeLessThanOrEqual(MOUTH_LIMITS.maxWidth);
            expect(mouth.open).toBeLessThanOrEqual(MOUTH_LIMITS.maxOpen);
            expect(mouth.open - Math.min(1, dials.mouthOpen)).toBeLessThanOrEqual(
              FACE_FEEL.lip.open + 1e-9,
            );
          }
        }
      }
    }
  });

  it('shows only a hint of teeth while talking, never a grimace', () => {
    for (const shape of LIP_SHAPES) expect(shape.teeth).toBeLessThan(FACE_DRAW.grittedTeeth);
    /* A rounded vowel shows none. */
    const rounded = LIP_SHAPES.filter((shape) => shape.width < 0.8);
    expect(rounded.length).toBeGreaterThan(0);
    for (const shape of rounded) expect(shape.teeth).toBe(0);
  });

  it('changes shape with the syllable, easing between shapes', () => {
    const rig = FACE_RIGS.gymbro;
    if (rig === undefined) throw new Error('no face rig for gymbro');
    const driver = new FaceDriver(rig, 3);
    const out = slots();
    const widths = new Set<string>();
    let last = 0;
    let biggestStep = 0;
    /* Twelve syllables: a fifth of a second of voice, then a short dip. */
    for (let frame = 0; frame < 12 * 18; frame += 1) {
      const talk = frame % 18 < 12 ? 0.85 : 0;
      driver.update(1 / 60, 'neutral', out, null, 0, { talk, burst: 0 });
      if (frame % 18 === 10) widths.add(out.c.w.toFixed(2));
      biggestStep = Math.max(biggestStep, Math.abs(out.c.z - last));
      last = out.c.z;
    }
    expect(widths.size).toBeGreaterThanOrEqual(3);
    /* Eased: no frame jumps the jaw by more than a fifth of its travel. */
    expect(biggestStep).toBeLessThan(0.2);
  });

  it('closes again when the voice stops', () => {
    const rig = FACE_RIGS.billpayer;
    if (rig === undefined) throw new Error('no face rig for billpayer');
    const driver = new FaceDriver(rig, 5);
    const out = slots();
    for (let i = 0; i < 30; i += 1)
      driver.update(1 / 30, 'neutral', out, null, 0, { talk: 0.9, burst: 0 });
    expect(out.c.z).toBeGreaterThan(0.1);
    for (let i = 0; i < 30; i += 1)
      driver.update(1 / 30, 'neutral', out, null, 0, { talk: 0, burst: 0 });
    expect(out.c.z).toBeLessThan(0.02);
  });
});

/*
 * 16 December, follow-up 16: faces that flow. A change of expression is an
 * eased blend that lands in about a third of a second, never a snap; the big
 * ones overshoot and settle; and a held face keeps living.
 */
describe('a face that flows', () => {
  const rig = FACE_RIGS.gymbro;
  if (rig === undefined) throw new Error('no face rig for gymbro');
  const neutral = { ...NEUTRAL_DIALS, ...rig.neutral };

  /** The mouth bend frame by frame after a change from neutral to `to`. */
  function curveAfter(to: 'happy' | 'proud' | 'deadpan', frames: number): number[] {
    const driver = new FaceDriver(rig as NonNullable<typeof rig>, 7);
    const out = slots();
    for (let i = 0; i < 60; i += 1) driver.update(1 / 60, 'neutral', out);
    const seen: number[] = [];
    for (let i = 0; i < frames; i += 1) {
      driver.update(1 / 60, to, out);
      seen.push(driver.dials().mouthCurve);
    }
    return seen;
  }

  it('blends to a new face over about a third of a second, never in one frame', () => {
    const target = dialsFor('happy', neutral, rig.expressions).mouthCurve;
    const travel = target - neutral.mouthCurve;
    const seen = curveAfter('happy', 60);
    const share = (frame: number): number => ((seen[frame] ?? 0) - neutral.mouthCurve) / travel;
    /* One frame in, it has only started; by 0.1 s it is well on; by 0.35 s it is nearly there. */
    expect(share(0)).toBeLessThan(0.25);
    expect(share(5)).toBeGreaterThan(0.4);
    expect(share(20)).toBeGreaterThan(0.95);
    /* Every frame moves less than a fifth of the way: eased, not snapped. */
    for (let i = 1; i < seen.length; i += 1) {
      expect(Math.abs((seen[i] ?? 0) - (seen[i - 1] ?? 0))).toBeLessThan(Math.abs(travel) * 0.2);
    }
  });

  it('overshoots on a big emotion and settles back', () => {
    expect(FACE_FEEL.take.expressions).toContain('proud');
    const driver = new FaceDriver(rig, 7);
    const out = slots();
    for (let i = 0; i < 60; i += 1) driver.update(1 / 60, 'neutral', out);
    const target = dialsFor('proud', neutral, rig.expressions).browRaise;
    let peak = -Infinity;
    for (let i = 0; i < 12; i += 1) {
      driver.update(1 / 60, 'proud', out);
      peak = Math.max(peak, out.b.w);
    }
    for (let i = 0; i < 120; i += 1) driver.update(1 / 60, 'proud', out);
    expect(peak).toBeGreaterThan(target);
    expect(Math.abs(out.b.w - target)).toBeLessThan(0.2);
  });

  it('keeps living while held: blinks, darts and breathes', () => {
    const driver = new FaceDriver(rig, 11);
    const out = slots();
    const lids = new Set<string>();
    const gaze = new Set<string>();
    const mouth = new Set<string>();
    for (let i = 0; i < 60 * 8; i += 1) {
      driver.update(1 / 60, 'deadpan', out);
      lids.add(out.a.x.toFixed(2));
      gaze.add(out.b.y.toFixed(2));
      mouth.add(out.c.z.toFixed(3));
    }
    expect(lids.size).toBeGreaterThan(5);
    expect(gaze.size).toBeGreaterThan(5);
    expect(mouth.size).toBeGreaterThan(3);
  });

  it('holds the eyes where the face says: up for an eye-roll, down for a sulk', () => {
    const settle = (expression: 'eye-roll' | 'sulking'): number => {
      const driver = new FaceDriver(rig, 3);
      const out = slots();
      let sum = 0;
      for (let i = 0; i < 120; i += 1) {
        driver.update(1 / 60, expression, out);
        if (i >= 60) sum += out.b.z;
      }
      return sum / 60;
    };
    expect(settle('eye-roll')).toBeGreaterThan(0.5);
    expect(settle('sulking')).toBeLessThan(-0.4);
  });

  it('runs tears and sparkle through to the face', () => {
    const driver = new FaceDriver(rig, 3);
    const out = slots();
    for (let i = 0; i < 60; i += 1) driver.update(1 / 60, 'crying-laughing', out);
    expect(out.g.x).toBeGreaterThan(0.9);
    for (let i = 0; i < 60; i += 1) driver.update(1 / 60, 'starstruck', out);
    expect(out.g.y).toBeGreaterThan(0.9);
    expect(out.g.x).toBeLessThan(0.1);
  });
});

describe('something at his lips', () => {
  const settled = (sip: number): FaceSlots => {
    const rig = FACE_RIGS.boss;
    if (rig === undefined) throw new Error('no face rig for boss');
    const driver = new FaceDriver(rig, 1);
    const out = slots();
    for (let i = 0; i < 120; i += 1)
      driver.update(1 / 30, 'smug', out, null, 0, { talk: 0, burst: 0, sip });
    return out;
  };

  it('parts and rounds the mouth to it, whatever he feels', () => {
    const drinking = settled(1);
    const not = settled(0);
    const { open, gulp, width } = FACE_FEEL.sip;
    expect(drinking.c.z).toBeGreaterThanOrEqual(open - gulp - 0.06);
    expect(drinking.c.z).toBeGreaterThan(not.c.z + 0.1);
    expect(drinking.c.w).toBeCloseTo(width, 2);
    expect(drinking.c.w).toBeLessThan(not.c.w);
  });
});
