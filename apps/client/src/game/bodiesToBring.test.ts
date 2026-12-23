import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHARACTERS, FLAT_START, OUT_WHEN_HE_COMES, getCharacter } from '@roomate/content';
import { bodiesToBring } from './bodiesToBring.ts';
import { createLocalGame } from './localGame.ts';
import { comesWithHim } from '../scene/comesWithHim.ts';
import { useGameStore } from './store.ts';

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('window', {
    location: { search: '' },
    setTimeout: () => 0,
    clearTimeout: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the bodies asked for before there is a scene', () => {
  it.each(CHARACTERS.map(({ id }) => id))(
    'for %s are his own and those of whoever the game stands beside him',
    (who) => {
      const game = createLocalGame({ spawn: FLAT_START, playerId: who });
      game.start();
      const beside = useGameStore
        .getState()
        .agents.filter((one) => comesWithHim(one.id, one, FLAT_START))
        .map(({ id }) => id);
      game.stop();
      const wanted = [who, ...beside].map((id) => getCharacter(id).model).filter(Boolean);
      const asked = bodiesToBring(who, FLAT_START);
      for (const model of wanted) expect(asked).toContain(model);
      expect(asked.length).toBeLessThanOrEqual(1 + beside.length);
    },
  );

  it('never hold somebody who comes after him', () => {
    const asked = bodiesToBring('boss', FLAT_START);
    for (const late of OUT_WHEN_HE_COMES.who) expect(asked).not.toContain(getCharacter(late).model);
    expect(asked[0]).toBe(getCharacter('boss').model);
    expect(asked.length).toBeGreaterThan(1);
  });
});
