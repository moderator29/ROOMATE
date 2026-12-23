/**
 * Who is there when the door of a place opens, and in what order the others
 * come in after it: a turn for each, the nearest first, and no turn at all
 * for the few beside him.
 */

import { AFTER_DOOR } from '@roomate/content';

interface At {
  readonly x: number;
  readonly z: number;
}

export function arrivalOrder(
  people: readonly (At & { readonly id: string })[],
  landing: At,
): ReadonlyMap<string, number> {
  const turns = new Map<string, number>();
  const byDistance = people
    .map(({ id, x, z }) => ({ id, away: Math.hypot(x - landing.x, z - landing.z) }))
    .sort((a, b) => a.away - b.away);
  byDistance.forEach(({ id, away }, i) => {
    if (i < AFTER_DOOR.peopleBeside && away < AFTER_DOOR.besideMetres) return;
    turns.set(id, turns.size);
  });
  return turns;
}
