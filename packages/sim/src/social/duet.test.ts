import { describe, expect, it } from 'vitest';
import { DUETS, DUET_KINDS, DUET_FOR_TONE, isAuthoredClip } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { chooseDuet, duetAt, planDuet } from './duet.js';

describe('planDuet', () => {
  it('stands the two the duet spacing apart, facing each other', () => {
    for (const kind of DUET_KINDS) {
      const plan = planDuet(kind, { x: 1, z: 2, facing: 0 }, { x: 4, z: -1 });
      const apart = Math.hypot(plan.other.x - plan.lead.x, plan.other.z - plan.lead.z);
      expect(apart).toBeCloseTo(DUETS[kind].spacingM, 6);
      /* Each one's heading points at the other. */
      const toOther = Math.atan2(plan.other.x - plan.lead.x, plan.other.z - plan.lead.z);
      expect(Math.cos(plan.lead.facing - toOther)).toBeCloseTo(1, 6);
      expect(Math.cos(plan.other.facing - toOther)).toBeCloseTo(-1, 6);
    }
  });

  it('keeps the middle where it was', () => {
    const plan = planDuet('hug', { x: -2, z: 0, facing: 0 }, { x: 2, z: 0 });
    expect((plan.lead.x + plan.other.x) / 2).toBeCloseTo(0, 6);
    expect(plan.lead.x).toBeLessThan(plan.other.x);
  });

  it('splits two raccoons on one spot along the lead heading', () => {
    const plan = planDuet('chat', { x: 0, z: 0, facing: Math.PI / 2 }, { x: 0, z: 0 });
    expect(plan.other.x - plan.lead.x).toBeCloseTo(DUETS.chat.spacingM, 6);
  });
});

describe('duetAt', () => {
  it('walks the beats in order and ends on time', () => {
    for (const kind of DUET_KINDS) {
      const def = DUETS[kind];
      def.beats.forEach((beat, i) => {
        expect(duetAt(kind, beat.at + 0.01).beat).toBe(i);
      });
      expect(duetAt(kind, def.seconds - 0.01).done).toBe(false);
      expect(duetAt(kind, def.seconds).done).toBe(true);
    }
  });

  it('only names clips every raccoon has', () => {
    for (const kind of DUET_KINDS) {
      for (const beat of DUETS[kind].beats) {
        for (const part of [beat.lead, beat.other]) {
          if (part.clip !== null) expect(isAuthoredClip(part.clip)).toBe(true);
        }
      }
    }
  });
});

describe('chooseDuet', () => {
  it('is the same duet for the same seed', () => {
    const a = chooseDuet(createRng(7), 'greet', 'delighted');
    const b = chooseDuet(createRng(7), 'greet', 'delighted');
    expect(a.value).toBe(b.value);
  });

  it('only picks from the table', () => {
    let rng = createRng(11);
    for (const approach of Object.keys(DUET_FOR_TONE) as (keyof typeof DUET_FOR_TONE)[]) {
      for (const tone of ['sharp', 'flat', 'wry', 'warm', 'delighted'] as const) {
        const roll = chooseDuet(rng, approach, tone);
        rng = roll.state;
        expect(DUET_FOR_TONE[approach][tone]).toContain(roll.value);
      }
    }
  });

  it('a sharp answer to a greeting is a row', () => {
    expect(chooseDuet(createRng(1), 'greet', 'sharp').value).toBe('argue');
  });
});
