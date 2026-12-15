/**
 * The districts' real surfaces (DISTRICTS, `docs/design/DISTRICTS-LEVEL.md`).
 *
 * Each is a CC0 Poly Haven set the main coordinator approved in the Asset
 * Gallery, baked by `tools/textures/bake-districts.ts` into
 * `/assets/districts/textures/<id>/` and loaded only when a district is
 * visited. `metresPerTile` is the real size of one tile of the set, so a
 * kerb and a road read at the same scale; `tint` multiplies the albedo to
 * turn one set into the right colour for its place (a cream fence rail, a
 * warm render) without a second download.
 */

export interface DistrictSurface {
  /** Poly Haven's slug, as in the page's URL. */
  readonly slug: string;
  /** The approved Asset Gallery record it comes from. */
  readonly galleryId: string;
  readonly metresPerTile: number;
}

export const DISTRICT_SURFACES = {
  asphalt: { slug: 'asphalt_02', galleryId: 'ph-mat-asphalt-02', metresPerTile: 3 },
  pavement: {
    slug: 'concrete_pavement',
    galleryId: 'ph-mat-concrete-pavement',
    metresPerTile: 1.8,
  },
  concrete: {
    slug: 'concrete_floor_worn_001',
    galleryId: 'ph-mat-concrete-floor-worn-001',
    metresPerTile: 3,
  },
  tiles: { slug: 'concrete_tiles_02', galleryId: 'ph-mat-concrete-tiles-02', metresPerTile: 1.8 },
  plaster: {
    slug: 'painted_plaster_wall',
    galleryId: 'ph-mat-painted-plaster-wall',
    metresPerTile: 2,
  },
  render: {
    slug: 'white_rough_plaster',
    galleryId: 'ph-mat-white-rough-plaster',
    metresPerTile: 1,
  },
  deck: { slug: 'wood_floor_deck', galleryId: 'ph-mat-wood-floor-deck', metresPerTile: 1.8 },
  grass: { slug: 'leafy_grass', galleryId: 'ph-mat-leafy-grass', metresPerTile: 2 },
  granite: { slug: 'granite_tile', galleryId: 'ph-mat-granite-tile', metresPerTile: 2.3 },
} as const satisfies Readonly<Record<string, DistrictSurface>>;

export type DistrictSurfaceId = keyof typeof DISTRICT_SURFACES;
