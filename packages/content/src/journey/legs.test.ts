import { describe, expect, it } from 'vitest';
import {
  JOURNEY_LEG_COPY,
  JOURNEY_ROUTES,
  JOURNEY_SHORT_LINES,
  type JourneyLegDef,
} from './legs.js';

const ROUTES = Object.entries(JOURNEY_ROUTES);
const ALL: readonly JourneyLegDef[] = ROUTES.flatMap(([, legs]) => legs);

describe('the stretches a journey is told in', () => {
  it('gives every leg a line, so no beat shows an empty chip', () => {
    for (const leg of ALL) {
      const line = (JOURNEY_LEG_COPY as Record<string, string | undefined>)[leg.id];
      expect(line, `no copy for ${leg.id}`).toBeDefined();
      expect((line ?? '').length, `empty copy for ${leg.id}`).toBeGreaterThan(0);
    }
  });

  it('writes no line nobody reads', () => {
    const used = new Set(ALL.map((leg) => leg.id));
    for (const id of Object.keys(JOURNEY_LEG_COPY)) {
      expect(used.has(id), `${id} has copy but no leg uses it`).toBe(true);
    }
  });

  it('keeps every line inside the twelve-word rule', () => {
    /* `CLAUDE.md` section 6: twelve words or fewer per line in game. */
    for (const [id, line] of Object.entries(JOURNEY_LEG_COPY)) {
      const words = line.trim().split(/\s+/).length;
      expect(words, `${id} runs to ${String(words)} words: "${line}"`).toBeLessThanOrEqual(12);
    }
  });

  it('says no line is coming soon, and uses no emoji', () => {
    for (const [id, line] of Object.entries(JOURNEY_LEG_COPY)) {
      expect(line.toLowerCase(), id).not.toContain('coming soon');
      expect(/\p{Extended_Pictographic}/u.test(line), `${id} has an emoji`).toBe(false);
    }
  });

  it('gives every leg a share above zero, which the sim refuses otherwise', () => {
    for (const leg of ALL) {
      expect(Number.isFinite(leg.share), leg.id).toBe(true);
      expect(leg.share, leg.id).toBeGreaterThan(0);
    }
  });

  it('changes scene at least once on every route', () => {
    /*
     * The founder's rule for story mode: it never mutes the city, it lays a
     * layer over the world's own bed, and the bed follows the walk beat by
     * beat (`docs/design/STORY-SOUND.md`, layer 1). A route whose legs all
     * named one scene would be a cutscene with a bed over it — the exact
     * thing he ruled out — and nothing else in the codebase would notice.
     * So it is asserted here, where a new route gets written.
     */
    for (const [id, legs] of ROUTES) {
      const scenes = new Set(legs.map((leg) => leg.scene));
      expect(scenes.size, `route ${id} never leaves ${[...scenes].join('')}`).toBeGreaterThan(1);
    }
  });

  it('starts or ends a round trip at home, so a journey has a door at one end', () => {
    for (const [id, legs] of ROUTES) {
      const first = legs[0];
      const last = legs[legs.length - 1];
      const touchesHome = first?.scene === 'flat' || last?.scene === 'flat';
      expect(touchesHome, `route ${id} neither leaves home nor arrives there`).toBe(true);
    }
  });

  it('gives each route at least three beats, or it is a bar with words on it', () => {
    for (const [id, legs] of ROUTES) {
      expect(legs.length, `route ${id}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('the one line of a short journey', () => {
  it('fits beside the way in on the narrowest phone, uncut', () => {
    for (const [id, line] of Object.entries(JOURNEY_SHORT_LINES))
      expect(line.length, id).toBeLessThanOrEqual(20);
  });
});
