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
  | 'shopfront'
  | 'supermarket'
  | 'foodcounters'
  | 'toys'
  | 'books'
  | 'jewellery'
  | 'phones'
  | 'pharmacy'
  | 'fashion'
  | 'sports'
  | 'dining'
  | 'kiosk'
  | 'cafe'
  | 'showroom'
  | 'r-slow-pour'
  | 'r-proof-hour'
  | 'r-grindshift'
  | 'r-hotplate'
  | 'r-ninth-course'
  | 'r-crumbcoat'
  | 'r-bunline'
  | 'r-doughwheel'
  | 'r-long-pull'
  | 'r-pearlwell'
  | 'r-pulp-mill'
  | 'r-drip-theory';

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
  /* One framing per fitted shop, standing on the gallery outside its glass. */
  supermarket: { position: [27.4, 2.1, -9.6], target: [36, 1.0, 1.5], fov: 55 },
  foodcounters: { position: [14, 13.6, -2.5], target: [14, 12.2, -16], fov: 55 },
  toys: { position: [18.75, 1.9, 7.0], target: [18.75, 1.1, 18], fov: 55 },
  books: { position: [-11.25, 1.9, -7.0], target: [-11.25, 1.1, -18], fov: 55 },
  jewellery: { position: [11.25, 7.3, -7.4], target: [11.25, 7.3, -18], fov: 55 },
  phones: { position: [-11.25, 7.3, 7.4], target: [-11.25, 7.3, 18], fov: 55 },
  pharmacy: { position: [-3.75, 7.3, -7.4], target: [-3.75, 7.3, -18], fov: 55 },
  fashion: { position: [-21, 7.3, -7.4], target: [-22.5, 7.1, -18], fov: 55 },
  sports: { position: [19.4, 12.9, 7.4], target: [21.6, 12.6, 18], fov: 55 },
  dining: { position: [29.4, 12.9, -9.6], target: [36.5, 11, 3], fov: 55 },
  kiosk: { position: [-2, 1.9, -5.2], target: [6.5, 1.2, 0], fov: 55 },
  cafe: { position: [-18.75, 1.8, -8.2], target: [-18.75, 0.9, -17], fov: 55 },
  showroom: { position: [26.5, 7.2, -3], target: [36, 5.8, 3], fov: 55 },
  /* Inside each restaurant, from just in the doors, looking to its counter. */
  'r-slow-pour': { position: [-16.35, 1.8, -12.4], target: [-19.35, 1.25, -20.5], fov: 66 },
  'r-proof-hour': { position: [13.65, 1.8, 12.4], target: [10.65, 1.25, 20.5], fov: 66 },
  'r-grindshift': { position: [-16.35, 7.3, 12.4], target: [-19.35, 6.75, 20.5], fov: 66 },
  'r-hotplate': { position: [21.15, 7.3, 12.4], target: [18.15, 6.75, 20.5], fov: 66 },
  'r-ninth-course': { position: [-8.85, 12.8, -12.4], target: [-11.85, 12.25, -20.5], fov: 66 },
  'r-crumbcoat': { position: [-1.35, 12.8, -12.4], target: [-4.35, 12.25, -20.5], fov: 66 },
  'r-bunline': { position: [6.15, 12.8, -12.4], target: [3.15, 12.25, -20.5], fov: 66 },
  'r-doughwheel': { position: [13.65, 12.8, -12.4], target: [10.65, 12.25, -20.5], fov: 66 },
  'r-long-pull': { position: [21.15, 12.8, -12.4], target: [18.15, 12.25, -20.5], fov: 66 },
  'r-pearlwell': { position: [28.65, 12.8, -12.4], target: [25.65, 12.25, -20.5], fov: 66 },
  'r-pulp-mill': { position: [-1.35, 12.8, 12.4], target: [-4.35, 12.25, 20.5], fov: 66 },
  'r-drip-theory': { position: [6.15, 12.8, 12.4], target: [3.15, 12.25, 20.5], fov: 66 },
};

export function isMallView(value: string | null): value is MallView {
  return value !== null && value in MALL_VIEWS;
}
