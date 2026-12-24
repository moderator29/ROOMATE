/**
 * How a road is built: kerbs, pavements, crossings and the paint on top.
 *
 * Real dimensions, so a raccoon on the pavement reads against them the way a
 * person reads against a real street. Sources are the ordinary ones for a
 * city street (kerb upstands of 100 to 150 mm, 300 mm kerb stones, 600 mm
 * slabs, 100 to 150 mm lines, zebra bars of about half a metre); none of it
 * is taste, and the tests in `apps/client/src/world/road/` hold the kit to it.
 */

import { REST } from '../interactions.js';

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
  /** A driveway's dropped kerb keeps a slightly higher lip than a crossing's. */
  drivewayHeight: 0.025,
} as const;

/** Drainage: gullies in the gutter and manholes in the carriageway. */
export const DRAINAGE = {
  /** A gully grate every so many metres along each kerb. */
  gullySpacing: 24,
  /** The grate itself: along the kerb, and out from it. */
  gully: { length: 0.75, width: 0.42 },
  /** Kept clear of crossings, driveways and junction mouths by this much. */
  gullyClear: 2.5,
  /** A manhole in the middle of a lane every so many metres, and one per junction. */
  manholeSpacing: 46,
  manholeRadius: 0.32,
  /** How far a cover stands proud of, or sinks into, the asphalt. */
  coverLift: 0.006,
} as const;

/** A turning head at the end of a cul-de-sac. */
export const TURNING_HEAD = {
  /** Default kerb radius when a node asks for one without a size. */
  radius: 9,
  /** Kerb steps round the full circle. */
  steps: 48,
  /** The small arc easing each kerb of the street into the head. */
  fillet: 4,
} as const;

/** A gated entry's barrier. */
export const GATE = {
  /** Barrier pivot post and arm. */
  postHeight: 1.05,
  armHeight: 0.95,
  /** Guardhouse slot (Lane 10 builds it): footprint behind the kerb. */
  house: { width: 3.2, depth: 2.6 },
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
  /** Lines over the coloured cycle lane, metres above it: level with it, the two flicker through each other. */
  overLane: 0.002,
  centre: { width: 0.12, dash: 3.0, gap: 6.0 },
  /** Lane divider on a multi-lane road. */
  lane: { width: 0.1, dash: 3.0, gap: 9.0 },
  /** The solid run before a junction, where overtaking stops. */
  approachSolid: 12,
  /** Edge line where a carriageway meets a cycle lane. */
  edge: { width: 0.15 },
  stopLine: { width: 0.3 },
  giveWay: { width: 0.2, dash: 0.6, gap: 0.3 },
  /**
   * Zebra bars run along the road, repeated across it. Wider apart than they
   * are broad, and worn harder than the lines: every tyre on the street
   * crosses them.
   */
  zebra: { bar: 0.5, gap: 0.72, length: 3.0, wear: 2.1 },
  /** The stop line stands this far back from the crossing. */
  stopBack: 1.2,
  /** Parking bays: the T at each bay end, and the bay length. */
  bay: { length: 5.6, width: 0.1, tick: 0.5 },
  /** An arrow on an approach lane, nose to tail. */
  arrow: { length: 5.0, width: 1.2, back: 6 },
  /**
   * The bicycle painted on a cycle lane: wheel radius and ring, hub to hub,
   * stroke width; one this far after each junction, then every `pitch`.
   */
  cycleSymbol: { wheel: 0.3, ring: 0.06, base: 1.05, stroke: 0.06, pitch: 22, fromEnd: 9 },
  /** Box hatching: the stripes' width and their spacing. */
  hatch: { width: 0.12, pitch: 3.0, border: 0.2 },
  /** Double yellow lines along a kerb, and their gap. */
  noWaiting: { width: 0.1, gap: 0.1, fromKerb: 0.25 },
  /** A loading bay's yellow border. */
  loading: { width: 0.15 },
  /** Paint colours, in sRGB. Real road paint, not palette paint. */
  white: '#e8e6dc',
  yellow: '#c9a645',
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
 * Street lighting by road class: column height (spacing is the furniture rhythm),
 * how far the arm reaches over the road, and the lamp's colour. Colour
 * temperatures are the district cards' (`docs/design/DISTRICT-KITS.md`):
 * warm 2700 K on the shopping street, 3000 K in the homes, a cooler 4000 K
 * on the main road. Intensity is in the scene's own light units.
 */
export const STREETLIGHT = {
  main: {
    height: 10,
    reach: 1.6,
    colour: '#fff0dc',
    intensity: 190,
    range: 20,
    bothSides: true,
  },
  commercial: {
    height: 8,
    reach: 1.2,
    colour: '#ffddb4',
    intensity: 105,
    range: 13,
    bothSides: true,
  },
  market: {
    height: 8,
    reach: 1.2,
    colour: '#ffddb4',
    intensity: 105,
    range: 13,
    bothSides: true,
  },
  residential: {
    height: 6,
    reach: 0.9,
    colour: '#ffd9ad',
    intensity: 150,
    range: 14,
    bothSides: false,
  },
  side: {
    height: 6,
    reach: 0.6,
    colour: '#ffcf96',
    intensity: 120,
    range: 13,
    bothSides: false,
  },
  gated: {
    height: 4.5,
    reach: 0.4,
    colour: '#ffe0bd',
    intensity: 80,
    range: 11,
    bothSides: false,
  },
  /**
   * The lamp's cone: light within this cosine of straight down, easing to
   * full 0.4 above it. At 0.05 every lamp lit thirteen metres of road each
   * way and the pools ran into one brown flood; a real lantern is cut off.
   */
  coneCos: 0.72,
  /** The sun's elevation, in degrees, below which the lamps are lit. */
  onBelowSunDeg: 4,
} as const;

/**
 * The furniture zone: one line along the kerb where lamps, trees, benches,
 * bins and bollards stand, on one even rhythm, so the footway behind them is a
 * clear walking line. The founder's ruling, 14 December: "make it organized
 * neat street". A slot that lands in a keep-clear zone is left empty rather
 * than moved, so the rhythm never breaks.
 */
export const FURNITURE_LINE = {
  /**
   * Metres from the kerb face to the line everything upright stands on (on
   * the verge where there is one): against the kerbstone's back, so the whole
   * footway behind it is the walkers' and nothing thin crosses who is on it.
   */
  zoneOffset: 0.36,
  /** One slot every so many metres, the same on both kerbs so they line up. */
  rhythm: { main: 15, commercial: 12, market: 6, residential: 14, side: 11, gated: 10 },
  /**
   * A lamp every so many slots. A lamp whose slot is kept clear takes the
   * next free slot, so no stretch goes dark; everything else that lands in
   * a kept-clear slot is simply left out.
   */
  lampEvery: { main: 2, commercial: 2, market: 4, residential: 2, side: 2, gated: 2 },
  /** Nothing stands this close (metres, along the kerb) to these. */
  keepClear: {
    crossing: 2.0,
    driveway: 1.0,
    door: 1.5,
    /** From the start and end of a segment, where the junction corner begins. */
    junctionMouth: 3.0,
  },
  /** The footway left clear behind the furniture line, in metres. */
  clearWalk: 1.5,
} as const;

/**
 * Traffic and pedestrian signals: the hardware, in metres. A pole stands on
 * the furniture line at each end of every signalled crossing; the one on the
 * driver's near-side kerb carries the primary head for the approach, the
 * other a secondary head; both carry a walking-figure head facing across the
 * crossing. A multi-lane approach gets a mast arm over its lanes.
 */
export const SIGNAL_HARDWARE = {
  poleHeight: 3.3,
  poleRadius: 0.07,
  /** Middle of the traffic head above the footway. */
  headY: 2.65,
  head: { width: 0.3, height: 0.86, depth: 0.24 },
  /** The hood over each lens: how far it reaches, and how much of the way round it wraps. */
  hood: { reach: 0.17, wrap: 0.62 },
  /** Bottle green housings with a dark face, and the push button on the pole. */
  paint: { housing: '#3f4f49', face: '#1b1e20', button: '#d99a2b', buttonY: 0.86 },
  lens: { radius: 0.095, step: 0.27 },
  /** The walking-figure head, lower on the same pole. */
  walkY: 1.95,
  walkHead: { width: 0.28, height: 0.5, depth: 0.18 },
  mast: { height: 6.2, overLanes: 0.75 },
  /** Lens colours when lit, and how much of a dark lens still shows. */
  colours: { red: '#ff2a1a', amber: '#ffa200', green: '#18f08c', walk: '#e9fff4', wait: '#ff3a24' },
  dim: 0.08,
  /** A lit lens on the road, as a small light: red on wet asphalt is the look. */
  glow: { intensity: 2.2, range: 7 },
  /** The walking figure flashes at this rate, in flashes a second. */
  flashHz: 1.6,
} as const;

/**
 * A generated district's lamps and lit shopfronts as lights on the road kit's
 * surface (ROADS.md §12), until its lamps are the kit's own: the pool's
 * radius, the light's height and colour, and its strength at full night.
 */
export const DISTRICT_ROAD_LIGHT = {
  radius: 6,
  /** Shop light comes out of the glass at head height, and dies on the kerb. */
  height: 2.5,
  colour: '#ffdcb0',
  intensity: 11,
  range: 5.4,
  coneCos: 0.1,
} as const;

/**
 * The street kit: what stands in the furniture line's open slots, and its
 * real sizes. Which piece a slot gets is a fixed pattern per road class
 * (`pattern`), walked along each kerb, so a street reads as planned:
 * tree, bench with its bin, tree, cycle hoops, tree, utility cabinet or
 * hydrant. Lamps keep every other slot. Bollards and a bin stand at every
 * crossing, beside its dropped kerbs; the first open slot of each stretch
 * carries the speed sign. Trees are slots Lane 28 fills; until then the
 * kit's own young tree stands in its pit.
 */
export const STREET_KIT = {
  pattern: {
    main: ['tree', 'bench', 'tree', 'utility'],
    commercial: ['tree', 'bench', 'tree', 'hoops', 'tree', 'utility'],
    market: ['tree', 'bench', 'tree', 'hoops', 'tree', 'utility', 'tree', 'hoops'],
    residential: ['tree', 'tree', 'utility'],
    side: ['tree', 'utility'],
    gated: ['tree', 'tree'],
  },
  /** Cut for raccoons: the seat's top and the armrest's, metres. */
  bench: {
    length: 1.8,
    depth: 0.38,
    seatY: REST.seat.cut.cushionM,
    armY: REST.seat.cut.armrestM,
  },
  /** Along the kerb from the bench to its bin. */
  binBesideBench: 1.4,
  bin: { radius: 0.24, height: 0.95 },
  bollard: { radius: 0.09, height: 0.9, band: 0.06 },
  /** Bollards stand this far past each end of a dropped kerb's ramp. */
  bollardPastRamp: 0.35,
  /** How far in from the kerbstone a bollard and a crossing's bin stand, metres: out of the clear lane. */
  bollardInM: 0.06,
  crossingBinInM: 0.25,
  cabinet: { width: 0.9, depth: 0.35, height: 1.25 },
  hydrant: { radius: 0.12, height: 0.75 },
  hoops: { count: 3, gap: 0.8, radius: 0.4, tube: 0.025 },
  /** Over the heads of whoever walks and of the lens behind him. The post's height and radius, the face across, and how far each plate stands off the post's middle. */
  sign: { pole: 3.1, poleR: 0.03, face: 0.6, clearM: 0.034 },
  /** A pit runs along the kerb and reaches in from it: its length, how deep, and how far in its middle lies. */
  treePit: { size: 1.2, deep: 0.8, inM: 0.33 },
  tree: { trunkHeight: 2.6, trunkRadius: 0.09, crown: 2.2, crownHeight: 4.2 },
} as const;
