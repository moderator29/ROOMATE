/**
 * The shape of a designed vehicle, as data (Lane 19).
 *
 * A design is a measured drawing, not a mesh: a side profile, a plan, a
 * glasshouse, where the lamps go and where people sit. The builders in
 * `apps/client/src/world/vehicle/design/` turn it into geometry at three
 * levels of detail, and `anchors.ts` turns it into the anchors Lane 12's
 * driving lifecycle needs (wheels, doors, seats, lights).
 *
 * **Axes.** Metres. Y is up and the road is y = 0. Z runs along the car and
 * the nose points to +Z, as everything in the sim does. X runs across it:
 * +X is the car's left-hand side. The origin is on the road, under the
 * middle of the body's length. `docs/world/VEHICLE-MAKERS.md` §5 is the
 * written contract.
 *
 * **Curves.** A profile is a list of `[z, value]` stations. They may be
 * written in any order; a builder sorts them and passes a smooth curve
 * through them that never overshoots a station (monotone cubic), so a
 * bonnet never grows a bump between two points.
 */

/**
 * The categories the founder listed, in his order (`docs/LANES.md`), with
 * bicycles after the motorbikes (his "no box-shaped motorcycles" note).
 */
export type DesignCategory =
  | 'luxury-saloon'
  | 'executive'
  | 'sports'
  | 'supercar'
  | 'suv'
  | 'family'
  | 'compact'
  | 'hatchback'
  | 'pickup'
  | 'van'
  | 'delivery-van'
  | 'taxi'
  | 'police-car'
  | 'police-van'
  | 'ambulance'
  | 'fire-engine'
  | 'bus'
  | 'motorbike'
  | 'bicycle';

/** A station on a profile: `[z, value]`, both in metres. */
export type ProfilePoint = readonly [number, number];

export interface VehicleDims {
  /** Bumper to bumper. */
  readonly lengthM: number;
  /** Body width, without the mirrors. */
  readonly widthM: number;
  /** Road to the top of the roof. */
  readonly heightM: number;
  /** Where the front axle is, from the middle of the body. */
  readonly frontAxleZ: number;
  /** Axle to axle. */
  readonly wheelbaseM: number;
  /** Tyre centre to tyre centre across the car. */
  readonly trackM: number;
  /** The outside of the tyre. The wheel centre is this high. */
  readonly wheelRadiusM: number;
  /** The rim's lip, so the sidewall is `wheelRadiusM - rimRadiusM` tall. */
  readonly rimRadiusM: number;
  readonly tyreWidthM: number;
  /** How far the arch stands clear of the tyre's tread. */
  readonly archGapM: number;
}

export interface BodyProfile {
  /** The top of the lower body: bumper, bonnet, waist, boot lid. */
  readonly shoulder: readonly ProfilePoint[];
  /** The underside of the body: chin, sill, rear valance. Arches are cut by the builder. */
  readonly floor: readonly ProfilePoint[];
  /** Half the body's width at its widest, along its length. */
  readonly plan: readonly ProfilePoint[];
  /**
   * How square the section is below the waist and above it, as
   * superellipse exponents: 2 is round, 6 is nearly a box.
   */
  readonly lowerSquareness: number;
  readonly upperSquareness: number;
  /** Where the body is widest, as a share of the way from floor to shoulder. */
  readonly waist: number;
  /** How much the flank leans in towards the shoulder, as a share of the half-width. */
  readonly tuck: number;
  /** How much the top of the bonnet and boot crowns at the middle. */
  readonly crownM: number;
  /** A lip round each wheel arch: body colour, black plastic, or none. */
  readonly archLip: 'paint' | 'black' | 'none';
}

/**
 * The glasshouse: windscreen, roof, rear screen and side glass, standing on
 * the body's shoulder between `cowlZ` and `tailZ`.
 */
export interface CabinProfile {
  /** Where the windscreen meets the bonnet. */
  readonly cowlZ: number;
  /** Where the windscreen meets the roof. */
  readonly screenTopZ: number;
  /** Where the roof meets the rear screen (or the tailgate glass). */
  readonly roofRearZ: number;
  /** Where the rear screen meets the boot or the tail. */
  readonly tailZ: number;
  /** The highest point of the roof. */
  readonly roofY: number;
  /** How much the roof falls from front to back. */
  readonly roofDropM: number;
  /** Half the roof's width (the glasshouse leans in to it). */
  readonly roofHalfWidthM: number;
  /** How far in from the shoulder's edge the side glass stands, at its foot. */
  readonly sillInsetM: number;
  /**
   * Pillars down the side glass, behind the windscreen's own: `z` is the
   * pillar's middle. The B-pillar first; a quarter-light pillar after it.
   */
  readonly pillars: readonly { readonly z: number; readonly widthM: number }[];
  /**
   * What fills the side behind the last pillar: glass (a quarter light) or
   * paint (a formal, closed rear pillar).
   */
  readonly rearQuarter: 'glass' | 'paint';
  /** The cabin floor, where the seats are bolted. */
  readonly floorY: number;
  /** The trim round the side glass. */
  readonly windowTrim: 'chrome' | 'black';
}

/**
 * A lamp, in front (or rear) view: the left-hand lamp, mirrored for the
 * right. `x` is the lamp's outer edge from the middle, `y` its centre.
 */
export interface LampBox {
  readonly x: number;
  readonly y: number;
  readonly widthM: number;
  readonly heightM: number;
}

export interface LampLayout {
  readonly head: LampBox;
  readonly tail: LampBox;
  /** A thin light bar joining the two tail lamps across the boot. */
  readonly tailBar: boolean;
  /** The grille in front view: half-width, bottom and top. */
  readonly grille: { readonly halfWidthM: number; readonly bottomY: number; readonly topY: number };
  /** The lower intake under the grille, if any: half-width, bottom and top. */
  readonly intake: {
    readonly halfWidthM: number;
    readonly bottomY: number;
    readonly topY: number;
  } | null;
  /** Where the number plates sit (centre heights). */
  readonly plateFrontY: number;
  readonly plateRearY: number;
}

export interface SeatRow {
  /** The seat's hip point along the car. */
  readonly z: number;
  /** Two buckets, or a bench for three. */
  readonly kind: 'pair' | 'bench';
}

export interface DoorLayout {
  /** Door edges along the side, front to back: each door runs between two. */
  readonly seams: readonly number[];
  /** How the doors open. */
  readonly opening: 'swing' | 'scissor' | 'slide' | 'none';
}

export interface VehicleDesign {
  /** Unique and stable: `<maker>-<model>`. */
  readonly id: string;
  /** A vehicle maker id from the brand bible (`content/brands/makers.ts`). */
  readonly maker: string;
  /** The model's own name, ours. */
  readonly name: string;
  readonly category: DesignCategory;
  /** One line for the dealer's card, twelve words or fewer. */
  readonly blurb: string;
  /** Which side the driver sits on. */
  readonly driverSide: 'left' | 'right';
  readonly dims: VehicleDims;
  readonly body: BodyProfile;
  readonly cabin: CabinProfile;
  readonly lamps: LampLayout;
  readonly seats: readonly SeatRow[];
  readonly doors: DoorLayout;
  /** A pickup's open load bed, along the car: drawn dark and open from above. */
  readonly bed?: { readonly fromZ: number; readonly toZ: number };
  /** A lit sign on the roof: the taxi's. */
  readonly roofSign?: boolean;
}

/**
 * The triangle budget at each level of detail (Lane 19, recorded in
 * `docs/DECISIONS.md`, 14 December late night).
 *
 * `near` is drawn only inside `nearM` of the camera: the player's own car,
 * the showroom, the car the camera is beside. `mid` carries a street.
 * `far` is the silhouette, lamps and wheels, under the 800 the vehicle
 * design set for every far model.
 */
export const VEHICLE_LOD = {
  near: { maxTriangles: 16_000, toM: 14 },
  mid: { maxTriangles: 4_000, toM: 45 },
  far: { maxTriangles: 800 },
} as const;
