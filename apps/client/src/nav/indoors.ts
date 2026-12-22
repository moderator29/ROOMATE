/**
 * The guide indoors: a room's own plan, and the way out of it.
 *
 * A room is walked over the same walls and furniture the raccoon bumps into.
 * Somewhere outside is reached by a door first, so indoors the way leads to
 * the door, the lift or the stairs that goes towards it, floor by floor.
 */

import { interiorAt, portalsAt } from '@roomate/content';
import { buildObstacles, type GuideArea, type GuidePoint } from '@roomate/sim';

export function roomArea(place: string): GuideArea | null {
  const interior = interiorAt(place);
  if (interior === null) return null;
  return {
    id: place,
    solid: buildObstacles(interior),
    noGo: [],
    roads: null,
    crossings: [],
    parked: [],
    landmarks: [],
    streetNames: new Map(),
  };
}

export interface WayOutOf {
  /** The words on that door's own button. */
  readonly label: string;
  readonly at: GuidePoint;
}

/** The door in this room that starts the shortest way to another place, by doors taken. */
export function doorTowards(place: string, to: string): WayOutOf | null {
  const seen = new Set([place]);
  let edge = portalsAt(place).map((portal) => ({ first: portal, at: portal.to }));
  while (edge.length > 0) {
    const found = edge.find((step) => step.at === to);
    if (found !== undefined) {
      const object = interiorAt(place)?.objects.find((item) => item.id === found.first.objectId);
      if (object === undefined) return null;
      return { label: found.first.label, at: object.interactAt ?? { x: object.x, z: object.z } };
    }
    const next: typeof edge = [];
    for (const { first, at } of edge) {
      if (at === null || seen.has(at)) continue;
      seen.add(at);
      for (const portal of portalsAt(at)) next.push({ first, at: portal.to });
    }
    edge = next;
  }
  return null;
}
