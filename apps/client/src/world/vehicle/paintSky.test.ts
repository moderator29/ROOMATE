import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Texture } from 'three';
import { paintSkyAt } from './paintSky.ts';
import { NIGHT_STREET_SKY, paintReflects } from './VehicleFleet.tsx';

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

describe('what the paint reflects', () => {
  const own = new Texture();
  const made = new Texture();

  it("is never the scene's sky at full strength after dark", () => {
    /* Nothing of its own: three.js then draws the scene's, as far down as the scene has it. */
    expect(paintReflects(own, 'night', () => made)).toBeNull();
    expect(paintReflects(own, 'day', () => made)).toBe(own);
  });

  it('is a street of its own where the scene has no sky', () => {
    const asked: string[] = [];
    const make = ({ key }: { readonly key: string }): Texture => {
      asked.push(key);
      return made;
    };
    expect(paintReflects(null, 'night', make)).toBe(made);
    expect(paintReflects(null, 'day', make)).toBe(made);
    expect(asked[0]).toBe(NIGHT_STREET_SKY.key);
    expect(asked[1]).not.toBe(NIGHT_STREET_SKY.key);
  });
});
