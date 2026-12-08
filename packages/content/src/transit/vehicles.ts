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

import { coins } from '../money.js';
import { PALETTE } from '../palette.js';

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
  /** Cabin width, as a fraction of the body's. Narrower reads as a cabin. */
  cabinWidth: 0.84,
  /** The cabin is the paint, a shade down, so the two never look welded. */
  cabinShade: 0.88,
  /**
   * How far the cabin is sunk into the body, as a fraction of the body's
   * height. The hull's roof falls away towards the tail, so a cabin seated
   * on its centre line has air under its back edge.
   */
  cabinSink: 0.2,
  /** How far the glass stands proud of the cabin's sides, in metres. */
  glassProudM: 0.04,
  /** Lamp width, as a fraction of the body's. */
  lampWidth: 0.17,
  /** Lamp height, as a fraction of the body's. */
  lampHeight: 0.15,
  /** How far a lamp sits from the middle, as a fraction of the body's width. */
  lampSpread: 0.27,
  /** How far back from the very nose a lamp is set, as a fraction of length. */
  lampInset: 0.06,
  /** Wheel width, as a fraction of its radius. */
  wheelWidth: 0.78,
  glassColour: '#2f3a42',
  wheelColour: '#2a2724',
  headLampColour: '#f2e3b8',
  tailLampColour: '#b4463a',

  /**
   * The wheel, which is the part that decides whether a shape in the road
   * is a vehicle or a crate with squares painted on it.
   *
   * The tyre is turned on a lathe rather than stamped from a cylinder, so
   * it has a tread band and a shoulder that rounds into the sidewall; the
   * rim is a separate disc with a dozen spokes, a shade off white, which
   * is also what makes a turning wheel read as turning rather than as a
   * grey cylinder standing still.
   */
  rimRadius: 0.82,
  /** Rim width, as a fraction of the tyre's, so a hub shows on both faces. */
  rimWidth: 1.04,
  rimColour: '#aaa69d',

  /**
   * The arch over each wheel: a flared fender, not a hole cut in the flank.
   * Radii are fractions of the wheel's, width a fraction of the tyre's.
   */
  archInner: 1.12,
  archOuter: 1.34,
  archWidth: 1.5,
  /** The fender is the paint, two shades down, so it reads as a lip. */
  archShade: 0.84,

  /** Bumpers: a bar at each end, below the lamps, proud of the paint. */
  bumperHeight: 0.19,
  bumperWidth: 0.82,
  bumperDepthM: 0.09,
  bumperDrop: 0.26,
  bumperColour: '#4a463f',

  /** The grille, between the headlamps and under them. */
  grilleWidth: 0.34,
  grilleHeight: 0.13,
  /** How far under the lamps it sits, as a fraction of the body's height. */
  grilleDrop: 0.02,
  grilleColour: '#33302b',

  /** Mirrors, at the front corners of the glasshouse. */
  mirrorWidthM: 0.17,
  mirrorHeightM: 0.08,
  mirrorDepthM: 0.07,
  /** Where along the cabin they stand, as a fraction of the cabin's length. */
  mirrorAlong: 0.46,
  /** How far below the middle of the cabin they hang, as a fraction of it. */
  mirrorDrop: 0.16,
  /**
   * How wide the cabin is where a mirror stands, as a fraction of its
   * widest. The glasshouse pulls in towards the windscreen, and a mirror
   * hung off the widest point floats in the air beside the car.
   */
  mirrorStation: 0.8,

  /**
   * The seam between the doors: a shadow line down the flank, not a black
   * stripe. Two a side, which is a front door and a back door.
   */
  doorSeamWidthM: 0.035,
  doorSeamHeight: 0.66,
  doorSeamShade: 0.7,
  /** Where the two seams fall, as fractions of the body's length. */
  doorSeams: [0.07, -0.19],

  /**
   * How far away a vehicle keeps its small parts, in metres.
   *
   * A rim, a fender, a bumper, a grille, a mirror and four door seams are
   * eighteen of a vehicle's twenty-eight pieces and most of its triangles,
   * and at thirty metres on a phone not one of them is a pixel wide. Past
   * this the body, the glass, the wheels and the lamps carry it, which is
   * the same trick the district plays with its own tiers.
   */
  detailM: 34,
  /** How far the player walks before the parked rows are sorted again. */
  detailStepM: 6,
  /**
   * How far down the Row a parked vehicle is drawn at all, in metres.
   *
   * Past this it is a few pixels of paint behind a row of nearer ones, and
   * the Row is long enough to hold a hundred of them.
   */
  farM: 140,

  /**
   * How much further out the glass stands when only the front of a cabin
   * is glazed. A short band's windscreen is raked harder than a long
   * one's, so it needs a bigger step to clear the paint behind it.
   */
  glassNarrowProud: 2.6,

  /**
   * Roof rails: the two dark bars along the roof of an estate or a
   * four-by-four in `docs/refs/props/sheet-06-vehicles.png`.
   *
   * They are the one mark on that sheet that separates a tall family car
   * from a tall saloon at the distance a player sees one, and they are
   * two more boxes in the trim batch — no material, no draw call. Painted
   * `bumperColour`, which is the dark the sheet gives every piece of trim.
   *
   * Widths in metres, length and station as fractions of the cabin's.
   */
  railWidthM: 0.07,
  railHeightM: 0.06,
  railLength: 0.4,
  /** How far out from the middle each rail sits, as a share of the roof. */
  railAcross: 0.3,
  /**
   * How far back along the cabin the pair is centred, and how high its
   * middle rides, as fractions of the cabin.
   *
   * The cabin is not a box with a flat lid: its roof crowns a little
   * forward of the middle and falls away at both ends, so a rail hung off
   * the box's top corner floats at its back end. Seated a hair under the
   * crown instead, it is bedded into the paint along its whole length and
   * still stands proud of it.
   */
  railAlong: -0.13,
  railSeat: 0.48,
  /**
   * Where the painted roof still is at the middle of a cabin, as a
   * fraction of the cabin's height above its centre. Anything standing on
   * the roof is bedded to this, for the same reason.
   */
  roofSeat: 0.46,

  /**
   * The lamp on a flag car's roof: the amber box on the taxi in
   * `docs/refs/props/sheet-06-vehicles.png`.
   *
   * It carries no word and no sign — a shape on a roof, which is what
   * tells a raccoon across the street that the car he waved at is the one
   * that stops. One more box in the trim batch.
   */
  roofLampWidth: 0.26,
  roofLampLengthM: 0.3,
  roofLampHeightM: 0.13,
  roofLampColour: PALETTE.accent,

  /** A pickup's bed: where it stands, how high and how long. */
  bedAlong: 0.2,
  bedRise: 0.55,
  bedHeight: 0.5,
  bedLength: 0.42,
  bedWallM: 0.09,

  /** A two-wheeler's frame, as fractions of its own body. */
  frameWidth: 0.42,
  barWidthM: 0.62,
  barHeight: 0.24,
  saddleLength: 0.3,
  /** How far a front wheel may turn, in radians. A park, not a handbrake turn. */
  steerMax: 0.42,
  /** How quickly the steer catches up with the road, per second. */
  steerEase: 5,
} as const;

/** What a mass on the road is. The traffic mix picks between them by weight. */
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
  | 'flagcar';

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
    trafficWeight: 7,
    priceMinor: coins(300),
    colours: ['#6f9f8c', '#c86f52', '#3f6f8f', '#e0a53f'],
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
    trafficWeight: 6,
    priceMinor: coins(1_200),
    colours: ['#e4dccb', '#b8577f', '#8aa8c4'],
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
    trafficWeight: 5,
    priceMinor: coins(4_500),
    colours: ['#4e6470', '#c4452f', '#2a2724'],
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
    colours: ['#d9cdbc', '#8aa8c4', '#c86f52', '#6f9f8c', '#e0a53f'],
  },
  {
    id: 'hatchback',
    label: 'Hatchback',
    class: 'city',
    wheels: 4,
    length: 3.9,
    width: 1.7,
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
    colours: ['#bfc9b4', '#7f9a5a', '#cfd6cc', '#c4a98f'],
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
    colours: ['#9aa7b5', '#6f7a68', '#d9cdbc', '#4e6470'],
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
    colours: ['#c4a98f', '#7f9a5a', '#8aa8c4'],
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
    colours: ['#6f7a68', '#2f3a42', '#9a7f62'],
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
    colours: ['#c4452f', '#4e6470', '#d9cdbc'],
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
    colours: ['#e4dccb', '#b8577f', '#5d8f6e'],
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
    colours: ['#9a7f62', '#4e6470', '#e4dccb'],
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
    colours: ['#2a2724', '#3f4a52', '#cfd6cc'],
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
    colours: ['#e0a53f'],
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
  /** Seconds of travel the camera looks ahead by, at full speed. */
  leadSeconds: 1.35,
  /** The most it ever runs ahead, in metres, whatever the vehicle. */
  leadMaxM: 9,
  /** How quickly the lead eases in and out, in milliseconds. */
  leadEaseMs: 420,
  /** Metres above the road the camera aims while driving. */
  aimHeightM: 1.1,
  /**
   * How far below the sim's eye line the driver's own origin is put, in
   * metres.
   *
   * `seatHeight` answers "how high does the driver see from", which is what
   * a camera wants; a rig is placed by its feet. The difference is the
   * depth of a seated raccoon, and without it he stands on the seat with
   * his head through the roof — which is what the first frame of
   * `docs/screens/driving/seated-844x390.png` showed.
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
  } as Readonly<Record<VehicleKindId, string>>,
} as const;
