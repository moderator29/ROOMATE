/**
 * Number 14 as one thing: six floors, stacked, with what is on each of them.
 *
 * The founder sent `docs/refs/city/04-dollshouse-block-many-floors.png` and
 * said to build it. It is a block of flats cut open — every floor and every
 * home visible at once, stairs and landings between them — and ROOMATE is a
 * block of flats that had never once been shown as one. A player lived in 3B
 * and could not have told you there was a 3A.
 *
 * This is the stack, and it is assembled from what the building already says
 * about itself rather than written out again: the levels and their shut
 * lines come from the lift's own plate, the landings from the interiors, the
 * homes from the neighbours. Nothing here can disagree with the floor the
 * player is standing on, because it is the same data the floor is built
 * from. `docs/FEEL.md` §10: a screen shows the real thing or it is not
 * drawn.
 */

import { PALETTE, PROPS } from '../palette.js';
import type { ObjectKind } from '../apartment/types.js';
import { HOME_UNIT } from '../city/places.js';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { NUMBER_14_STOPS } from './lift.js';
import { NEIGHBOURS, type NeighbourDef } from './neighbours.js';

export interface BlockUnitDef {
  /** The home's place id. */
  readonly place: string;
  /** What is on its door. */
  readonly plate: string;
  /** Shown on the card when the home is tapped. */
  readonly name: string;
  readonly line: string;
  /** True for Flat 3B: the one home whose contents the view really knows. */
  readonly yours: boolean;
  /** The neighbour who lives there, when it is not yours. */
  readonly neighbour: NeighbourDef | null;
}

export interface BlockLevelDef {
  /** Storeys above the ground. */
  readonly level: number;
  /** What is on the lift button: 'G', '3'. */
  readonly plate: string;
  readonly name: string;
  /** The landing's place id, or null where the lift does not stop. */
  readonly landing: string | null;
  /** Why there is no landing. Present exactly when `landing` is null. */
  readonly shutLine?: string;
  /** The homes that open onto it. Empty on a floor nobody can reach. */
  readonly units: readonly BlockUnitDef[];
}

const YOURS: BlockUnitDef = {
  place: HOME_UNIT,
  plate: '3B',
  name: FLAT_3B.name,
  line: 'Home. Four raccoons, one kitchen, rent every week.',
  yours: true,
  neighbour: null,
};

const unitFor = (neighbour: NeighbourDef): BlockUnitDef => ({
  place: neighbour.place,
  plate: neighbour.plate,
  name: neighbour.name,
  line: neighbour.line,
  yours: false,
  neighbour,
});

/**
 * The building, top floor first, which is the order a lift plate is read in
 * and the order a cutaway is looked at.
 */
export const NUMBER_14_BLOCK: readonly BlockLevelDef[] = NUMBER_14_STOPS.map((stop) => {
  const homes = NEIGHBOURS.filter((neighbour) => neighbour.level === stop.level).map(unitFor);
  const units = stop.level === 3 ? [...homes, YOURS] : homes;
  return {
    level: stop.level,
    plate: stop.plate,
    name: stop.name,
    landing: stop.place,
    ...(stop.shutLine === undefined ? {} : { shutLine: stop.shutLine }),
    // Highest plate first on a landing, so 3A, 3B, 3C read left to right.
    units: [...units].sort((a, b) => a.plate.localeCompare(b.plate)),
  };
});

/** The level a place is on, if it is anywhere in Number 14. */
export function levelOf(place: string): number | null {
  for (const level of NUMBER_14_BLOCK) {
    if (level.landing === place) return level.level;
    if (level.units.some((unit) => unit.place === place)) return level.level;
  }
  return null;
}

/**
 * How the cutaway is drawn, in its own metres.
 *
 * The block view is a model of the building rather than the building itself,
 * so it has its own scale: a floor two metres high reads on a phone where a
 * floor three metres high does not, and the furniture in 3B is massed rather
 * than rebuilt. All of it is tuning, which CLAUDE.md §8 keeps out of the
 * renderer.
 */
export const BLOCK_VIEW = {
  /** Height of one storey in the model, floor slab to floor slab. */
  storey: 2.05,
  /** Thickness of a floor slab. */
  slab: 0.18,
  /** The building's width and depth in the model. */
  width: 13,
  depth: 3.5,
  /** Where the stair and lift core stops, measured from the west end. */
  core: 3.4,
  /** Height of the back wall of a floor, under the slab above it. */
  wall: 1.85,
  /** How much of a floor's width one home takes. */
  unitWidth: 2.1,
  /** How far the model is scaled down from the real landing's 16 m. */
  scale: 0.62,
  /** How much a prop in 3B is shrunk when it is massed into the cutaway. */
  massing: 0.92,
  /** The lowest a massed prop is allowed to be, so nothing vanishes. */
  minProp: 0.06,
} as const;

/** The words the block view itself needs. Everything else is world data. */
export const BLOCK_COPY = {
  /** The pill that opens it, and its heading. */
  title: 'The block',
  /** Under the heading: what the building is. */
  subtitle: 'Number 14, Market Row',
  /** On the floor the player is standing on. */
  youAreHere: 'You are here',
  /** On Flat 3B. */
  yours: 'Yours',
  /** A neighbour who is in right now. */
  in: 'In',
  /** A neighbour who is out right now. */
  out: 'Out',
  /** The prompt before anything is tapped. */
  pick: 'Tap a floor to see who is in.',
  close: 'Close',
  /** The gold key: one door away, or the lift first. */
  go: 'Go there',
  goByLift: 'Out to the lift',
} as const;

/**
 * What colour a thing in Flat 3B is when the block view masses it into one
 * box, by kind.
 *
 * The cutaway is the whole building on one screen, so a chair is a few
 * pixels: it reads by colour and silhouette or it does not read. Every
 * colour here is one the flat already pays a draw call for, so the
 * miniature and the room agree about what a sofa looks like, and nothing
 * new is added to the palette for a view.
 */
const MASS: Readonly<Partial<Record<ObjectKind, string>>> = {
  fridge: PROPS.applianceWhite,
  cooker: PROPS.applianceShade,
  sink: PROPS.porcelain,
  counter: PROPS.woodPale,
  cupboard: PROPS.woodPale,
  washer: PROPS.applianceWhite,
  'drying-rack': PROPS.rail,
  sofa: PALETTE.fabric,
  'coffee-table': PALETTE.woodWarm,
  table: PALETTE.woodWarm,
  chair: PROPS.woodPale,
  stool: PROPS.woodPale,
  desk: PALETTE.woodWarm,
  sideboard: PALETTE.woodWarm,
  'tv-stand': PALETTE.woodWarm,
  tv: PROPS.charcoal,
  bed: PROPS.linenBlue,
  wardrobe: PALETTE.woodWarm,
  plant: PROPS.leaf,
  lamp: PROPS.lampShade,
  rug: PROPS.rug,
  toilet: PROPS.porcelain,
  shower: PROPS.glass,
  basin: PROPS.porcelain,
  basket: PROPS.cork,
  books: PROPS.bookA,
  'bin-bag': PROPS.charcoal,
};

/** The colour the block view masses a prop in, with a fallback for the rest. */
export function massColour(kind: ObjectKind): string {
  return MASS[kind] ?? PROPS.woodPale;
}

/** The kinds the cutaway leaves out: too small or too flat to read at all. */
const UNMASSED: ReadonlySet<ObjectKind> = new Set<ObjectKind>([
  'picture',
  'clock',
  'bunting',
  'sign',
  'pinboard',
  'shelf',
  'mirror',
  'window',
  'door',
  'rail',
  'mug',
  'bowl',
  'bottle',
  'slippers',
  'laptop',
  'kettle',
]);

/** Whether this prop is worth a box in the miniature. */
export function worthMassing(kind: ObjectKind): boolean {
  return !UNMASSED.has(kind);
}
