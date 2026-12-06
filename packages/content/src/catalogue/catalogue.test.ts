// guard: this file names forbidden words in order to forbid them.
import { describe, expect, it } from 'vitest';
import {
  CATALOGUE,
  affordable,
  bandOf,
  catalogueCounts,
  catalogueItem,
  itemsInBand,
  itemsInCategories,
  itemsInCategory,
  searchCatalogue,
  wearableItems,
} from './index.js';
import { WEAR_SLOTS } from '../wearables.js';

describe('the catalogue as a whole', () => {
  it('is big enough to make a market feel like a market', () => {
    // The founder asked for "over 500 items". A stall with four things on it
    // is a backdrop; this is the number that makes browsing worth doing.
    expect(CATALOGUE.length).toBeGreaterThanOrEqual(500);
  });

  it('gives every item a unique id', () => {
    const ids = CATALOGUE.map((entry) => entry.id);
    const seen = new Set(ids);
    expect(seen.size, 'duplicate id in the catalogue').toBe(ids.length);
  });

  it('gives every item a real name and a real line', () => {
    for (const entry of CATALOGUE) {
      expect(entry.name.length, entry.id).toBeGreaterThan(2);
      expect(entry.line.length, entry.id).toBeGreaterThan(8);
    }
  });

  it('contains no filler, placeholder or debug copy', () => {
    // CLAUDE.md section 6: nothing a player can see may be filler.
    const banned = ['lorem', 'ipsum', 'coming soon', 'tbd', 'todo', 'placeholder', 'test item'];
    for (const entry of CATALOGUE) {
      const text = `${entry.name} ${entry.line}`.toLowerCase();
      for (const word of banned) {
        expect(text, `${entry.id} contains "${word}"`).not.toContain(word);
      }
    }
  });

  it('never numbers an item instead of naming it', () => {
    for (const entry of CATALOGUE) {
      expect(entry.name, entry.id).not.toMatch(/\b(item|thing|object)\s*\d+/i);
    }
  });

  it('keeps every name short enough for a tile', () => {
    for (const entry of CATALOGUE) {
      expect(entry.name.split(/\s+/).length, `${entry.id} name too long`).toBeLessThanOrEqual(4);
    }
  });

  it('keeps every line to twelve words or fewer', () => {
    // CLAUDE.md section 6: twelve words or fewer per line in game.
    for (const entry of CATALOGUE) {
      expect(entry.line.split(/\s+/).length, `${entry.id} line too long`).toBeLessThanOrEqual(12);
    }
  });

  it('never prints a real currency symbol', () => {
    // There is a matching rule in money.ts. The game is global: no symbol,
    // anywhere, ever.
    for (const entry of CATALOGUE) {
      expect(`${entry.name} ${entry.line}`).not.toMatch(/[$€£₦¥₹]/);
    }
  });

  it('prices everything above nothing, in whole minor units', () => {
    for (const entry of CATALOGUE) {
      expect(entry.price, entry.id).toBeGreaterThan(0);
      expect(Number.isInteger(entry.price), entry.id).toBe(true);
    }
  });

  it('keeps prices inside a believable range for this purse', () => {
    // The player starts on 250 Coins and rent is 1,200. Nothing should be
    // free, and nothing should cost more than a few months of rent.
    for (const entry of CATALOGUE) {
      const whole = entry.price / 100;
      expect(whole, `${entry.id} too cheap`).toBeGreaterThanOrEqual(5);
      expect(whole, `${entry.id} absurdly dear`).toBeLessThanOrEqual(10_000);
    }
  });
});

describe('what is worn', () => {
  it('gives every wearable a slot the wardrobe knows', () => {
    for (const entry of wearableItems()) {
      expect(WEAR_SLOTS, entry.id).toContain(entry.wearSlot);
    }
  });

  it('marks nothing worn as consumable', () => {
    // You do not eat a hat.
    for (const entry of wearableItems()) {
      expect(entry.consumable, entry.id).toBe(false);
    }
  });

  it('fills every slot with something, so no wardrobe tab is empty', () => {
    for (const slot of WEAR_SLOTS) {
      const forSlot = wearableItems().filter((entry) => entry.wearSlot === slot);
      expect(forSlot.length, `nothing to wear on ${slot}`).toBeGreaterThan(0);
    }
  });

  it('sells the slippers the founder asked for', () => {
    const slippers = catalogueItem('house-slippers');
    expect(slippers?.wearSlot).toBe('feet');
  });

  it('sells glasses that go on the face', () => {
    expect(catalogueItem('reading-glasses')?.wearSlot).toBe('face');
    expect(catalogueItem('dark-sunglasses')?.wearSlot).toBe('face');
  });
});

describe('what is eaten', () => {
  it('marks food and drink consumable', () => {
    for (const entry of itemsInCategories(['produce', 'pantry', 'readymade', 'drink'])) {
      expect(entry.consumable, entry.id).toBe(true);
    }
  });

  it('marks furniture as something you keep', () => {
    for (const entry of itemsInCategory('furniture')) {
      expect(entry.consumable, entry.id).toBe(false);
    }
  });
});

describe('finding things', () => {
  it('looks an item up by id', () => {
    expect(catalogueItem('green-plantain')?.name).toBe('Green plantain');
    expect(catalogueItem('no-such-thing')).toBeUndefined();
  });

  it('fills every category, so no shelf is bare', () => {
    const counts = catalogueCounts();
    for (const [category, count] of Object.entries(counts)) {
      expect(count, `${category} is thin`).toBeGreaterThanOrEqual(10);
    }
  });

  it('bands prices sensibly', () => {
    expect(bandOf(1_000)).toBe('cheap');
    expect(bandOf(20_000)).toBe('everyday');
    expect(bandOf(100_000)).toBe('dear');
    expect(bandOf(500_000)).toBe('luxury');
    expect(itemsInBand('cheap').length).toBeGreaterThan(0);
    expect(itemsInBand('luxury').length).toBeGreaterThan(0);
  });

  it('lists what a purse can afford, dearest first', () => {
    const list = affordable(10_000);
    expect(list.length).toBeGreaterThan(0);
    for (const entry of list) expect(entry.price).toBeLessThanOrEqual(10_000);
    for (let i = 1; i < list.length; i += 1) {
      expect(list[i - 1]?.price ?? 0).toBeGreaterThanOrEqual(list[i]?.price ?? 0);
    }
  });

  it('searches names before lines', () => {
    const hits = searchCatalogue('slipper');
    expect(hits[0]?.id).toBe('house-slippers');
  });

  it('returns nothing for an empty search rather than everything', () => {
    expect(searchCatalogue('')).toEqual([]);
    expect(searchCatalogue('   ')).toEqual([]);
  });
});
