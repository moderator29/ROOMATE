/**
 * The Green's own surfaces: five CC0 ambientCG sets, baked by
 * `tools/textures/bake-green.ts` and fetched only when a player is there.
 * `metresPerTile` is the real size of one tile, so a roof tile and a board
 * read at the size they are in life.
 */

export interface GreenSurface {
  /** The set's id on ambientCG. */
  readonly source: string;
  readonly pixels: number;
  readonly metresPerTile: number;
}

export const GREEN_SURFACES = {
  gravel: { source: 'Gravel023', pixels: 1024, metresPerTile: 2.4 },
  boards: { source: 'WoodSiding009', pixels: 512, metresPerTile: 1.5 },
  tiles: { source: 'RoofingTiles012A', pixels: 512, metresPerTile: 2.4 },
  stone: { source: 'Bricks076B', pixels: 512, metresPerTile: 1.6 },
  planks: { source: 'Planks012', pixels: 512, metresPerTile: 1.6 },
} as const satisfies Readonly<Record<string, GreenSurface>>;

export type GreenSurfaceId = keyof typeof GREEN_SURFACES;
