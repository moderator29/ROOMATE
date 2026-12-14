import { describe, expect, it } from 'vitest';
import { PLACE_PURPOSES } from './city/purpose.js';
import { CONTEXT_THEMES, THEME_BY_PURPOSE, themeForPlace } from './themes.js';

describe('colour that follows the place', () => {
  it('gives every purpose a theme', () => {
    for (const purpose of Object.keys(PLACE_PURPOSES)) {
      expect(CONTEXT_THEMES).toContain(THEME_BY_PURPOSE[purpose as keyof typeof THEME_BY_PURPOSE]);
    }
  });

  it('gives the hospital its teal and a stall the market', () => {
    expect(themeForPlace('hospital', 'care')).toBe('hospital');
    expect(themeForPlace('fruit-stall', 'food')).toBe('market');
  });

  it('lets a place name carry what its purpose cannot', () => {
    expect(themeForPlace('airport-terminal', 'area')).toBe('airport');
    expect(themeForPlace('snow-ridge', 'home')).toBe('snow');
    expect(themeForPlace('number-14', 'home')).toBe('home');
  });
});
