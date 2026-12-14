/**
 * Lane 29's places, as numbers and as zone data on Lane 16's engine:
 * crossings, district nights, walla, appliances and brand venues. No
 * speaker needed to prove any of it.
 */

import { describe, expect, it } from 'vitest';
import {
  BRAND_CATEGORY_BED,
  GROCER,
  HOME_UNIT,
  SEED_CITY,
  SEED_DISTRICT,
  SOUND_CATALOGUE,
  SOUND_ZONES,
  type SoundZoneId,
} from '@roomate/content';
import { cuesFor, planCrossing } from './crossing.ts';
import { bedGain, zoneOf } from './engine/rules.ts';
import { dayShare, nightShare, wallaGains } from './placeTone.ts';
import { brandCategoryAt } from './useVenueSound.ts';

const DISTRICTS: readonly SoundZoneId[] = [
  'market-row',
  'larkhill',
  'old-lanes',
  'hillcrest',
  'tower-quay',
  'lampside',
  'the-green',
];

function nightBedOf(zone: SoundZoneId): string | undefined {
  return SOUND_ZONES[zone].beds.find((bed) => bed.phase === 'night')?.sound;
}

describe('crossings', () => {
  it('gives a shop door a bell and a home door its key', () => {
    expect(cuesFor('street-grocer', 'street').map((cue) => cue.sound)).toContain('shopBell');
    expect(cuesFor('third-home', 'door').map((cue) => cue.sound)).toContain('doorUnlock');
  });

  it('hums under the ride, and opens the lift doors after its bell, at the reveal', () => {
    const plan = planCrossing('third-lift-ground', 'lift', 2);
    expect(plan.map((cue) => cue.sound)).toEqual([
      'liftDoorClose',
      'liftRide',
      'liftDing',
      'liftDoorOpen',
    ]);
    expect(plan.find((cue) => cue.sound === 'liftDing')?.at).toBe(2);
  });

  it('climbs a longer stair in more steps, and never past the reveal', () => {
    const short = planCrossing('x', 'stair', 1);
    const long = planCrossing('x', 'stair', 3);
    expect(long.length).toBeGreaterThan(short.length);
    for (const cue of long) expect(cue.at).toBeLessThan(3);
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

  it('gives every district its own night, each from a different recording', () => {
    const beds = DISTRICTS.map(nightBedOf);
    for (const [index, bed] of beds.entries()) expect(bed, DISTRICTS[index]).toBeDefined();
    expect(new Set(beds).size).toBe(beds.length);
    const sources = beds.map((bed) => SOUND_CATALOGUE[bed as keyof typeof SOUND_CATALOGUE].source);
    expect(new Set(sources).size, sources.join(', ')).toBe(sources.length);
  });

  it('hears each district out of doors as its own zone', () => {
    expect(zoneOf(SEED_DISTRICT)).toBe('market-row');
    expect(zoneOf(`${SEED_CITY}/lampside`)).toBe('lampside');
    expect(zoneOf(`${SEED_CITY}/the-green`)).toBe('the-green');
    expect(zoneOf(HOME_UNIT)).toBe('flat-3b');
  });

  it('plays the Row night bed at two and not at noon', () => {
    const bed = SOUND_ZONES['market-row'].beds.find((b) => b.sound === 'toneRowNight');
    expect(bed).toBeDefined();
    if (bed === undefined) return;
    const at = (hour: number): number =>
      bedGain(bed, { hour, weather: { rain: 0, windMps: 2, crowd: 1 }, inputs: new Map() });
    expect(at(12)).toBe(0);
    expect(at(2)).toBeGreaterThan(0.9);
  });
});

describe('crowd walla', () => {
  it('moves from a few voices to a murmur to a crowd as the place fills', () => {
    expect(wallaGains(0)).toEqual({ sparse: 0, busy: 0, packed: 0 });
    expect(wallaGains(0.35).sparse).toBe(1);
    expect(wallaGains(1.3).busy).toBe(1);
    expect(wallaGains(1.6).packed).toBe(1);
  });

  it('keeps the street mostly sparse at its busiest hour (neat streets)', () => {
    const noon = wallaGains(0.9);
    expect(noon.sparse).toBeGreaterThan(noon.busy);
    expect(noon.packed).toBe(0);
  });
});

describe('appliances and brand venues', () => {
  it("hums the Mend's vending machine where it stands", () => {
    const hums = (SOUND_ZONES['the-mend'].emitters ?? []).filter((e) =>
      e.id.startsWith('appliance-'),
    );
    expect(hums.length).toBeGreaterThan(0);
  });

  it('gives the grocer its supermarket floor, through the venue zone', () => {
    expect(brandCategoryAt(GROCER)).toBe('supermarket');
    const own = BRAND_CATEGORY_BED.supermarket.own.map((loop) => loop.sound);
    const venueBeds = SOUND_ZONES.venue.beds.map((bed) => bed.sound);
    for (const sound of own) expect(venueBeds).toContain(sound);
  });
});
