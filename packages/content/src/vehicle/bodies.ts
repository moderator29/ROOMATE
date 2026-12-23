/**
 * What every vehicle looks like, as data: the fleet's design sheet.
 *
 * The founder's bar (`docs/QUALITY-BAR.md` §7, the master directive §6):
 * "cars that look like cars: glossy paint, real wheels, lights,
 * reflections", every category with "a distinctive silhouette, proportions,
 * wheels, lights, windows", and never "the same body shape recoloured".
 *
 * So a car here is not a box and a cabin. It is a side view (the line of the
 * roof, bonnet and boot from nose to tail), a sill line, a window line, a
 * plan view that rounds the corners in, and where the glass, the pillars,
 * the lamps and the grille sit on that surface. The client lofts one smooth
 * shell through those lines (`apps/client/src/world/vehicle/geometry`), so
 * the windscreen is the same surface as the bonnet, the arches are cut out
 * of the flank rather than painted on, and a lamp wraps round the corner of
 * the body the way a real one does.
 *
 * Every line is ours. No maker's grille, no badge, no real model's
 * proportions: the categories are generic (a saloon, a hatch, an estate)
 * and each design names a feeling, never a car. The naming guard fails the
 * build if a real maker is named anywhere in the repository.
 *
 * Units: metres. `u` runs along the vehicle, 0 at the nose and 1 at the
 * tail. Heights are above the road. A lamp's `x` is a share of the body's
 * half width at that point, 0 on the centre line and 1 at the flank.
 */

import type { VehicleKindId } from '../transit/vehicles.js';

/** One point of a line drawn along the vehicle: `[u, height in metres]`. */
export type LinePoint = readonly [number, number];

/** A span along the vehicle, as `[from u, to u]`. */
export type Span = readonly [number, number];

/** What a lamp is for, which decides when it lights. */
export type LampRole = 'head' | 'tail' | 'indicator' | 'reverse' | 'sign';

/**
 * A patch of the body's own surface that is a lamp lens.
 *
 * Measured from the nose or from the tail, so one patch reads the same on a
 * short car and a long one. The lens is the body surface itself, lifted a
 * hair off it, which is why a headlamp wraps round the wing instead of being
 * a sticker on the front.
 */
export interface LampPatch {
  readonly role: LampRole;
  readonly from: 'nose' | 'tail';
  /** How far in from that end, as a share of the length. */
  readonly depth: Span;
  /** Heights, in metres. */
  readonly height: Span;
  /** Across, as shares of the half width. */
  readonly across: Span;
}

/** A dark patch on the surface: a grille, an intake, a vent. */
export interface TrimPatch {
  readonly from: 'nose' | 'tail';
  readonly depth: Span;
  readonly height: Span;
  readonly across: Span;
  /** The colour of the patch. */
  readonly colour: string;
}

/**
 * How the back of the car ends, which sets the line after the roof.
 *
 * - `notch`: a saloon's separate boot: the rear window falls to a deck.
 * - `hatch`: a steep rear window that is the whole tailgate.
 * - `estate`: the roof runs on to a near-upright tail.
 * - `fastback`: one long slope from the roof to a short deck.
 * - `bed`: a pickup's cab ends upright, then a load bed at rail height.
 * - `box`: a van or a bus, upright at the back.
 */
export type TailStyle = 'notch' | 'hatch' | 'estate' | 'fastback' | 'bed' | 'box';

/** Which wheels it wears. Instanced: the rim finish is the instance colour. */
export type RimFinish = 'alloy' | 'graphite' | 'steel';

export interface CarBody {
  readonly frame: 'car';
  /** Top of the roof. */
  readonly roofM: number;
  /** The underside between the wheels. */
  readonly sillM: number;
  /** The underside at the very nose and tail: bumpers sit higher than sills. */
  readonly bumperM: readonly [front: number, rear: number];
  /** Top of the nose at the very front, and of the bonnet at the windscreen. */
  readonly noseM: number;
  readonly bonnetM: number;
  /** Base of the windscreen, front and back of the flat of the roof. */
  readonly cowl: number;
  readonly roofFront: number;
  readonly roofBack: number;
  readonly tail: TailStyle;
  /**
   * Where the boot deck starts and how high it is: a saloon's boot, a
   * fastback's short deck, a pickup's bed rail. Unused by `hatch`,
   * `estate` and `box`.
   */
  readonly deck: { readonly at: number; readonly heightM: number } | null;
  /** Top of the very tail. */
  readonly tailM: number;
  /** The window line, at the windscreen and at the back of the side glass. */
  readonly beltM: readonly [front: number, rear: number];
  /** Where the side windows run, and the pillars that break them. */
  readonly sideGlass: Span;
  readonly pillars: readonly Span[];
  /** Where the rear window ends, going back from `roofBack`. */
  readonly rearGlassEnd: number;
  /**
   * How much the glasshouse leans in, in metres per metre of height. A
   * saloon's side windows lean; a van's barely do.
   */
  readonly tumble: number;
  /** Corner radii: the sill, the shoulder under the windows, the roof edge. */
  readonly round: {
    readonly bottom: number;
    readonly shoulder: number;
    readonly roof: number;
  };
  /**
   * The plan view: how far in from each end the corners start to round,
   * as a share of the length, and how wide the very tip is as a share of
   * the full width.
   */
  readonly plan: {
    readonly noseRound: number;
    readonly tailRound: number;
    readonly noseWidth: number;
    readonly tailWidth: number;
  };
  /** How far the wheel arches flare past the flank, in metres. */
  readonly archFlareM: number;
  /** Dark plastic along the bottom of the body, up to this height. Zero for none. */
  readonly claddingM: number;
  /** Door gaps, as positions along the vehicle. */
  readonly seams: readonly number[];
  /**
   * How a raccoon gets in, and where it sits. The doors here are the ones
   * down each flank, front first, the same on both sides; a bus's
   * passenger doors are `extras.doors`. `slidingDoor` is a van's load door,
   * on the right (kerb) flank only. `rearSeats` is the back row: none, or
   * two places on a bench.
   */
  readonly access: {
    readonly sideDoors: readonly Span[];
    readonly slidingDoor?: Span;
    readonly rearSeats: 0 | 2;
  };
  readonly lamps: readonly LampPatch[];
  readonly trim: readonly TrimPatch[];
  readonly rim: RimFinish;
  /** Tyre width, in metres. */
  readonly tyreM: number;
  readonly extras: {
    /** Two bars along the roof. */
    readonly roofRails?: boolean;
    /** A lamp box on the roof that says the car is for hire. No word on it. */
    readonly roofSign?: boolean;
    /** A pickup's bed, covered, from the cab back to the tail. */
    readonly bedCover?: Span;
    /** A load box behind a cab, painted the box colour, from this point back. */
    readonly cargoFrom?: number;
    /** Glazed doors that run down nearly to the floor: a bus's. */
    readonly doors?: readonly Span[];
    /** A lip on the boot lid. */
    readonly spoiler?: boolean;
  };
}

/** Two wheels: drawn from tubes and small shells rather than lofted. */
export interface TwoWheelBody {
  readonly frame: 'bicycle' | 'scooter' | 'motorcycle';
  /** Where the axles are, along the vehicle from its middle, in metres. */
  readonly axleM: number;
  readonly tyreM: number;
  readonly rim: RimFinish | 'spoked';
}

export type VehicleBody = CarBody | TwoWheelBody;

/** Common lamp layouts, so every design does not restate a headlamp. */
function headlamps(heightLow: number, heightHigh: number, inner = 0.48): LampPatch {
  return {
    role: 'head',
    from: 'nose',
    depth: [0, 0.05],
    height: [heightLow, heightHigh],
    across: [inner, 1.02],
  };
}

function frontIndicators(heightLow: number, heightHigh: number): LampPatch {
  return {
    role: 'indicator',
    from: 'nose',
    depth: [0, 0.035],
    height: [heightLow, heightHigh],
    across: [0.78, 1.02],
  };
}

function tailLamps(heightLow: number, heightHigh: number, inner = 0.5): LampPatch {
  return {
    role: 'tail',
    from: 'tail',
    depth: [0, 0.04],
    height: [heightLow, heightHigh],
    across: [inner, 1.02],
  };
}

function rearIndicators(heightLow: number, heightHigh: number): LampPatch {
  return {
    role: 'indicator',
    from: 'tail',
    depth: [0, 0.03],
    height: [heightLow, heightHigh],
    across: [0.8, 1.02],
  };
}

function reverseLamps(heightLow: number, heightHigh: number): LampPatch {
  return {
    role: 'reverse',
    from: 'tail',
    depth: [0, 0.02],
    height: [heightLow, heightHigh],
    across: [0.36, 0.48],
  };
}

const GRILLE = '#16181b';
const INTAKE = '#202327';

/** The grille in the middle of the nose, and the intake under it. */
function grille(low: number, high: number, across = 0.42): TrimPatch {
  return {
    from: 'nose',
    depth: [0, 0.02],
    height: [low, high],
    across: [0, across],
    colour: GRILLE,
  };
}

function intake(low: number, high: number, across = 0.62): TrimPatch {
  return {
    from: 'nose',
    depth: [0, 0.02],
    height: [low, high],
    across: [0, across],
    colour: INTAKE,
  };
}

/**
 * The car designs, kind by kind.
 *
 * Each is described by what makes it that kind, in the plainest terms a
 * designer would use: the compact is short and upright, the coupe is long
 * in the bonnet and low in the roof, the four-by-four sits high on big
 * wheels with dark cladding round its skirts.
 */
export const VEHICLE_BODIES: Readonly<Record<VehicleKindId, VehicleBody>> = {
  /** Diamond frame, thin tyres, upright bars. */
  bicycle: { frame: 'bicycle', axleM: 0.53, tyreM: 0.045, rim: 'spoked' },
  /** Step-through: a front shield, a flat floor, a rounded tail. */
  scooter: { frame: 'scooter', axleM: 0.6, tyreM: 0.11, rim: 'alloy' },
  /** A tank between the knees, an engine under it, a short tail. */
  motorcycle: { frame: 'motorcycle', axleM: 0.72, tyreM: 0.15, rim: 'graphite' },

  /** Short, tall and upright: a city runabout with a near-vertical hatch. */
  compact: {
    frame: 'car',
    roofM: 1.52,
    sillM: 0.17,
    bumperM: [0.3, 0.34],
    noseM: 0.66,
    bonnetM: 0.9,
    cowl: 0.21,
    roofFront: 0.4,
    roofBack: 0.86,
    tail: 'hatch',
    deck: null,
    tailM: 1.08,
    beltM: [0.92, 0.98],
    sideGlass: [0.22, 0.88],
    pillars: [[0.53, 0.55]],
    rearGlassEnd: 0.965,
    tumble: 0.26,
    round: { bottom: 0.1, shoulder: 0.05, roof: 0.1 },
    plan: { noseRound: 0.07, tailRound: 0.05, noseWidth: 0.8, tailWidth: 0.86 },
    archFlareM: 0.012,
    claddingM: 0.3,
    seams: [0.3, 0.54, 0.95],
    access: {
      sideDoors: [
        [0.3, 0.54],
        [0.54, 0.82],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.56, 0.7),
      frontIndicators(0.5, 0.56),
      tailLamps(0.86, 1.04, 0.62),
      rearIndicators(0.8, 0.86),
      reverseLamps(0.5, 0.56),
    ],
    trim: [grille(0.48, 0.58, 0.4), intake(0.31, 0.37)],
    rim: 'steel',
    tyreM: 0.19,
    extras: {},
  },

  /** A five-door hatch: a crisp shoulder and a raked tailgate. */
  hatchback: {
    frame: 'car',
    roofM: 1.46,
    sillM: 0.16,
    bumperM: [0.28, 0.32],
    noseM: 0.62,
    bonnetM: 0.86,
    cowl: 0.25,
    roofFront: 0.43,
    roofBack: 0.8,
    tail: 'hatch',
    deck: null,
    tailM: 1.02,
    beltM: [0.9, 0.99],
    sideGlass: [0.26, 0.86],
    pillars: [[0.555, 0.575]],
    rearGlassEnd: 0.95,
    tumble: 0.3,
    round: { bottom: 0.1, shoulder: 0.04, roof: 0.09 },
    plan: { noseRound: 0.08, tailRound: 0.06, noseWidth: 0.78, tailWidth: 0.84 },
    archFlareM: 0.018,
    claddingM: 0,
    seams: [0.33, 0.565, 0.93],
    access: {
      sideDoors: [
        [0.33, 0.565],
        [0.565, 0.82],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.52, 0.66),
      frontIndicators(0.46, 0.52),
      tailLamps(0.84, 0.98, 0.56),
      rearIndicators(0.78, 0.84),
      reverseLamps(0.48, 0.54),
    ],
    trim: [grille(0.44, 0.54, 0.46), intake(0.29, 0.35)],
    rim: 'alloy',
    tyreM: 0.2,
    extras: {},
  },

  /** A three-box saloon: long and calm, with its own boot. */
  sedan: {
    frame: 'car',
    roofM: 1.44,
    sillM: 0.16,
    bumperM: [0.28, 0.32],
    noseM: 0.6,
    bonnetM: 0.84,
    cowl: 0.28,
    roofFront: 0.45,
    roofBack: 0.7,
    tail: 'notch',
    deck: { at: 0.835, heightM: 1.0 },
    tailM: 0.95,
    beltM: [0.9, 0.99],
    sideGlass: [0.29, 0.8],
    pillars: [[0.555, 0.572]],
    rearGlassEnd: 0.83,
    tumble: 0.32,
    round: { bottom: 0.1, shoulder: 0.04, roof: 0.09 },
    plan: { noseRound: 0.07, tailRound: 0.06, noseWidth: 0.8, tailWidth: 0.82 },
    archFlareM: 0.015,
    claddingM: 0,
    seams: [0.35, 0.565, 0.84],
    access: {
      sideDoors: [
        [0.35, 0.565],
        [0.565, 0.8],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.5, 0.64, 0.5),
      frontIndicators(0.44, 0.5),
      tailLamps(0.8, 0.93, 0.52),
      rearIndicators(0.76, 0.8),
      reverseLamps(0.47, 0.53),
    ],
    trim: [grille(0.42, 0.52, 0.44), intake(0.29, 0.33)],
    rim: 'alloy',
    tyreM: 0.21,
    extras: {},
  },

  /** An estate: the roof runs on over the luggage, rails on top. */
  family: {
    frame: 'car',
    roofM: 1.5,
    sillM: 0.17,
    bumperM: [0.29, 0.32],
    noseM: 0.62,
    bonnetM: 0.86,
    cowl: 0.27,
    roofFront: 0.44,
    roofBack: 0.93,
    tail: 'estate',
    deck: null,
    tailM: 1.06,
    beltM: [0.92, 1.0],
    sideGlass: [0.28, 0.91],
    pillars: [
      [0.54, 0.556],
      [0.775, 0.79],
    ],
    rearGlassEnd: 0.985,
    tumble: 0.28,
    round: { bottom: 0.1, shoulder: 0.04, roof: 0.09 },
    plan: { noseRound: 0.07, tailRound: 0.045, noseWidth: 0.8, tailWidth: 0.86 },
    archFlareM: 0.015,
    claddingM: 0,
    seams: [0.34, 0.55, 0.97],
    access: {
      sideDoors: [
        [0.34, 0.548],
        [0.548, 0.775],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.52, 0.66),
      frontIndicators(0.46, 0.52),
      tailLamps(0.86, 1.02, 0.6),
      rearIndicators(0.8, 0.86),
      reverseLamps(0.5, 0.56),
    ],
    trim: [grille(0.44, 0.54, 0.44), intake(0.3, 0.35)],
    rim: 'alloy',
    tyreM: 0.21,
    extras: { roofRails: true },
  },

  /** A four-by-four: high on big wheels, cladding round the skirts. */
  suv: {
    frame: 'car',
    roofM: 1.72,
    sillM: 0.24,
    bumperM: [0.38, 0.42],
    noseM: 0.8,
    bonnetM: 1.04,
    cowl: 0.27,
    roofFront: 0.43,
    roofBack: 0.91,
    tail: 'estate',
    deck: null,
    tailM: 1.24,
    beltM: [1.1, 1.15],
    sideGlass: [0.28, 0.89],
    pillars: [
      [0.545, 0.565],
      [0.77, 0.785],
    ],
    rearGlassEnd: 0.98,
    tumble: 0.24,
    round: { bottom: 0.12, shoulder: 0.05, roof: 0.1 },
    plan: { noseRound: 0.07, tailRound: 0.05, noseWidth: 0.82, tailWidth: 0.88 },
    archFlareM: 0.03,
    claddingM: 0.5,
    seams: [0.33, 0.555, 0.965],
    access: {
      sideDoors: [
        [0.33, 0.555],
        [0.555, 0.77],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.7, 0.84),
      frontIndicators(0.64, 0.7),
      tailLamps(1.02, 1.18, 0.6),
      rearIndicators(0.94, 1.0),
      reverseLamps(0.6, 0.66),
    ],
    trim: [grille(0.56, 0.72, 0.5), intake(0.4, 0.47)],
    rim: 'graphite',
    tyreM: 0.24,
    extras: { roofRails: true },
  },

  /** The big one: square-shouldered, upright nose, a long flat roof. */
  'large-suv': {
    frame: 'car',
    roofM: 1.86,
    sillM: 0.27,
    bumperM: [0.42, 0.46],
    noseM: 0.92,
    bonnetM: 1.14,
    cowl: 0.28,
    roofFront: 0.42,
    roofBack: 0.94,
    tail: 'estate',
    deck: null,
    tailM: 1.36,
    beltM: [1.2, 1.22],
    sideGlass: [0.29, 0.92],
    pillars: [
      [0.53, 0.55],
      [0.76, 0.775],
    ],
    rearGlassEnd: 0.985,
    tumble: 0.16,
    round: { bottom: 0.12, shoulder: 0.04, roof: 0.08 },
    plan: { noseRound: 0.05, tailRound: 0.04, noseWidth: 0.86, tailWidth: 0.9 },
    archFlareM: 0.025,
    claddingM: 0.44,
    seams: [0.33, 0.54, 0.97],
    access: {
      sideDoors: [
        [0.33, 0.54],
        [0.54, 0.76],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.82, 0.96, 0.56),
      frontIndicators(0.74, 0.82),
      tailLamps(1.14, 1.3, 0.66),
      rearIndicators(1.04, 1.1),
      reverseLamps(0.66, 0.72),
    ],
    trim: [grille(0.58, 0.84, 0.54), intake(0.44, 0.5)],
    rim: 'graphite',
    tyreM: 0.26,
    extras: { roofRails: true },
  },

  /** A crew-cab pickup: tall nose, upright cab, a covered bed. */
  pickup: {
    frame: 'car',
    roofM: 1.84,
    sillM: 0.28,
    bumperM: [0.44, 0.5],
    noseM: 0.94,
    bonnetM: 1.14,
    cowl: 0.25,
    roofFront: 0.37,
    roofBack: 0.555,
    tail: 'bed',
    deck: { at: 0.58, heightM: 1.14 },
    tailM: 1.12,
    beltM: [1.2, 1.22],
    sideGlass: [0.26, 0.55],
    pillars: [[0.415, 0.43]],
    rearGlassEnd: 0.575,
    tumble: 0.14,
    round: { bottom: 0.1, shoulder: 0.03, roof: 0.07 },
    plan: { noseRound: 0.04, tailRound: 0.02, noseWidth: 0.88, tailWidth: 0.95 },
    archFlareM: 0.04,
    claddingM: 0.48,
    seams: [0.27, 0.425, 0.575, 0.985],
    access: {
      sideDoors: [
        [0.27, 0.425],
        [0.425, 0.575],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.84, 0.98, 0.56),
      frontIndicators(0.78, 0.84),
      tailLamps(0.86, 1.08, 0.84),
      reverseLamps(0.7, 0.76),
    ],
    trim: [grille(0.6, 0.9, 0.56), intake(0.46, 0.52)],
    rim: 'steel',
    tyreM: 0.26,
    extras: { bedCover: [0.585, 0.985] },
  },

  /** A panel van: short nose, tall box, glass only round the cab. */
  van: {
    frame: 'car',
    roofM: 2.24,
    sillM: 0.24,
    bumperM: [0.36, 0.4],
    noseM: 0.78,
    bonnetM: 1.1,
    cowl: 0.13,
    roofFront: 0.31,
    roofBack: 0.985,
    tail: 'box',
    deck: null,
    tailM: 2.16,
    beltM: [1.16, 1.16],
    sideGlass: [0.14, 0.3],
    pillars: [],
    rearGlassEnd: 0,
    tumble: 0.05,
    round: { bottom: 0.1, shoulder: 0.02, roof: 0.12 },
    plan: { noseRound: 0.06, tailRound: 0.02, noseWidth: 0.82, tailWidth: 0.96 },
    archFlareM: 0.015,
    claddingM: 0.4,
    seams: [0.305, 0.34, 0.6, 0.985],
    access: { sideDoors: [[0.13, 0.305]], slidingDoor: [0.34, 0.6], rearSeats: 0 },
    lamps: [
      headlamps(0.7, 0.86, 0.54),
      frontIndicators(0.64, 0.7),
      tailLamps(0.6, 1.0, 0.86),
      reverseLamps(0.44, 0.52),
    ],
    trim: [grille(0.54, 0.72, 0.5), intake(0.4, 0.45)],
    rim: 'steel',
    tyreM: 0.22,
    extras: {},
  },

  /** A box lorry: a flat-fronted cab and a tall load box behind it. */
  delivery: {
    frame: 'car',
    roofM: 2.55,
    sillM: 0.48,
    bumperM: [0.4, 0.62],
    noseM: 1.18,
    bonnetM: 1.32,
    cowl: 0.035,
    roofFront: 0.11,
    roofBack: 0.27,
    tail: 'box',
    deck: { at: 0.29, heightM: 3.1 },
    tailM: 3.08,
    beltM: [1.4, 1.4],
    sideGlass: [0.045, 0.24],
    pillars: [],
    rearGlassEnd: 0,
    tumble: 0.04,
    round: { bottom: 0.08, shoulder: 0.02, roof: 0.1 },
    plan: { noseRound: 0.035, tailRound: 0.01, noseWidth: 0.86, tailWidth: 0.98 },
    archFlareM: 0.02,
    claddingM: 0.62,
    seams: [0.1, 0.27, 0.295, 0.99],
    access: { sideDoors: [[0.06, 0.27]], rearSeats: 0 },
    lamps: [
      headlamps(0.62, 0.76, 0.6),
      frontIndicators(0.54, 0.6),
      tailLamps(0.7, 0.9, 0.8),
      reverseLamps(0.7, 0.9),
    ],
    trim: [grille(0.8, 1.1, 0.6), intake(0.44, 0.56, 0.8)],
    rim: 'steel',
    tyreM: 0.26,
    extras: { cargoFrom: 0.285 },
  },

  /** The Loop's coach: long, glazed nearly end to end, a door at the front. */
  coach: {
    frame: 'car',
    roofM: 3.1,
    sillM: 0.36,
    bumperM: [0.4, 0.46],
    noseM: 1.0,
    bonnetM: 1.06,
    cowl: 0.003,
    roofFront: 0.04,
    roofBack: 0.985,
    tail: 'box',
    deck: null,
    tailM: 3.0,
    beltM: [1.12, 1.18],
    sideGlass: [0.02, 0.96],
    pillars: [
      [0.17, 0.18],
      [0.31, 0.32],
      [0.45, 0.46],
      [0.59, 0.6],
      [0.73, 0.74],
      [0.87, 0.88],
    ],
    rearGlassEnd: 0.996,
    tumble: 0.02,
    round: { bottom: 0.08, shoulder: 0.02, roof: 0.16 },
    plan: { noseRound: 0.02, tailRound: 0.012, noseWidth: 0.9, tailWidth: 0.94 },
    archFlareM: 0.01,
    claddingM: 0.5,
    seams: [],
    access: { sideDoors: [], rearSeats: 0 },
    lamps: [
      headlamps(0.52, 0.66, 0.6),
      frontIndicators(0.44, 0.5),
      tailLamps(0.62, 1.0, 0.84),
      { role: 'sign', from: 'nose', depth: [0, 0.045], height: [2.66, 2.88], across: [0, 0.7] },
    ],
    trim: [grille(0.5, 0.86, 0.5)],
    rim: 'steel',
    tyreM: 0.3,
    extras: { doors: [[0.035, 0.11]] },
  },

  /** The Flag's taxi: a saloon in the Flag's gold, with a lamp on its roof. */
  flagcar: {
    frame: 'car',
    roofM: 1.46,
    sillM: 0.16,
    bumperM: [0.28, 0.32],
    noseM: 0.62,
    bonnetM: 0.85,
    cowl: 0.27,
    roofFront: 0.44,
    roofBack: 0.71,
    tail: 'notch',
    deck: { at: 0.84, heightM: 1.0 },
    tailM: 0.96,
    beltM: [0.91, 0.99],
    sideGlass: [0.28, 0.81],
    pillars: [[0.55, 0.567]],
    rearGlassEnd: 0.835,
    tumble: 0.3,
    round: { bottom: 0.1, shoulder: 0.05, roof: 0.1 },
    plan: { noseRound: 0.075, tailRound: 0.06, noseWidth: 0.8, tailWidth: 0.82 },
    archFlareM: 0.012,
    claddingM: 0.3,
    seams: [0.34, 0.56, 0.845],
    access: {
      sideDoors: [
        [0.34, 0.56],
        [0.56, 0.8],
      ],
      rearSeats: 2,
    },
    lamps: [
      headlamps(0.52, 0.66, 0.52),
      frontIndicators(0.46, 0.52),
      tailLamps(0.8, 0.94, 0.5),
      rearIndicators(0.76, 0.8),
      reverseLamps(0.47, 0.53),
    ],
    trim: [grille(0.44, 0.54, 0.44), intake(0.3, 0.35)],
    rim: 'steel',
    tyreM: 0.2,
    extras: { roofSign: true },
  },

  /** A sports coupe: a long bonnet, a low glasshouse set back, a short tail. */
  coupe: {
    frame: 'car',
    roofM: 1.24,
    sillM: 0.12,
    bumperM: [0.18, 0.26],
    noseM: 0.5,
    bonnetM: 0.76,
    cowl: 0.37,
    roofFront: 0.53,
    roofBack: 0.65,
    tail: 'fastback',
    deck: { at: 0.885, heightM: 0.9 },
    tailM: 0.86,
    beltM: [0.82, 0.9],
    sideGlass: [0.38, 0.78],
    pillars: [],
    rearGlassEnd: 0.88,
    tumble: 0.5,
    round: { bottom: 0.08, shoulder: 0.06, roof: 0.1 },
    plan: { noseRound: 0.1, tailRound: 0.07, noseWidth: 0.72, tailWidth: 0.8 },
    archFlareM: 0.05,
    claddingM: 0,
    seams: [0.64],
    access: { sideDoors: [[0.37, 0.64]], rearSeats: 0 },
    lamps: [
      headlamps(0.42, 0.55, 0.56),
      frontIndicators(0.36, 0.42),
      { role: 'tail', from: 'tail', depth: [0, 0.03], height: [0.76, 0.83], across: [0, 1.02] },
      reverseLamps(0.42, 0.48),
    ],
    trim: [intake(0.2, 0.36, 0.7)],
    rim: 'graphite',
    tyreM: 0.26,
    extras: { spoiler: true },
  },

  /** A city bus: very long, low floor, a wall of glass, two doors. */
  'city-bus': {
    frame: 'car',
    roofM: 3.0,
    sillM: 0.3,
    bumperM: [0.34, 0.4],
    noseM: 0.96,
    bonnetM: 1.0,
    cowl: 0.002,
    roofFront: 0.025,
    roofBack: 0.99,
    tail: 'box',
    deck: null,
    tailM: 2.9,
    beltM: [1.02, 1.08],
    sideGlass: [0.012, 0.965],
    pillars: [
      [0.12, 0.126],
      [0.26, 0.266],
      [0.38, 0.386],
      [0.5, 0.506],
      [0.62, 0.626],
      [0.74, 0.746],
      [0.86, 0.866],
    ],
    rearGlassEnd: 0.997,
    tumble: 0.01,
    round: { bottom: 0.06, shoulder: 0.02, roof: 0.14 },
    plan: { noseRound: 0.012, tailRound: 0.008, noseWidth: 0.92, tailWidth: 0.94 },
    archFlareM: 0.008,
    claddingM: 0.42,
    seams: [],
    access: { sideDoors: [], rearSeats: 0 },
    lamps: [
      headlamps(0.46, 0.6, 0.62),
      frontIndicators(0.4, 0.45),
      tailLamps(0.6, 1.1, 0.84),
      { role: 'sign', from: 'nose', depth: [0, 0.03], height: [2.6, 2.84], across: [0, 0.76] },
    ],
    trim: [grille(0.46, 0.8, 0.5)],
    rim: 'steel',
    tyreM: 0.3,
    extras: {
      doors: [
        [0.018, 0.1],
        [0.44, 0.52],
      ],
    },
  },
};

/** The design of one kind. */
export function vehicleBody(id: VehicleKindId): VehicleBody {
  return VEHICLE_BODIES[id];
}

/**
 * How the fleet is drawn: finish, lamps and distances.
 *
 * Paint is a clearcoat over a base, which is the one material property that
 * separates a car from a toy in a street frame (`docs/QUALITY-BAR.md` §7).
 * Lamps are dim lenses by day and lit at night; brake lamps flare when a
 * vehicle slows. Two levels of detail: the near shell, and a coarse one
 * past `detailM` that keeps the silhouette and drops the small parts.
 */
export const VEHICLE_LOOK = {
  paint: { roughness: 0.32, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.06 },
  /**
   * The paint darkens towards the sill, as a real body does in the shade of
   * its own flanks: `share` of the colour at the sill, full by `fadeM` above
   * it. Near to only.
   */
  lowerShade: { share: 0.78, fadeM: 0.42 },
  /** Shut lines round the bonnet and the boot lid, as shares of the length. */
  shutLine: { halfWidth: 0.0022, inset: 0.012 },
  /** Bumpers, grilles, mirrors' undersides: a satin plastic. */
  trim: { roughness: 0.62, metalness: 0.1 },
  glass: { colour: '#0d1418', opacity: 0.78, roughness: 0.04 },
  /** The paint every cabin is lined with, seen through the glass. */
  interior: { lining: '#2a2b2e', seat: '#1d1e21', dash: '#141518' },
  /** Lens colours, lit. Off, each is shown at its `offShare`. */
  lamps: {
    head: '#eef3f8',
    tail: '#ff2a1c',
    indicator: '#ffa21a',
    reverse: '#f4f6ff',
    sign: '#ffcf5a',
    headOffShare: 0.55,
    tailOffShare: 0.28,
    indicatorOffShare: 0.32,
    reverseOffShare: 0.4,
  },
  /** Lamp levels, 0 to 1, for each state the traffic can be in. */
  levels: {
    headDay: 0.25,
    headNight: 1,
    tailDay: 0,
    tailNight: 0.55,
    brake: 1,
  },
  /**
   * The light a vehicle throws on the road: a warm fan ahead of the
   * headlamps and a red wash behind the tails, in metres, with how strongly
   * each adds to the tarmac at full lamp. Only the share of a lamp's level
   * above `from` lights the road, so daytime running lamps throw nothing.
   */
  pools: {
    head: '#ffe3b8',
    tail: '#ff3a24',
    headLengthM: 8,
    headWidthM: 4.2,
    tailLengthM: 2.6,
    tailWidthM: 2.4,
    headStrength: 0.45,
    tailStrength: 0.6,
    from: 0.3,
  },
  /** An indicator's blink: on for half of each period, in seconds. */
  blinkSeconds: 0.75,
  /** Rim finishes, as the instance colour of the wheel. */
  rims: { alloy: '#c3c6ca', graphite: '#3a3d42', steel: '#8e9298', spoked: '#c9ccd0' },
  /** Past this, in metres, a vehicle is drawn with its coarse shell. */
  detailM: 38,
  /**
   * A wheel is drawn as built this near the lens, and past it without its
   * tread, its sidewall's rib or what is behind its spokes: at eight metres it
   * is forty points across on a phone. Two scooters' wheels were ten thousand
   * triangles.
   */
  wheelM: 8,
  /** Past this it is not drawn at all. */
  farM: 160,
  /** The soft shadow on the road under every vehicle, as a share of its size. */
  shadow: { lengthShare: 1.12, widthShare: 1.18, opacity: 0.62 },
  /** Which hours the lamps are on, the sim hours of dusk and dawn. */
  lightsOnHour: 18.5,
  lightsOffHour: 6.75,
} as const;

/** Whether a vehicle's lamps are on at this sim hour. */
export function lampsOnAt(hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return h >= VEHICLE_LOOK.lightsOnHour || h < VEHICLE_LOOK.lightsOffHour;
}
