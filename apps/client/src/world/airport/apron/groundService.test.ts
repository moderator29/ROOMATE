import { describe, expect, it } from 'vitest';
import { AIRFRAMES, FLIGHTS } from '@roomate/content';
import { airfieldAt, type AircraftPose } from '@roomate/sim';
import { DRIVE_SECONDS, groundVehicles } from './groundService.ts';

const parkedJet = (phaseSeconds: number, phaseLength = 400): AircraftPose => ({
  id: 'test',
  kind: 'departure',
  standId: 'stand-1',
  airframe: 'jet',
  livery: 'bandit',
  label: null,
  phase: 'parked',
  x: 100,
  z: -30,
  y: 0,
  heading: 0,
  pitch: 0,
  gearDown: true,
  speed: 0,
  phaseSeconds,
  phaseLength,
});

describe('the turnaround crew', () => {
  it('works a parked aircraft mid-turn with loaders, a baggage train, fuel and catering', () => {
    const kinds = groundVehicles([parkedJet(200)]).map((v) => v.kind);
    for (const kind of [
      'belt-loader',
      'tug',
      'cart',
      'fuel-truck',
      'catering-truck',
      'cone',
    ] as const) {
      expect(kinds, kind).toContain(kind);
    }
  });

  it('keeps every service vehicle on the right, away from the bridge side', () => {
    for (const v of groundVehicles([parkedJet(200)])) {
      if (v.kind === 'cone') continue;
      expect(v.x, v.kind).toBeLessThan(100 - AIRFRAMES.jet.radius);
    }
  });

  it('has the pushback tug at the nose just before the push, and not long before', () => {
    const at = (s: number): number =>
      groundVehicles([parkedJet(s)]).filter((v) => v.kind === 'pushback').length;
    expect(at(100)).toBe(0);
    expect(at(400 - 5)).toBe(1);
    const tug = groundVehicles([parkedJet(400 - 5)]).find((v) => v.kind === 'pushback');
    expect(tug?.z).toBeCloseTo(-30 + AIRFRAMES.jet.length / 2 + 3.6, 0);
  });

  it('drives in rather than appearing', () => {
    const near = groundVehicles([parkedJet(400 * 0.2 + 1)]).find((v) => v.kind === 'fuel-truck');
    const there = groundVehicles([parkedJet(400 * 0.2 + DRIVE_SECONDS + 1)]).find(
      (v) => v.kind === 'fuel-truck',
    );
    expect(near).toBeDefined();
    expect(there).toBeDefined();
    if (near === undefined || there === undefined) return;
    expect(Math.abs(near.x - there.x)).toBeGreaterThan(10);
  });

  it('raises the catering box to the door at work', () => {
    const box = groundVehicles([parkedJet(400 * 0.35)]).find((v) => v.kind === 'catering-box');
    const jet = AIRFRAMES.jet;
    expect(box?.y).toBeCloseTo(jet.bodyY - jet.radius * 0.35, 1);
  });

  it('puts some ground traffic on the apron at any time of day', () => {
    for (let minute = 1440; minute < 2880; minute += 97) {
      const n = groundVehicles(airfieldAt(minute, FLIGHTS.scheduleSeed)).filter(
        (v) => v.kind !== 'cone',
      ).length;
      expect(n, `minute ${minute}`).toBeGreaterThan(3);
    }
  });
});
