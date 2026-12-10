import { describe, expect, it } from 'vitest';
import { HOME_UNIT, SOCIAL_VENUE } from '../city/places.js';
import { beatLine, GENERIC_LEGS, legsFor, ROUTE_LEGS, SHORTEST_STORY_LEGS } from './beats.js';

const EMOJI = /\p{Extended_Pictographic}/u;

const ALL = [...Object.values(ROUTE_LEGS), GENERIC_LEGS];

describe('the words on the chip', () => {
  it('fit the one line the chip gets', () => {
    for (const legs of ALL) {
      for (const leg of legs) {
        expect(leg.line.split(/\s+/).length, `"${leg.line}"`).toBeLessThanOrEqual(12);
      }
    }
  });

  it('are never empty', () => {
    for (const legs of ALL) {
      for (const leg of legs) expect(leg.line.trim().length, leg.id).toBeGreaterThan(0);
    }
  });

  it('give every leg a share the sim will accept', () => {
    for (const legs of ALL) {
      for (const leg of legs) {
        expect(Number.isFinite(leg.share) && leg.share > 0, leg.id).toBe(true);
      }
    }
  });

  it('give every route enough legs to be worth telling', () => {
    for (const [route, legs] of Object.entries(ROUTE_LEGS)) {
      expect(legs.length, route).toBeGreaterThanOrEqual(SHORTEST_STORY_LEGS);
    }
    expect(GENERIC_LEGS.length).toBeGreaterThanOrEqual(SHORTEST_STORY_LEGS);
  });

  it('name every beat once across the whole game', () => {
    /* Ids are how the screen finds a line. Two beats sharing one would show
       the wrong half of the city. */
    const ids = ALL.flatMap((legs) => legs.map((leg) => leg.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('where each stretch happens', () => {
  const SCENES = new Set(['flat', 'street', 'market', 'venue']);

  it('names a scene the background actually has a bed for', () => {
    /* A scene with no bed would fall silent mid-journey, which reads as the
       sound breaking rather than as a quiet street. */
    for (const legs of ALL) {
      for (const leg of legs) {
        expect(SCENES.has(leg.scene), `"${leg.id}" is in "${leg.scene}"`).toBe(true);
      }
    }
  });

  it('starts every trip out of the flat in the flat', () => {
    for (const [route, legs] of Object.entries(ROUTE_LEGS)) {
      if (!route.startsWith(HOME_UNIT)) continue;
      expect(legs[0]?.scene, route).toBe('flat');
    }
  });

  it('ends the trip home in the flat, and the trip out somewhere else', () => {
    const home = legsFor(SOCIAL_VENUE, HOME_UNIT);
    expect(home[home.length - 1]?.scene).toBe('flat');

    const out = legsFor(HOME_UNIT, SOCIAL_VENUE);
    expect(out[out.length - 1]?.scene).not.toBe('flat');
  });

  it('changes scene at least once on any journey worth telling', () => {
    /* The point of tagging a beat is that the background follows the
       raccoon. A journey that never leaves one scene has nothing to
       crossfade and may as well have kept the bar. */
    for (const [route, legs] of Object.entries(ROUTE_LEGS)) {
      expect(new Set(legs.map((leg) => leg.scene)).size, route).toBeGreaterThan(1);
    }
  });
});

describe('finding a route', () => {
  it('gives a written route its own beats', () => {
    const legs = legsFor(HOME_UNIT, SOCIAL_VENUE);
    expect(legs).not.toBe(GENERIC_LEGS);
    expect(legs[legs.length - 1]?.line).toContain('Fairlight Square');
  });

  it('never leaves a journey without a story', () => {
    /* A missing route must not put the progress bar back, which is the whole
       thing this replaces. */
    expect(legsFor('nowhere', 'nowhere-else')).toBe(GENERIC_LEGS);
    expect(legsFor('', '')).toBe(GENERIC_LEGS);
  });

  it('does not quietly reverse a route', () => {
    /* Coming home is a different walk. A reversed list would arrive at the
       place the raccoon just left. */
    const out = legsFor(HOME_UNIT, SOCIAL_VENUE);
    const back = legsFor(SOCIAL_VENUE, HOME_UNIT);
    expect(back).not.toBe(out);
    expect(back[back.length - 1]?.id).not.toBe(out[out.length - 1]?.id);
  });

  it('looks a line up by id, and admits when it cannot', () => {
    expect(beatLine('square/tram')).toBe('Over the tram line.');
    expect(beatLine('not/a/beat')).toBeNull();
  });
});

describe('the house rules still hold', () => {
  /* Banned words and lifted labels are checked repo-wide by
     `tools/guards/naming.test.ts`, which reads every file including this
     one. Duplicating that list here would leave us two copies to keep in
     step. What is left is the rule that guard does not cover. */

  it('carries no emoji into the interface', () => {
    for (const legs of ALL) {
      for (const leg of legs) {
        expect(EMOJI.test(leg.line), leg.line).toBe(false);
      }
    }
  });
});
