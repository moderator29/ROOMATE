import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { paintSkyAt } from './paintSky.ts';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('what a car reflects', () => {
  it('is the night street once the lamps are on, and the day before', () => {
    expect(paintSkyAt(12)).toBe('day');
    expect(paintSkyAt(23)).toBe('night');
    expect(paintSkyAt(2)).toBe('night');
  });

  /* That every fleet is told is the compiler's to hold; that no street is told "day" for good is this. */
  it('goes with the hour on every street', () => {
    for (const path of [
      '../homes/LaneCars.tsx',
      '../transit/Traffic.tsx',
      '../transit/KerbCar.tsx',
      '../airport/landside/LandsideTraffic.tsx',
      '../nightlife/StreetLife.tsx',
    ]) {
      const fleets = read(path).match(/<VehicleFleetMesh[^>]*>/g) ?? [];
      expect(fleets.length, path).toBeGreaterThan(0);
      for (const fleet of fleets) {
        expect(fleet, path).toContain('sky={');
        expect(fleet, path).not.toMatch(/sky=\{?['"]day/);
      }
    }
    expect(read('../StreetScene.tsx')).toMatch(/<HeroVehicles[^>]*sky=\{paintSkyAt/);
  });
});
