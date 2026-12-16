import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '../city/market-row.js';
import { INTERIORS } from './index.js';
import { INTERIOR_SETTINGS, interiorSetting, rowBuildings, settingColours } from './surround.js';

describe('every interior stands somewhere', () => {
  it('places every interior the world has on a storey of a real building', () => {
    for (const interior of Object.values(INTERIORS)) {
      const setting = INTERIOR_SETTINGS[interior.id];
      expect(setting, `${interior.id} has no setting`).toBeDefined();
      expect(
        rowBuildings().some((entry) => entry.id === setting?.landmark),
        `${interior.id} is in a building the Row does not have`,
      ).toBe(true);
    }
  });

  it('puts Flat 3B on the third floor of Number 14, facing the Row', () => {
    expect(interiorSetting('flat-3b')).toEqual({
      storey: 3,
      landmark: 'number-14',
      street: 'north',
      view: 'duplex-row',
    });
  });

  it('paints The Long Night in its own colours, not the Row default', () => {
    expect(settingColours(interiorSetting('the-long-night')).facade).toBe(
      MARKET_ROW.square.pavilion.facade,
    );
  });

  it('still stands an unplaced room on a street, never in nothing', () => {
    expect(interiorSetting('somewhere-new').storey).toBe(0);
    expect(settingColours(interiorSetting('somewhere-new')).facade).toMatch(/^#[0-9a-f]{6}$/);
  });
});
