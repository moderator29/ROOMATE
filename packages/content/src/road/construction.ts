/**
 * How a road is built: kerbs, pavements, crossings and the paint on top.
 *
 * Real dimensions, so a raccoon on the pavement reads against them the way a
 * person reads against a real street. Sources are the ordinary ones for a
 * city street (kerb upstands of 100 to 150 mm, 300 mm kerb stones, 600 mm
 * slabs, 100 to 150 mm lines, zebra bars of about half a metre); none of it
 * is taste, and the tests in `apps/client/src/world/road/` hold the kit to it.
 */

/** The kerb stone and the step it makes. `docs/design/DISTRICT-KITS.md` §1. */
export const KERB = {
  /** Upstand above the carriageway. */
  height: 0.14,
  /** The stone's width across its top. */
  width: 0.3,
  /** A small bevel on the road-side arris, so the edge catches light. */
  chamfer: 0.025,
  /** A dropped kerb at a crossing: what is left of the step. */
  droppedHeight: 0.02,
  /** The ramp either side of a dropped run, along the kerb. */
  dropRamp: 0.9,
  /** The gutter channel's width, laid in front of the kerb face. */
  gutterWidth: 0.3,
} as const;

/** The footway itself. */
export const PAVEMENT = {
  /** Square concrete slabs, the commonest footway in the world. */
  slab: 0.6,
  /** The joint between two slabs. */
  joint: 0.006,
  /** Tactile blister paving at a crossing: how deep it runs back from the kerb. */
  tactileDepth: 0.8,
  /** One tactile slab, 400 mm square, blisters on a 66 mm grid. */
  tactileSlab: 0.4,
  /** A grass verge sits this far below the kerb top, so it reads as soil. */
  vergeDrop: 0.03,
} as const;

/** Paint on the road. Widths are the line's own, lengths along the road. */
export const MARKINGS = {
  /** A little above the asphalt, so the paint never fights it for depth. */
  lift: 0.004,
  centre: { width: 0.12, dash: 3.0, gap: 6.0 },
  /** Lane divider on a multi-lane road. */
  lane: { width: 0.1, dash: 3.0, gap: 9.0 },
  /** The solid run before a junction, where overtaking stops. */
  approachSolid: 12,
  /** Edge line where a carriageway meets a cycle lane. */
  edge: { width: 0.15 },
  stopLine: { width: 0.3 },
  giveWay: { width: 0.2, dash: 0.6, gap: 0.3 },
  /** Zebra bars run along the road, repeated across it. */
  zebra: { bar: 0.5, gap: 0.5, length: 3.0 },
  /** The stop line stands this far back from the crossing. */
  stopBack: 1.2,
  /** Parking bays: the T at each bay end, and the bay length. */
  bay: { length: 5.6, width: 0.1, tick: 0.5 },
  /** An arrow on an approach lane, nose to tail. */
  arrow: { length: 5.0, width: 1.2, back: 6 },
  /** Paint colours, in sRGB. Real road paint, not palette paint. */
  white: '#e8e6dc',
  yellow: '#d8ae3a',
  /** 0 fresh to 1 nearly gone. Multiplied by the class's own wear. */
  wearScale: 0.45,
} as const;

/** Where the kit starts and stops a crossing at a junction. */
export const CROSSING = {
  /** From the junction mouth to the near edge of the zebra. */
  fromMouth: 1.0,
} as const;

/** Geometry resolution. */
export const ROAD_GEOMETRY = {
  /** Metres between samples along a curved centreline. */
  curveStep: 1.0,
  /** Segments in a quarter circle of kerb at a corner. */
  cornerSteps: 10,
} as const;

/**
 * Street lighting by road class: column height, spacing along the kerb,
 * how far the arm reaches over the road, and the lamp's colour. Colour
 * temperatures are the district cards' (`docs/design/DISTRICT-KITS.md`):
 * warm 2700 K on the shopping street, 3000 K in the homes, a cooler 4000 K
 * on the main road. Intensity is in the scene's own light units.
 */
export const STREETLIGHT = {
  main: {
    height: 10,
    spacing: 30,
    reach: 1.6,
    colour: '#fff0dc',
    intensity: 190,
    range: 20,
    bothSides: true,
  },
  commercial: {
    height: 8,
    spacing: 24,
    reach: 1.2,
    colour: '#ffcf96',
    intensity: 120,
    range: 16,
    bothSides: true,
  },
  residential: {
    height: 6,
    spacing: 28,
    reach: 0.9,
    colour: '#ffd9ad',
    intensity: 150,
    range: 14,
    bothSides: false,
  },
  side: {
    height: 6,
    spacing: 22,
    reach: 0.6,
    colour: '#ffcf96',
    intensity: 120,
    range: 13,
    bothSides: false,
  },
  gated: {
    height: 4.5,
    spacing: 20,
    reach: 0.4,
    colour: '#ffe0bd',
    intensity: 80,
    range: 11,
    bothSides: false,
  },
  /** Metres back from the kerb face to the column's centre. */
  setBack: 0.55,
  /** The lamp's cone: light within this cosine of straight down. */
  coneCos: 0.05,
  /** The sun's elevation, in degrees, below which the lamps are lit. */
  onBelowSunDeg: 4,
} as const;
