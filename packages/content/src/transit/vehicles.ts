/**
 * The vehicles that move in the city, as data.
 *
 * Chunky low-poly masses in the district's own palette: a body box, a cabin
 * box and four wheels, nothing else, so a street full of them is three
 * instanced meshes rather than a hundred draw calls. Every shape is invented
 * and every name is ours — no manufacturer, no operator, no logo anywhere,
 * which is the founder's standing rule and is guarded by
 * `packages/world/src/neutrality.test.ts`.
 *
 * Metres and sim seconds throughout. The rules that read these live in
 * `packages/sim/src/transit`; nothing here knows how a vehicle moves.
 */

/**
 * How a vehicle is put together, as fractions of its own body.
 *
 * The founder's note: a flat box with a smaller box on it reads as
 * furniture, not a car. These are the numbers that give it a silhouette —
 * a bonnet in front of a cabin that is set back, glass darker than the
 * paint and proud of it, wheels under the corners, a lamp at each end.
 */
export const VEHICLE_SHAPE = {
  /** The hull sits this many wheel radii off the road, so wheels show. */
  rideHeight: 0.62,
  /** How far back the cabin slides, as a fraction of the body's length. */
  setBack: 0.11,
  /** Cabin width, as a fraction of the body's. Narrower reads as a cabin. */
  cabinWidth: 0.84,
  /** The cabin is the paint, a shade down, so the two never look welded. */
  cabinShade: 0.88,
  /** The glass band's height, as a fraction of the cabin's. */
  glassHeight: 0.52,
  /** How far the glass stands proud of the cabin's sides, in metres. */
  glassProudM: 0.04,
  /** Lamp width, as a fraction of the body's. */
  lampWidth: 0.72,
  /** Wheel width, as a fraction of its radius. */
  wheelWidth: 0.78,
  glassColour: '#2f3a42',
  wheelColour: '#2a2724',
  headLampColour: '#f2e3b8',
  tailLampColour: '#b4463a',
} as const;

/** What a mass on the road is. The traffic mix picks between them by weight. */
export type VehicleKindId = 'runabout' | 'wagon' | 'boxvan' | 'hauler' | 'coach' | 'flagcar';

export interface VehicleKind {
  readonly id: VehicleKindId;
  /** Player-facing, two words at most. Only the hired kinds are ever shown. */
  readonly label: string;
  /** Body box, in metres: along the road, across it, and up. */
  readonly length: number;
  readonly width: number;
  readonly height: number;
  /** The cabin sits on top, shorter and narrower, for a cartoon silhouette. */
  readonly cabinLength: number;
  readonly cabinHeight: number;
  /** Wheel radius. Four of them, inset from the body corners. */
  readonly wheelRadius: number;
  /** Flat out, on a clear street. Traffic rarely reaches it. */
  readonly topSpeedKph: number;
  /** How common it is in ordinary traffic. Zero keeps it out of the mix. */
  readonly trafficWeight: number;
  /** Body colours this kind comes in. Flat Lambert, matte, no gloss. */
  readonly colours: readonly string[];
}

/**
 * The palette is the district's: the warm neutrals and matte saturated
 * colours of `packages/content/src/city/market-row.ts`, so a van parked
 * outside the grocer belongs to the same game as the grocer.
 */
export const VEHICLE_KINDS: readonly VehicleKind[] = [
  {
    id: 'runabout',
    label: 'Runabout',
    length: 3.5,
    width: 1.7,
    height: 0.82,
    cabinLength: 1.9,
    cabinHeight: 0.62,
    wheelRadius: 0.3,
    topSpeedKph: 42,
    trafficWeight: 34,
    colours: ['#d9cdbc', '#8aa8c4', '#c86f52', '#6f9f8c', '#e0a53f'],
  },
  {
    id: 'wagon',
    label: 'Wagon',
    length: 4.3,
    width: 1.8,
    height: 0.88,
    cabinLength: 2.6,
    cabinHeight: 0.66,
    wheelRadius: 0.32,
    topSpeedKph: 40,
    trafficWeight: 22,
    colours: ['#bfc9b4', '#7f9a5a', '#cfd6cc', '#c4a98f'],
  },
  {
    id: 'boxvan',
    label: 'Box van',
    length: 5,
    width: 2,
    height: 1.05,
    cabinLength: 1.7,
    cabinHeight: 0.95,
    wheelRadius: 0.36,
    topSpeedKph: 34,
    trafficWeight: 18,
    colours: ['#e4dccb', '#b8577f', '#5d8f6e'],
  },
  {
    id: 'hauler',
    label: 'Hauler',
    length: 6.6,
    width: 2.2,
    height: 1.25,
    cabinLength: 1.9,
    cabinHeight: 1.1,
    wheelRadius: 0.42,
    topSpeedKph: 28,
    trafficWeight: 8,
    colours: ['#6f7a68', '#9a7f62', '#4e6470'],
  },
  {
    /** The Loop's own vehicle: long, flat-sided, one colour everywhere. */
    id: 'coach',
    label: 'Loop coach',
    length: 8.2,
    width: 2.3,
    height: 1.55,
    cabinLength: 2.2,
    cabinHeight: 0.5,
    wheelRadius: 0.44,
    topSpeedKph: 30,
    trafficWeight: 4,
    colours: ['#e0a53f'],
  },
  {
    /** What turns up when a raccoon raises a paw. One livery, so it reads. */
    id: 'flagcar',
    label: 'Flag car',
    length: 4.1,
    width: 1.8,
    height: 0.86,
    cabinLength: 2.2,
    cabinHeight: 0.64,
    wheelRadius: 0.31,
    topSpeedKph: 44,
    trafficWeight: 6,
    colours: ['#3f6f8f'],
  },
];

export function vehicleKind(id: VehicleKindId): VehicleKind {
  const found = VEHICLE_KINDS.find((kind) => kind.id === id);
  if (found === undefined) throw new Error(`No vehicle kind: ${id}`);
  return found;
}

/** The kinds ordinary traffic is built from, with their weights. */
export const TRAFFIC_MIX: readonly VehicleKind[] = VEHICLE_KINDS.filter(
  (kind) => kind.trafficWeight > 0,
);
