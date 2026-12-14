/**
 * Lane 29's place sounds, as numbers: crossings, wind, night beds, the
 * square and the appliances. No speaker needed to prove the curves.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef } from '@roomate/content';
import { applianceGains } from './ApplianceTone.tsx';
import { cuesFor, planCrossing } from './crossingCues.ts';
import {
  dayShare,
  distanceToRect,
  falloff,
  nightShare,
  squareGains,
  windGains,
} from './placeTone.ts';

describe('crossings', () => {
  it('gives a shop door a bell and a home door its key', () => {
    expect(cuesFor('street-grocer', 'street').map((cue) => cue.sound)).toContain('shopBell');
    expect(cuesFor('third-home', 'door').map((cue) => cue.sound)).toContain('doorUnlock');
  });

  it('opens the lift doors after its bell, at the reveal', () => {
    const plan = planCrossing('third-lift-ground', 'lift', 2);
    expect(plan.map((cue) => cue.sound)).toEqual(['liftDoorClose', 'liftDing', 'liftDoorOpen']);
    expect(plan[1]?.at).toBe(2);
  });

  it('climbs a longer stair in more steps, and never past the reveal', () => {
    const short = planCrossing('x', 'stair', 1);
    const long = planCrossing('x', 'stair', 3);
    expect(long.length).toBeGreaterThan(short.length);
    for (const cue of long) expect(cue.at).toBeLessThan(3);
  });
});

describe('the wind', () => {
  it('is near still on a bright day and strong in the rain', () => {
    expect(windGains('bright', 12).strong).toBe(0);
    expect(windGains('rain', 12).strong).toBeGreaterThan(windGains('overcast', 12).strong);
  });

  it('drops at night', () => {
    expect(windGains('overcast', 2).light).toBeLessThan(windGains('overcast', 14).light);
  });
});

describe('night beds', () => {
  it('is day at noon and night at two, easing between', () => {
    expect(nightShare(12)).toBe(0);
    expect(nightShare(2)).toBe(1);
    const dusk = nightShare(21.2);
    expect(dusk).toBeGreaterThan(0);
    expect(dusk).toBeLessThan(1);
  });

  it('hands the day bed over without cutting it', () => {
    expect(dayShare(12)).toBe(1);
    expect(dayShare(2)).toBeGreaterThan(0);
    expect(dayShare(2)).toBeLessThan(0.5);
  });
});

describe('Fairlight Square', () => {
  const rect = { x: 0, z: 0, width: 40, depth: 30 };
  const fountain = { x: 20, z: 15 };

  it('plays the garden by day inside it, and nothing far away', () => {
    expect(squareGains(10, 10, rect, fountain, 12, false).garden).toBe(1);
    expect(squareGains(200, 200, rect, fountain, 12, false).garden).toBe(0);
  });

  it('swaps the garden for its own night after dark', () => {
    const night = squareGains(10, 10, rect, fountain, 1, false);
    expect(night.garden).toBe(0);
    expect(night.night).toBe(1);
  });

  it('grows the fountain as you walk up to it', () => {
    const far = squareGains(0, 0, rect, fountain, 12, false).fountain;
    const near = squareGains(20, 16, rect, fountain, 12, false).fountain;
    expect(near).toBe(1);
    expect(far).toBeLessThan(near);
  });

  it('measures distance to the square, zero inside', () => {
    expect(distanceToRect(5, 5, rect)).toBe(0);
    expect(distanceToRect(-3, -4, rect)).toBe(5);
  });
});

describe('appliances', () => {
  it('fades a source to nothing at its reach', () => {
    expect(falloff(0.5, 1, 6)).toBe(1);
    expect(falloff(6, 1, 6)).toBe(0);
  });

  it('hums a fan near it and lets the nearer of two set the loop', () => {
    const base = FLAT_3B.objects[0];
    if (base === undefined) throw new Error('Flat 3B has no objects');
    const fan = (x: number): InteriorObjectDef => ({ ...base, kind: 'desk-fan', x, z: 0 });
    const gains = applianceGains([fan(0), fan(4)], 0.5, 0);
    expect(gains.get('fanLoop')).toBe(1);
    expect(applianceGains([fan(20)], 0, 0).get('fanLoop')).toBe(0);
  });
});
