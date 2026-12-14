import { describe, expect, it } from 'vitest';
import { DEVICE_FEEL } from '@roomate/content';
import { easeTowards, heardGain, sweepAngle, targetSpin } from './deviceMotion.ts';

describe('a fan turning', () => {
  it('spins faster at each setting and not at all when off', () => {
    const spins = [0, 1, 2, 3].map((s) => targetSpin('ceiling-fan', s));
    expect(spins[0]).toBe(0);
    expect(spins[1]).toBeLessThan(spins[2] ?? 0);
    expect(spins[2]).toBeLessThan(spins[3] ?? 0);
    expect(targetSpin('ac-split', 1)).toBe(0);
  });

  it('eases up to speed over frames rather than snapping', () => {
    let speed = 0;
    speed = easeTowards(speed, 14, DEVICE_FEEL.spinEase, 1 / 60);
    expect(speed).toBeGreaterThan(0);
    expect(speed).toBeLessThan(1);
    for (let i = 0; i < 600; i += 1) speed = easeTowards(speed, 14, DEVICE_FEEL.spinEase, 1 / 60);
    expect(speed).toBe(14);
  });

  it('sweeps a standing fan both ways within its arc', () => {
    const angles = Array.from({ length: 70 }, (_, i) => sweepAngle(i / 10));
    expect(Math.max(...angles)).toBeCloseTo(DEVICE_FEEL.sweepRad, 1);
    expect(Math.min(...angles)).toBeCloseTo(-DEVICE_FEEL.sweepRad, 1);
  });
});

describe('a device heard across the room', () => {
  it('is louder near, silent off, silent out of earshot', () => {
    expect(heardGain('ceiling-fan', 3, 1)).toBeGreaterThan(heardGain('ceiling-fan', 3, 4));
    expect(heardGain('ceiling-fan', 3, 1)).toBeGreaterThan(heardGain('ceiling-fan', 1, 1));
    expect(heardGain('ceiling-fan', 0, 1)).toBe(0);
    expect(heardGain('ac-split', 1, DEVICE_FEEL.hearMetres + 1)).toBe(0);
  });
});
