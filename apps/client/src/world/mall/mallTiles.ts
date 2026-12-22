/**
 * How the mall's fittings are cut for the camera: tiles a shop front wide,
 * and nothing under `wholeUnder` triangles cut at all, because a small mesh
 * costs less drawn whole than sorted.
 *
 * A shop is shown in full to a player nearer than `shopFullM`, and plainly
 * again once he is `shopPlainM` off.
 */
export const MALL_TILES = {
  tileM: 10,
  wholeUnder: 600,
  shopFullM: 7,
  shopPlainM: 9,
  /** Furniture models: the half one up to here, the far one up to `goneM`, then none. */
  nearM: 7,
  goneM: 24,
  bandSlackM: 1,
} as const;
