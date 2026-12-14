import { describe, expect, it } from 'vitest';
import { PLACE_PURPOSES } from './city/purpose.js';
import { CHOICE_STYLE, CONTEXT_THEMES, THEME_BY_PURPOSE, themeForPlace } from './themes.js';

describe('colour that follows the place', () => {
  it('gives every purpose a theme and every theme a choice style', () => {
    for (const purpose of Object.keys(PLACE_PURPOSES)) {
      expect(CONTEXT_THEMES).toContain(THEME_BY_PURPOSE[purpose as keyof typeof THEME_BY_PURPOSE]);
    }
    for (const theme of CONTEXT_THEMES) expect(CHOICE_STYLE[theme]).toBeDefined();
  });

  it('dresses the hospital as a clinic and a stall as a till', () => {
    expect(themeForPlace('hospital', 'care')).toBe('hospital');
    expect(CHOICE_STYLE[themeForPlace('hospital', 'care')]).toBe('clinic');
    expect(CHOICE_STYLE[themeForPlace('fruit-stall', 'food')]).toBe('till');
  });

  it('lets a place name carry what its purpose cannot', () => {
    expect(themeForPlace('airport-terminal', 'area')).toBe('airport');
    expect(themeForPlace('snow-ridge', 'home')).toBe('snow');
    expect(themeForPlace('number-14', 'home')).toBe('home');
  });
});
