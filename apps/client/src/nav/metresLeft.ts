/** How far it is, in the one wording the map card and the pin share. */

import { GUIDE_COPY } from '@roomate/content';

/** To the metre near by, to five and then to ten further off; "Now" within three. */
export function metresLeft(metres: number): string {
  const near = Math.round(metres);
  if (near < 3) return GUIDE_COPY.now;
  const step = near < 20 ? 1 : near < 100 ? 5 : 10;
  return GUIDE_COPY.metres.replace('{metres}', String(Math.round(near / step) * step));
}
