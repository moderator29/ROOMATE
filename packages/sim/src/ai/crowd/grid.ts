/**
 * A uniform grid over the pavement, so "who is near me" is a look in nine
 * cells rather than a walk past everybody in the district.
 *
 * The spacing passes asked that question of every pair, twelve times a
 * tick, and at the evening peak on Market Row that was about half a
 * million distance checks: the step cost 15 to 25 times what
 * `CROWD.population` documents. A grid whose cell is as wide as the
 * largest distance anybody asks about answers it from the 3 by 3 cells
 * round a point, whatever the population.
 *
 * Deterministic: cells are filled in list order, and read in a fixed cell
 * order, so a replay visits the same pairs in the same order.
 */

/** Integer cell coordinates folded into one number. Districts are far smaller than 2^15 cells. */
function cellKey(cx: number, cz: number): number {
  return (cx + 32768) * 65536 + (cz + 32768);
}

export interface PointGrid {
  readonly cell: number;
  readonly cells: ReadonlyMap<number, readonly number[]>;
}

/** Buckets each point's index by the cell it stands in. A point at NaN is nowhere, and left out. */
export function buildGrid(
  points: readonly { readonly x: number; readonly z: number }[],
  cell: number,
): PointGrid {
  const cells = new Map<number, number[]>();
  points.forEach((point, index) => {
    if (Number.isNaN(point.x) || Number.isNaN(point.z)) return;
    const key = cellKey(Math.floor(point.x / cell), Math.floor(point.z / cell));
    const bucket = cells.get(key);
    if (bucket === undefined) cells.set(key, [index]);
    else bucket.push(index);
  });
  return { cell, cells };
}

/**
 * Calls `visit` with the index of everybody in the 3 by 3 cells round a
 * point: everyone within `grid.cell` of it, and a few a little further.
 */
export function forEachNear(
  grid: PointGrid,
  x: number,
  z: number,
  visit: (index: number) => void,
): void {
  const cx = Math.floor(x / grid.cell);
  const cz = Math.floor(z / grid.cell);
  for (let ox = -1; ox <= 1; ox += 1) {
    for (let oz = -1; oz <= 1; oz += 1) {
      const bucket = grid.cells.get(cellKey(cx + ox, cz + oz));
      if (bucket === undefined) continue;
      for (const index of bucket) visit(index);
    }
  }
}
