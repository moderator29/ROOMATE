/**
 * The harness's named framings: where the camera stands and what it looks
 * at, in mall coordinates. Eye height is a little above a standing adult's,
 * the way a third-person camera sits behind and above the player.
 */

export type MallView =
  'entrance' | 'atrium' | 'balcony' | 'foodcourt' | 'cinema' | 'lift' | 'escalator' | 'parking';

export interface MallFraming {
  readonly position: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly fov: number;
}

export const MALL_VIEWS: Readonly<Record<MallView, MallFraming>> = {
  entrance: { position: [-12, 2.4, 6.5], target: [-40, 3.2, -1], fov: 55 },
  atrium: { position: [21, 2.1, -5.5], target: [-14, 6.5, 1.5], fov: 58 },
  balcony: { position: [16, 10.9, -10.2], target: [-12, 6.2, 3], fov: 58 },
  foodcourt: { position: [12, 11, -10], target: [34, 9.4, 4], fov: 58 },
  cinema: { position: [-14, 11, 4], target: [-38, 10, -6], fov: 58 },
  lift: { position: [16.5, 1.9, 7.5], target: [25, 5.5, 0], fov: 58 },
  escalator: { position: [-26, 2.2, -5.2], target: [-8, 4.2, 0.5], fov: 55 },
  parking: { position: [32.5, -2.6, -6.6], target: [24, -3.2, 1], fov: 60 },
};

export function isMallView(value: string | null): value is MallView {
  return value !== null && value in MALL_VIEWS;
}
