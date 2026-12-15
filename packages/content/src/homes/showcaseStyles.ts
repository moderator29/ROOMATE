/**
 * A home's materials: the kit's colours, swapped for the home's own.
 *
 * Lane 7's kit paints every prop from one shared set of tokens (`PALETTE`,
 * `PROPS`, `FLOOR`), which is what keeps Flat 3B one flat: a red sofa, a
 * blue duvet, warm brown wood. The founder's brief is the opposite for the
 * homes: "different designs more modern and furnitures", and the showcase
 * must differ in materials. So a home names a swap, token by token, and the
 * scene paints its interior through it. Same props, same colliders, same
 * draw calls; another home's materials.
 *
 * Keys are the kit's own token values, so a swap follows the kit if a token
 * is retuned. Where two tokens share a value (the sofa fabric and its
 * cushions) they swap together, which is why the cushions are chosen to suit the
 * fabric rather than fight it.
 */

import { FLOOR, PALETTE, PROPS } from '../palette.js';
import type { MaterialSwap } from '../interior/styles.js';

/** One home's materials, written down so the five read as five homes. */
export interface ShowcaseStyle {
  readonly interiorId: string;
  /** The reference the materials are matched to. */
  readonly reference: string;
  readonly floor: string;
  readonly walls: string;
  readonly joinery: string;
  readonly textiles: string;
  readonly metal: string;
  /** How the light reads, day and night. */
  readonly light: string;
  /** Kit colour to home colour. */
  readonly swap: MaterialSwap;
}

/**
 * The five showcase homes. Each swap covers the same kit tokens, so a
 * sofa, a bed, a rug, the wood and the floor all change together and no
 * home keeps one of Flat 3B's colours by accident (`homes.test.ts`).
 */
export const SHOWCASE_STYLES: readonly ShowcaseStyle[] = [
  {
    interiorId: 'tern-house-12a',
    reference: 'ref-interior-studio-balcony.jpg',
    floor: 'Pale oak boards',
    walls: 'Warm white plaster',
    joinery: 'Pale oak',
    textiles: 'Cream boucle, a sage throw, linen',
    metal: 'Brushed steel',
    light: 'Low sun through the glazing; three warm lamp pools at night',
    swap: {
      [PALETTE.floorWood]: '#d2b48b',
      [FLOOR.boardJoint]: '#bf9c72',
      [PALETTE.woodWarm]: '#c7a275',
      [PROPS.woodPale]: '#dcc39e',
      [PALETTE.fabric]: '#e9e0d0',
      [PROPS.cushionShade]: '#d9cdb8',
      [PROPS.linenBlue]: '#ebe4d7',
      [PROPS.linenDeep]: '#a3ad8f',
      [PROPS.rug]: '#ece4d5',
      [PROPS.rugStripe]: '#d6c8ae',
      [PROPS.pot]: '#d8d0c2',
      [PROPS.potDark]: '#bdb3a2',
      [PROPS.tilePale]: '#e8e3da',
      [PROPS.curtainBand]: '#d9cfbd',
      [PROPS.curtain]: '#efe8db',
    },
  },
  {
    interiorId: 'tower-nine-penthouse',
    reference: 'ref-penthouse-cutaway-pool.jpg',
    floor: 'Pale limestone slabs',
    walls: 'White plaster, fluted oak panels',
    joinery: 'Fluted light oak',
    textiles: 'Oatmeal, stone and sand, one bronze velvet',
    metal: 'Bronze screens and rails',
    light: 'Daylight from two sides; cove light and the pool glow at night',
    swap: {
      [PALETTE.floorWood]: '#e4dccd',
      [FLOOR.boardJoint]: '#d2c8b6',
      [PALETTE.woodWarm]: '#b89470',
      [PROPS.woodPale]: '#d7c3a4',
      [PALETTE.fabric]: '#ded6c6',
      [PROPS.cushionShade]: '#cbc1ae',
      [PROPS.linenBlue]: '#f1ede4',
      [PROPS.linenDeep]: '#c9b89b',
      [PROPS.rug]: '#e2dbcc',
      [PROPS.rugStripe]: '#cfc4ae',
      [PROPS.pot]: '#cfc6b6',
      [PROPS.potDark]: '#b5aa96',
      [PROPS.tilePale]: '#ebe6dd',
      [PROPS.curtainBand]: '#e8e2d6',
      [PROPS.curtain]: '#f4f0e8',
    },
  },
  {
    interiorId: 'glasshouse',
    reference: 'ref-interior-living-garden-windows.jpg',
    floor: 'Polished pale concrete',
    walls: 'Cool white',
    joinery: 'Pale ash and matt black',
    textiles: 'Grey wool, one ochre throw',
    metal: 'Matt black',
    light: 'Garden daylight through floor-to-ceiling glass; cool downlights at night',
    swap: {
      [PALETTE.floorWood]: '#cfccc5',
      [FLOOR.boardJoint]: '#bdb9b0',
      [PALETTE.woodWarm]: '#cdb89a',
      [PROPS.woodPale]: '#e1d4bf',
      [PALETTE.fabric]: '#b9b8b3',
      [PROPS.cushionShade]: '#a3a29d',
      [PROPS.linenBlue]: '#e9e8e4',
      [PROPS.linenDeep]: '#8e9090',
      [PROPS.rug]: '#d9d7d1',
      [PROPS.rugStripe]: '#a9a7a1',
      [PROPS.pot]: '#3f4142',
      [PROPS.potDark]: '#2e3031',
      [PROPS.tilePale]: '#e3e2de',
      [PROPS.curtainBand]: '#d3d1cb',
      [PROPS.curtain]: '#ecebe7',
    },
  },
  {
    interiorId: 'larkhill-duplex-ground',
    reference: 'ref-interior-kitchen-dining-oak.jpg',
    floor: 'Herringbone oak',
    walls: 'Sand plaster',
    joinery: 'Natural oak and grey-green',
    textiles: 'Linen, wool, a woven pendant',
    metal: 'Black metal',
    light: 'Recessed downlights, a woven pendant over the table, warm',
    swap: {
      [PALETTE.floorWood]: '#c39a6c',
      [FLOOR.boardJoint]: '#a98358',
      [PALETTE.woodWarm]: '#b48a5e',
      [PROPS.woodPale]: '#d1b48b',
      [PALETTE.fabric]: '#cfc9bd',
      [PROPS.cushionShade]: '#bab3a5',
      [PROPS.linenBlue]: '#e6e0d3',
      [PROPS.linenDeep]: '#8c9a84',
      [PROPS.rug]: '#e0d8c8',
      [PROPS.rugStripe]: '#b8ad98',
      [PROPS.pot]: '#c7a67d',
      [PROPS.potDark]: '#a98a63',
      [PROPS.tilePale]: '#dcd8cf',
      [PROPS.curtainBand]: '#cfc6b5',
      [PROPS.curtain]: '#e9e3d6',
    },
  },
  {
    interiorId: 'the-crest',
    reference: 'ref-modern-villa-evening.jpg',
    floor: 'Travertine',
    walls: 'Warm stone and walnut panels',
    joinery: 'Walnut',
    textiles: 'Deep green velvet, camel leather, ivory',
    metal: 'Brass',
    light: 'Evening glow from inside, pool and path lights, a chandelier',
    swap: {
      [PALETTE.floorWood]: '#d9c9ad',
      [FLOOR.boardJoint]: '#c4b293',
      [PALETTE.woodWarm]: '#6b4a33',
      [PROPS.woodPale]: '#9a7356',
      [PALETTE.fabric]: '#3f5a48',
      [PROPS.cushionShade]: '#34503e',
      [PROPS.linenBlue]: '#efe9dc',
      [PROPS.linenDeep]: '#3f5a48',
      [PROPS.rug]: '#d8ccb6',
      [PROPS.rugStripe]: '#b9a684',
      [PROPS.pot]: '#cbbca2',
      [PROPS.potDark]: '#ac9c80',
      [PROPS.tilePale]: '#e2d7c4',
      [PROPS.curtainBand]: '#d8ccb6',
      [PROPS.curtain]: '#efe7d8',
    },
  },
];

/** A home on more than one floor: its other floors, painted the same. */
const UPPER_FLOORS: Readonly<Record<string, readonly string[]>> = {
  'larkhill-duplex-ground': ['larkhill-duplex-upper'],
};

/** By `InteriorDef.id`. A home with no row is painted in the kit's own colours. */
export const HOME_STYLES: Readonly<Record<string, MaterialSwap>> = Object.fromEntries(
  SHOWCASE_STYLES.flatMap((style) => [
    [style.interiorId, style.swap] as const,
    ...(UPPER_FLOORS[style.interiorId] ?? []).map((id) => [id, style.swap] as const),
  ]),
);

export function materialSwap(interiorId: string): MaterialSwap | undefined {
  return HOME_STYLES[interiorId];
}
