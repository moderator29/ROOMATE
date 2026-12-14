/**
 * How each of the city's vehicle makers looks on a vehicle (Lane 19).
 *
 * The makers themselves — names, tiers, segments, badges, palettes and
 * dealerships — are Lane 11's brand bible (`../brands/makers.ts`): one list,
 * one mark pipeline. This table adds what Lane 19 needs to put a maker on a
 * car or a bike, keyed by the same ids: the light signature, the grille, the
 * wheel, the rim and trim finishes, the paint range, the cabin, the badge
 * finish, the plate and the upholstery. Each look answers the design
 * language and light line the brand bible gives the maker.
 *
 * `dressVehicle` (`apps/client/src/world/vehicle/design/identity/`) applies
 * a look to any model that meets `docs/design/VEHICLE-CONTRACT.md`.
 */

import { type MakerTier, vehicleMakerById } from '../brands/makers.js';
import type { BadgeFinish, PlateStyleId, Upholstery } from './identity.js';

/**
 * How finely a maker lacquers its paint: `mid` and `high` get a clearcoat
 * (the founder's brief: "PBR paint with a clearcoat look on mid and high
 * tiers"). Read from the maker's market tier by `LOOK_TIER`.
 */
export type LookTier = 'entry' | 'mid' | 'high';

export const LOOK_TIER: Readonly<Record<MakerTier, LookTier>> = {
  affordable: 'entry',
  middle: 'mid',
  premium: 'high',
  extreme: 'high',
};

/**
 * The shape of the lamps a maker's vehicles wear, front and back.
 *
 * - `blade`: one thin bar of light with a short hook at the outer end.
 * - `split-slash`: short forward-leaning slashes per lamp.
 * - `round-pair`: soft rounded lamps with a ring inside.
 * - `square-bar`: a squared lamp with a bar across it.
 * - `tall-block`: tall stacked lamps at the corner.
 */
export type LightSignature = 'blade' | 'split-slash' | 'round-pair' | 'square-bar' | 'tall-block';

/**
 * The grille. `lattice`: a wide, low field of small crescents. `intake`: no
 * grille above the bumper, one wide low intake. `bar-stack`: three heavy
 * bars. `slot`: a slim slot between the lamps. `honeycomb`: a big square
 * honeycomb for a working engine.
 */
export type GrilleStyle = 'lattice' | 'intake' | 'bar-stack' | 'slot' | 'honeycomb';

/**
 * The wheel. `multi-spoke`: ten thin polished spokes. `split-five`: five
 * split spokes with a turbine twist. `six-chunky`: six broad dark spokes.
 * `aero-disc`: a near-flat disc with short openings. `steel`: pressed
 * steel with round holes.
 */
export type WheelStyle = 'multi-spoke' | 'split-five' | 'six-chunky' | 'aero-disc' | 'steel';

/** How a paint answers the light. */
export type PaintFinish = 'solid' | 'metallic' | 'pearl' | 'matte';

export interface MakerPaint {
  /** Our own colour name, shown in the dealer's colour picker. */
  readonly name: string;
  readonly hex: string;
  readonly finish: PaintFinish;
  /** A premium colour costs a little more at the dealer. */
  readonly premium: boolean;
}

/** The cabin, as four colours. */
export interface MakerCabin {
  readonly seat: string;
  readonly dash: string;
  readonly trim: string;
  readonly accent: string;
}

export interface MakerLook {
  /** A maker id from the brand bible. */
  readonly id: string;
  readonly tier: LookTier;
  readonly lights: LightSignature;
  readonly grille: GrilleStyle;
  readonly wheel: WheelStyle;
  readonly rimColour: string;
  readonly caliperColour: string;
  /** Window surrounds, grille frames and badges' metal. */
  readonly trimColour: string;
  /** The badge's metal, and its glow when lit. */
  readonly markColour: string;
  readonly paints: readonly MakerPaint[];
  readonly cabin: MakerCabin;
  readonly badge: {
    readonly front: BadgeFinish;
    readonly rear: BadgeFinish;
    readonly frontM: number;
    readonly rearM: number;
  };
  readonly plate: PlateStyleId;
  readonly upholstery: Upholstery;
  /** Lane 19's own model ids for this maker (`models/`), best first. */
  readonly lineup: readonly string[];
}

const p = (name: string, hex: string, finish: PaintFinish, premium = false): MakerPaint => ({
  name,
  hex,
  finish,
  premium,
});

/** One look per maker in the brand bible, in its order. */
const LOOKS: readonly Omit<MakerLook, 'tier'>[] = [
  {
    // Round, friendly and upright; two round dots, two soft pills.
    id: 'pebble',
    lights: 'round-pair',
    grille: 'slot',
    wheel: 'aero-disc',
    rimColour: '#b5b9bd',
    caliperColour: '#4a4d50',
    trimColour: '#202224',
    markColour: '#cfd3d6',
    paints: [
      p('Sky Blue', '#6d9ec3', 'metallic'),
      p('Clementine', '#de873b', 'solid'),
      p('Cloud White', '#eceae4', 'solid'),
      p('Sage', '#90a387', 'metallic'),
      p('Mint Cream', '#cfe3d4', 'solid'),
    ],
    cabin: { seat: '#3c3f44', dash: '#2a2c2f', trim: '#1d1e20', accent: '#6d9ec3' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.075, rearM: 0.065 },
    plate: 'private',
    upholstery: 'cloth',
    lineup: ['pebble-dot'],
  },
  {
    // Plain, square and honest; square lamps, amber corners, a red bar.
    id: 'everyway',
    lights: 'square-bar',
    grille: 'honeycomb',
    wheel: 'steel',
    rimColour: '#9a9ea2',
    caliperColour: '#3a3c3e',
    trimColour: '#2a2b2d',
    markColour: '#c4c7ca',
    paints: [
      p('Fleet White', '#ecebe6', 'solid'),
      p('Overcast', '#a6aaad', 'solid'),
      p('Harbour Navy', '#1f2d46', 'solid'),
      p('Workshop Green', '#2f5141', 'solid'),
    ],
    cabin: { seat: '#34373b', dash: '#2b2d30', trim: '#202123', accent: '#d0a23c' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.1, rearM: 0.085 },
    plate: 'fleet',
    upholstery: 'vinyl',
    lineup: ['everyway-fare', 'everyway-hauler'],
  },
  {
    // Calm and well made; three-feather running lights, a slim bar behind.
    id: 'wrenmoor',
    lights: 'split-slash',
    grille: 'slot',
    wheel: 'multi-spoke',
    rimColour: '#c2c5c9',
    caliperColour: '#3c3f42',
    trimColour: '#1e2022',
    markColour: '#d2d5d8',
    paints: [
      p('Ash Grey', '#8b8f93', 'metallic'),
      p('Plum', '#5a3a57', 'metallic'),
      p('Lake Blue', '#2f5470', 'metallic'),
      p('Chalk', '#e3e1da', 'pearl'),
      p('Copper Leaf', '#8a5a3c', 'metallic', true),
    ],
    cabin: { seat: '#4a443e', dash: '#2a2725', trim: '#1c1b1a', accent: '#a9a39a' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.08, rearM: 0.07 },
    plate: 'private',
    upholstery: 'cloth',
    lineup: ['wrenmoor-common'],
  },
  {
    // Boxy, tall and armoured; round lamps in square bezels.
    id: 'ironvale',
    lights: 'square-bar',
    grille: 'bar-stack',
    wheel: 'six-chunky',
    rimColour: '#3a3c3f',
    caliperColour: '#3a3c3f',
    trimColour: '#1e1f20',
    markColour: '#b9bcbf',
    paints: [
      p('Moss', '#4a5a3e', 'metallic'),
      p('Shale', '#5d6268', 'metallic'),
      p('Sandstone', '#b8a17d', 'solid'),
      p('Glacier', '#e5e7e5', 'solid'),
      p('Ember', '#7c2b21', 'metallic', true),
    ],
    cabin: { seat: '#4a3b2e', dash: '#25221f', trim: '#1a1918', accent: '#a07c4c' },
    badge: { front: 'dark', rear: 'dark', frontM: 0.1, rearM: 0.09 },
    plate: 'private',
    upholstery: 'leather',
    lineup: ['ironvale-ridge', 'ironvale-furrow'],
  },
  {
    // Long, quiet and polished; one thin horizon line nose and tail.
    id: 'halcyra',
    lights: 'blade',
    grille: 'lattice',
    wheel: 'multi-spoke',
    rimColour: '#c9ccd0',
    caliperColour: '#2c2f33',
    trimColour: '#cfd2d6',
    markColour: '#d9dcdf',
    paints: [
      p('Midnight Ink', '#151b2c', 'metallic'),
      p('Pearl Mist', '#dedbd3', 'pearl'),
      p('Graphite', '#3b3e44', 'metallic'),
      p('Smoked Garnet', '#4c1c25', 'metallic'),
      p('Evening Plum', '#3a2448', 'pearl', true),
      p('Burnished Gold', '#8f7648', 'metallic', true),
    ],
    cabin: { seat: '#c9b391', dash: '#2a2420', trim: '#1c1a19', accent: '#b89a6a' },
    badge: { front: 'lit', rear: 'chrome', frontM: 0.085, rearM: 0.075 },
    plate: 'private',
    upholstery: 'leather',
    lineup: ['halcyra-nocturne', 'halcyra-ledger'],
  },
  {
    // Low, wide and taut; arrowhead lamps, a full-width red blade behind.
    id: 'arrowmere',
    lights: 'split-slash',
    grille: 'intake',
    wheel: 'split-five',
    rimColour: '#2a2c30',
    caliperColour: '#c8a03a',
    trimColour: '#111214',
    markColour: '#e8e8e6',
    paints: [
      p('Signal Red', '#b5141d', 'solid'),
      p('Liquid Silver', '#a3a8ae', 'metallic'),
      p('Velvet Black', '#0e0f12', 'metallic'),
      p('Deep Teal', '#0f5f60', 'pearl'),
      p('Solar Orange', '#d4601b', 'pearl', true),
    ],
    cabin: { seat: '#1b1b1d', dash: '#141416', trim: '#0d0d0e', accent: '#c8a03a' },
    badge: { front: 'dark', rear: 'dark', frontM: 0.07, rearM: 0.07 },
    plate: 'private',
    upholstery: 'suede',
    lineup: ['arrowmere-fletch'],
  },
  {
    // A wing on wheels; talon slashes, a single ice-blue line behind.
    id: 'kestrava',
    lights: 'split-slash',
    grille: 'intake',
    wheel: 'split-five',
    rimColour: '#1b1c1f',
    caliperColour: '#6fd3ff',
    trimColour: '#0b0c0d',
    markColour: '#eef6fb',
    paints: [
      p('Storm Grey', '#5b6066', 'matte'),
      p('Arctic', '#e9eef1', 'pearl'),
      p('Volt Green', '#7fb52a', 'pearl'),
      p('Carbon Black', '#121314', 'metallic'),
      p('Ice Blue', '#8fc9e6', 'pearl', true),
    ],
    cabin: { seat: '#151516', dash: '#0f0f10', trim: '#0a0a0b', accent: '#6fd3ff' },
    badge: { front: 'lit', rear: 'dark', frontM: 0.065, rearM: 0.06 },
    plate: 'private',
    upholstery: 'suede',
    lineup: [],
  },
  {
    // Light, cheerful and tough; one round lamp, a little smile of red.
    id: 'nippa',
    lights: 'round-pair',
    grille: 'intake',
    wheel: 'steel',
    rimColour: '#c7cacd',
    caliperColour: '#3a3c3e',
    trimColour: '#2a2b2d',
    markColour: '#e6e6e4',
    paints: [
      p('Cream', '#efe6cf', 'solid'),
      p('Pistachio', '#a9c79a', 'solid'),
      p('Tomato', '#c8452f', 'solid'),
      p('Sky', '#8cbcd8', 'solid'),
    ],
    cabin: { seat: '#5a3e2a', dash: '#2a2b2d', trim: '#1e1f20', accent: '#c8452f' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.05, rearM: 0.04 },
    plate: 'square',
    upholstery: 'vinyl',
    lineup: [],
  },
  {
    // One moulded shell; a continuous light ring, a thin tail line.
    id: 'hushride',
    lights: 'blade',
    grille: 'intake',
    wheel: 'aero-disc',
    rimColour: '#2b2d30',
    caliperColour: '#3a3c3e',
    trimColour: '#16171a',
    markColour: '#dfe4e7',
    paints: [
      p('Ice', '#dfe4e7', 'pearl'),
      p('Asphalt', '#2a2c2f', 'matte'),
      p('Lagoon', '#3f8f94', 'metallic'),
      p('Dusk Violet', '#5b4a7a', 'pearl'),
    ],
    cabin: { seat: '#1c1c1d', dash: '#151516', trim: '#0f0f10', accent: '#5fd2ff' },
    badge: { front: 'lit', rear: 'chrome', frontM: 0.05, rearM: 0.04 },
    plate: 'square',
    upholstery: 'vinyl',
    lineup: [],
  },
  {
    // Tall, lean and rugged; stacked twin lamps, a square tail lamp.
    id: 'gravelle',
    lights: 'tall-block',
    grille: 'intake',
    wheel: 'six-chunky',
    rimColour: '#1f2022',
    caliperColour: '#c27a24',
    trimColour: '#131415',
    markColour: '#d8d8d4',
    paints: [
      p('Dune', '#c7a76f', 'solid'),
      p('Rally White', '#e8e8e2', 'solid'),
      p('Basin Grey', '#4e5357', 'matte'),
      p('Trail Orange', '#d06a24', 'solid'),
    ],
    cabin: { seat: '#1c1c1d', dash: '#151516', trim: '#0f0f10', accent: '#d06a24' },
    badge: { front: 'dark', rear: 'dark', frontM: 0.06, rearM: 0.05 },
    plate: 'square',
    upholstery: 'vinyl',
    lineup: [],
  },
  {
    // Low, long and heavy; one big round lamp, two round tails on a bar.
    id: 'longstroke',
    lights: 'round-pair',
    grille: 'intake',
    wheel: 'multi-spoke',
    rimColour: '#d6d8db',
    caliperColour: '#2c2d30',
    trimColour: '#cfd2d6',
    markColour: '#e2e4e6',
    paints: [
      p('Gloss Black', '#0f1012', 'metallic'),
      p('Oxblood', '#5a1a1c', 'metallic'),
      p('Gunmetal', '#4a4e54', 'metallic'),
      p('Cream Two-Tone', '#e9dfc8', 'pearl', true),
    ],
    cabin: { seat: '#3a2a20', dash: '#151516', trim: '#0f0f10', accent: '#b89a6a' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.07, rearM: 0.05 },
    plate: 'square',
    upholstery: 'leather',
    lineup: [],
  },
  {
    // Knife-edged fairings; two narrow slits, a thin red tail line.
    id: 'sabrecut',
    lights: 'split-slash',
    grille: 'intake',
    wheel: 'split-five',
    rimColour: '#1f2022',
    caliperColour: '#c23a24',
    trimColour: '#131415',
    markColour: '#e6e6e4',
    paints: [
      p('Scarlet', '#b8231c', 'pearl'),
      p('Volt Yellow', '#d6b622', 'solid'),
      p('Track White', '#eceeef', 'pearl'),
      p('Shadow', '#1a1b1e', 'matte', true),
    ],
    cabin: { seat: '#1c1c1d', dash: '#151516', trim: '#0f0f10', accent: '#b8231c' },
    badge: { front: 'lit', rear: 'dark', frontM: 0.05, rearM: 0.04 },
    plate: 'square',
    upholstery: 'vinyl',
    lineup: [],
  },
];

/** Every look, its lacquer tier read from the brand bible's market tier. */
export const MAKER_LOOKS: readonly MakerLook[] = LOOKS.map((look) => {
  const maker = vehicleMakerById(look.id);
  if (maker === undefined) throw new Error(`No vehicle maker "${look.id}" in the brand bible`);
  return { ...look, tier: LOOK_TIER[maker.tier] };
});

/** A maker's look by its brand-bible id. */
export function makerLook(id: string): MakerLook {
  const look = MAKER_LOOKS.find((l) => l.id === id);
  if (look === undefined) throw new Error(`No look for vehicle maker "${id}"`);
  return look;
}
