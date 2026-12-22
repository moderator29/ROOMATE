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

  it('is told to every fleet on the street, which would otherwise take the noon sky', () => {
    for (const path of [
      '../transit/Traffic.tsx',
      '../transit/KerbCar.tsx',
      '../airport/landside/LandsideTraffic.tsx',
      '../nightlife/StreetLife.tsx',
    ]) {
      const fleets = read(path).match(/<VehicleFleetMesh[^>]*>/g) ?? [];
      expect(fleets.length, path).toBeGreaterThan(0);
      for (const fleet of fleets) expect(fleet, path).toContain('sky=');
    }
    expect(read('../StreetScene.tsx')).toMatch(/<HeroVehicles[^>]*sky=/);
  });
});
