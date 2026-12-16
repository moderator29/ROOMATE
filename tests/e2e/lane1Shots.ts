/**
 * The frames Lane 1 photographs (`lane1-city-shots.spec.ts`). The Row is
 * `street-e2` (z = 26, kerbs at z = 17 and 35); the middle avenue is
 * `street-n2` (x = 0). Eye and look are district metres, `x,y,z`.
 */

export interface Lane1Shot {
  readonly name: string;
  /** A stand `standingAt` knows. */
  readonly at: string;
  readonly hour: number;
  readonly face?: number;
  readonly eye?: string;
  readonly look?: string;
  readonly season?: 'winter' | 'summer';
  /** Milliseconds to let the frame settle. */
  readonly settle?: number;
}

const ROW = 'street:street-e2:0.62:270';
const AVENUE = 'street:street-n2:0.62:0';

export const LANE1_SHOTS: readonly Lane1Shot[] = [
  /* Snow on the kerb and the tops, along the Row's north pavement. */
  { name: 'snow-kerb-day', at: ROW, hour: 11, eye: '22,1.5,30.5', look: '-8,0.4,34' },
  { name: 'snow-kerb-high', at: ROW, hour: 11, eye: '14,4.5,28', look: '2,0,34' },
  { name: 'snow-close', at: ROW, hour: 11, eye: '32,1.1,30.4', look: '25,0.1,33.2' },
  { name: 'snow-kerb-dusk', at: ROW, hour: 15.6, eye: '22,1.5,30.5', look: '-8,0.4,34' },
  /* The Row west from the middle of the carriageway, by day, at dusk and at night. */
  { name: 'row-day', at: ROW, hour: 11, eye: '58,2.2,26', look: '-10,5,26' },
  { name: 'row-dusk', at: ROW, hour: 15.9, eye: '58,2.2,26', look: '-10,5,26' },
  { name: 'row-night', at: ROW, hour: 21.5, eye: '58,2.2,26', look: '-10,5,26' },
  /* The founder's circled view: down the Row to the towers that close it. */
  { name: 'row-end-day', at: ROW, hour: 11, eye: '0,2.2,26', look: '-200,30,26' },
  { name: 'row-end-night', at: ROW, hour: 21.5, eye: '0,2.2,26', look: '-200,30,26' },
  /* Up at the Row's north fronts: the tall banners and the roof signs. */
  { name: 'fronts-day', at: ROW, hour: 11, eye: '34,1.7,19.5', look: '8,13,40' },
  { name: 'fronts-night', at: ROW, hour: 21.5, eye: '34,1.7,19.5', look: '8,13,40' },
  /* Up the avenue at the towers. */
  { name: 'avenue-night', at: AVENUE, hour: 21.5, eye: '0,2.2,70', look: '0,30,-60' },
  { name: 'avenue-day', at: AVENUE, hour: 11, eye: '0,2.2,70', look: '0,30,-60' },
  /* A tower crown and its sign from the street. */
  { name: 'towers-night', at: AVENUE, hour: 21.5, eye: '-10,3,40', look: '30,70,-40' },
  /* The square, its trees and its fountain. */
  { name: 'square-day', at: ROW, hour: 11, eye: '-88,4,10', look: '-118,1,-20' },
  { name: 'square-night', at: ROW, hour: 21.5, eye: '-88,4,10', look: '-118,1,-20' },
];
