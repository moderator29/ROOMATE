/**
 * An object from an interior's data, as the furniture fade sees it
 * (`foregroundFade.ts`), and which object stands on which.
 */

import type { InteriorObjectDef } from '@roomate/content';
import { fixedAtWall, hangsOnWall, standingOn } from '../props/wallMounts.ts';
import type { Standing } from './foregroundFade.ts';

/** What people sit round, what they draw up to it, and what they sit or lie on by itself. */
const COMPANY: Partial<Record<InteriorObjectDef['kind'], Standing['company']>> = {
  table: 'table',
  desk: 'table',
  'coffee-table': 'table',
  chair: 'chair',
  stool: 'chair',
  'bar-stool': 'chair',
  sofa: 'seat',
  armchair: 'seat',
  bed: 'seat',
  pouf: 'seat',
};

const DEG = Math.PI / 180;
type Placed = Pick<
  InteriorObjectDef,
  'id' | 'kind' | 'x' | 'z' | 'width' | 'depth' | 'height' | 'rotation' | 'elevation'
>;

export function standingOf(object: Placed, on?: string): Standing {
  const base = object.elevation ?? 0;
  return {
    id: object.id,
    x: object.x,
    z: object.z,
    halfWidth: object.width / 2,
    halfDepth: object.depth / 2,
    turn: object.rotation * DEG,
    base,
    top: base + object.height,
    hung: hangsOnWall(object),
    fixed: fixedAtWall(object),
    company: COMPANY[object.kind],
    on,
  };
}

/**
 * What each raised thing in the home comes to rest on, by id, down to the
 * piece at the bottom: a book on a tray on a table is on the table. A thing
 * with nothing under it is not in the list.
 */
export function carriedBy(objects: readonly Placed[]): ReadonlyMap<string, string> {
  const under = new Map<string, string>();
  for (const thing of objects) {
    const surface = standingOn(thing, objects);
    if (surface !== undefined) under.set(thing.id, surface.id);
  }
  const bottom = new Map<string, string>();
  for (const id of under.keys()) {
    let at = under.get(id) ?? id;
    /* Data cannot stack a thing on itself; the count only keeps a mistake from hanging the page. */
    for (let steps = 0; steps < 8; steps += 1) {
      const next = under.get(at);
      if (next === undefined || next === id) break;
      at = next;
    }
    bottom.set(id, at);
  }
  return bottom;
}
