/**
 * Which story a journey is told as, and which of its beats belong.
 *
 * `packages/content` writes four routes: out to the market hall, home again,
 * out to the square, out to the venue. This is the client's one job on top of
 * them — look at where the raccoon is and where it is going, and pick.
 *
 * The second half matters more than the first. A route is written as the
 * whole walk, door to door, so it opens in the stairwell and closes on a
 * landing. But most journeys are not door to door: a trip from the Row to
 * the square never goes near the stairs, and showing a stairwell beat on it
 * would be the screen lying about where the raccoon has been. So the indoor
 * beats are **trimmed off the end that is not indoors** — the front when the
 * journey does not start at home, the back when it does not end there.
 *
 * Pure, and it reads no store: a place in, a place out, legs back. The
 * trimming is where this could go quietly wrong, so it is tested directly
 * rather than only through the chip.
 */

import {
  JOURNEY_ROUTES,
  JOURNEY_SHORT_LINES,
  SEED_DISTRICT,
  SQUARE_PLACE,
  type JourneyLegDef,
} from '@roomate/content';
import type { StoryLeg } from '@roomate/sim';
import { sceneOf } from '../audio/ambientLife.ts';

/** The four routes content writes, by the journey each one tells. */
export type RouteId = 'home-to-market' | 'market-to-home' | 'home-to-square' | 'home-to-venue';

/**
 * The route whose shape fits this journey.
 *
 * The destination alone decides, and that is not a shortcut. Coming home is
 * its own route whatever it is coming from — a trip from the venue back to
 * the flat is the way home, not the way to a venue played backwards — and
 * for every other destination the stretches that depend on where you set
 * out are the indoor ones, which `legsFor` trims. So the origin changes how
 * much of a route is told, never which route it is.
 */
export function routeFor(to: string): RouteId {
  if (sceneOf(to) === 'flat') return 'market-to-home';
  if (to === SQUARE_PLACE) return 'home-to-square';
  if (sceneOf(to) === 'venue') return 'home-to-venue';
  return 'home-to-market';
}

/**
 * Trim a route's indoor beats down to the ends that really are indoors.
 *
 * Only the run of `flat` legs at each end is considered. A `flat` leg in the
 * middle of a route would be a stretch of the walk that goes through a
 * building, and that is the route's business, not ours.
 *
 * Exported for its own test, and not only out of habit: with the four routes
 * content writes today, the trailing half of this rule never fires — the one
 * route that ends indoors is the way home, which by definition ends at home.
 * Going through `legsFor` can therefore only ever prove half of it, and a
 * rule half proved is a rule that breaks the week somebody writes a fifth
 * route. So the rule is tested where the rule lives.
 */
export function trimToEnds(
  legs: readonly JourneyLegDef[],
  startsHome: boolean,
  endsHome: boolean,
): readonly JourneyLegDef[] {
  let first = 0;
  let last = legs.length - 1;
  if (!startsHome) while (first <= last && legs[first]?.scene === 'flat') first += 1;
  if (!endsHome) while (last >= first && legs[last]?.scene === 'flat') last -= 1;
  /* Everything trimmed means a journey wholly indoors that is not the flat's
   * own route: keep the route whole rather than tell no story at all. */
  if (first > last) return legs;
  return legs.slice(first, last + 1);
}

/** The beats to tell this journey in, in order. Never empty. */
export function legsFor(from: string, to: string): readonly StoryLeg[] {
  const route = JOURNEY_ROUTES[routeFor(to)] ?? [];
  const trimmed = trimToEnds(route, sceneOf(from) === 'flat', sceneOf(to) === 'flat');
  return trimmed.map((leg) => ({ id: leg.id, share: leg.share, scene: leg.scene }));
}

/** The line of a journey with room for one: true of the way he goes, or else of where he is going. */
export function shortLine(mode: string, to: string): string {
  if (mode === 'taxi') return JOURNEY_SHORT_LINES.taxi;
  if (mode === 'longwalk') return JOURNEY_SHORT_LINES.longwalk;
  if (sceneOf(to) === 'flat') return JOURNEY_SHORT_LINES.home;
  if (to === SEED_DISTRICT) return JOURNEY_SHORT_LINES.street;
  if (to === SQUARE_PLACE) return JOURNEY_SHORT_LINES.square;
  return sceneOf(to) === 'venue' ? JOURNEY_SHORT_LINES.venue : JOURNEY_SHORT_LINES.there;
}
