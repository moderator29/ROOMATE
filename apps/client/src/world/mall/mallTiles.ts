/**
 * How the mall's fittings are cut for the camera: tiles a shop front wide,
 * and nothing under `wholeUnder` triangles cut at all, because a small mesh
 * costs less drawn whole than sorted.
 */
export const MALL_TILES = { tileM: 10, wholeUnder: 600 } as const;
