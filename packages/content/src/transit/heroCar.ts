/**
 * The hero car (Lane D, 15 December 2026): the one car the films and the
 * player get into. A five-door compact hatchback, from the Ace '11 model
 * (CC BY 4.0) refined by `tools/world/refine-hero-car.ts` into a shell and
 * four hinged doors, with a full cabin built in code.
 *
 * Every number here is in the car's own frame after `scale`: metres, nose
 * to +Z, the driver's side (left) to +X, the road at y = 0.
 */

/** Served from `apps/client/public`, streamed after the first screen. */
export const HERO_CAR_URL = '/assets/library/vehicles/hero-car.glb';

export const HERO_DOORS = ['fl', 'fr', 'rl', 'rr'] as const;
export type HeroDoor = (typeof HERO_DOORS)[number];

export const HERO_SEATS = ['driver', 'front', 'rearLeft', 'rearMiddle', 'rearRight'] as const;
export type HeroSeat = (typeof HERO_SEATS)[number];

export const HERO_LIVERIES = ['taxi', 'private'] as const;
export type HeroLivery = (typeof HERO_LIVERIES)[number];

export interface HeroSeatDef {
  /** The cushion's surface under the hips. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The door a raccoon gets in by. */
  readonly door: HeroDoor;
}

/** A camera mount in the car's frame: where the lens is and what it looks at. */
export interface CarLens {
  readonly at: readonly [number, number, number];
  readonly look: readonly [number, number, number];
  /** Vertical field of view, degrees. */
  readonly fov: number;
  /**
   * Seconds the lens takes to catch up with the car: 0 is bolted to the
   * body (it rides every bump), more is a chase car's smooth follow.
   */
  readonly lag: number;
}

export const HERO_CAR = {
  /**
   * The model's size times this. The source is a 3.84 m hatchback built for
   * people; our raccoons sit tall for their height (big heads), so the car
   * is drawn a tenth larger: 4.2 m, still a compact.
   */
  scale: 1.1,
  /**
   * The whole car, cabin and all, drawn this much larger again, so a seated
   * raccoon's ears clear the headliner: 4.6 m nose to tail. Seats, lenses
   * and hinges below are in the car's design frame; times `fit` for metres.
   */
  fit: 1.1,
  /** Paint per livery. The taxi's roof sign carries the word only. */
  livery: {
    taxi: { paint: '#e6b54a', sign: true },
    private: { paint: '#3f6f8c', sign: false },
  } satisfies Readonly<Record<HeroLivery, { paint: string; sign: boolean }>>,
  paint: { metalness: 0.42, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05 },
  /** Clear enough to see who is driving from the road behind. */
  glass: { colour: '#1c2a33', opacity: 0.18, roughness: 0.03 },
  /** Doors: how far each swings, degrees, and how long the swing takes. */
  door: {
    openDeg: { fl: 64, fr: 64, rl: 68, rr: 68 } satisfies Readonly<Record<HeroDoor, number>>,
    seconds: 0.8,
    /**
     * What a door sweeps as it swings (design frame, left side; the right
     * mirrors it): the hinge line, and the leaf's reach from it to its
     * trailing edge, handle and all. Measured on `hero-car.glb` (its hinge
     * extras, and each door's panel from hinge to back edge), 16 December.
     */
    sweep: {
      front: { hinge: [0.924, 0.759] as const, reachM: 1.14 },
      rear: { hinge: [0.946, -0.33] as const, reachM: 1.1 },
    },
  },
  /**
   * The open roof of the courtesy car (`hero/sunroof.ts`), in the file's own
   * metres: the hole over the front seats, its rubber edge, and the glass
   * panel slid back over the roof behind it.
   */
  sunroof: {
    opening: { x0: -0.47, x1: 0.47, z0: -0.6, z1: 0.06 },
    panel: { z0: -1.2, z1: -0.63, proudM: 0.022 },
    edge: { lipM: 0.018, proudM: 0.01, deepM: 0.075 },
    /** Only what is higher than this is roof. */
    aboveM: 1.3,
  },
  /** Steering: the wheel's turns lock to lock, as a share of the road wheels' angle. */
  steeringRatio: 14,
  /** The road wheels' largest angle, radians. */
  maxSteer: 0.55,
  /**
   * The cabin floor under the seats (design frame). A rider stands his
   * origin on it and his clip puts his hips on the cushion, legs forward
   * into the footwell (`carLegs`), never through the floor.
   */
  floorY: 0.35,
  /** The hip bone over the cushion's surface: the backside under it (as `REST.sitHipOverSeatM`). */
  hipOverCushionM: 0.045,
  seats: {
    driver: { x: 0.38, y: 0.41, z: -0.26, door: 'fl' },
    front: { x: -0.38, y: 0.41, z: -0.16, door: 'fr' },
    rearLeft: { x: 0.42, y: 0.49, z: -1.04, door: 'rl' },
    rearMiddle: { x: 0, y: 0.52, z: -1.06, door: 'rl' },
    rearRight: { x: -0.42, y: 0.49, z: -1.04, door: 'rr' },
  } satisfies Readonly<Record<HeroSeat, HeroSeatDef>>,
  /**
   * The camera mounts the films shoot from.
   *
   * The four face cameras, mounted on the car:
   * - `dash`: low on the dash at the screen's foot, looking back at the
   *   driver's face and eyes.
   * - `frontFace`: the same on the passenger's side, on the front passenger.
   * - `rearFace`: between the front headrests, on the whole back bench.
   * - `mirror`: on the rear-view mirror, down over the driver to the back.
   *
   * And the moving ones:
   * - `passenger`: the front passenger's eyes, out through the windscreen
   *   with the driver's paws on the wheel in frame.
   * - `rear`: between the front seats from the back, both front faces in
   *   the mirror and the road ahead.
   * - `follow`: outside, behind and above, the chase car.
   * - `side`: a low tracking shot alongside, level with the windows.
   */
  lenses: {
    dash: { at: [0.06, 1.25, 0.68], look: [0.42, 1.1, -0.2], fov: 58, lag: 0 },
    frontFace: { at: [-0.1, 1.25, 0.66], look: [-0.4, 1.14, 0], fov: 50, lag: 0 },
    rearFace: { at: [0, 1.3, 0.02], look: [0, 1.02, -1.05], fov: 66, lag: 0 },
    mirror: { at: [-0.04, 1.36, 0.28], look: [0.02, 1.04, -0.9], fov: 64, lag: 0 },
    passenger: { at: [-0.34, 1.26, -0.2], look: [0.1, 1.0, 6], fov: 62, lag: 0 },
    rear: { at: [0, 1.3, -1.2], look: [0, 1.05, 3], fov: 60, lag: 0 },
    follow: { at: [1.4, 2.6, -7.2], look: [0, 1, 2.5], fov: 42, lag: 0.45 },
    side: { at: [3.1, 1.15, 0.6], look: [0, 1.0, -0.2], fov: 40, lag: 0.3 },
  } satisfies Readonly<Record<string, CarLens>>,
  /** Far level: past this many metres from the lens the cabin is not drawn. */
  cabinDrawM: 24,
  /**
   * The trip, as the films shoot it and the studio plays it
   * (`apps/client/src/world/vehicles/hero/ride.ts`): the crew walk up, each
   * door opens as its rider reaches it, in they get one at a time, each
   * door shuts, belts on with a click, the engine starts and the dash
   * lights sweep, away, a cruise, a stop at the kerb, engine off, belts
   * off, doors open, out they get, doors shut, and off they walk. Seconds
   * and metres.
   */
  ride: {
    /** How far each rider walks to his door, and how fast. */
    walkFromM: 3.2,
    walkMps: 1.2,
    /** Each rider sets off this long after the one before. */
    boardEvery: 0.7,
    /** The door starts to open this long before he reaches it (he reaches for the handle). */
    doorAhead: 0.3,
    /** From reaching the door to starting to climb in, and the climb (`car-enter`). */
    climbAfter: 0.5,
    climbSeconds: 2.4,
    /** His door shuts this long after he is in. */
    shutAfterIn: 0.3,
    /** Belts on once every door is shut: the clip, the click, and a stagger between riders. */
    beltAfterShut: 0.4,
    beltSeconds: 2.6,
    beltClickAt: 1.85,
    beltEvery: 0.25,
    /** The key: the dash sweeps up and settles, the engine catches. */
    startAfterBelts: 0.5,
    startSeconds: 1.6,
    pullAwayAfterStart: 0.8,
    /** The drive: metres a second squared up and down, the cruising speed and how long it holds. */
    accel: 2.4,
    brake: 3,
    cruiseMps: 9,
    cruiseSeconds: 10,
    /** Stopped: the handbrake, then the engine off. */
    engineOffAfterStop: 1.2,
    /** Belts off after the engine, one after another. */
    unbeltAfterOff: 0.4,
    unbeltSeconds: 1.6,
    unbeltClickAt: 0.7,
    /** Doors open after the belt, and the climb out (`car-exit`). */
    outAfterUnbelt: 0.3,
    exitSeconds: 2.0,
    /** Off the seat this far into the climb out. */
    offSeatAt: 0.5,
    /** Each door shuts this long after its rider is out; then the walk away. */
    shutAfterOut: 0.3,
    walkAwayM: 2.6,
    /** How far beside the car a raccoon stands at its door, metres from the side. */
    waitOutM: 0.55,
  },
  /**
   * The three-point belt across a seated rider, in his seat's frame (metres,
   * from the hip point on the cushion, +x to the car's left): the shoulder
   * anchor on the pillar, the buckle at the inner hip, the outer lap anchor.
   */
  belt: {
    shoulder: [0.24, 0.62, -0.14] as const,
    chest: [0.02, 0.36, 0.12] as const,
    buckle: [-0.17, 0.06, 0.06] as const,
    lap: [0.21, 0.04, -0.02] as const,
    lapMiddle: [0.02, 0.1, 0.16] as const,
    widthM: 0.048,
    thickM: 0.008,
    colour: '#2b2f35',
    metal: '#b9bec4',
  },
  /** The dash as the engine starts: lit, swept up past full, and settled. */
  dash: { litGlow: 0.9, sweepGlow: 1.6 },
  /**
   * In the game: the owned kind drawn as this car, and how long the
   * driver's door stands open as he gets in or out, seconds.
   */
  street: {
    /** The street car's glass throws back this much of the sky: a full one put a white glint over his head. */
    glassShine: 0.3,
    kind: 'hatchback',
    doorSeconds: 1.7,
    /** In the game the belt goes on as the door swings shut behind him. */
    beltAfterIn: 0.2,
    /** The key turns this long after the belt's click, while his other paw is still on it. */
    startAfterClick: 0.15,
    /** The stick drives once the engine has caught, this long after the key. */
    readyAfterStart: 0.6,
    /** He sits this much higher in the game, metres, so his ears are up in the back window. */
    seatLiftM: 0.06,
    /** How fast he steps up to his door, metres a second, and the furthest he is walked. */
    walkMps: 2,
    walkMaxM: 3,
    /** Frame time owed past this is let go, seconds: a hidden tab is not a slow frame. */
    beatOwedMaxS: 1.5,
  },
} as const;

export type CarLensId = keyof typeof HERO_CAR.lenses;

/** How high a rider's hips are over the footwell floor, metres, in a front or a back seat. */
export function carHipOverFloor(row: 'front' | 'rear'): number {
  const cushion = row === 'front' ? HERO_CAR.seats.driver.y : HERO_CAR.seats.rearLeft.y;
  return (cushion - HERO_CAR.floorY) * HERO_CAR.fit + HERO_CAR.hipOverCushionM;
}

/** Which row a seat is in. */
export function carSeatRow(seat: HeroSeat): 'front' | 'rear' {
  return seat === 'driver' || seat === 'front' ? 'front' : 'rear';
}

/**
 * How far forward of the plain seat the driver sits, metres: a raccoon's
 * arms are short, so he perches forward for the whole ride, getting in
 * included, to hold the wheel (`pawGrip`) without a jump between clips.
 */
export const HERO_DRIVER_FORWARD_M = 0.14;
