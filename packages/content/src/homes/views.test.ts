/**
 * A home's windows show the street the player walks down (wave 47,
 * TIER-016 and TIER-026): Tower Quay's homes look out on the boulevard,
 * Larkhill's on the duplex row, and every other room on the town.
 */

import { describe, expect, it } from 'vitest';
import { interiorSetting } from '../building/surround.js';
import { HOME_INTERIORS } from './places.js';
import { DISTRICT_VIEWS, TOWN_SKY, viewSky, windowViewFor } from './windowViews.js';

/** `mainland/riverside/<district>/…`: the district is the third segment. */
function districtOf(placeId: string): string {
  return placeId.split('/')[2] ?? '';
}

describe('the view from each home', () => {
  it('matches the district the home stands in', () => {
    const homes = Object.entries(HOME_INTERIORS);
    expect(homes.length).toBeGreaterThan(0);
    for (const [placeId, interior] of homes) {
      const district = districtOf(placeId);
      expect(DISTRICT_VIEWS[district], `${district} has no view`).toBeDefined();
      expect(interiorSetting(interior.id).view ?? 'town', interior.id).toBe(
        DISTRICT_VIEWS[district],
      );
    }
  });

  it('gives Flat 3B the duplex lane, the founder’s first view', () => {
    expect(interiorSetting('flat-3b').view).toBe('duplex-row');
    expect(windowViewFor('duplex-row')?.id).toBe('duplex-lane');
  });

  it('draws each named view in its own houses', () => {
    expect(windowViewFor('boulevard')?.id).toBe('golden-boulevard');
    expect(windowViewFor('villas')?.id).toBe('dusk-villas');
    expect(windowViewFor('town')).toBeNull();
    expect(windowViewFor(undefined)).toBeNull();
  });

  it('never leaves a window flat blue: every view has a sky for every hour', () => {
    for (const view of ['town', 'boulevard', 'duplex-row', 'villas'] as const) {
      for (const phase of ['day', 'golden', 'dusk', 'night'] as const) {
        const sky = viewSky(view, phase);
        expect(sky.top).not.toBe(sky.horizon);
      }
    }
    expect(viewSky('town', 'night')).toBe(TOWN_SKY.night);
  });
});
