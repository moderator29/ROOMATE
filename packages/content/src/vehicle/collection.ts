/**
 * The vehicle collection: the models a player buys, looks at and drives.
 *
 * `docs/design/VEHICLE-CONTRACT.md` is the agreement this file is the data
 * half of. A **kind** (`transit/vehicles.ts`) is what the sim drives: a box,
 * a wheel radius and a top speed. A **model** is what the founder asked for
 * in his vehicle directive of 14 December: a named vehicle from one of the
 * city's own makers (`brands/makers.ts`), with its own silhouette, its own
 * paints and the points a raccoon sits on and holds.
 *
 * Every model plays as a kind, so nothing in the sim changes when a model
 * is added. Until the garage record carries a model id, one model stands
 * for each kind it plays as (`collectionModelForKind`).
 *
 * Model space, for every number here: metres, +Y up, +Z to the nose, +X to
 * the driver's side, origin on the road midway between the axles.
 */

import { coins } from '../money.js';
import type { MakerSegment } from '../brands/makers.js';
import type { VehicleKindId } from '../transit/vehicles.js';

/** What the client builds a model as. */
export type CollectionForm = 'car' | 'motorcycle' | 'scooter';

/** A point in model space. */
export interface ModelPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The points other lanes read off a model. Contract §5. */
export interface CollectionAnchors {
  /** Where the driver's hips rest: the top of the cushion. */
  readonly seatDriver: ModelPoint;
  /** Where a raccoon stands to get in or on, on the road. */
  readonly doorDriver: ModelPoint;
  readonly gripLeft: ModelPoint;
  readonly gripRight: ModelPoint;
  readonly footLeft: ModelPoint;
  readonly footRight: ModelPoint;
  /** The showroom's inside view. */
  readonly cameraInterior: ModelPoint;
  readonly badgeFront: ModelPoint;
  readonly badgeRear: ModelPoint;
}

export interface CollectionPaint {
  readonly id: string;
  /** Player-facing, three words at most. */
  readonly name: string;
  readonly colour: string;
}

export interface CollectionSpec {
  readonly label: string;
  readonly value: string;
}

/**
 * Where a model's mesh comes from.
 *
 * `stand-in` is our own modelling in `apps/client/src/world/vehicles/build`,
 * there so the game can be proved before a sourced mesh is approved. `glb` is
 * an approved, taken-in file under `apps/client/public`. Swapping one for the
 * other is this field and nothing else.
 */
export type CollectionSource =
  { readonly kind: 'stand-in' } | { readonly kind: 'glb'; readonly path: string };

export interface CollectionModel {
  /** Kebab case, starts with the maker's id, stable for ever. */
  readonly id: string;
  /** A maker in `brands/makers.ts`. */
  readonly makerId: string;
  readonly name: string;
  readonly segment: MakerSegment;
  readonly form: CollectionForm;
  /** The kind the sim drives it as. */
  readonly playsAs: VehicleKindId;
  /** Minor units of Coins. The kind's price is what is charged today. */
  readonly priceMinor: number;
  /** Overall, in metres. */
  readonly size: { readonly length: number; readonly width: number; readonly height: number };
  readonly wheelbase: number;
  /** Centre to centre across the axle. Zero for two wheels. */
  readonly track: number;
  readonly wheelRadius: { readonly front: number; readonly rear: number };
  readonly seats: number;
  readonly paints: readonly CollectionPaint[];
  readonly specs: readonly CollectionSpec[];
  readonly anchors: CollectionAnchors;
  /** One line in the game's voice, twelve words or fewer. */
  readonly line: string;
  readonly source: CollectionSource;
}

/**
 * How a model is drawn when the sim leans, steers and parks it.
 *
 * Pictures of motion, not rules: the sim knows a heading and a speed, and
 * these turn that into a machine that looks ridden.
 */
export const COLLECTION_DRAW = {
  /** How far a two-wheeler leans at full steer and full speed, in radians. */
  leanMax: 0.6,
  /** How quickly the lean follows, per second. */
  leanEase: 6,
  /** A parked motorcycle rests on its side stand at this lean, to the left. */
  standLean: 0.17,
  /**
   * An owned vehicle is drawn as a model nearer than this, in metres, and by
   * the instanced fleet beyond it.
   */
  nearM: 45,
  /** The brake lamp's brightness, off and on. */
  tailIdle: 0.55,
  tailBraking: 1.6,
  /**
   * How far below the seat anchor the seated rig's origin is put, in metres.
   *
   * The rig's `sit` pose is placed by its origin, which is under the hips by
   * the depth of a seated raccoon's haunch. Measured against the proof
   * frames in `docs/screens/lane30-vehicles/`.
   */
  rigUnderSeatM: 0.05,
  /**
   * The same, in a car.
   *
   * A raccoon is as tall seated as a saloon's cabin is high, and with his
   * hips on the cushion his head stands through the roof
   * (`docs/screens/lane30-vehicles/` first run). Until Lane 3's seated
   * driving pose exists he is set down into the seat well, where the doors
   * hide it, so the head is under the roof and seen through the glass.
   */
  rigUnderSeatCarM: 0.42,
} as const;

/**
 * The first three: the founder's step 5, one car, one superbike and one
 * scooter. Each is drawn to its maker's own design language.
 */
export const COLLECTION_MODELS: readonly CollectionModel[] = [
  {
    id: 'halcyra-solace',
    makerId: 'halcyra',
    name: 'Solace',
    segment: 'executive-sedan',
    form: 'car',
    playsAs: 'sedan',
    priceMinor: coins(18_000),
    size: { length: 4.78, width: 1.86, height: 1.4 },
    wheelbase: 2.96,
    track: 1.6,
    wheelRadius: { front: 0.345, rear: 0.345 },
    seats: 4,
    paints: [
      { id: 'harbour', name: 'Harbour navy', colour: '#1d2a3a' },
      { id: 'champagne', name: 'Champagne', colour: '#c8b68e' },
      { id: 'pearl', name: 'Pearl', colour: '#e9e4d8' },
      { id: 'claret', name: 'Claret', colour: '#5a1420' },
      { id: 'moss', name: 'Moss', colour: '#2f4a3a' },
    ],
    specs: [
      { label: 'Seats', value: '4' },
      { label: 'Doors', value: '4' },
      { label: 'Drive', value: 'Electric, rear' },
      { label: 'Length', value: '4.78 m' },
    ],
    anchors: {
      seatDriver: { x: 0.39, y: 0.5, z: -0.2 },
      doorDriver: { x: 1.75, y: 0, z: -0.1 },
      gripLeft: { x: 0.55, y: 0.86, z: 0.2 },
      gripRight: { x: 0.23, y: 0.86, z: 0.2 },
      footLeft: { x: 0.5, y: 0.3, z: 0.42 },
      footRight: { x: 0.3, y: 0.3, z: 0.46 },
      cameraInterior: { x: 0.39, y: 1.02, z: -0.3 },
      badgeFront: { x: 0, y: 0.66, z: 2.36 },
      badgeRear: { x: 0, y: 0.92, z: -2.4 },
    },
    line: 'A lounge that happens to move.',
    source: { kind: 'stand-in' },
  },
  {
    id: 'sabrecut-rapier',
    makerId: 'sabrecut',
    name: 'Rapier',
    segment: 'superbike',
    form: 'motorcycle',
    playsAs: 'motorcycle',
    priceMinor: coins(4_500),
    size: { length: 2.06, width: 0.72, height: 1.14 },
    wheelbase: 1.44,
    track: 0,
    wheelRadius: { front: 0.3, rear: 0.32 },
    seats: 1,
    paints: [
      { id: 'blade', name: 'Blade red', colour: '#c1121f' },
      { id: 'chalk', name: 'Chalk', colour: '#f5f5f5' },
      { id: 'carbon', name: 'Carbon', colour: '#16161a' },
      { id: 'volt', name: 'Volt', colour: '#c8d400' },
    ],
    specs: [
      { label: 'Seats', value: '1' },
      { label: 'Engine', value: 'Four, 998 cc' },
      { label: 'Wheelbase', value: '1.44 m' },
      { label: 'Seat height', value: '0.82 m' },
    ],
    anchors: {
      seatDriver: { x: 0, y: 0.82, z: -0.36 },
      doorDriver: { x: 0.85, y: 0, z: -0.2 },
      gripLeft: { x: 0.31, y: 0.9, z: 0.32 },
      gripRight: { x: -0.31, y: 0.9, z: 0.32 },
      footLeft: { x: 0.2, y: 0.42, z: -0.32 },
      footRight: { x: -0.2, y: 0.42, z: -0.32 },
      cameraInterior: { x: 0, y: 1.15, z: -0.3 },
      badgeFront: { x: 0, y: 0.9, z: 0.8 },
      badgeRear: { x: 0, y: 0.95, z: -0.98 },
    },
    line: 'Built around the tuck. Bring knees.',
    source: { kind: 'stand-in' },
  },
  {
    id: 'nippa-biscuit',
    makerId: 'nippa',
    name: 'Biscuit',
    segment: 'retro-scooter',
    form: 'scooter',
    playsAs: 'scooter',
    priceMinor: coins(1_200),
    size: { length: 1.92, width: 0.68, height: 1.26 },
    wheelbase: 1.28,
    track: 0,
    wheelRadius: { front: 0.225, rear: 0.225 },
    seats: 2,
    paints: [
      { id: 'tangerine', name: 'Tangerine', colour: '#f26430' },
      { id: 'mint', name: 'Mint', colour: '#8fd3b6' },
      { id: 'cream', name: 'Cream', colour: '#fff3e6' },
      { id: 'sky', name: 'Sky', colour: '#8aa8c4' },
    ],
    specs: [
      { label: 'Seats', value: '2' },
      { label: 'Engine', value: 'Single, 125 cc' },
      { label: 'Floor', value: 'Flat' },
      { label: 'Seat height', value: '0.76 m' },
    ],
    anchors: {
      seatDriver: { x: 0, y: 0.77, z: -0.3 },
      doorDriver: { x: 0.8, y: 0, z: 0 },
      gripLeft: { x: 0.3, y: 1.0, z: 0.36 },
      gripRight: { x: -0.3, y: 1.0, z: 0.36 },
      footLeft: { x: 0.1, y: 0.26, z: 0.15 },
      footRight: { x: -0.1, y: 0.26, z: 0.15 },
      cameraInterior: { x: 0, y: 1.2, z: -0.3 },
      badgeFront: { x: 0, y: 0.7, z: 0.5 },
      badgeRear: { x: 0, y: 0.55, z: -0.9 },
    },
    line: 'Two colours, one basket, zero hurry.',
    source: { kind: 'stand-in' },
  },
];

export function collectionModel(id: string): CollectionModel | undefined {
  return COLLECTION_MODELS.find((model) => model.id === id);
}

/**
 * The model that stands for a kind, or undefined when the kind is still
 * drawn by the instanced fleet alone.
 */
export function collectionModelForKind(kindId: VehicleKindId): CollectionModel | undefined {
  return COLLECTION_MODELS.find((model) => model.playsAs === kindId);
}

/**
 * The paint a garage colour is drawn in.
 *
 * The garage stores the colour the kind was bought in, which comes from the
 * kind's own list rather than the model's. The same position in the model's
 * list is used, so two cars bought in different colours stay different and
 * every one wears a paint its maker offers.
 */
export function collectionPaintFor(
  model: CollectionModel,
  kindColours: readonly string[],
  colour: string,
): CollectionPaint {
  const exact = model.paints.find((paint) => paint.colour === colour);
  if (exact !== undefined) return exact;
  const at = Math.max(0, kindColours.indexOf(colour));
  const paint = model.paints[at % model.paints.length];
  /* A model always has a paint: the test below holds every list non-empty. */
  return paint ?? { id: 'plain', name: 'Plain', colour };
}
