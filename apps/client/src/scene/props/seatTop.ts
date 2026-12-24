/** The top of a built seat, over the piece's own floor. */

import type { InteriorObjectDef } from '@roomate/content';

/**
 * Where the content seats him on this piece, or `drawn` where it leaves that
 * to the drawing. Read here so the seat and the sitter cannot drift apart.
 */
export function seatTop(
  { restAt, elevation = 0 }: Pick<InteriorObjectDef, 'restAt' | 'elevation'>,
  drawn: number,
): number {
  const at = restAt?.find(({ pose }) => pose === 'sit')?.surfaceY;
  return at === undefined ? drawn : at - elevation;
}
