/**
 * Spatial tiles for instanced batches, so the camera can leave most of a
 * district undrawn.
 *
 * Three culls an `InstancedMesh` as one object, by one bounding sphere
 * round every copy in it. A district drawn as one mesh per batch is
 * therefore always drawn whole: every kerb, bench and facade band behind
 * the camera costs its triangles every frame (the budget harness measured
 * about 450,000 on Market Row, `docs/perf/BUDGETS.md`). Splitting each batch
 * by tile gives every tile its own sphere, and the tiles out of view are
 * skipped. The price is a draw call per tile in view per batch, which is
 * why the tiles are large.
 *
 * Culling cannot pop: what it removes is outside the frame.
 */

/** The batch and the tile it falls in, as one key: `chunk@2,-1`. */
export function tileKey(batch: string, x: number, z: number, size: number): string {
  return `${batch}@${Math.floor(x / size)},${Math.floor(z / size)}`;
}

/** The batch half of a tile key. */
export function batchOfTileKey(key: string): string {
  const at = key.indexOf('@');
  return at === -1 ? key : key.slice(0, at);
}

/**
 * Every batch split by tile, but for the light ones: a batch of fewer than
 * `wholeUnder` triangles stays one mesh. Market Row's paving is 144 triangles
 * and its roofs 848, and cut in eight each was a call for every tile in view
 * to save the card next to nothing.
 */
export function tiledGroups<T extends { readonly x: number; readonly z: number }>(
  batches: ReadonlyMap<string, readonly T[]>,
  size: number,
  trianglesOf: (batch: string) => number,
  wholeUnder: number,
): ReadonlyMap<string, readonly T[]> {
  const out = new Map<string, T[]>();
  for (const [batch, list] of batches) {
    const whole = list.length * trianglesOf(batch) < wholeUnder;
    for (const one of list) {
      const key = whole ? batch : tileKey(batch, one.x, one.z, size);
      const held = out.get(key);
      if (held === undefined) out.set(key, [one]);
      else held.push(one);
    }
  }
  return out;
}
