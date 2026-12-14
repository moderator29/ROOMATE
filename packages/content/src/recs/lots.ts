/**
 * Lot recipes: designed variation, written by hand (W-02 in `docs/IDEAS.md`).
 *
 * The directive: "no repetitive buildings, identical streets, cloned houses";
 * "variation must be designed and curated". A recipe fixes seven axes for one
 * lot. A district's rules say which values each axis may take there (from
 * its card in `docs/design/DISTRICT-KITS.md`), and one hero lot per district
 * breaks those rules on purpose. Nothing here is rolled: every recipe is
 * written out, and `packages/sim/src/recs/lotRules.ts` fails the build if two
 * neighbours share more than four axes or share a move.
 *
 * Lane 10 owns the building kit and Lane 2 the layout. This is a new module
 * for them to adopt: `docs/design/recs/W-02.md`.
 */

export type LotMassing =
  | 'single-box'
  | 'stacked-cantilever'
  | 'two-box-offset'
  | 'mirrored-duplex'
  | 'l-court'
  | 'terrace'
  | 'long-pavilion'
  | 'podium-tower';

/** Two main materials: the body first, the base second. The accent comes with the pair. */
export type LotMaterials =
  | 'cream-charcoal'
  | 'timber-stone'
  | 'white-walnut'
  | 'grey-oak'
  | 'stone-bronze'
  | 'redbrick-white'
  | 'brownbrick-cream'
  | 'glass-palestone'
  | 'glass-charcoal';

export type LotRoof =
  'flat-parapet' | 'deep-slab' | 'roof-terrace' | 'pitched' | 'setback-crown' | 'planted-roof';

/** The one strong move. Six, from the galleries study. */
export type LotMove =
  | 'floating-roof'
  | 'planted-split'
  | 'raised-box'
  | 'curved-wall'
  | 'glass-lantern'
  | 'courtyard-tree';

export type LotBoundary =
  | 'clipped-hedge'
  | 'low-wall-hedge'
  | 'walled-gate'
  | 'open-lawn'
  | 'timber-screen'
  | 'railings'
  | 'podium-kerb'
  | 'post-and-rail';

export type LotPlanting =
  | 'temperate-lawn'
  | 'palm-formal'
  | 'tropical-broadleaf'
  | 'cottage-mixed'
  | 'pine-natural'
  | 'podium-trough';

export type LotLights =
  | 'porch-path'
  | 'soffit-downlights'
  | 'step-and-wash'
  | 'garden-uplights'
  | 'lobby-glow'
  | 'lantern-warm';

/** The seven curated axes, in the order the recommendation lists them. */
export const LOT_AXES = [
  'massing',
  'materials',
  'roof',
  'move',
  'boundary',
  'planting',
  'lights',
] as const;
export type LotAxis = (typeof LOT_AXES)[number];

export interface LotRecipe {
  readonly id: string;
  /** The house name or number on the gate post. Invented, never a real place. */
  readonly name: string;
  readonly massing: LotMassing;
  readonly materials: LotMaterials;
  readonly roof: LotRoof;
  readonly move: LotMove;
  readonly boundary: LotBoundary;
  readonly planting: LotPlanting;
  readonly lights: LotLights;
  readonly storeys: number;
  /** The one lot in the district that breaks its rules on purpose. */
  readonly hero: boolean;
}

export interface DistrictLotRules {
  readonly massing: readonly LotMassing[];
  readonly materials: readonly LotMaterials[];
  readonly roof: readonly LotRoof[];
  readonly boundary: readonly LotBoundary[];
  readonly planting: readonly LotPlanting[];
  readonly lights: readonly LotLights[];
  /** Fewest and most storeys (homes 2 to 3, blocks 4 to 12, towers 20 to 60: ruled 14 December). */
  readonly storeys: readonly [number, number];
}

export interface ShowcaseStreet {
  readonly district: string;
  readonly name: string;
  /** Frontage and depth of one lot, metres. */
  readonly lotWidth: number;
  readonly lotDepth: number;
  /** Metres from the back of the pavement to the front wall. */
  readonly setback: number;
  /** Storey height, metres: 3.0 homes, 3.5 offices and towers (kit cards §1). */
  readonly storeyHeight: number;
  /** Lots along each side, in street order. `north[i]` faces `south[i]`. */
  readonly north: readonly LotRecipe[];
  readonly south: readonly LotRecipe[];
}

/** How alike two neighbours may be: at most this many of the seven axes. */
export const LOT_MAX_SHARED_AXES = 4;

/** The accent and the parts a material pair is built from. Surfaces, never colours. */
export const LOT_MATERIAL_SURFACES = {
  'cream-charcoal': {
    body: 'renderCream',
    base: 'brickDark',
    accent: 'timber',
    frame: 'metalDark',
  },
  'timber-stone': {
    body: 'timber',
    base: 'stoneCharcoal',
    accent: 'renderWhite',
    frame: 'metalDark',
  },
  'white-walnut': {
    body: 'renderWhite',
    base: 'stonePale',
    accent: 'timberDark',
    frame: 'metalDark',
  },
  'grey-oak': { body: 'renderGrey', base: 'stoneCharcoal', accent: 'timber', frame: 'metalDark' },
  'stone-bronze': {
    body: 'stonePale',
    base: 'stoneCharcoal',
    accent: 'bronze',
    frame: 'metalDark',
  },
  'redbrick-white': {
    body: 'brickRed',
    base: 'brickDark',
    accent: 'renderWhite',
    frame: 'renderWhite',
  },
  'brownbrick-cream': {
    body: 'brickDark',
    base: 'stoneCharcoal',
    accent: 'renderCream',
    frame: 'renderCream',
  },
  'glass-palestone': {
    body: 'stonePale',
    base: 'stoneCharcoal',
    accent: 'steel',
    frame: 'metalDark',
  },
  'glass-charcoal': {
    body: 'stoneCharcoal',
    base: 'metalDark',
    accent: 'bronze',
    frame: 'metalDark',
  },
} as const satisfies Record<LotMaterials, Record<'body' | 'base' | 'accent' | 'frame', string>>;

export const DISTRICT_LOT_RULES: Readonly<Record<string, DistrictLotRules>> = {
  larkhill: {
    massing: ['single-box', 'stacked-cantilever', 'two-box-offset', 'mirrored-duplex', 'l-court'],
    materials: ['cream-charcoal', 'timber-stone', 'white-walnut', 'grey-oak'],
    roof: ['flat-parapet', 'deep-slab', 'roof-terrace', 'planted-roof'],
    boundary: ['clipped-hedge', 'low-wall-hedge', 'open-lawn', 'timber-screen'],
    planting: ['temperate-lawn', 'cottage-mixed'],
    lights: ['porch-path', 'soffit-downlights', 'step-and-wash'],
    storeys: [1, 2],
  },
  hillcrest: {
    massing: ['long-pavilion', 'l-court', 'stacked-cantilever', 'two-box-offset'],
    materials: ['stone-bronze', 'white-walnut', 'timber-stone', 'glass-palestone'],
    roof: ['deep-slab', 'roof-terrace', 'planted-roof', 'flat-parapet'],
    boundary: ['walled-gate', 'low-wall-hedge', 'timber-screen'],
    planting: ['palm-formal', 'tropical-broadleaf'],
    lights: ['soffit-downlights', 'garden-uplights', 'step-and-wash'],
    storeys: [1, 2],
  },
  'old-lanes': {
    massing: ['terrace', 'two-box-offset', 'single-box', 'mirrored-duplex'],
    materials: ['redbrick-white', 'brownbrick-cream', 'cream-charcoal'],
    roof: ['pitched', 'flat-parapet'],
    boundary: ['railings', 'low-wall-hedge', 'clipped-hedge'],
    planting: ['cottage-mixed', 'temperate-lawn'],
    lights: ['porch-path', 'lantern-warm'],
    storeys: [2, 3],
  },
  'tower-quay': {
    massing: ['podium-tower', 'stacked-cantilever'],
    materials: ['glass-palestone', 'glass-charcoal', 'stone-bronze', 'cream-charcoal'],
    roof: ['setback-crown', 'roof-terrace', 'planted-roof', 'flat-parapet'],
    boundary: ['podium-kerb', 'low-wall-hedge'],
    planting: ['podium-trough', 'palm-formal', 'temperate-lawn'],
    lights: ['lobby-glow', 'soffit-downlights', 'step-and-wash', 'garden-uplights'],
    storeys: [8, 40],
  },
  'the-green': {
    massing: ['single-box', 'long-pavilion', 'l-court', 'two-box-offset'],
    materials: ['timber-stone', 'grey-oak', 'white-walnut', 'brownbrick-cream'],
    roof: ['pitched', 'deep-slab', 'planted-roof'],
    boundary: ['post-and-rail', 'open-lawn', 'clipped-hedge'],
    planting: ['pine-natural', 'cottage-mixed'],
    lights: ['porch-path', 'lantern-warm', 'garden-uplights'],
    storeys: [1, 2],
  },
};

function lot(
  id: string,
  name: string,
  massing: LotMassing,
  materials: LotMaterials,
  roof: LotRoof,
  move: LotMove,
  boundary: LotBoundary,
  planting: LotPlanting,
  lights: LotLights,
  storeys: number,
  hero = false,
): LotRecipe {
  return { id, name, massing, materials, roof, move, boundary, planting, lights, storeys, hero };
}

export const SHOWCASE_STREETS: readonly ShowcaseStreet[] = [
  {
    district: 'larkhill',
    name: 'Larkhill Rise',
    lotWidth: 19,
    lotDepth: 24,
    setback: 7,
    storeyHeight: 3,
    north: [
      lot(
        'lark-1',
        '1',
        'stacked-cantilever',
        'cream-charcoal',
        'flat-parapet',
        'raised-box',
        'clipped-hedge',
        'temperate-lawn',
        'porch-path',
        2,
      ),
      lot(
        'lark-3',
        '3',
        'two-box-offset',
        'timber-stone',
        'deep-slab',
        'planted-split',
        'low-wall-hedge',
        'cottage-mixed',
        'soffit-downlights',
        2,
      ),
      lot(
        'lark-5',
        'Glasshouse',
        'long-pavilion',
        'stone-bronze',
        'deep-slab',
        'floating-roof',
        'timber-screen',
        'palm-formal',
        'garden-uplights',
        1,
        true,
      ),
      lot(
        'lark-7',
        '7',
        'mirrored-duplex',
        'white-walnut',
        'roof-terrace',
        'curved-wall',
        'open-lawn',
        'temperate-lawn',
        'step-and-wash',
        2,
      ),
    ],
    south: [
      lot(
        'lark-2',
        '2',
        'l-court',
        'grey-oak',
        'planted-roof',
        'courtyard-tree',
        'low-wall-hedge',
        'cottage-mixed',
        'step-and-wash',
        1,
      ),
      lot(
        'lark-4',
        '4',
        'single-box',
        'white-walnut',
        'flat-parapet',
        'glass-lantern',
        'open-lawn',
        'temperate-lawn',
        'porch-path',
        2,
      ),
      lot(
        'lark-6',
        '6',
        'stacked-cantilever',
        'cream-charcoal',
        'roof-terrace',
        'curved-wall',
        'clipped-hedge',
        'cottage-mixed',
        'soffit-downlights',
        2,
      ),
      lot(
        'lark-8',
        '8',
        'two-box-offset',
        'timber-stone',
        'deep-slab',
        'floating-roof',
        'timber-screen',
        'cottage-mixed',
        'porch-path',
        2,
      ),
    ],
  },
  {
    district: 'hillcrest',
    name: 'Crest Loop',
    lotWidth: 28,
    lotDepth: 34,
    setback: 10,
    storeyHeight: 3.2,
    north: [
      lot(
        'crest-1',
        'Stonefold',
        'long-pavilion',
        'stone-bronze',
        'deep-slab',
        'floating-roof',
        'walled-gate',
        'palm-formal',
        'soffit-downlights',
        1,
      ),
      lot(
        'crest-2',
        'The Crest',
        'stacked-cantilever',
        'glass-charcoal',
        'setback-crown',
        'glass-lantern',
        'walled-gate',
        'tropical-broadleaf',
        'garden-uplights',
        3,
        true,
      ),
      lot(
        'crest-3',
        'Palmrow',
        'l-court',
        'white-walnut',
        'roof-terrace',
        'courtyard-tree',
        'low-wall-hedge',
        'palm-formal',
        'step-and-wash',
        2,
      ),
    ],
    south: [
      lot(
        'crest-4',
        'Highwater',
        'two-box-offset',
        'timber-stone',
        'planted-roof',
        'planted-split',
        'timber-screen',
        'tropical-broadleaf',
        'garden-uplights',
        2,
      ),
      lot(
        'crest-5',
        'Longview',
        'l-court',
        'glass-palestone',
        'flat-parapet',
        'curved-wall',
        'low-wall-hedge',
        'palm-formal',
        'soffit-downlights',
        2,
      ),
      lot(
        'crest-6',
        'Ember House',
        'stacked-cantilever',
        'stone-bronze',
        'deep-slab',
        'raised-box',
        'walled-gate',
        'tropical-broadleaf',
        'step-and-wash',
        2,
      ),
    ],
  },
  {
    district: 'old-lanes',
    name: 'Tanner Lane',
    lotWidth: 11,
    lotDepth: 20,
    setback: 3.5,
    storeyHeight: 3,
    north: [
      lot(
        'tan-9',
        '9',
        'terrace',
        'redbrick-white',
        'pitched',
        'curved-wall',
        'railings',
        'cottage-mixed',
        'porch-path',
        3,
      ),
      lot(
        'tan-11',
        '11',
        'terrace',
        'brownbrick-cream',
        'pitched',
        'glass-lantern',
        'low-wall-hedge',
        'temperate-lawn',
        'lantern-warm',
        2,
      ),
      lot(
        'tan-13',
        '13',
        'two-box-offset',
        'cream-charcoal',
        'flat-parapet',
        'planted-split',
        'clipped-hedge',
        'cottage-mixed',
        'porch-path',
        2,
      ),
      lot(
        'tan-15',
        '15',
        'terrace',
        'redbrick-white',
        'pitched',
        'courtyard-tree',
        'low-wall-hedge',
        'temperate-lawn',
        'lantern-warm',
        3,
      ),
      lot(
        'tan-17',
        '17',
        'mirrored-duplex',
        'brownbrick-cream',
        'flat-parapet',
        'raised-box',
        'railings',
        'cottage-mixed',
        'porch-path',
        2,
      ),
    ],
    south: [
      lot(
        'tan-10',
        '10',
        'single-box',
        'brownbrick-cream',
        'flat-parapet',
        'planted-split',
        'clipped-hedge',
        'temperate-lawn',
        'lantern-warm',
        2,
      ),
      lot(
        'tan-12',
        '12',
        'mirrored-duplex',
        'redbrick-white',
        'pitched',
        'courtyard-tree',
        'railings',
        'cottage-mixed',
        'porch-path',
        2,
      ),
      lot(
        'tan-14',
        'The Splinter',
        'stacked-cantilever',
        'timber-stone',
        'deep-slab',
        'floating-roof',
        'timber-screen',
        'temperate-lawn',
        'soffit-downlights',
        3,
        true,
      ),
      lot(
        'tan-16',
        '16',
        'single-box',
        'cream-charcoal',
        'pitched',
        'glass-lantern',
        'railings',
        'cottage-mixed',
        'porch-path',
        2,
      ),
      lot(
        'tan-18',
        '18',
        'terrace',
        'redbrick-white',
        'pitched',
        'curved-wall',
        'clipped-hedge',
        'temperate-lawn',
        'lantern-warm',
        3,
      ),
    ],
  },
  {
    district: 'tower-quay',
    name: 'Quay Boulevard',
    lotWidth: 36,
    lotDepth: 34,
    setback: 2,
    storeyHeight: 3.5,
    north: [
      lot(
        'quay-1',
        'Tower Nine',
        'podium-tower',
        'glass-palestone',
        'setback-crown',
        'glass-lantern',
        'podium-kerb',
        'podium-trough',
        'lobby-glow',
        32,
      ),
      lot(
        'quay-2',
        'Reedhouse',
        'stacked-cantilever',
        'stone-bronze',
        'planted-roof',
        'planted-split',
        'low-wall-hedge',
        'palm-formal',
        'soffit-downlights',
        10,
      ),
      lot(
        'quay-3',
        'Tidewatch',
        'podium-tower',
        'glass-charcoal',
        'roof-terrace',
        'curved-wall',
        'podium-kerb',
        'temperate-lawn',
        'step-and-wash',
        24,
      ),
    ],
    south: [
      lot(
        'quay-4',
        'Boathall',
        'long-pavilion',
        'timber-stone',
        'deep-slab',
        'floating-roof',
        'open-lawn',
        'cottage-mixed',
        'lantern-warm',
        2,
        true,
      ),
      lot(
        'quay-5',
        'Mooring One',
        'podium-tower',
        'cream-charcoal',
        'flat-parapet',
        'raised-box',
        'podium-kerb',
        'podium-trough',
        'garden-uplights',
        20,
      ),
      lot(
        'quay-6',
        'Lanternworks',
        'stacked-cantilever',
        'glass-palestone',
        'setback-crown',
        'courtyard-tree',
        'low-wall-hedge',
        'palm-formal',
        'lobby-glow',
        12,
      ),
    ],
  },
  {
    district: 'the-green',
    name: 'Lakeside Lane',
    lotWidth: 24,
    lotDepth: 26,
    setback: 9,
    storeyHeight: 3,
    north: [
      lot(
        'lake-1',
        'Fernbank',
        'single-box',
        'timber-stone',
        'pitched',
        'courtyard-tree',
        'post-and-rail',
        'pine-natural',
        'porch-path',
        1,
      ),
      lot(
        'lake-2',
        'Heron Rest',
        'long-pavilion',
        'grey-oak',
        'deep-slab',
        'floating-roof',
        'open-lawn',
        'cottage-mixed',
        'lantern-warm',
        1,
      ),
      lot(
        'lake-3',
        'The Lookout',
        'stacked-cantilever',
        'glass-charcoal',
        'roof-terrace',
        'raised-box',
        'timber-screen',
        'pine-natural',
        'soffit-downlights',
        3,
        true,
      ),
    ],
    south: [
      lot(
        'lake-4',
        'Mossgate',
        'l-court',
        'brownbrick-cream',
        'planted-roof',
        'planted-split',
        'clipped-hedge',
        'cottage-mixed',
        'garden-uplights',
        1,
      ),
      lot(
        'lake-5',
        'Pinecote',
        'two-box-offset',
        'white-walnut',
        'pitched',
        'glass-lantern',
        'post-and-rail',
        'pine-natural',
        'porch-path',
        2,
      ),
      lot(
        'lake-6',
        'Stillwater',
        'long-pavilion',
        'timber-stone',
        'deep-slab',
        'curved-wall',
        'open-lawn',
        'pine-natural',
        'lantern-warm',
        1,
      ),
    ],
  },
];

export function showcaseStreet(district: string): ShowcaseStreet | undefined {
  return SHOWCASE_STREETS.find((street) => street.district === district);
}
