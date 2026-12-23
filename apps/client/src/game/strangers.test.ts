import { describe, expect, it } from 'vitest';
import { PAIR, type CharacterId } from '@roomate/content';
import { NO_STRANGERS, strangersNow } from './strangers.ts';

const NOBODY = new Set<CharacterId>();

describe('a hello to somebody walking past', () => {
  it('still lands a beat after he is out of reach, and not for ever', () => {
    const near = strangersNow(NO_STRANGERS, ['boss'], NOBODY, 0);
    const gone = strangersNow(near, [], NOBODY, PAIR.lingerMs - 1);
    expect(gone.offered).toEqual(['boss']);
    /* Held from when he was last in reach, not from when he was last held. */
    expect(strangersNow(gone, [], NOBODY, PAIR.lingerMs).offered).toEqual([]);
  });

  it('puts whoever is in reach before whoever has gone', () => {
    const near = strangersNow(NO_STRANGERS, ['boss'], NOBODY, 0);
    const next = strangersNow(near, ['billpayer'], NOBODY, 100);
    expect(next.offered).toEqual(['billpayer', 'boss']);
  });

  it('drops him once the hello is said', () => {
    const near = strangersNow(NO_STRANGERS, ['boss'], NOBODY, 0);
    expect(strangersNow(near, [], new Set<CharacterId>(['boss']), 100).offered).toEqual([]);
  });
});
