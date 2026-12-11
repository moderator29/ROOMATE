import { describe, expect, it } from 'vitest';
import {
  OUTFIT_COPY,
  OUTFIT_NAMES,
  OUTFIT_TUNING,
  nextOutfitName,
  outfitText,
} from './outfits.js';

describe('naming a new outfit', () => {
  it('starts with the first offered name', () => {
    expect(nextOutfitName([])).toBe(OUTFIT_NAMES[0]);
  });

  it('skips a name already in use', () => {
    const taken = [OUTFIT_NAMES[0] ?? ''];
    expect(nextOutfitName(taken)).toBe(OUTFIT_NAMES[1]);
  });

  it('never repeats a name, however the player has renamed the others', () => {
    const taken: string[] = [];
    for (let n = 0; n < OUTFIT_TUNING.most; n += 1) {
      const name = nextOutfitName(taken);
      expect(taken, name).not.toContain(name);
      taken.push(name);
    }
  });

  it('keeps going past the offered names rather than handing back a repeat', () => {
    const all = [...OUTFIT_NAMES];
    const next = nextOutfitName(all);
    expect(all).not.toContain(next);
    expect(nextOutfitName([...all, next])).not.toBe(next);
  });

  it('offers at least as many names as outfits may be kept', () => {
    expect(OUTFIT_NAMES.length).toBeGreaterThanOrEqual(OUTFIT_TUNING.most);
  });

  it('offers no name longer than a card will print', () => {
    for (const name of OUTFIT_NAMES) {
      expect(name.length, name).toBeLessThanOrEqual(OUTFIT_TUNING.longestName);
    }
  });
});

describe('the words on the outfit cards', () => {
  it('fills a hole and leaves an unfilled one visible', () => {
    expect(outfitText('outfit.saved', { name: 'Night out' })).toBe('Night out kept.');
    expect(outfitText('outfit.saved')).toContain('{name}');
  });

  it('never runs past twelve words, which is the in-game limit', () => {
    for (const [id, line] of Object.entries(OUTFIT_COPY)) {
      expect(line.split(/\s+/).length, id).toBeLessThanOrEqual(12);
    }
  });

  it('carries no filler, no emoji and no test strings', () => {
    for (const [id, line] of Object.entries(OUTFIT_COPY)) {
      expect(line, id).not.toMatch(/lorem|coming soon|TODO|TBD|placeholder/i);
      expect(line, id).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    }
  });

  it('says how many are kept in the words as well as the number', () => {
    expect(OUTFIT_COPY['outfit.save.full']).toContain('four');
    expect(OUTFIT_TUNING.most).toBe(4);
  });
});
