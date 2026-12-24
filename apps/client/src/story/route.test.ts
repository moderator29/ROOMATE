/**
 * The route picker, and the trimming that keeps a story honest.
 *
 * The trimming is the part worth testing hardest: it is the one place where
 * the screen could tell a player they walked down their own stairs on a
 * journey that started on the other side of the city.
 */

import { describe, expect, it } from 'vitest';
import {
  HOME_UNIT,
  JOURNEY_ROUTES,
  JOURNEY_SHORT_LINES,
  SEED_DISTRICT,
  SQUARE_PLACE,
} from '@roomate/content';
import { legsFor, routeFor, shortLine, trimToEnds } from './route.ts';
import { sceneOf } from '../audio/ambientLife.ts';

/** The player's own front door: the one address the audio layer calls `flat`. */
const HOME = HOME_UNIT;
/** Out of doors on the Row, which the audio layer calls the market. */
const ROW = SEED_DISTRICT;

describe('routeFor', () => {
  it('tells the way home as the way home, whatever it is coming from', () => {
    expect(routeFor(HOME)).toBe('market-to-home');
  });

  it('picks the square by its own id, not by its scene', () => {
    expect(routeFor(SQUARE_PLACE)).toBe('home-to-square');
  });

  it('falls back to the market route for an ordinary street', () => {
    expect(routeFor(ROW)).toBe('home-to-market');
  });

  it('names a route that content actually writes', () => {
    for (const to of [HOME, ROW, SQUARE_PLACE]) {
      expect(JOURNEY_ROUTES[routeFor(to)]).toBeDefined();
    }
  });
});

describe('legsFor', () => {
  it('opens indoors when the journey starts at home', () => {
    const legs = legsFor(HOME, ROW);
    expect(legs[0]?.scene).toBe('flat');
  });

  it('drops the stairs from a journey that did not start at home', () => {
    const legs = legsFor(ROW, SQUARE_PLACE);
    expect(legs.length).toBeGreaterThan(0);
    expect(legs[0]?.scene).not.toBe('flat');
    expect(legs.map((leg) => leg.id)).not.toContain('journey.leg.stairwell');
  });

  it('drops the landing from a journey that does not end at home', () => {
    const legs = legsFor(HOME, ROW);
    expect(legs[legs.length - 1]?.scene).not.toBe('flat');
  });

  it('keeps the landing on the way home', () => {
    const legs = legsFor(ROW, HOME);
    expect(legs[legs.length - 1]?.scene).toBe('flat');
  });

  it('always lands on the beat the route arrives on', () => {
    /*
     * The trimming may only take indoor stretches off an end that is not
     * indoors. If it ever reached past them it would cut the arrival — the
     * one beat the whole journey is for — and the chip would go quiet a
     * stretch early. Checked on every pair, not only the one that broke.
     */
    for (const from of [HOME, ROW, SQUARE_PLACE]) {
      for (const to of [HOME, ROW, SQUARE_PLACE]) {
        const written = JOURNEY_ROUTES[routeFor(to)] ?? [];
        const arrival = written[written.length - 1];
        expect(arrival).toBeDefined();
        if (arrival === undefined || arrival.scene === 'flat') continue;
        const told = legsFor(from, to);
        expect(told[told.length - 1]?.id).toBe(arrival.id);
      }
    }
  });

  it('never tells a journey in no beats at all', () => {
    for (const from of [HOME, ROW, SQUARE_PLACE]) {
      for (const to of [HOME, ROW, SQUARE_PLACE]) {
        expect(legsFor(from, to).length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the legs in the order content wrote them', () => {
    const written = JOURNEY_ROUTES['home-to-market'] ?? [];
    const legs = legsFor(HOME, ROW);
    const order = written.map((leg) => leg.id).filter((id) => legs.some((leg) => leg.id === id));
    expect(legs.map((leg) => leg.id)).toEqual(order);
  });

  it('carries each leg share and scene through untouched', () => {
    const written = JOURNEY_ROUTES['market-to-home'] ?? [];
    for (const leg of legsFor(ROW, HOME)) {
      const source = written.find((candidate) => candidate.id === leg.id);
      expect(source).toBeDefined();
      expect(leg.share).toBe(source?.share);
      expect(leg.scene).toBe(source?.scene);
    }
  });

  it('agrees with the audio layer about which end is indoors', () => {
    /* If `sceneOf` ever stopped calling the player's own address `flat`, the
     * trimming would silently take the stairs off every journey. */
    expect(sceneOf(HOME)).toBe('flat');
    expect(sceneOf(ROW)).not.toBe('flat');
  });
});

describe('trimToEnds', () => {
  /* A made-up route with indoor stretches at both ends, which none of the
   * four written routes has — see the note on the function. */
  const BOTH = [
    { id: 'a', share: 1, scene: 'flat' },
    { id: 'b', share: 1, scene: 'street' },
    { id: 'c', share: 1, scene: 'flat' },
  ] as const;

  it('keeps both ends when the journey is door to door', () => {
    expect(trimToEnds(BOTH, true, true).map((leg) => leg.id)).toEqual(['a', 'b', 'c']);
  });

  it('drops the indoor opening when the journey starts outside', () => {
    expect(trimToEnds(BOTH, false, true).map((leg) => leg.id)).toEqual(['b', 'c']);
  });

  it('drops the indoor ending when the journey does not end indoors', () => {
    expect(trimToEnds(BOTH, true, false).map((leg) => leg.id)).toEqual(['a', 'b']);
  });

  it('drops both when neither end is indoors', () => {
    expect(trimToEnds(BOTH, false, false).map((leg) => leg.id)).toEqual(['b']);
  });

  it('leaves a run of indoor legs alone in the middle of a route', () => {
    const through = [
      { id: 'a', share: 1, scene: 'street' },
      { id: 'b', share: 1, scene: 'flat' },
      { id: 'c', share: 1, scene: 'street' },
    ] as const;
    expect(trimToEnds(through, false, false).map((leg) => leg.id)).toEqual(['a', 'b', 'c']);
  });

  it('would rather tell the whole route than tell no story', () => {
    const indoors = [{ id: 'a', share: 1, scene: 'flat' }] as const;
    expect(trimToEnds(indoors, false, false).map((leg) => leg.id)).toEqual(['a']);
  });
});

describe('the one line of a short journey', () => {
  it('says how he goes when that is the story, and otherwise where to', () => {
    expect(shortLine('taxi', SQUARE_PLACE)).toBe(JOURNEY_SHORT_LINES.taxi);
    expect(shortLine('longwalk', SEED_DISTRICT)).toBe(JOURNEY_SHORT_LINES.longwalk);
    expect(shortLine('walk', SEED_DISTRICT)).toBe(JOURNEY_SHORT_LINES.street);
    expect(shortLine('walk', HOME_UNIT)).toBe(JOURNEY_SHORT_LINES.home);
    expect(shortLine('walk', SQUARE_PLACE)).toBe(JOURNEY_SHORT_LINES.square);
  });
});
