import { describe, expect, it } from 'vitest';
import { CROWD, CROWD_KINDS } from '@roomate/content';
import { spaceOut } from './spacing.js';
import type { CrowdPerson } from './crowd.js';

const KIND = CROWD_KINDS[0];

function person(id: string, x: number, z: number, over: Partial<CrowdPerson> = {}): CrowdPerson {
  if (KIND === undefined) throw new Error('no crowd kind');
  return {
    id,
    index: 0,
    tier: 'middle',
    x,
    z,
    facing: 0,
    speed: 0,
    activity: 'standing',
    look: { kind: KIND, fur: '#888888', hair: '#444444', coat: '#336699', height: 1, girth: 1 },
    workwear: null,
    seatY: null,
    reason: null,
    ...over,
  };
}

describe('spaceOut', () => {
  it('leaves nobody standing inside anybody else', () => {
    const pile = Array.from({ length: 12 }, (_, i) => person(`p${i}`, (i % 3) * 0.1, 0));
    const spaced = spaceOut(pile, undefined);
    for (let i = 0; i < spaced.length; i += 1) {
      for (let j = i + 1; j < spaced.length; j += 1) {
        const a = spaced[i];
        const b = spaced[j];
        if (a === undefined || b === undefined) continue;
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(CROWD.spacing.minGapMetres * 0.6);
      }
    }
  });

  it('never moves a keeper behind a counter', () => {
    const keeper = person('keeper-pell', 0, 0);
    const [kept] = spaceOut([keeper, person('a', 0.1, 0)], undefined);
    expect(kept?.x).toBe(0);
    expect(kept?.z).toBe(0);
  });

  it('turns a knot of two in to face each other', () => {
    const [a, b] = spaceOut([person('a', 0, 0), person('b', 1.5, 0)], undefined);
    expect(Math.sin(a?.facing ?? 0)).toBeCloseTo(1, 3);
    expect(Math.sin(b?.facing ?? 0)).toBeCloseTo(-1, 3);
  });

  it('keeps two people standing still the full gap, and a walker the passing gap', () => {
    const [a, b] = spaceOut([person('a', 0, 0), person('b', 0.3, 0)], undefined);
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0))).toBeGreaterThan(
      CROWD.spacing.minGapMetres * 0.95,
    );
    const [c, d] = spaceOut(
      [person('c', 0, 0), person('d', 0.3, 0, { speed: 1.3, activity: 'walking' })],
      undefined,
    );
    const passing = Math.hypot((c?.x ?? 0) - (d?.x ?? 0), (c?.z ?? 0) - (d?.z ?? 0));
    expect(passing).toBeGreaterThan(CROWD.spacing.passingGapMetres * 0.95);
    expect(passing).toBeLessThan(CROWD.spacing.minGapMetres);
  });

  it('is the same street every time', () => {
    const pile = Array.from({ length: 8 }, (_, i) => person(`p${i}`, 0, i * 0.2));
    expect(spaceOut(pile, undefined)).toEqual(spaceOut(pile, undefined));
  });
});
