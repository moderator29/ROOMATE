/**
 * The protocol's character list against the content's cast, so the two
 * cannot drift apart unnoticed.
 *
 * A player joins a room as a character, and the server checks that id
 * against `characterIdSchema` in `packages/shared`. Who exists at all is
 * `CHARACTERS` in `packages/content`. The shared package does not read
 * content, so nothing but this test holds the one list to the other.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS, ROOMMATES } from '@roomate/content';
import { characterIdSchema } from '@roomate/shared';

const PROTOCOL: readonly string[] = characterIdSchema.options;

describe('the cast and the protocol', () => {
  it('lets a player join as every character the content says is playable', () => {
    const missing = CHARACTERS.filter((character) => character.playable)
      .map((character) => character.id)
      .filter((id) => !PROTOCOL.includes(id));
    expect(missing).toEqual([]);
  });

  it('names nobody the content does not have', () => {
    const known = CHARACTERS.map((character) => character.id as string);
    expect(PROTOCOL.filter((id) => !known.includes(id))).toEqual([]);
  });

  it('leaves out exactly the two who are not playable yet, by name', () => {
    /*
     * `bosslady` is the fourth flatmate and `landlord` is met at the door.
     * Neither is playable until the founder approves a model, so neither
     * can be joined as. When one becomes playable the first test above
     * fails until she is in the protocol, and this one until she is out of
     * this list.
     */
    const left = CHARACTERS.map((character) => character.id as string).filter(
      (id) => !PROTOCOL.includes(id),
    );
    expect(left.sort()).toEqual(['bosslady', 'landlord']);
    for (const id of left) {
      expect(CHARACTERS.find((character) => character.id === id)?.playable, id).toBe(false);
    }
  });

  it('still carries a flatmate who is not playable: the room names its flatmates as content does', () => {
    // `flatmateSaid` and `state.flatmates` carry a content id, not a protocol one.
    const flatmatesOnly = ROOMMATES.map((def) => def.id as string).filter(
      (id) => !PROTOCOL.includes(id),
    );
    expect(flatmatesOnly).toEqual(['bosslady']);
  });
});
