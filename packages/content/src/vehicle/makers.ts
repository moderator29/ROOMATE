/**
 * The six vehicle makers of ROOMATE's world, as data.
 *
 * Lane 19, 14 December 2026. The founder asked for "a coherent fictional
 * manufacturer and vehicle identity system" and for cars that carry the
 * excitement of the great makers without a shape, badge or name of theirs.
 * Every name below is invented, checked against the real makers in
 * `makers.test.ts`, and registered in `docs/world/NAMING.md`. The full brief
 * for each maker — who buys one, how its cars look, what it never does — is
 * `docs/world/VEHICLE-MAKERS.md`.
 *
 * A maker's **mark** is drawn here as polygons in a unit square (y up), so
 * one source feeds the chrome badge on the car, the key fob, the dealer sign
 * and the interface. Nothing is an image file and nothing is a real badge.
 *
 * A maker's **design language** is the set of choices every car in its
 * lineup shares: the light signature, the grille, the wheel, the paint and
 * the cabin colours. The builders in `apps/client/src/world/vehicle/design/`
 * read these, so a Solenne reads as a Solenne from across the street.
 */

import type { BadgeFinish, PlateStyleId, Upholstery } from './identity.js';

export type MakerId = 'solenne' | 'torvane' | 'ironbark' | 'oriel' | 'ostler' | 'kavra';

/** A point in the mark's unit square, x right and y up. */
export type MarkPoint = readonly [number, number];

/** One filled outline of a mark, with any holes cut through it. */
export interface MarkShape {
  readonly outer: readonly MarkPoint[];
  readonly holes?: readonly (readonly MarkPoint[])[];
}

/**
 * The shape of the lamps every car of a maker wears, front and back.
 *
 * - `blade`: one thin bar of light, wide and low, with a short hook down at
 *   the outer end. Calm, expensive.
 * - `split-slash`: two short forward-leaning slashes per lamp. Fast.
 * - `round-pair`: a soft rounded lamp with a ring inside. Friendly.
 * - `square-bar`: a squared lamp with a bar across it. Tough.
 * - `tall-block`: a tall rectangular lamp stacked at the corner. Working.
 */
export type LightSignature = 'blade' | 'split-slash' | 'round-pair' | 'square-bar' | 'tall-block';

/**
 * The grille.
 *
 * - `lattice`: a wide, low, framed grille of fine diamonds.
 * - `intake`: no grille at all above the bumper; one wide, low mesh intake.
 * - `bar-stack`: three heavy horizontal bars across the full width.
 * - `slot`: a slim slot between the lamps and a mesh below.
 * - `honeycomb`: a big square honeycomb for cooling a working engine.
 */
export type GrilleStyle = 'lattice' | 'intake' | 'bar-stack' | 'slot' | 'honeycomb';

/**
 * The wheel.
 *
 * - `multi-spoke`: ten thin spokes, polished.
 * - `split-five`: five spokes each split in two, a turbine twist.
 * - `six-chunky`: six broad flat spokes, dark.
 * - `aero-disc`: a near-flat disc with six short openings.
 * - `steel`: a pressed steel wheel with eight round holes.
 */
export type WheelStyle = 'multi-spoke' | 'split-five' | 'six-chunky' | 'aero-disc' | 'steel';

/**
 * How finely a maker finishes its paint. `mid` and `high` get a clearcoat
 * layer; `entry` is a plain lacquer. The founder's brief: "PBR paint with a
 * clearcoat look on mid and high tiers".
 */
export type MakerTier = 'entry' | 'mid' | 'high';

/** How a paint answers the light. */
export type PaintFinish = 'solid' | 'metallic' | 'pearl' | 'matte';

export interface MakerPaint {
  /** Our own colour name, shown in the dealer's colour picker. */
  readonly name: string;
  readonly hex: string;
  readonly finish: PaintFinish;
  /** A premium colour costs a little more at the Short Lease. */
  readonly premium: boolean;
}

/** The cabin, as four colours. */
export interface MakerCabin {
  /** Seat facings. */
  readonly seat: string;
  /** The dashboard top and the door cards. */
  readonly dash: string;
  /** Lower trim, the console and the carpet. */
  readonly trim: string;
  /** Stitching, the dash inlay, the screen glow. */
  readonly accent: string;
}

export interface VehicleMaker {
  readonly id: MakerId;
  /** The maker's name, as it appears on the dealer's sign. */
  readonly name: string;
  /** One line, twelve words or fewer, in the game's voice. */
  readonly tagline: string;
  /** What it builds, as the dealer would put it. */
  readonly makes: string;
  readonly tier: MakerTier;
  /** The mark, in a unit square. */
  readonly mark: readonly MarkShape[];
  /** The mark's own colour on a badge: chrome, dark chrome or a colour. */
  readonly markColour: string;
  readonly lights: LightSignature;
  readonly grille: GrilleStyle;
  readonly wheel: WheelStyle;
  /** The rim's finish: a hex for painted or machined alloy. */
  readonly rimColour: string;
  /** Brake calipers, seen through the spokes. */
  readonly caliperColour: string;
  /** The black, chrome or body-colour of a maker's trim. */
  readonly trimColour: string;
  readonly paints: readonly MakerPaint[];
  readonly cabin: MakerCabin;
  /** How the badge is finished front and back, and how wide it is, in metres. */
  readonly badge: {
    readonly front: BadgeFinish;
    readonly rear: BadgeFinish;
    readonly frontM: number;
    readonly rearM: number;
  };
  /** The plate a new car leaves the dealer with. */
  readonly plate: PlateStyleId;
  readonly upholstery: Upholstery;
  /** Model ids, in `packages/content/src/vehicle/models/`, best first. */
  readonly lineup: readonly string[];
}

/** Points round an arc in the unit square, counter-clockwise from `from`. */
function arc(
  cx: number,
  cy: number,
  r: number,
  from: number,
  to: number,
  steps: number,
): MarkPoint[] {
  const points: MarkPoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = from + ((to - from) * i) / steps;
    points.push([round(cx + Math.cos(a) * r), round(cy + Math.sin(a) * r)]);
  }
  return points;
}

/** Marks are stored to four places, so the data reads cleanly in a diff. */
function round(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}

const TAU = Math.PI * 2;

/**
 * Solenne: a crescent of evening, open to the right, with a short level
 * line under it — the horizon the sun has just left.
 */
const SOLENNE_MARK: readonly MarkShape[] = [
  {
    outer: [
      ...arc(0.5, 0.56, 0.36, Math.PI * 0.28, Math.PI * 1.72, 20),
      ...arc(0.62, 0.56, 0.27, Math.PI * 1.62, Math.PI * 0.38, 16).slice(1, -1),
    ],
  },
  {
    outer: [
      [0.2, 0.08],
      [0.8, 0.08],
      [0.8, 0.13],
      [0.2, 0.13],
    ],
  },
];

/** Torvane: two forward-leaning bars, sheared apart. */
const TORVANE_MARK: readonly MarkShape[] = [
  {
    outer: [
      [0.06, 0.56],
      [0.6, 0.56],
      [0.76, 0.84],
      [0.22, 0.84],
    ],
  },
  {
    outer: [
      [0.24, 0.16],
      [0.78, 0.16],
      [0.94, 0.44],
      [0.4, 0.44],
    ],
  },
];

/** Ironbark: three staggered strata inside a rounded frame. */
const IRONBARK_MARK: readonly MarkShape[] = [
  {
    outer: [
      [0.12, 0.04],
      [0.88, 0.04],
      [0.96, 0.12],
      [0.96, 0.88],
      [0.88, 0.96],
      [0.12, 0.96],
      [0.04, 0.88],
      [0.04, 0.12],
    ],
    holes: [
      [
        [0.14, 0.14],
        [0.14, 0.86],
        [0.86, 0.86],
        [0.86, 0.14],
      ],
    ],
  },
  {
    outer: [
      [0.22, 0.64],
      [0.64, 0.64],
      [0.64, 0.74],
      [0.22, 0.74],
    ],
  },
  {
    outer: [
      [0.3, 0.45],
      [0.78, 0.45],
      [0.78, 0.55],
      [0.3, 0.55],
    ],
  },
  {
    outer: [
      [0.22, 0.26],
      [0.7, 0.26],
      [0.7, 0.36],
      [0.22, 0.36],
    ],
  },
];

/** Oriel: the bay window it is named after, three panes across. */
const ORIEL_MARK: readonly MarkShape[] = [
  {
    outer: [
      [0.1, 0.16],
      [0.9, 0.16],
      [0.9, 0.62],
      [0.7, 0.84],
      [0.3, 0.84],
      [0.1, 0.62],
    ],
    holes: [
      [
        [0.18, 0.24],
        [0.18, 0.58],
        [0.3, 0.72],
        [0.34, 0.72],
        [0.34, 0.24],
      ],
      [
        [0.42, 0.24],
        [0.42, 0.76],
        [0.58, 0.76],
        [0.58, 0.24],
      ],
      [
        [0.66, 0.24],
        [0.66, 0.72],
        [0.7, 0.72],
        [0.82, 0.58],
        [0.82, 0.24],
      ],
    ],
  },
];

/** Ostler: a horseshoe, open at the top for luck, with a yoke across it. */
const OSTLER_MARK: readonly MarkShape[] = [
  {
    outer: [
      ...arc(0.5, 0.5, 0.4, Math.PI * 0.08, Math.PI * 0.92 - TAU, 26),
      ...arc(0.5, 0.5, 0.27, Math.PI * 0.92 - TAU, Math.PI * 0.08, 20),
    ],
  },
  {
    outer: [
      [0.24, 0.42],
      [0.76, 0.42],
      [0.76, 0.5],
      [0.24, 0.5],
    ],
  },
];

/** Kavra: two quick slashes and a dot, a bike leaving. */
const KAVRA_MARK: readonly MarkShape[] = [
  {
    outer: [
      [0.08, 0.14],
      [0.26, 0.14],
      [0.5, 0.86],
      [0.32, 0.86],
    ],
  },
  {
    outer: [
      [0.32, 0.14],
      [0.5, 0.14],
      [0.74, 0.86],
      [0.56, 0.86],
    ],
  },
  { outer: arc(0.84, 0.22, 0.08, 0, TAU, 16).slice(0, -1) },
];

export const VEHICLE_MAKERS: readonly VehicleMaker[] = [
  {
    id: 'solenne',
    name: 'Solenne',
    tagline: 'Arrive quietly. Everyone notices anyway.',
    makes: 'Luxury saloons and executive cars',
    tier: 'high',
    mark: SOLENNE_MARK,
    markColour: '#d9dcdf',
    lights: 'blade',
    grille: 'lattice',
    wheel: 'multi-spoke',
    rimColour: '#c9ccd0',
    caliperColour: '#2c2f33',
    trimColour: '#cfd2d6',
    paints: [
      { name: 'Midnight Ink', hex: '#151b2c', finish: 'metallic', premium: false },
      { name: 'Pearl Mist', hex: '#dedbd3', finish: 'pearl', premium: false },
      { name: 'Graphite', hex: '#3b3e44', finish: 'metallic', premium: false },
      { name: 'Smoked Garnet', hex: '#4c1c25', finish: 'metallic', premium: false },
      { name: 'Evening Plum', hex: '#3a2448', finish: 'pearl', premium: true },
      { name: 'Burnished Gold', hex: '#8f7648', finish: 'metallic', premium: true },
    ],
    cabin: { seat: '#c9b391', dash: '#2a2420', trim: '#1c1a19', accent: '#b89a6a' },
    badge: { front: 'lit', rear: 'chrome', frontM: 0.085, rearM: 0.075 },
    plate: 'private',
    upholstery: 'leather',
    lineup: ['solenne-nocturne', 'solenne-ledger'],
  },
  {
    id: 'torvane',
    name: 'Torvane',
    tagline: 'Built low, built fast, built to be looked at.',
    makes: 'Sports cars and supercars',
    tier: 'high',
    mark: TORVANE_MARK,
    markColour: '#e8e8e6',
    lights: 'split-slash',
    grille: 'intake',
    wheel: 'split-five',
    rimColour: '#2a2c30',
    caliperColour: '#c8a03a',
    trimColour: '#111214',
    paints: [
      { name: 'Signal Red', hex: '#b5141d', finish: 'solid', premium: false },
      { name: 'Liquid Silver', hex: '#a3a8ae', finish: 'metallic', premium: false },
      { name: 'Velvet Black', hex: '#0e0f12', finish: 'metallic', premium: false },
      { name: 'Deep Teal', hex: '#0f5f60', finish: 'pearl', premium: false },
      { name: 'Solar Orange', hex: '#d4601b', finish: 'pearl', premium: true },
      { name: 'Storm Grey', hex: '#5b6066', finish: 'matte', premium: true },
    ],
    cabin: { seat: '#1b1b1d', dash: '#141416', trim: '#0d0d0e', accent: '#c8a03a' },
    badge: { front: 'dark', rear: 'dark', frontM: 0.07, rearM: 0.07 },
    plate: 'private',
    upholstery: 'suede',
    lineup: [],
  },
  {
    id: 'ironbark',
    name: 'Ironbark',
    tagline: 'Goes where the road gave up.',
    makes: 'Four-by-fours and pickups',
    tier: 'mid',
    mark: IRONBARK_MARK,
    markColour: '#b9bcbf',
    lights: 'square-bar',
    grille: 'bar-stack',
    wheel: 'six-chunky',
    rimColour: '#3a3c3f',
    caliperColour: '#3a3c3f',
    trimColour: '#1e1f20',
    paints: [
      { name: 'Moss', hex: '#4a5a3e', finish: 'metallic', premium: false },
      { name: 'Shale', hex: '#5d6268', finish: 'metallic', premium: false },
      { name: 'Sandstone', hex: '#b8a17d', finish: 'solid', premium: false },
      { name: 'Glacier', hex: '#e5e7e5', finish: 'solid', premium: false },
      { name: 'Ember', hex: '#7c2b21', finish: 'metallic', premium: true },
    ],
    cabin: { seat: '#4a3b2e', dash: '#25221f', trim: '#1a1918', accent: '#a07c4c' },
    badge: { front: 'dark', rear: 'dark', frontM: 0.1, rearM: 0.09 },
    plate: 'private',
    upholstery: 'leather',
    lineup: [],
  },
  {
    id: 'oriel',
    name: 'Oriel',
    tagline: 'Room for everyone. Even the one who never pays fuel.',
    makes: 'Family cars, compacts and hatchbacks',
    tier: 'mid',
    mark: ORIEL_MARK,
    markColour: '#cfd3d6',
    lights: 'round-pair',
    grille: 'slot',
    wheel: 'aero-disc',
    rimColour: '#b5b9bd',
    caliperColour: '#4a4d50',
    trimColour: '#202224',
    paints: [
      { name: 'Sky Blue', hex: '#6d9ec3', finish: 'metallic', premium: false },
      { name: 'Clementine', hex: '#de873b', finish: 'solid', premium: false },
      { name: 'Cloud White', hex: '#eceae4', finish: 'solid', premium: false },
      { name: 'Sage', hex: '#90a387', finish: 'metallic', premium: false },
      { name: 'Plum', hex: '#5a3a57', finish: 'metallic', premium: false },
      { name: 'Ash Grey', hex: '#8b8f93', finish: 'metallic', premium: false },
    ],
    cabin: { seat: '#3c3f44', dash: '#2a2c2f', trim: '#1d1e20', accent: '#6d9ec3' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.08, rearM: 0.07 },
    plate: 'private',
    upholstery: 'cloth',
    lineup: [],
  },
  {
    id: 'ostler',
    name: 'Ostler',
    tagline: 'It carries the city. Nobody thanks it.',
    makes: 'Vans, lorries, buses and service fleets',
    tier: 'entry',
    mark: OSTLER_MARK,
    markColour: '#c4c7ca',
    lights: 'tall-block',
    grille: 'honeycomb',
    wheel: 'steel',
    rimColour: '#9a9ea2',
    caliperColour: '#3a3c3e',
    trimColour: '#2a2b2d',
    paints: [
      { name: 'Fleet White', hex: '#ecebe6', finish: 'solid', premium: false },
      { name: 'Overcast', hex: '#a6aaad', finish: 'solid', premium: false },
      { name: 'Harbour Navy', hex: '#1f2d46', finish: 'solid', premium: false },
      { name: 'Workshop Green', hex: '#2f5141', finish: 'solid', premium: false },
    ],
    cabin: { seat: '#34373b', dash: '#2b2d30', trim: '#202123', accent: '#d0a23c' },
    badge: { front: 'chrome', rear: 'chrome', frontM: 0.11, rearM: 0.09 },
    plate: 'fleet',
    upholstery: 'vinyl',
    lineup: [],
  },
  {
    id: 'kavra',
    name: 'Kavra',
    tagline: 'Two wheels, no excuses, slightly late anyway.',
    makes: 'Motorbikes and scooters',
    tier: 'mid',
    mark: KAVRA_MARK,
    markColour: '#e6e6e4',
    lights: 'split-slash',
    grille: 'intake',
    wheel: 'split-five',
    rimColour: '#1f2022',
    caliperColour: '#c23a24',
    trimColour: '#131415',
    paints: [
      { name: 'Scarlet', hex: '#b8231c', finish: 'pearl', premium: false },
      { name: 'Asphalt', hex: '#2a2c2f', finish: 'matte', premium: false },
      { name: 'Volt Yellow', hex: '#d6b622', finish: 'solid', premium: false },
      { name: 'Ice', hex: '#dfe4e7', finish: 'pearl', premium: false },
    ],
    cabin: { seat: '#1c1c1d', dash: '#151516', trim: '#0f0f10', accent: '#b8231c' },
    badge: { front: 'lit', rear: 'dark', frontM: 0.06, rearM: 0.05 },
    plate: 'square',
    upholstery: 'vinyl',
    lineup: [],
  },
];

/** A maker by id. Every id in `MakerId` is in the table, which a test holds. */
export function makerById(id: MakerId): VehicleMaker {
  const maker = VEHICLE_MAKERS.find((m) => m.id === id);
  if (maker === undefined) throw new Error(`No vehicle maker "${id}"`);
  return maker;
}
