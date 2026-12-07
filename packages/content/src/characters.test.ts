import { describe, expect, it } from 'vitest';
import {
  CHARACTERS,
  PLAYABLE_CHARACTERS,
  DEFAULT_CHARACTER_ID,
  getCharacter,
  type CharacterId,
} from './characters.js';

describe('the cast', () => {
  it('has three demo characters', () => {
    expect(PLAYABLE_CHARACTERS.map((c) => c.id)).toEqual(['boss', 'billpayer', 'freeloader']);
  });

  it('defaults to a character that is in the demo', () => {
    const found = PLAYABLE_CHARACTERS.find((c) => c.id === DEFAULT_CHARACTER_ID);
    expect(found).toBeDefined();
  });

  it('gives every demo character a model file', () => {
    for (const c of PLAYABLE_CHARACTERS) {
      expect(c.model, `${c.id} has no model path`).toMatch(/^\/assets\/raccoon\/\w+\.glb$/);
    }
  });

  it('keeps taglines to twelve words or fewer', () => {
    for (const c of CHARACTERS) {
      expect(c.tagline.split(/\s+/).length, `${c.id} tagline is too long`).toBeLessThanOrEqual(12);
    }
  });

  it('uses unique ids and names', () => {
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(CHARACTERS.length);
    expect(new Set(CHARACTERS.map((c) => c.name)).size).toBe(CHARACTERS.length);
  });

  it('uses hex colours throughout', () => {
    for (const c of CHARACTERS) {
      expect(c.furColour).toMatch(/^#[0-9a-f]{6}$/);
      expect(c.accentColour).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('looks a character up by id and refuses an unknown one', () => {
    expect(getCharacter('boss').name).toBe('The Boss');
    expect(() => getCharacter('nobody' as CharacterId)).toThrow('Unknown character');
  });
});
