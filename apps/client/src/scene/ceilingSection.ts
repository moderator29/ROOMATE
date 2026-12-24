import type { WallDef } from '@roomate/content';

/** Shorter than this a wall is a joint, and carries nothing to be seen. */
const SHORTEST_M = 0.05;

/**
 * The walls that wear the slab of the floor above, cut through, as a section
 * through a real building shows it. It is for a lens over the house, where
 * the ceilings are lifted away. A lens inside a room stands under a whole
 * ceiling, and this slab lies in the very plane of it: the two fought for
 * every pixel, a torn grey band along each wall with the slab's own dark edge
 * showing through (23 December).
 */
export function sectionedWalls(
  walls: readonly WallDef[],
  view: {
    readonly inside: boolean;
    readonly cut: ReadonlySet<string>;
    /** Whether the home stands in an interior style; an older one carries on its outside walls alone. */
    readonly styled: boolean;
  },
): readonly WallDef[] {
  if (view.inside) return [];
  return walls.filter(({ id, kind, from, to }) => {
    const carries = view.styled ? kind !== 'low' : kind === 'exterior';
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) >= SHORTEST_M;
    return carries && long && !view.cut.has(id);
  });
}
