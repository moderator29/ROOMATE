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
  glass: { colour: '#1c2a33', opacity: 0.34, roughness: 0.03 },
  /** Doors: how far each swings, degrees, and how long the swing takes. */
  door: {
    openDeg: { fl: 64, fr: 64, rl: 68, rr: 68 } satisfies Readonly<Record<HeroDoor, number>>,
    seconds: 0.8,
  },
  /** Steering: the wheel's turns lock to lock, as a share of the road wheels' angle. */
  steeringRatio: 14,
  /** The road wheels' largest angle, radians. */
  maxSteer: 0.55,
  seats: {
    driver: { x: 0.38, y: 0.47, z: -0.16, door: 'fl' },
    front: { x: -0.38, y: 0.47, z: -0.16, door: 'fr' },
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
    dash: { at: [0.16, 1.18, 0.64], look: [0.38, 0.98, -0.05], fov: 56, lag: 0 },
    frontFace: { at: [-0.1, 1.3, 0.66], look: [-0.4, 1.2, 0], fov: 50, lag: 0 },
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
   * The pick-up, as the films shoot it (`apps/client/src/world/vehicles/hero/ride.ts`):
   * the crew at the doors, doors open, in they get one by one, doors shut,
   * away. Seconds from the start.
   */
  ride: {
    doorsOpenAt: 1.2,
    /** Each raccoon's step in, after the doors open, in boarding order. */
    boardEvery: 0.55,
    doorsShutAfterLast: 1.6,
    pullAwayAfterShut: 0.9,
    /** The drive: metres a second squared, and the cruising speed. */
    accel: 2.4,
    cruiseMps: 9,
    /** How far beside the car a raccoon waits for its door, metres from the side. */
    waitOutM: 0.55,
  },
  /**
   * In the game: the owned kind drawn as this car, and how long the
   * driver's door stands open as he gets in or out, seconds.
   */
  street: {
    kind: 'hatchback',
    doorSeconds: 1.7,
  },
} as const;

export type CarLensId = keyof typeof HERO_CAR.lenses;
