/**
 * What kind of place the player is in, and whether an hour is in a window.
 *
 * A window written the wrong way round is a bird singing at three in the
 * morning, the exact tell that a game's ambience was bolted on. The zones'
 * own timetable is tested in `engine/rules.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  HOME_BLOCK,
  HOME_UNIT,
  HOSPITAL_BLOCK,
  MARKET_BLOCK,
  SEED_DISTRICT,
  SQUARE_PLACE,
  VENUES,
} from '@roomate/content';
import { inWindow, sceneOf } from './ambientLife.ts';

describe('a window', () => {
  it('is half-open, so two windows never share an hour', () => {
    expect(inWindow([5, 19], 5)).toBe(true);
    expect(inWindow([5, 19], 19)).toBe(false);
  });

  it('wraps midnight when it is written the other way round', () => {
    expect(inWindow([21, 5], 23)).toBe(true);
    expect(inWindow([21, 5], 2)).toBe(true);
    expect(inWindow([21, 5], 12)).toBe(false);
  });

  it('means always when it covers the whole clock', () => {
    for (const hour of [0, 6, 12, 18, 23.9]) expect(inWindow([0, 24], hour)).toBe(true);
  });
});

describe('what you hear where', () => {
  it('calls the flat the flat, and the Row the market', () => {
    expect(sceneOf(HOME_UNIT)).toBe('flat');
    expect(sceneOf(SEED_DISTRICT)).toBe('market');
  });

  it('does not call the whole district indoors', () => {
    /*
     * Every block on the Row is an address under `market-row/`, and the test
     * for indoors used to be the district, so standing in the middle of
     * Fairlight Square played the flat's room tone. Indoors is Number 14 and
     * nothing else: the block is the pavement the building stands on.
     */
    for (const outside of [HOME_BLOCK, SQUARE_PLACE, MARKET_BLOCK, HOSPITAL_BLOCK]) {
      expect(sceneOf(outside)).toBe('street');
    }
  });

  it('knows a shop is a room with people in it', () => {
    const venue = VENUES[0];
    expect(venue).toBeDefined();
    if (venue) expect(sceneOf(venue.place)).toBe('venue');
  });
});
