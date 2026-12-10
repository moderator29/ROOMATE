/**
 * How many raccoons are in a place, counted from what the game actually
 * knows.
 *
 * A head-count on a map is the strongest thing an interface can say about a
 * world: it tells you the place is inhabited, and it costs one number. The
 * rule it has to keep is `docs/FEEL.md` section 10 — the number is real or
 * it is not drawn. So this counts raccoons the game can see: the player, and
 * the flatmates the simulation is moving around rooms. Nothing is invented
 * and nothing is rounded up.
 *
 * A place contains everything inside it, so somebody standing in the kitchen
 * is also in the flat, in the building and in the district. Each raccoon is
 * therefore credited to every step of its own address, which is what makes
 * the count mean the same thing on a floor plan and on a city plan.
 */

import { ancestryOf } from '@roomate/world';
import { asPlaceId } from './mapSource.ts';

/**
 * Head-counts by place id, from where each raccoon is standing.
 *
 * An address the world does not recognise is dropped rather than counted
 * under a made-up id: a number nobody can walk to is the thing section 10
 * forbids.
 */
export function countsByPlace(whereabouts: readonly string[]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const where of whereabouts) {
    const id = asPlaceId(where);
    if (id === null) continue;
    for (const step of ancestryOf(id)) {
      counts.set(step, (counts.get(step) ?? 0) + 1);
    }
  }
  return counts;
}
