/**
 * The background has to be alive, and it has to be right.
 *
 * Two kinds of mistake this catches. One: a timetable entry naming a sound
 * the set does not have, which is silence that typechecks. Two: a window
 * written the wrong way round, which is a bird singing at three in the
 * morning — the exact tell that a game's ambience was bolted on.
 */

import { describe, expect, it } from 'vitest';
import {
  AMBIENT_BEDS,
  AMBIENT_SCATTERS,
  HOME_BLOCK,
  HOME_UNIT,
  HOSPITAL_BLOCK,
  MARKET_BLOCK,
  SEED_DISTRICT,
  SQUARE_PLACE,
  VENUES,
} from '@roomate/content';
import { SOUND_IDS } from './sounds.ts';
import {
  bedsFor,
  inWindow,
  openingWait,
  scattersFor,
  sceneOf,
  shapeScatter,
} from './ambientLife.ts';

/** A random that can be held still, so a draw is a known number. */
function fixed(value: number): () => number {
  return () => value;
}

describe('the timetable', () => {
  it('names only sounds the set can play', () => {
    const unknown = [...AMBIENT_SCATTERS, ...AMBIENT_BEDS]
      .map((entry) => entry.sound)
      .filter((sound) => !(SOUND_IDS as readonly string[]).includes(sound));
    expect(unknown, `these are not sounds: ${unknown.join(', ')}`).toEqual([]);
  });

  it('keeps every gain under a half: all of it sits under the game', () => {
    for (const scatter of AMBIENT_SCATTERS) {
      expect(scatter.gain[1], `${scatter.sound} is loud`).toBeLessThanOrEqual(0.5);
      expect(scatter.gain[0], `${scatter.sound} is silent`).toBeGreaterThan(0);
    }
  });

  it('gives every place something to hear, at any hour of the day', () => {
    for (const scene of ['flat', 'street', 'market', 'venue'] as const) {
      for (const hour of [0, 3, 6, 9, 12, 15, 18, 21, 23]) {
        const life = scattersFor(scene, hour, false);
        expect(life.length, `${scene} is silent at ${hour}:00`).toBeGreaterThan(0);
      }
    }
  });
});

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

  it('puts birds in the morning and crickets at night, never the reverse', () => {
    const morning = scattersFor('street', 7, false).map((s) => s.sound);
    const night = scattersFor('street', 2, false).map((s) => s.sound);
    expect(morning).toContain('bird1');
    expect(night).not.toContain('bird1');
    expect(bedsFor('street', 2, false).map((b) => b.sound)).toContain('toneCrickets');
    expect(bedsFor('street', 12, false).map((b) => b.sound)).not.toContain('toneCrickets');
  });

  it('puts rain on the glass only when it is raining', () => {
    expect(bedsFor('flat', 22, true).map((b) => b.sound)).toContain('toneRainGlass');
    expect(bedsFor('flat', 22, false).map((b) => b.sound)).not.toContain('toneRainGlass');
  });

  it('does not call the stalls while the market is shut', () => {
    expect(scattersFor('market', 3, false).map((s) => s.sound)).not.toContain('stallCall1');
  });
});

describe('one scattered event', () => {
  const scatter = AMBIENT_SCATTERS[0];

  it('lands inside its own ranges, at either end of the draw', () => {
    expect(scatter).toBeDefined();
    if (!scatter) return;
    for (const draw of [0, 0.5, 1]) {
      const shape = shapeScatter(scatter, fixed(draw));
      expect(shape.gain).toBeGreaterThanOrEqual(scatter.gain[0]);
      expect(shape.gain).toBeLessThanOrEqual(scatter.gain[1]);
      expect(shape.rate).toBeGreaterThanOrEqual(scatter.rate[0]);
      expect(shape.rate).toBeLessThanOrEqual(scatter.rate[1]);
      expect(shape.waitSeconds).toBeGreaterThanOrEqual(scatter.gap[0]);
      expect(shape.waitSeconds).toBeLessThanOrEqual(scatter.gap[1]);
    }
  });

  it('comes sooner the first time, so arriving somewhere is not silent', () => {
    if (!scatter) return;
    expect(openingWait(scatter, fixed(1))).toBeLessThan(scatter.gap[1]);
  });

  it('is never the same twice: two draws give two shapes', () => {
    if (!scatter) return;
    const quiet = shapeScatter(scatter, fixed(0));
    const loud = shapeScatter(scatter, fixed(1));
    expect(quiet.gain).not.toEqual(loud.gain);
    expect(quiet.rate).not.toEqual(loud.rate);
  });
});
