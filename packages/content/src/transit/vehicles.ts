/**
 * The vehicles that move in the city, as data.
 *
 * What each kind is to the rules: its size, speed, price and paints. What it
 * looks like is `VEHICLE_BODIES` in `content/vehicle/bodies.ts`, one smooth
 * design per kind, drawn by the client in a handful of batched meshes for
 * the whole street. Every shape is invented
 * and every name is ours — no manufacturer, no operator, no logo anywhere,
 * which is the founder's standing rule and is guarded by
 * `packages/world/src/neutrality.test.ts`.
 *
 * Metres and sim seconds throughout. The rules that read these live in
 * `packages/sim/src/transit`; nothing here knows how a vehicle moves.
 */

import { MATERIAL_LIBRARY } from '../materials/library.js';
import { coins } from '../money.js';

/**
 * How a vehicle moves on screen, beyond what the rules decide: how far its
 * front wheels turn and how quickly, and how far the player walks before
 * the parked rows are written again. The shape itself is `VEHICLE_BODIES`.
 */
export const VEHICLE_SHAPE = {
  /** How far the player walks before the parked rows are written again. */
  detailStepM: 6,
  /** How far a front wheel may turn, in radians. A park, not a handbrake turn. */
  steerMax: 0.42,
  /** How quickly the steer catches up with the road, per second. */
  steerEase: 5,
} as const;

/**
 * What a mass on the road is.
 *
 * The founder's categories, in his own order: a bicycle at the cheap end,
 * a scooter, a motorcycle, then the cars from a city runabout up to a
 * large four-by-four, then the working vehicles. Every one of them is a
 * different set of dimensions and a different silhouette — a van is not a
 * saloon in another colour, and the test below holds that.
 *
 * `flagcar` is the taxi: it is what turns up when a raccoon raises a paw,
 * so it is the one car on the Row with a livery rather than a palette.
 * `coach` belongs to the Loop. Neither is for sale.
 */
export type VehicleKindId =
  | 'bicycle'
  | 'scooter'
  | 'motorcycle'
  | 'compact'
  | 'hatchback'
  | 'sedan'
  | 'family'
  | 'suv'
  | 'large-suv'
  | 'pickup'
  | 'van'
  | 'delivery'
  | 'coach'
  | 'flagcar'
  | 'coupe'
  | 'city-bus';

/**
 * What a vehicle is for, which is what decides where it is sold and who is
 * seen in one. `service` is not for sale at any price.
 */
export type VehicleClass = 'cycle' | 'city' | 'family' | 'utility' | 'luxury' | 'service';

export interface VehicleKind {
  readonly id: VehicleKindId;
  /** Player-facing, two words at most. */
  readonly label: string;
  readonly class: VehicleClass;
  /** Two wheels or four. A two-wheeler is drawn without a cabin. */
  readonly wheels: 2 | 4;
  /** Body box, in metres: along the road, across it, and up. */
  readonly length: number;
  readonly width: number;
  readonly height: number;
  /** The cabin sits on top, shorter and narrower, for a cartoon silhouette. */
  readonly cabinLength: number;
  readonly cabinHeight: number;
  /**
   * Where the middle of the cabin sits, as a fraction of the body's length
   * behind the middle of the body. Negative puts it in front.
   *
   * The single number that separates a saloon from a pickup: a long bonnet
   * with the cabin set back is a car, a cabin over the front axle with the
   * body behind it is something that carries things. Measured against
   * `docs/refs/city/27-street-junction-traffic-crossings.jpg`, where a
   * city car's cabin sits a tenth of its length behind the middle and a
   * pickup's a tenth in front — our first pass pushed every cabin to the
   * tail and the founder read it as a floating box.
   */
  readonly cabinBackFrac: number;
  /** Where the axles are, as a fraction of the length from the middle. */
  readonly axleAlong: number;
  /** Wheel radius. Four of them, inset from the body corners. */
  readonly wheelRadius: number;
  /**
   * How much of the cabin is glazed, from its nose back, as a fraction.
   *
   * One for a car, where the whole greenhouse is windows. A fifth for a
   * lorry, whose cabin is a tall box with a windscreen at the front of it
   * and painted panel everywhere else — which is the difference between a
   * van and a very tall estate.
   */
  readonly glassSpan: number;
  /** An open back with sides, rather than a body all the way up. */
  readonly bed?: boolean;
  /** A two-wheeler with a guard over its front wheel. A bicycle has none. */
  readonly mudguard?: boolean;
  /**
   * Two bars along the roof. The estate and both four-by-fours on
   * `docs/refs/props/sheet-06-vehicles.png` carry them and nothing else
   * on that sheet does, which is what makes them worth drawing.
   */
  readonly roofRails?: boolean;
  /** A lamp on the roof: the one thing that says a car is for hire. */
  readonly roofLamp?: boolean;
  /** Flat out, on a clear street. Traffic rarely reaches it. */
  readonly topSpeedKph: number;
  /** How common it is in ordinary traffic. Zero keeps it out of the mix. */
  readonly trafficWeight: number;
  /**
   * What it costs, in minor units of Coins — the only form a price ever
   * takes in this repository, so nothing lands on a remainder.
   *
   * The founder's ladder: a few hundred for a bicycle, six figures for the
   * top of the range, and nothing near the top inside a new player's
   * reach. Zero means it is not for sale at all.
   */
  readonly priceMinor: number;
  /**
   * Paints this kind comes in. Real automotive colours under a clearcoat
   * (`VEHICLE_LOOK` in `content/vehicle/bodies.ts`), the first one the paint
   * a newly bought one arrives in.
   */
  readonly colours: readonly string[];
}

/**
 * The palette is the district's: the warm neutrals and matte saturated
 * colours of `packages/content/src/city/market-row.ts`, so a van parked
 * outside the grocer belongs to the same game as the grocer.
 */
export const VEHICLE_KINDS: readonly VehicleKind[] = [
  {
    id: 'bicycle',
    label: 'Bicycle',
    class: 'cycle',
    wheels: 2,
    length: 1.75,
    width: 0.46,
    height: 0.26,
    cabinLength: 0.44,
    cabinHeight: 0.2,
    cabinBackFrac: 0.02,
    axleAlong: 0.4,
    wheelRadius: 0.34,
    glassSpan: 1,
    topSpeedKph: 20,
    /* Out of the mix until it has a rider: nothing drives itself (wave 54). */
    trafficWeight: 0,
    priceMinor: coins(300),
    colours: ['#2f6b5a', '#b8352c', '#1f3f66', '#e2e0da'],
  },
  {
    id: 'scooter',
    label: 'Scooter',
    class: 'cycle',
    wheels: 2,
    length: 1.8,
    width: 0.58,
    height: 0.38,
    cabinLength: 0.66,
    cabinHeight: 0.4,
    cabinBackFrac: 0.04,
    axleAlong: 0.36,
    wheelRadius: 0.26,
    glassSpan: 1,
    mudguard: true,
    topSpeedKph: 45,
    /* Out of the mix until it has a rider: nothing drives itself (wave 54). */
    trafficWeight: 0,
    priceMinor: coins(1_200),
    colours: ['#e8e4dc', '#9b2f4a', '#5d7d95'],
  },
  {
    id: 'motorcycle',
    label: 'Motorcycle',
    class: 'cycle',
    wheels: 2,
    length: 2.15,
    width: 0.66,
    height: 0.44,
    cabinLength: 0.8,
    cabinHeight: 0.36,
    cabinBackFrac: 0.03,
    axleAlong: 0.38,
    wheelRadius: 0.33,
    glassSpan: 1,
    mudguard: true,
    topSpeedKph: 90,
    /* Out of the mix until it has a rider: nothing drives itself (wave 54). */
    trafficWeight: 0,
    priceMinor: coins(4_500),
    colours: ['#2b2e33', '#a3241d', '#d8d9d6'],
  },
  {
    id: 'compact',
    label: 'Compact',
    class: 'city',
    wheels: 4,
    length: 3.3,
    width: 1.6,
    height: 0.8,
    cabinLength: 1.7,
    cabinHeight: 0.6,
    cabinBackFrac: 0.08,
    axleAlong: 0.33,
    wheelRadius: 0.28,
    glassSpan: 1,
    topSpeedKph: 40,
    trafficWeight: 20,
    priceMinor: coins(9_000),
    colours: ['#3c6e8f', '#e6e5e0', '#b3342b', '#8d939a', '#3d4e3f'],
  },
  {
    id: 'hatchback',
    label: 'Hatchback',
    class: 'city',
    wheels: 4,
    /* The hero car's own size (`HERO_CAR`): it is what a hatchback is drawn as. */
    length: 4.6,
    width: 1.9,
    height: 0.84,
    cabinLength: 2.1,
    cabinHeight: 0.66,
    cabinBackFrac: 0.09,
    axleAlong: 0.33,
    wheelRadius: 0.3,
    glassSpan: 1,
    topSpeedKph: 44,
    trafficWeight: 18,
    priceMinor: coins(12_500),
    colours: ['#b3342b', '#e6e6e2', '#2d3238', '#8a9097'],
  },
  {
    id: 'sedan',
    label: 'Saloon',
    class: 'family',
    wheels: 4,
    length: 4.5,
    width: 1.78,
    height: 0.82,
    cabinLength: 2.1,
    cabinHeight: 0.6,
    cabinBackFrac: 0.1,
    axleAlong: 0.34,
    wheelRadius: 0.31,
    glassSpan: 1,
    topSpeedKph: 48,
    trafficWeight: 14,
    priceMinor: coins(18_000),
    colours: ['#8d939a', '#1c2026', '#e8e8e4', '#2c3e55'],
  },
  {
    id: 'family',
    label: 'Family estate',
    class: 'family',
    wheels: 4,
    length: 4.6,
    width: 1.82,
    height: 0.9,
    cabinLength: 2.7,
    cabinHeight: 0.72,
    cabinBackFrac: 0.06,
    axleAlong: 0.34,
    wheelRadius: 0.32,
    glassSpan: 1,
    roofRails: true,
    topSpeedKph: 44,
    trafficWeight: 12,
    priceMinor: coins(24_000),
    colours: ['#4a5a4c', '#e4e2dc', '#6d737a', '#5a2a2e'],
  },
  {
    id: 'suv',
    label: 'Four-by-four',
    class: 'family',
    wheels: 4,
    length: 4.6,
    width: 1.9,
    height: 1.06,
    cabinLength: 2.5,
    cabinHeight: 0.82,
    cabinBackFrac: 0.06,
    axleAlong: 0.33,
    wheelRadius: 0.38,
    glassSpan: 1,
    roofRails: true,
    topSpeedKph: 46,
    trafficWeight: 10,
    priceMinor: coins(32_000),
    colours: ['#2c3035', '#e7e6e1', '#3d4e3f', '#7a6a55'],
  },
  {
    id: 'pickup',
    label: 'Pickup',
    class: 'utility',
    wheels: 4,
    length: 5.2,
    width: 1.95,
    height: 0.98,
    cabinLength: 1.9,
    cabinHeight: 0.8,
    cabinBackFrac: -0.1,
    axleAlong: 0.34,
    wheelRadius: 0.38,
    glassSpan: 1,
    bed: true,
    topSpeedKph: 42,
    trafficWeight: 9,
    priceMinor: coins(35_000),
    colours: ['#9e2a22', '#2f3439', '#dcdad4'],
  },
  {
    id: 'van',
    label: 'Van',
    class: 'utility',
    wheels: 4,
    length: 5,
    width: 2,
    height: 1.15,
    cabinLength: 3.5,
    cabinHeight: 1.05,
    cabinBackFrac: 0.02,
    axleAlong: 0.35,
    wheelRadius: 0.36,
    glassSpan: 0.3,
    topSpeedKph: 36,
    trafficWeight: 11,
    priceMinor: coins(38_000),
    colours: ['#eceae5', '#2f3a48', '#7f868c'],
  },
  {
    id: 'delivery',
    label: 'Delivery lorry',
    class: 'utility',
    wheels: 4,
    length: 6.4,
    width: 2.15,
    height: 1.35,
    cabinLength: 4.6,
    cabinHeight: 1.25,
    cabinBackFrac: 0.02,
    axleAlong: 0.36,
    wheelRadius: 0.42,
    glassSpan: 0.24,
    topSpeedKph: 30,
    trafficWeight: 7,
    priceMinor: coins(46_000),
    colours: ['#e8e6e1', '#335a7a', '#5c6166'],
  },
  {
    id: 'large-suv',
    label: 'Large four-by-four',
    class: 'luxury',
    wheels: 4,
    length: 5.2,
    width: 2.05,
    height: 1.18,
    cabinLength: 2.8,
    cabinHeight: 0.92,
    cabinBackFrac: 0.05,
    axleAlong: 0.33,
    wheelRadius: 0.43,
    glassSpan: 1,
    roofRails: true,
    topSpeedKph: 50,
    trafficWeight: 5,
    priceMinor: coins(110_000),
    colours: ['#15171a', '#d9d8d3', '#3a3f45'],
  },
  {
    /** The Loop's own vehicle: long, flat-sided, one colour everywhere. */
    id: 'coach',
    label: 'Loop coach',
    class: 'service',
    wheels: 4,
    length: 8.2,
    width: 2.3,
    height: 1.55,
    cabinLength: 7.2,
    cabinHeight: 1.05,
    cabinBackFrac: 0,
    axleAlong: 0.36,
    wheelRadius: 0.44,
    glassSpan: 0.95,
    topSpeedKph: 30,
    trafficWeight: 4,
    priceMinor: 0,
    colours: ['#c8972f'],
  },
  {
    /** The taxi: what turns up when a raccoon raises a paw. One livery. */
    id: 'flagcar',
    label: 'Flag car',
    class: 'service',
    wheels: 4,
    length: 4.4,
    width: 1.8,
    height: 0.86,
    cabinLength: 2.3,
    cabinHeight: 0.66,
    cabinBackFrac: 0.09,
    axleAlong: 0.34,
    wheelRadius: 0.31,
    glassSpan: 1,
    roofLamp: true,
    topSpeedKph: 44,
    trafficWeight: 6,
    priceMinor: 0,
    colours: [MATERIAL_LIBRARY['taxi-paint'].colour],
  },
  {
    /** Long bonnet, low roof, a glasshouse set far back: the one to save for. */
    id: 'coupe',
    label: 'Sports coupe',
    class: 'luxury',
    wheels: 4,
    length: 4.4,
    width: 1.86,
    height: 0.7,
    cabinLength: 1.3,
    cabinHeight: 0.45,
    cabinBackFrac: 0.12,
    axleAlong: 0.33,
    wheelRadius: 0.34,
    glassSpan: 1,
    topSpeedKph: 62,
    trafficWeight: 3,
    priceMinor: coins(180_000),
    colours: ['#9c1c1f', '#1d2840', '#e3e3de', '#2b2e33'],
  },
  {
    /**
     * The city bus. Its timetable (`busesInTraffic` in the sim) is not
     * drawn on the street yet, so until it is the bus runs in the ordinary
     * mix with a real weight, and a street has buses on it (wave 54).
     */
    id: 'city-bus',
    label: 'City bus',
    class: 'service',
    wheels: 4,
    length: 11,
    width: 2.5,
    height: 1.6,
    cabinLength: 10,
    cabinHeight: 1.1,
    cabinBackFrac: 0,
    axleAlong: 0.3,
    wheelRadius: 0.48,
    glassSpan: 0.95,
    topSpeedKph: 40,
    trafficWeight: 3,
    priceMinor: 0,
    colours: ['#2f6f86'],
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

/**
 * The dealer, and what owning a vehicle costs beyond the price.
 *
 * The founder's forecourt on Market Row. The lines are the voice the rest
 * of the game is written in: short, plain, a little dry, twelve words or
 * fewer, and never a word about a real place or a real make.
 */
/**
 * Where a vehicle you own stands when nobody is driving it.
 *
 * `docs/VEHICLE-CONTRACT.md` §8: the kerb outside Number 14, and the garage
 * record is the truth. So the receipt can say "it is at your kerb" and a
 * player who walks out of the street door finds it there — the one thing
 * that must never happen is being told something that is not on the street.
 *
 * Measured out from the block edge the same way the generator parks its own
 * dressing cars (`pavement + 1.2`), so an owned vehicle stands in the same
 * gutter line as every other parked one rather than in its own invented
 * lane.
 */
export const OWNED_KERB = {
  /** Past the kerb, in metres, for the centre line of the row. */
  pastKerbM: 1.2,
  /**
   * How far along the frontage the first one stands, from the street door.
   *
   * Clear of the doorstep itself: a raccoon steps out onto pavement, not
   * onto its own bonnet, and the door has to stay walkable.
   */
  firstAlongM: 4.2,
  /** Nose to tail, in metres. A length and a bit of room to get out. */
  gapM: 5.6,
  /** A dressing car this close to an owned one is not drawn: the space is taken. */
  takenM: 3.2,
  /** Nor one in front of its nose, this far ahead and this far to a side: he pulls straight out. */
  aheadM: 11,
  asideM: 1.8,
} as const;

/**
 * Driving one yourself: how it accelerates, stops and turns.
 *
 * `docs/FEEL.md` asks the raccoon to feel good to move — quick to get
 * going, a short smooth stop, turning that follows where it is pointed —
 * and a vehicle is the same promise with more mass. So these are the
 * numbers for a car that is fun to park rather than a physics model: no
 * engine curve, no gearbox, no slip, and a top speed that is the kind's own
 * `topSpeedKph` because that is what the forecourt advertised.
 *
 * A street is 18 m wide and a block is a hundred and a bit, so the speeds
 * that matter are the first fifteen kph. Everything is metres and seconds.
 */
export const DRIVING = {
  /** Metres per second per second, forward. A van is no slower to this. */
  accelMps2: 4.2,
  /** On the brake. Shorter than it takes to get going, as a brake is. */
  brakeMps2: 7.5,
  /** Rolling to a stop with nothing pressed. */
  coastMps2: 2.1,
  /** Reverse tops out at this share of the forward speed. */
  reverseShare: 0.3,
  /**
   * How fast the front wheels come over, in radians a second, and how much
   * of that is left at speed.
   *
   * Full lock parked and a fifth of it at the top of the dial: a car that
   * steers as hard at fifty as it does in a parking space spins on the
   * spot, which reads as ice rather than as a car.
   */
  steerRateRadPerS: 2.6,
  steerAtSpeed: 0.2,
  /**
   * A corner is taken at a corner's pace. With the wheel further over than
   * `fromSteer` the car eases itself down, all the way at `fullSteer`, to a
   * speed a right angle between two of our streets fits in; as the wheel
   * comes back it pulls away again. Less wheel than that costs no speed.
   */
  corner: { fromSteer: 0.35, fullSteer: 0.65, mps: 7.2, easeMps2: 5, yawMostRadPerS: 1.7 },
  /**
   * How much of the steering becomes a turn, as radians a second per metre
   * a second. Multiplied by the speed, so a standing car does not pivot.
   */
  turnPerSteer: 0.55,
  /** Below this, in metres a second, the car counts as stopped. */
  stoppedMps: 0.25,
  /** How close a raccoon must be to a vehicle to get in, in metres. */
  enterReachM: 2.6,
  /** Where the driver's door is: out from the middle, and forward of it. */
  doorAcrossM: 1.15,
  doorAlongFrac: 0.1,
  /** Where the driver sits, as a share of the body from the middle. */
  seatAlongFrac: 0.08,
  seatAcrossFrac: 0.26,
  /** Sitting takes this long, in seconds, and standing up the same. */
  seatSeconds: 0.45,
  /**
   * How much of the body's width is taken as the circle that bumps into
   * things, as a share of half the width.
   *
   * A car is a box and the world is boxes, and a box-against-box test on a
   * car that is also turning is a physics engine — which `CLAUDE.md` §7
   * forbids and which this does not need. A circle a little inside the
   * bodywork, tested at the nose and at the tail, stops a car at a wall and
   * lets it squeeze down the Row without snagging on a kerbstone.
   */
  bumpRadiusFrac: 0.82,
} as const;

/**
 * What the camera and the seat do while a player is driving.
 *
 * Numbers rather than feel: `docs/FEEL.md` §7 says the camera never loses
 * the raccoon, and a car moving at thirty with the lens pinned over the
 * roof shows the road it has already driven. So the aim point runs ahead of
 * the car in proportion to its speed, which is what makes a drive read as
 * going somewhere, and it comes back to the bonnet the moment it stops.
 */
export const DRIVE_VIEW = {
  /** Metres above the road that stand for the car, for whatever watches it. */
  aimHeightM: 1.1,
  /**
   * The chase view (`apps/client/src/world/transit/chase.ts`): a lens on a
   * stiff arm behind the car. Measured on the hatchback on 22 December: low
   * enough to look in under the back edge of the roof, high enough to see
   * over the boot, so his head is in the rear window and the road is ahead.
   * `backM` and `upM` are from the middle of the car on the road, for a car
   * `carM` long; a longer one takes the arm back by the difference.
   */
  chase: {
    carM: 4.6,
    /** A phone held upright, and a wide screen; between them it is blended. */
    upright: { backM: 8.2, upM: 1.9, pitchDeg: 10.3, fov: 70 },
    wide: { backM: 6.4, upM: 1.8, pitchDeg: 8, fov: 55 },
    /**
     * Standing or crawling the lens comes round to his side of the car, where
     * he can be seen in his window; by `sideGoneMps` it is square behind
     * again. The stick is read as if it had never moved.
     */
    sideDeg: 16,
    sideFullMps: 1,
    sideGoneMps: 5,
    sideMs: 900,
    /** Flat out it sits this much further back, and opens this many degrees. */
    paceArm: 0.14,
    paceFovDeg: 6,
    paceEaseMs: 650,
    /** Coming round behind the car in a corner, late enough to see him from the side of it, and coming in as he gets in. */
    turnMs: 620,
    easeMs: 700,
    /** Backing faster than this for this long, it looks out of the back; going forward again, it comes round. */
    backMps: 0.6,
    backSeconds: 0.7,
    /** Never nearer the bodywork than this; with no room for it, over the roof by `roofM`. */
    offCarM: 0.7,
    roofM: 0.45,
    /**
     * Other vehicles behind him: the arm stops this far short of one, and
     * where it cannot, the lens goes over its roof, rising from this far off.
     */
    offOthersM: 0.5,
    overOthersM: 1,
    /** It rises over one in about this long, sooner than it comes down; whatever the time, never through its roof. */
    riseMs: 200,
    sinkMs: 700,
    othersInMs: 220,
    othersOutMs: 800,
    /** Off a wall fast, and out again slowly. */
    wallInMs: 90,
    wallOutMs: 420,
    /** A drag still for less than this is still in his hand. */
    dragHeldMs: 120,
    /** Let go of, his own look round the car goes home in about this long, once it is moving. */
    lookHomeMs: 1500,
    /** A phone turned at the wheel: the lens goes over to the other hold in this. */
    aspectMs: 260,
    /** With a wall behind, the arm is never shorter than this share. */
    shortest: 0.3,
  },
  /**
   * How far below the sim's eye line the driver's own origin is put, in
   * metres.
   *
   * `seatHeight` answers "how high does the driver see from", which is what
   * a camera wants; a rig is placed by its feet. The difference is the
   * depth of a seated raccoon, and without it he stands on the seat with
   * his head through the roof — which is what the first frame of
   * `docs/screens/driving/seated-844x390.jpg` showed.
   *
   * It is the whole distance, 0.22 of it here and 0.05 borrowed from
   * `REST.sitSink` until 8 December. A cabin is not a dining chair and the
   * two had no business sharing a number: measuring the flat's seats moved
   * `sitSink` and silently dropped the driver through his own seat. The
   * sum the driving frames were proved at is kept exactly.
   */
  seatDropM: 0.27,
} as const;

export const GARAGE = {
  dealerName: 'The Short Lease',
  /** How many a player may keep at once. A kerb, not a collection. */
  keptLimit: 3,
  /** What the dealer pays to take one back, as a share of what it cost. */
  resaleShare: 0.55,
  /** Where the sizes fall, in metres of length. */
  smallUnderM: 3,
  largeOverM: 5,
  /** One line each, for the forecourt. */
  lines: {
    bicycle: 'Cheap, quiet, and always where you left it.',
    scooter: 'Faster than walking. Louder than walking.',
    motorcycle: 'Quick everywhere. Dry nowhere.',
    compact: 'Fits the gaps nothing else fits.',
    hatchback: 'Room for the shopping and one friend.',
    sedan: 'Comfortable. Nobody will notice it.',
    family: 'The boot is the whole point.',
    suv: 'High up, and it knows it.',
    'large-suv': 'Enormous. Parks like a building.',
    pickup: 'The back is for things you would rather not carry.',
    van: 'Everything fits. Nothing is comfortable.',
    delivery: 'A working vehicle. It works.',
    coach: '',
    flagcar: '',
    coupe: 'Low, loud, and nowhere to put the shopping.',
    'city-bus': '',
  } as Readonly<Record<VehicleKindId, string>>,
} as const;
