/**
 * The harness's named framings: where the camera stands and what it looks
 * at, in mall coordinates. Eye height is a little above a standing adult's,
 * the way a third-person camera sits behind and above the player.
 */

export type MallView =
  | 'entrance'
  | 'atrium'
  | 'balcony'
  | 'foodcourt'
  | 'cinema'
  | 'lift'
  | 'escalator'
  | 'parking'
  | 'gallery'
  | 'shopfront';

export interface MallFraming {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
}

export const MALL_VIEWS: Readonly<Record<MallView, MallFraming>> = {
  entrance: { position: [-12, 2.4, 6.5], target: [-40, 3.2, -1], fov: 50 },
  atrium: { position: [22, 2.3, -6], target: [-14, 7.5, 1.5], fov: 50 },
  balcony: { position: [16, 12.8, -10.2], target: [-12, 7.6, 3], fov: 50 },
  foodcourt: { position: [12, 12.8, -10], target: [34, 11.4, 4], fov: 50 },
  cinema: { position: [-14, 12.8, 4], target: [-38, 12, -6], fov: 50 },
  lift: { position: [15.5, 2, 8], target: [25, 6.5, 0], fov: 50 },
  escalator: { position: [-28, 2.3, -5.4], target: [-8, 5, 0.5], fov: 50 },
  gallery: { position: [4.2, 7.3, -9.7], target: [-26, 7.4, -11.4], fov: 50 },
  shopfront: { position: [-11.2, 1.9, 4.2], target: [-15.5, 2.5, 12], fov: 50 },
  parking: { position: [4, -3.9, -15.2], target: [30, -4.6, -10], fov: 55 },
};

export function isMallView(value: string | null): value is MallView {
  return value !== null && value in MALL_VIEWS;
}
