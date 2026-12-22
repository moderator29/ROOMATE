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
  /** How far the bake spreads its tones from their middle: a pale gravel needs its gaps to read at eye height. */
  readonly contrast: number;
}

export const GREEN_SURFACES = {
  gravel: { source: 'Gravel023', pixels: 1024, metresPerTile: 2.5, contrast: 1.7 },
  boards: { source: 'WoodSiding009', pixels: 512, metresPerTile: 1.5, contrast: 1.2 },
  tiles: { source: 'RoofingTiles012A', pixels: 512, metresPerTile: 2.4, contrast: 1.6 },
  stone: { source: 'Bricks076B', pixels: 512, metresPerTile: 1.6, contrast: 1.1 },
  planks: { source: 'Planks012', pixels: 512, metresPerTile: 1.6, contrast: 1.2 },
} as const satisfies Readonly<Record<string, GreenSurface>>;

export type GreenSurfaceId = keyof typeof GREEN_SURFACES;
