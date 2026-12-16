/**
 * The road kit's data shapes (Lane 21, `docs/design/ROADS.md`).
 *
 * A road network is described, not modelled: nodes where roads meet, and
 * segments between them, each carrying a road class. The client's road kit
 * (`apps/client/src/world/road/`) turns this into carriageway, kerbs,
 * pavements and paint; Lane 12's traffic reads the same network for lanes
 * and signals; Lane 2's district layout writes it. Plain data only: no
 * three.js, no functions that touch the renderer.
 *
 * Every length is in metres, at true world scale (`docs/BUILD-FLOW.md`
 * ruling 2). +x east, +z south, y up, as the district already is.
 */

/** The kinds of road the city has. `docs/design/STREETS.md` §6. */
export type RoadClassId = 'main' | 'commercial' | 'market' | 'residential' | 'side' | 'gated';

/** One strip of a carriageway's cross-section, from the kerb inwards. */
export type LaneKind = 'running' | 'parking' | 'cycle' | 'bus';

/** A band across the road, from the left kerb to the right kerb. */
export interface CrossBand {
  readonly kind: LaneKind | 'median';
  readonly width: number;
  /** Which way traffic in this band runs against the segment: +1 along, -1 against, 0 none. */
  readonly flow: -1 | 0 | 1;
}

export interface RoadClass {
  readonly id: RoadClassId;
  /** Left kerb to right kerb, in order. Their widths sum to the carriageway. */
  readonly bands: readonly CrossBand[];
  /** Pavement width each side, from the back of the kerb stone. */
  readonly pavement: number;
  /** A grass verge between kerb and pavement, 0 for none. */
  readonly verge: number;
  /** Kerb radius at a junction corner, measured at the kerb face. */
  readonly cornerRadius: number;
  /** Centre line: none, dashed, or solid. */
  readonly centreLine: 'none' | 'dashed' | 'solid' | 'double';
  /** How the asphalt is kept: 0 fresh and dark, 1 tired and patched. */
  readonly wear: number;
  /** Speed limit in km/h, shown on a sign as a numeral. */
  readonly speedKmh: number;
  /**
   * Parking is marked in bays, with double yellow lines where parking would
   * block a junction or a crossing. Off on quiet streets, as in the references.
   */
  readonly markedBays: boolean;
}

/** Where roads meet, or where one ends. */
export interface RoadNode {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** How the junction is controlled. A dead end is `end`. */
  readonly control: 'signals' | 'give-way' | 'roundabout' | 'end';
  /** A dead end's turning head (a cul-de-sac): its kerb radius in metres. */
  readonly head?: number;
  /** Yellow box hatching across the junction, where queues must not block it. */
  readonly box?: boolean;
}

/** A driveway crossing the footway to a lot: the kerb drops for it. */
export interface DrivewayDef {
  /** Metres from the segment's start to the driveway's middle. */
  readonly along: number;
  readonly side: 'left' | 'right';
  readonly width: number;
}

/** A stretch of kerb kept for one use, painted so. */
export interface KerbZoneDef {
  readonly from: number;
  readonly to: number;
  readonly side: 'left' | 'right';
  /** `loading` is a yellow box; `no-waiting` double yellow lines; `bays` marked parking. */
  readonly kind: 'loading' | 'no-waiting' | 'bays';
}

/** A gated entry: a barrier across the road and a slot for the guardhouse. */
export interface GateDef {
  /** Metres from the segment's start. */
  readonly along: number;
  /** Which kerb the guardhouse slot stands behind. */
  readonly side: 'left' | 'right';
}

/** A painted pedestrian crossing on a segment. */
export interface CrossingDef {
  /** Metres from the segment's start (after the junction mouth). */
  readonly along: number;
  readonly kind: 'zebra' | 'signal';
}

/** A road between two nodes. The polyline runs from `from` to `to`. */
export interface RoadSegment {
  readonly id: string;
  readonly classId: RoadClassId;
  readonly from: string;
  readonly to: string;
  /**
   * Points between the two nodes, for a curve. Empty for a straight road.
   * The kit samples them as a smooth centreline (`ROAD_GEOMETRY.curveStep`).
   */
  readonly via: readonly { readonly x: number; readonly z: number }[];
  /** Mid-block crossings. Crossings at a signalled junction come for free. */
  readonly crossings: readonly CrossingDef[];
  readonly driveways?: readonly DrivewayDef[];
  readonly zones?: readonly KerbZoneDef[];
  readonly gate?: GateDef;
  /** Height above the ground at each end, for a bridge or a ramp. 0 by default. */
  readonly rise?: { readonly from: number; readonly to: number };
  /**
   * Metres between samples along this stretch's kerbs and bands, when it may
   * be coarser than `ROAD_GEOMETRY.curveStep`: a long straight stretch with
   * no crossing, such as a district's run-out into the city, holds its shape
   * at any step. Left out, the kit's own step.
   */
  readonly sampleM?: number;
  /**
   * What stands on this stretch's furniture line. Left out, the full rhythm
   * of lamps, trees, benches and bins; `lamps` lights it and leaves the
   * rest off, for a road out of the district that is seen, not walked.
   */
  readonly furniture?: 'lamps';
}

/** A whole street, a junction, or a district's worth of roads. */
export interface RoadNetwork {
  readonly id: string;
  /** Hashes wear, patches and paint so every device paints the same road. */
  readonly seed: string;
  readonly nodes: readonly RoadNode[];
  readonly segments: readonly RoadSegment[];
}
