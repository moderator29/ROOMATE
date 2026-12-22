/** Every street that can be walked or driven has one name, and only one. */

import { describe, expect, it } from 'vitest';
import {
  SEED_CITY,
  SEED_DISTRICT,
  STREET_NAMES,
  STREET_NAME_MAX,
  TOWER_QUAY,
  streetName,
} from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { KIT_DISTRICTS } from './draw/kitDistricts.ts';

const roadsOf = (id: string): readonly string[] =>
  KIT_DISTRICTS.filter((entry) => `${SEED_CITY}/${entry.id}` === id).flatMap((entry) =>
    entry.roads().segments.map((segment) => segment.id),
  );

describe('street names', () => {
  it('names every street of Market Row, by its own id', () => {
    for (const street of MARKET_ROW_LAYOUT.streets)
      expect(streetName(SEED_DISTRICT, street.id), street.id).not.toBeNull();
  });

  it('names every piece of road in every built district, run-outs too', () => {
    for (const entry of KIT_DISTRICTS) {
      const district = `${SEED_CITY}/${entry.id}`;
      for (const road of roadsOf(district))
        expect(streetName(district, road), `${district}: ${road}`).not.toBeNull();
    }
  });

  it('gives the generator and the road kit the same name for one street', () => {
    expect(streetName(SEED_DISTRICT, `${SEED_DISTRICT}-e2-1`)).toBe('Market Row');
    expect(streetName(SEED_DISTRICT, `${SEED_DISTRICT}-out-e2-w`)).toBe('Market Row');
    expect(streetName(SEED_DISTRICT, 'street-e2')).toBe('Market Row');
    expect(streetName(TOWER_QUAY, 'quay-street-mid')).toBe('Quay Street');
  });

  it('claims each street and each piece once, and shares no name in a district', () => {
    for (const [district, streets] of Object.entries(STREET_NAMES)) {
      expect(new Set(streets.map((street) => street.name)).size, district).toBe(streets.length);
      expect(new Set(streets.map((street) => street.id)).size, district).toBe(streets.length);
      for (const road of roadsOf(district)) {
        const own = road.replace(`${district}-`, '').replace(/^out-/, '');
        const claims = streets.filter((street) => own.startsWith(`${street.pieces}-`));
        expect(claims.length, road).toBe(1);
      }
    }
  });

  it('keeps no name for a street that is not there', () => {
    for (const [district, streets] of Object.entries(STREET_NAMES))
      for (const street of streets)
        expect(
          roadsOf(district).some((road) => streetName(district, road) === street.name),
          street.name,
        ).toBe(true);
  });

  it('fits a strip, and leaves an unknown street without a name', () => {
    for (const street of Object.values(STREET_NAMES).flat())
      expect(street.name.length, street.name).toBeLessThanOrEqual(STREET_NAME_MAX);
    expect(streetName(SEED_DISTRICT, 'street-n9')).toBeNull();
    expect(streetName(SEED_DISTRICT, `${SEED_DISTRICT}-n10-0`)).toBeNull();
    expect(streetName('mainland/riverside/nowhere', 'street-n0')).toBeNull();
  });
});
