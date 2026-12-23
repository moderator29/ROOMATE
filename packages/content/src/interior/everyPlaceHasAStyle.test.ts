import { describe, expect, it } from 'vitest';
import { INTERIORS } from '../building/index.js';

/**
 * Places without one of the kit's styles, and what they have instead. A place
 * with neither shows the brown edge of its floor and the sky over its walls.
 * This list may only shrink.
 */
const ITS_OWN: Readonly<Record<string, string>> = {
  'fern-close-ground': 'a street',
  'overnight-roof': 'a roof',
  'the-deep-end': 'tiled baths, with a scene of its own',
  'riverside-intl': 'a terminal, with a scene of its own',
  'glasswharf-plaza': 'a mall, with a scene of its own',
};

describe('every place a player can enter', () => {
  it('has one of the interior styles, or is named here', () => {
    const bare = Object.values(INTERIORS)
      .filter((place) => place.style === undefined && place.shell === undefined)
      .map((place) => place.id);
    expect(bare.sort()).toEqual(Object.keys(ITS_OWN).sort());
  });
});
