/**
 * Market Row, described rather than modelled.
 *
 * Four kilobytes of data that grow into a street of a hundred-odd buildings,
 * identically on every device. The palette is the flat's own
 * (`packages/content/src/palette.ts`) pushed outdoors: the same warm neutrals
 * and greens, so walking out of the front door does not look like walking
 * into another game. Reference 04 for the material language, global 07 for
 * the density only — never for its art, and never for a real place.
 */

import { PALETTE, PROPS } from '../palette.js';
import {
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  GROCER,
  HARDWARE_STALL,
  HOSPITAL,
  HOSPITAL_ANCHOR,
  HOME_BUILDING,
  OVERNIGHT,
  OVERNIGHT_ANCHOR,
  MARKET_BUILDING,
  MARKET_ROW_ANCHORS,
  SEED_DISTRICT,
  SHOP_ANCHORS,
  SHOWROOM,
  SOCIAL_VENUE,
  SQUARE_ANCHOR,
  SQUARE_BLOCK,
} from './places.js';
import { SQUARE_PAVILION } from './square.js';
import { LOOP_ROUTE } from '../transit/routes.js';
import { MEND_COLOURS, MEND_FRONT } from './hospital.js';
import { OVERNIGHT_COLOURS, OVERNIGHT_FRONT } from '../leisure/colours.js';

/**
 * Facades: enough variety that a run of buildings never reads as one block.
 *
 * Half of these are the flat's own warm neutrals, so the street belongs to
 * the same game as the room; the other half are the saturated-but-matte
 * colours the founder's neighbourhood references get their life from. No
 * gloss, no gradient: every one is a flat Lambert colour, like the props.
 */
const FACADES = [
  '#d9cdbc',
  '#c9b9a4',
  '#e2d6c2',
  '#bfc9b4',
  '#d6c0a8',
  '#cfd6cc',
  '#c4a98f',
  '#e4dccb',
  '#c86f52',
  '#e0a53f',
  '#6f9f8c',
  '#8aa8c4',
  '#b8577f',
  '#7f9a5a',
] as const;

const ROOFS = [
  '#7d6a58',
  '#6f7a68',
  '#8c6b52',
  '#5f6b63',
  '#9a7f62',
  '#4e6470',
  '#a1553f',
] as const;

const AWNINGS = [PALETTE.fabric, PALETTE.accent, '#5d8f6e', '#c47d3a', '#7f9bb5'] as const;

/**
 * Kerb lengths, in metres. A stop holds the Loop's coach (8.2 m) with two
 * metres clear at each end to pull in and out; a loading bay holds one van
 * (5 m) with room to open its back doors.
 */
export const KERB_ZONE_LENGTH = { stop: 12.2, loading: 7.5 } as const;

/**
 * The Row's kerbs that are not for parking (MKT-050, MKT-051). Every Loop
 * stop is kept clear, and the hall's goods come in through one loading bay
 * on the kerb in front of it, west of its door, clear of the junction and of
 * the zebra at x 31, where the delivery van stands. District metres, as the stops are; the
 * hall's door is at x 41 on this kerb (`generateDistrict`).
 */
const MARKET_ROW_KERB_ZONES = [
  ...LOOP_ROUTE.stops.map((stop) => ({
    id: `stop-${stop.id}`,
    use: 'stop' as const,
    x: stop.x,
    z: stop.z,
    length: KERB_ZONE_LENGTH.stop,
  })),
  {
    id: 'hall-loading',
    use: 'loading' as const,
    x: 25.5,
    z: 19,
    length: KERB_ZONE_LENGTH.loading,
  },
];

export const MARKET_ROW = {
  id: SEED_DISTRICT,
  name: 'Market Row',
  kind: 'market' as const,
  /** Change this string and the whole district changes, the same way for all. */
  seed: 'market-row-01',
  grid: {
    blocksX: 4,
    blocksZ: 3,
    blockWidth: 44,
    blockDepth: 34,
    /*
     * Wide enough for what stands on it.
     *
     * At 12 the carriageway was 7.2 m between kerbs, and the two things we
     * put on it did not fit: `lanes.ts` sets a lane centre 1.8 m either
     * side of the middle (4.2 m from the block edge) and `generate.ts`
     * parked cars 4.1 m from it. A tenth of a metre apart, so the traffic
     * drove straight through the parked row — which is the pile-up in the
     * founder's frame of 8 December, and it was never a look problem.
     *
     * A hauler is 2.2 m across and a coach 2.3, so a parked row and a
     * moving lane need 2.25 m between centre lines before they touch at
     * all. 18 gives 2.8. The arithmetic is held by a test in
     * `apps/client/src/world/transit/lanes.test.ts` so the next person to
     * tune either number is told rather than photographed.
     */
    streetWidth: 18,
    pavement: 2.4,
  },
  lots: { minWidth: 7, maxWidth: 13, depth: 11 },
  mix: [
    { archetype: 'shophouse' as const, weight: 42 },
    { archetype: 'tenement' as const, weight: 30 },
    { archetype: 'kiosk' as const, weight: 10 },
    { archetype: 'tower' as const, weight: 8 },
    { archetype: 'hall' as const, weight: 5 },
    { archetype: 'yard' as const, weight: 5 },
  ],
  palette: {
    ground: PALETTE.floorPale,
    /*
     * Tarmac, and it has to read as tarmac from the playing camera.
     *
     * This was '#9a9a93' against a '#b9bcb4' pavement: a luminance step of
     * about a sixth, which on a 390-pixel-tall phone is no step at all. The
     * street photographed as one continuous pale slab with white stripes
     * painted across it, and the founder's note on 8 December was exactly
     * that — there is no road in the picture. The centre dashes, the gutter
     * and the crossing were all being drawn correctly onto a surface the
     * eye could not separate from the kerb it met.
     *
     * A road is darker than what people walk on. That is the whole of it,
     * and it is true in every reference we hold. This is a little under
     * half the pavement's luminance, warm rather than blue so it still
     * belongs to the Row's soft daylight, and never near black: worn
     * asphalt in even light, not a night road.
     */
    road: '#6b6c66',
    pavement: PROPS.steel,
    facades: FACADES,
    roofs: ROOFS,
    trim: PALETTE.trimWhite,
    glass: PROPS.glass,
    awnings: AWNINGS,
    foliage: [PROPS.leaf, PROPS.leafDeep, '#6aa85f'],
    /* Road paint: a worn off-white, never pure, like everything else here. */
    paint: '#e4e2d4',
    /*
     * The warms a street turns on at dusk. Reference 06 is not one neon
     * colour, it is a window, a sign and a lantern disagreeing slightly —
     * so this is a handful of warms and one cool, and the generator spreads
     * them over the frontages by seed.
     */
    nightGlow: ['#ffd98a', '#ffc46a', '#ffeab8', '#f6a95c', '#ffdca0', '#bfe0f0'],
  },
  landmarks: [
    {
      id: 'number-14',
      name: 'Number 14',
      archetype: 'tenement' as const,
      anchor: MARKET_ROW_ANCHORS.home,
      floors: 6,
      facade: '#c8b7a0',
      roof: '#6f5a49',
      place: HOME_BUILDING,
      minWidth: 16,
    },
    {
      id: 'market-hall',
      name: 'Market hall',
      archetype: 'hall' as const,
      anchor: MARKET_ROW_ANCHORS.market,
      floors: 1,
      facade: '#e0d3bb',
      roof: '#8c6b52',
      place: MARKET_BUILDING,
      venue: { kind: 'market', ref: 'market-row-market' },
      minWidth: 24,
    },
    /*
     * The retail street. Each one claims the lot nearest its anchor and
     * replaces whatever the generator rolled there, so a shop is always
     * where the data says and never where a seed happened to put it. The
     * archetype is the silhouette: a kiosk reads as a corner shop from
     * across the road, a hall as a showroom, a shophouse as a grocer.
     */
    {
      id: 'late-shelf',
      name: 'The Late Shelf',
      archetype: 'kiosk' as const,
      anchor: SHOP_ANCHORS.cornerShop,
      floors: 1,
      facade: '#e0a53f',
      roof: '#8c6b52',
      place: CORNER_SHOP,
      venue: { kind: 'shop', ref: 'corner-shop' },
      minWidth: 8,
    },
    {
      id: 'green-crate',
      name: 'The Green Crate',
      archetype: 'shophouse' as const,
      anchor: SHOP_ANCHORS.grocer,
      floors: 2,
      facade: '#6f9f8c',
      roof: '#5f6b63',
      place: GROCER,
      venue: { kind: 'grocer', ref: 'grocer' },
      minWidth: 12,
    },
    {
      id: 'second-thread',
      name: 'Second Thread',
      archetype: 'kiosk' as const,
      anchor: SHOP_ANCHORS.clothingStall,
      floors: 1,
      facade: '#b8577f',
      roof: '#7d6a58',
      place: CLOTHING_STALL,
      venue: { kind: 'stall', ref: 'clothing-stall' },
      minWidth: 9,
    },
    {
      id: 'nail-and-bucket',
      name: 'Nail and Bucket',
      archetype: 'kiosk' as const,
      anchor: SHOP_ANCHORS.hardwareStall,
      floors: 1,
      facade: '#8aa8c4',
      roof: '#4e6470',
      place: HARDWARE_STALL,
      venue: { kind: 'stall', ref: 'hardware-stall' },
      minWidth: 9,
    },
    {
      id: 'long-room',
      name: 'The Long Room',
      archetype: 'hall' as const,
      anchor: SHOP_ANCHORS.showroom,
      floors: 1,
      facade: '#d9cdbc',
      roof: '#6f7a68',
      place: SHOWROOM,
      venue: { kind: 'showroom', ref: 'homeware-showroom' },
      minWidth: 20,
    },
    {
      /* The forecourt: one door for the whole vehicle catalogue. */
      id: 'short-lease',
      name: 'The Short Lease',
      archetype: 'hall' as const,
      anchor: SHOP_ANCHORS.dealer,
      floors: 1,
      facade: '#bfc9b4',
      roof: '#4e6470',
      place: DEALER,
      venue: { kind: 'dealer', ref: 'market-row-dealer' },
      minWidth: 12,
    },
    {
      /*
       * The Mend: the hospital. Two floors of hall on the Row's own kerb,
       * wider than any shop so it reads as a civic building from across the
       * road; its heart, canopy and sliding front are dressed on in
       * `apps/client/src/world/hospital/mendFront.ts`. Last in the list, so
       * every shop above has claimed its lot before it widens its own.
       */
      id: 'the-mend',
      name: 'The Mend',
      archetype: 'hall' as const,
      anchor: HOSPITAL_ANCHOR,
      floors: 2,
      facade: MEND_COLOURS.facade,
      roof: MEND_COLOURS.roof,
      place: HOSPITAL,
      minWidth: 16,
      ownFront: MEND_FRONT.clear,
    },
    {
      /*
       * The Overnight, the city hotel (`docs/design/LEISURE.md`): a twelve-
       * storey tower in cream stone on the north street, two lots wide, its
       * canopy, doors and brand blade dressed on in
       * `apps/client/src/world/leisure/overnightFront.ts`. After the Mend, so
       * it widens last and moves nothing that was placed before it.
       */
      id: 'the-overnight',
      name: 'The Overnight',
      archetype: 'tower' as const,
      anchor: OVERNIGHT_ANCHOR,
      floors: 12,
      facade: OVERNIGHT_COLOURS.stone,
      roof: '#4e6470',
      place: OVERNIGHT,
      minWidth: 18,
      ownFront: OVERNIGHT_FRONT.clear,
    },
  ],
  /**
   * Fairlight Square: one block of the grid, given over to the public.
   *
   * The generator cuts no lots here, so nothing is built on it but the
   * pavilion below — the first building in the game placed on a square
   * rather than on a lot, and a full building record all the same, because
   * the portal that opens its door finds it by `landmarkId` like any other.
   */
  square: {
    id: SQUARE_BLOCK,
    name: 'Fairlight Square',
    anchor: SQUARE_ANCHOR,
    pavilion: {
      id: 'the-long-night',
      name: 'The Long Night',
      archetype: 'hall' as const,
      floors: 1,
      facade: '#c86f52',
      roof: '#4e6470',
      /* Both colours are already on the Row, so neither adds a draw call. */
      awning: AWNINGS[2],
      sign: PALETTE.accent,
      place: SOCIAL_VENUE,
      width: SQUARE_PAVILION.width,
      depth: SQUARE_PAVILION.depth,
      facing: SQUARE_PAVILION.facing,
      offset: SQUARE_PAVILION.offset,
    },
  },
  /**
   * Per 100 m of pavement. Tuned by looking at the street, not by theory.
   *
   * Lifted on 8 December against references `05-busy-junction-crossings.png`
   * and `11-pastel-city-blocks.png`, where a hundred metres of kerb carries
   * a tree or a lamp every twelve to fifteen metres and a bench, a bin or a
   * planter between them — ours carried one every twenty-five and read as a
   * verge. All of it is instanced into the same mesh as the buildings, so
   * this costs matrices and not one draw call.
   *
   * Cars went 5 to 12 on 8 December. At 5 the district placed 96 parked
   * vehicles over 3,388 metres of kerb — one every 35 m, which is a street
   * somebody has just cleared. The number was being held down by a cost
   * that turned out not to exist: parked cars join the moving fleet's five
   * instanced meshes (`apps/client/src/world/transit/parked.ts`), and since
   * they never move they are now written once when the district loads
   * rather than every frame. Twelve was one every 15 m.
   *
   * Eight since 14 December, the founder's "organized neat street": about
   * one every 22 m, each on an even pitch in its own bay with clear kerb
   * either side, a street people live on rather than a wall of bonnets.
   */
  dressing: { trees: 8, lamps: 7, benches: 4, bins: 4, cars: 8, planters: 5 },
  /**
   * Downtown's towers, out of the core of each block behind the shops
   * (`docs/design/CITY-LEVEL.md`, 15 December): the frontage becomes the
   * podium and the city climbs behind it.
   */
  towers: 'downtown',
  kerbZones: MARKET_ROW_KERB_ZONES,
} as const;
