import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sheetPlace } from './sheetPlace.ts';

describe('where the map sheet opens', () => {
  it('shows a place from its top however far down the list he picked it', () => {
    const place = sheetPlace('list');
    place.scrolled('list', 340);
    expect(place.opensAt('place flat-3b')).toBe(0);
  });

  it('gives him the list back where he left it, whatever he read on the card', () => {
    const place = sheetPlace('list');
    place.scrolled('list', 340);
    place.scrolled('place flat-3b', 120);
    expect(place.opensAt('list')).toBe(340);
    expect(place.opensAt('place flat-3b')).toBe(0);
  });
});

describe('the card of a place', () => {
  it('is no wider than the sheet, however long the names in it are', () => {
    const css = readFileSync(new URL('./CityMap.module.css', import.meta.url), 'utf8');
    expect(/^\.card \{[^}]*\}/m.exec(css)?.[0]).toContain('grid-template-columns: minmax(0, 1fr)');
  });
});
