/**
 * The pieces of a room that do not fade for the lens: a brand's own fitting
 * (a shop front, a counter, a totem) is drawn by the place and not by the
 * kit, so nothing takes it away when it stands between the lens and him.
 */

import type { InteriorObjectDef } from '@roomate/content';
import type { Standing } from './foregroundFade.ts';
import { standingOf } from './standing.ts';

/** Its sides are glass (`world/commerce/CommercePlace.tsx`): he is seen through them. */
const SEEN_THROUGH: ReadonlySet<string> = new Set(['fy-escalator']);

export function unfading(objects: readonly InteriorObjectDef[]): readonly Standing[] {
  return objects
    .filter(({ id, kind }) => kind === 'brand-fitting' && !SEEN_THROUGH.has(id))
    .map((object) => standingOf(object));
}
