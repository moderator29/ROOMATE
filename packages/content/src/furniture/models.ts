/**
 * Real furniture: which approved CC0 model draws each kind of object.
 *
 * The founder, 14 December: every room was drawn in code-built boxes and
 * read as "the old one". The asset gallery's approved pieces (Poly Haven,
 * CC0, through `pnpm assets:intake`) now draw the kinds they fit, in every
 * interior at once: the object keeps its footprint, collision, anchors and
 * verbs from the content, and only the drawing changes. A kind with no
 * model here is still built in code until one is approved.
 *
 * `fit` says how a model meets the object's box:
 * - `box`: stretched to the footprint and height exactly, for pieces whose
 *   proportions the footprint already describes (a sofa, a table, a cabinet);
 * - `height`: scaled evenly to the height and centred on the footprint, for
 *   things that must not be squashed (a plant, a lamp).
 * `turn` is the extra turn, in degrees, that faces the model's front the way
 * the code-built piece faced (towards +z in the object's own frame).
 * `part` names one node of a file that holds a set of variants side by side
 * (Poly Haven ships its plants and vases that way); without it the whole
 * scene is drawn.
 * `stands` is the height the model stands, in metres, when the object's
 * height is a working surface rather than the top of the piece: a bed's
 * height is where you lie, and its headboard rises above it.
 * `unit` is the width of one module of a fitted run, in metres: a kitchen
 * run is drawn as that many modules side by side along its long side,
 * never as one unit stretched. A run laid along z in the content stands
 * against an east wall (Flat 3B's kitchen, the grocer's till), so its
 * fronts face minus x.
 */

import type { InteriorObjectDef, ObjectKind } from '../apartment/types.js';
import { PROP_KIT } from '../props/kit.js';

export interface FurnitureModel {
  /** The gallery id; the files are under `/assets/gallery/<asset>/`. */
  readonly asset: string;
  readonly fit: 'box' | 'height';
  readonly turn: number;
  readonly part?: string;
  readonly stands?: number;
  readonly unit?: number;
  /** A colour multiplied into the model's own, where Meshy missed the brief. */
  readonly tint?: string;
  /** How far up the model its seat is, a share of its height: a low seat keeps its tall back (`seatLine`). */
  readonly seatShare?: number;
  /** Its front legs, as shares of its width and depth: where they stand, and where they meet the seat. A rung goes between them. */
  readonly frontLegs?: {
    readonly foot: readonly [number, number];
    readonly seat: readonly [number, number];
  };
  /** A lamp's light: its own colour map lit in this colour, so the bright strip glows and blooms. */
  readonly glow?: string;
  /** A finish in place of the model's own, 0 a mirror and 1 chalk: polished stone threw a lamp back in his eyes. */
  readonly roughness?: number;
}

const model = (
  asset: string,
  fit: FurnitureModel['fit'] = 'box',
  turn = 0,
  part?: string,
): FurnitureModel => (part === undefined ? { asset, fit, turn } : { asset, fit, turn, part });

/** How a fitted run is laid out: how many modules, and whether it runs along z. */
export function runOf(
  object: Pick<InteriorObjectDef, 'width' | 'depth'>,
  unit: number,
): {
  readonly count: number;
  readonly alongZ: boolean;
  readonly long: number;
  readonly short: number;
} {
  const alongZ = object.depth > object.width;
  const long = alongZ ? object.depth : object.width;
  const short = alongZ ? object.width : object.depth;
  return { count: Math.max(1, Math.round(long / unit)), alongZ, long, short };
}

export const FURNITURE_MODELS: Readonly<Partial<Record<ObjectKind, FurnitureModel>>> = {
  /* Our own (Meshy, `tools/meshy/make-furniture.ts`): no CC0 piece was modern enough. */
  /* Ref 16 (the founder's target interiors, 15 December): cream boucle,
     tan leather, a round black table, dark cabinetry, a ring pendant. */
  sofa: model('rm-sofa-boucle-cream'),
  table: model('rm-dining-table-oak'),
  /* Meshy made the leather grey; ref 16's chairs are warm tan. */
  chair: {
    ...model('rm-dining-chair-leather'),
    tint: '#c98d5f',
    seatShare: 0.544,
    frontLegs: { foot: [0.019, 0.941], seat: [0.1, 0.9] },
  },
  armchair: model('rm-armchair-boucle'),
  /* The black round table read as a hole in the rug from above; this one has a top that takes light. */
  'coffee-table': { ...model('ph-coffee-table-round-01'), roughness: 0.5 },
  'side-table': model('ph-side-table-01'),
  sideboard: model('ph-modern-wooden-cabinet'),
  /* The kit's own low oak unit: the slatted cabinet shimmered under the set. */
  'tv-stand': model('kit-living-media-unit-oak'),
  bookcase: model('ph-wooden-display-shelves-01'),
  'shop-shelf': model('ph-steel-frame-shelves-01'),
  plant: model('ph-potted-plant-04', 'height'),
  'potted-tree': model('ph-calathea-orbifolia-01', 'height', 0, 'calathea_orbifolia_01_a'),
  'ceiling-fan': model('ph-ceiling-fan', 'height'),
  'pendant-lamp': { ...model('rm-pendant-ring', 'height'), glow: '#ffd7a1' },
  'table-lamp': model('ph-desk-lamp-arm-01', 'height'),
  'picnic-table': model('ph-wooden-picnic-table'),
  'menu-board': model('ph-standing-chalkboard-01'),
  'park-lamp': model('ph-street-lamp-01', 'height'),
  /* Our own (Meshy, the home set): no CC0 bed, wardrobe or appliance fits. */
  bed: { ...model('rm-bed-upholstered-grey'), stands: 1 },
  wardrobe: model('rm-wardrobe-oak'),
  fridge: model('rm-fridge-steel'),
  cooker: model('rm-cooker-steel'),
  /* The ref-16 sink unit and graphite washer. A washer a player can open
     keeps its built door until the model carries a named one. */
  sink: model('rm-sink-unit-dark'),
  washer: model('rm-washer-graphite'),
};

/**
 * The single bed, cut into named parts (`tools/world/split-bed.ts`): the
 * model is unchanged to look at, but its made duvet and its pillow are nodes
 * of their own, so a sleeper's cover can take the made duvet's place.
 */
const SINGLE_BED: FurnitureModel = { ...model('rm-bed-double-oak'), stands: 0.97 };

/** The names of a cut bed's parts, inside the group named for the bed's object id. */
export const BED_NODES = { frame: 'frame', duvet: 'duvet', pillow: 'pillow-1' } as const;

/** The house sofa less its scatter cushions, which filled half of a seat cut for a raccoon. */
const OPEN_SOFA = model('rm-sofa-boucle-open');

/** A lamp standing on the floor and tall: the floor lamp, not the desk lamp. */
const FLOOR_LAMP = model('rm-floor-lamp-linen', 'height');

/**
 * The model that draws one object, or none. A `lamp` is a floor lamp when it
 * stands on the floor at full height and a table lamp otherwise, read from
 * where it is placed, so the data, the shop and the footprints keep the one
 * kind they already share.
 */
/**
 * Whether a wall object is a framed picture: a `picture` with no kit piece,
 * or one that used to hold a print. A wall clock or a plaster relief is a
 * `picture` by kind too, and keeps its own model.
 */
export function isPhotoFrame(object: Pick<InteriorObjectDef, 'kind' | 'kit' | 'width'>): boolean {
  return (
    object.kind === 'picture' &&
    !isRiverPicture(object) &&
    (object.kit === undefined || object.kit.includes('/print-'))
  );
}

/** Wide enough for a wall of its own: it is the river picture, cut from board (`kinds/riverPicture.ts`). */
const LARGE_PICTURE_M = 1.4;
export function isRiverPicture(object: Pick<InteriorObjectDef, 'kind' | 'kit' | 'width'>): boolean {
  return object.kind === 'picture' && object.kit === undefined && object.width >= LARGE_PICTURE_M;
}

/**
 * A home's own picks from the gallery: pieces no kit id names,
 * because the prop kit's list is generated.
 */
export const OWN_PICKS: Readonly<Record<string, FurnitureModel>> = {
  'loft/lounge-chair': model('ph-mid-century-lounge-chair'),
  'loft/ukulele': model('ph-ukulele-01', 'height'),
  /* The buffet less the vases and the dish made with it: 3B stands its own things on it. */
  'living/console-bare': model('kit-luxe-buffet-bare'),
  'living/vase': model('ph-ceramic-vase-01', 'height'),
};

/** Kit seats fitted in two parts, as the dining chair is (`seatLine`). */
export const SEAT_SHARE_OF_KIT: Readonly<Record<string, number>> = {
  'kit/luxe/lounge-chair-velvet': 0.75,
};

/** Kit pieces whose polish threw a lamp back as a white disc: an old mirror, and still the brightest thing on its wall. */
const KIT_FINISH: Readonly<Record<string, number>> = { 'kit/bath/mirror-round': 0.55 };

export function furnitureModelFor(object: InteriorObjectDef): FurnitureModel | undefined {
  /* The loft's own pieces are built to a raccoon's sizes (`props/kinds/loft.ts`). */
  if (object.look === 'loft') return undefined;
  /* A framed picture is a built frame with a photograph of the game in it (`scene/WallArt.tsx`). */
  if (isPhotoFrame(object)) return undefined;
  if (object.kit !== undefined) {
    const picked = OWN_PICKS[object.kit];
    if (picked !== undefined) return picked;
    const piece = PROP_KIT.find((entry) => entry.id === object.kit);
    if (piece !== undefined) {
      const roughness = KIT_FINISH[piece.id];
      const seatShare = SEAT_SHARE_OF_KIT[piece.id];
      return {
        ...model(piece.gallery),
        ...(roughness === undefined ? {} : { roughness }),
        ...(seatShare === undefined ? {} : { seatShare }),
      };
    }
  }
  if (object.kind === 'floor-lamp') return FLOOR_LAMP;
  if (object.kind === 'lamp') {
    const onFloor = (object.elevation ?? 0) < 0.05 && object.height >= 1.1;
    return onFloor ? FLOOR_LAMP : FURNITURE_MODELS['table-lamp'];
  }
  if (object.kind === 'bed' && object.width <= 1.25) return SINGLE_BED;
  if (object.kind === 'sofa' && object.look === 'open') return OPEN_SOFA;
  /* An island keeps its built waterfall ends and seating overhang. */
  if (object.kind === 'counter' && object.look === 'island') return undefined;
  return FURNITURE_MODELS[object.kind];
}

/** Two seats this near are the same one, as shares of the height. */
const SAME_LINE = 0.01;

/**
 * Where the model's seat is up its height and where the piece has it, both
 * as shares, for a model whose legs and back are fitted apart; null where
 * one stretch does for both.
 */
export function seatLine(
  object: Pick<InteriorObjectDef, 'height' | 'restAt'>,
  model: Pick<FurnitureModel, 'seatShare'>,
): { readonly from: number; readonly to: number } | null {
  const surfaceY = object.restAt?.find(({ pose }) => pose === 'sit')?.surfaceY;
  if (model.seatShare === undefined || surfaceY === undefined) return null;
  const to = surfaceY / object.height;
  return Math.abs(to - model.seatShare) < SAME_LINE ? null : { from: model.seatShare, to };
}

/** A height up the model, a share, with its seat moved from one line to another. */
export function onSeatLine(
  share: number,
  { from, to }: { readonly from: number; readonly to: number },
): number {
  return share <= from ? (share * to) / from : 1 - ((1 - share) * (1 - to)) / (1 - from);
}

/** Every model the catalogue can ask for. */
export const FURNITURE_ASSETS: readonly string[] = [
  ...new Set([
    ...Object.values(FURNITURE_MODELS).map((m) => m.asset),
    FLOOR_LAMP.asset,
    SINGLE_BED.asset,
    OPEN_SOFA.asset,
  ]),
];

/** The served path of a furniture model at a level of detail. */
export function furnitureModelUrl(asset: string, level: 0 | 1 | 2 = 0): string {
  return `/assets/gallery/${asset}/${asset}${level === 0 ? '' : `.lod${String(level)}`}.glb`;
}

/**
 * When a home's modelled furniture is asked for.
 *
 * What he can see from where he stands as his door opens (`seenFrom`) comes
 * with the home, down to the clock on the wall: nothing appears in a room he
 * is already in. On his first visit of the day the rooms behind a shut door
 * come a moment after, which keeps them out of the first load (CLAUDE.md §9).
 */
export const LATE_DRESSING = {
  /**
   * Seconds after the player is in and the page has idled: past the second in
   * which a request still counts as first load (`FIRST_PLAYABLE_SETTLE_MS`),
   * and well before he has walked to a door.
   */
  afterSeconds: 1.2,
  /** Seconds a late piece takes to fade up, if he got there first. */
  fadeSeconds: 0.8,
} as const;
