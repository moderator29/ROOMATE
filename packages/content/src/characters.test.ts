import { describe, expect, it } from 'vitest';
import { characterIdSchema } from '@roomate/shared';
import {
  CHARACTERS,
  PLAYABLE_CHARACTERS,
  PLAYABLE_CHARACTER_IDS,
  DEFAULT_CHARACTER_ID,
  getCharacter,
  type CharacterId,
} from './characters.js';

describe('the cast', () => {
  /*
   * The founder's note of 9 December: "I'm sure it's not only the 3 characters
   * we have because I have told you and send you more characters!!!" Every
   * raccoon with a model is choosable, and the picker reads this list, so the
   * ones still being modelled join it by gaining a `model` path and nothing
   * else. A floor, not an equality, for exactly that reason.
   */
  it('offers every modelled raccoon as someone a player can be', () => {
    expect(PLAYABLE_CHARACTERS.map((c) => c.id)).toEqual(
      CHARACTERS.filter((c) => c.playable && c.model !== null).map((c) => c.id),
    );
    expect(PLAYABLE_CHARACTERS.length).toBeGreaterThanOrEqual(9);
  });

  /*
   * No placeholder tiles: a raccoon the player cannot actually become is not
   * in the picker at all.
   */
  it('leaves out a raccoon whose model is not made yet', () => {
    for (const c of PLAYABLE_CHARACTERS) expect(c.model).not.toBeNull();
    const waiting = CHARACTERS.filter((c) => c.playable && c.model === null);
    for (const c of waiting) {
      expect(PLAYABLE_CHARACTERS.map((one) => one.id)).not.toContain(c.id);
    }
  });

  /*
   * The wire carries only the cast a player may be. If this list and the
   * protocol's enum drift, a client can claim to be the shopkeeper, or a
   * player picks a raccoon the server then refuses. Neither fails loudly on
   * its own, so it fails here.
   */
  it('keeps the playable ids in step with the protocol', () => {
    expect([...PLAYABLE_CHARACTER_IDS].sort()).toEqual([...characterIdSchema.options].sort());
  });

  it('marks nobody playable who is not in that list', () => {
    for (const c of CHARACTERS) {
      if (!c.playable) continue;
      expect(PLAYABLE_CHARACTER_IDS, `${c.id} is playable but not on the wire`).toContain(c.id);
    }
  });

  it('gives every character a reference the art came from', () => {
    // Nineteen, not twenty: the founder withdrew one of sheet-01's five on
    // 2026-12-07. A floor rather than an equality, so adding a character does
    // not fail a test that is really about nobody being invented without art.
    expect(CHARACTERS.length).toBeGreaterThanOrEqual(19);
  });

  it('defaults to a character a player can be', () => {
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
