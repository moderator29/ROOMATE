/**
 * The shape of the land round a district: headlands, islands, hills and
 * forest ridges, drawn by `apps/client/src/world/districts/Landforms.tsx`.
 * Metres, in the district's own frame. Every one is an invented shape: no
 * real coastline, island or mountain is modelled.
 */

export interface LandformSpec {
  readonly id: string;
  /** Centre, metres. */
  readonly x: number;
  readonly z: number;
  /** Half-extents along its own axes before `turn`, metres. */
  readonly rx: number;
  readonly rz: number;
  /** Radians about y. */
  readonly turn: number;
  /** Highest point above `level`, metres. */
  readonly height: number;
  /** The water (or ground) it rises from. */
  readonly level: number;
  /** 0 a gentle rise, 1 a sheer cliff at the shore. */
  readonly cliff: number;
  /** 0 bare, 1 thickly wooded. */
  readonly forest: number;
  /** Metres across one tree crown. */
  readonly crown: number;
  /** Pines instead of broadleaf crowns. */
  readonly conifer: boolean;
  /** A sand rim where it meets the water; off for hills that rise from land. */
  readonly beach: boolean;
  /** A table-topped island rather than a dome. */
  readonly flatTop: boolean;
  /**
   * Metres of bare granite above the water: a weathered rock shore, dark and
   * wet at the waterline, with boulders along the rim (founder, 16 December:
   * "sea deep view and rock also, most I'm seeing is grass"). Omit for none.
   */
  readonly granite?: number;
  /** Varies the noise, so two specs of one size differ. */
  readonly seed: number;
}
