/**
 * The kit's palette: every plain finish a prop can wear (matte black, brushed
 * steel, warm white ceramic, sage, terracotta, brass, lamp glow), painted as
 * swatches into one small atlas, so every plain part of a prop shares one
 * material and one draw call, and two props never disagree on what "matte
 * black" is.
 *
 * Colours follow `docs/ART-DIRECTION.md`: warm neutrals, oak, linen, brushed
 * steel, matte black, sage and terracotta accents, warm light.
 */

import sharp from 'sharp';
import {
  MATERIAL_LIBRARY,
  type LibraryMaterialId,
} from '../../packages/content/src/materials/library.ts';

export interface Swatch {
  /** sRGB colour. */
  readonly colour: string;
  readonly roughness: number;
  readonly metal: number;
  /** sRGB emissive colour, for lamp glow, LEDs and screens. */
  readonly glow?: string;
}

/** A plain finish read from the shared material library, so the kit and the game agree on it. */
const fromLibrary = (id: LibraryMaterialId): Swatch => {
  const material = MATERIAL_LIBRARY[id];
  return { colour: material.colour, roughness: material.roughness, metal: material.metalness };
};

export const SWATCHES = {
  // Warm neutrals.
  'warm-white': { colour: '#f3efe7', roughness: 0.45, metal: 0 },
  cream: { colour: '#e9e1d3', roughness: 0.7, metal: 0 },
  oatmeal: { colour: '#d6cab6', roughness: 0.75, metal: 0 },
  sand: { colour: '#c6b297', roughness: 0.75, metal: 0 },
  'deep-oat': { colour: '#a99c8a', roughness: 0.8, metal: 0 },
  taupe: { colour: '#9a8a79', roughness: 0.7, metal: 0 },
  stone: { colour: '#b9b3a9', roughness: 0.8, metal: 0 },
  greige: { colour: '#8d8880', roughness: 0.7, metal: 0 },
  // Darks.
  charcoal: { colour: '#3b3936', roughness: 0.6, metal: 0 },
  'matte-black': { colour: '#22211f', roughness: 0.55, metal: 0 },
  graphite: { colour: '#4a4c4f', roughness: 0.45, metal: 0.2 },
  rubber: { colour: '#2a2928', roughness: 0.9, metal: 0 },
  // Metals.
  'brushed-steel': fromLibrary('brushed-steel'),
  'dark-steel': { colour: '#6c6f72', roughness: 0.4, metal: 1 },
  chrome: { colour: '#dcdedf', roughness: 0.12, metal: 1 },
  brass: fromLibrary('brass'),
  'powder-black': fromLibrary('black-steel'),
  'taxi-paint': fromLibrary('taxi-paint'),
  'powder-grey': { colour: '#6f7370', roughness: 0.5, metal: 0.4 },
  // Accents.
  sage: { colour: '#9caf94', roughness: 0.7, metal: 0 },
  'deep-sage': { colour: '#5f7559', roughness: 0.65, metal: 0 },
  terracotta: { colour: '#c06f4f', roughness: 0.75, metal: 0 },
  clay: { colour: '#d59c7e', roughness: 0.75, metal: 0 },
  ochre: { colour: '#d1a24e', roughness: 0.6, metal: 0 },
  'ink-blue': { colour: '#34425a', roughness: 0.6, metal: 0 },
  'soft-blue': { colour: '#a2b6c4', roughness: 0.6, metal: 0 },
  'street-green': { colour: '#34493f', roughness: 0.5, metal: 0.4 },
  // Ceramics and plastics.
  porcelain: { colour: '#f6f4ef', roughness: 0.18, metal: 0 },
  'gloss-black': { colour: '#1b1b1c', roughness: 0.15, metal: 0 },
  'plastic-white': { colour: '#ecebe6', roughness: 0.4, metal: 0 },
  'plastic-grey': { colour: '#9fa19f', roughness: 0.45, metal: 0 },
  // Nature and food.
  leaf: { colour: '#4d7440', roughness: 0.6, metal: 0 },
  'leaf-dark': { colour: '#33532c', roughness: 0.6, metal: 0 },
  soil: { colour: '#4a3a2e', roughness: 0.95, metal: 0 },
  'wood-dark': fromLibrary('walnut'),
  'wood-light': fromLibrary('oak'),
  cardboard: { colour: '#b88f63', roughness: 0.9, metal: 0 },
  paper: { colour: '#f2eee6', roughness: 0.85, metal: 0 },
  tomato: { colour: '#b9442f', roughness: 0.4, metal: 0 },
  lemon: { colour: '#e2bf48', roughness: 0.45, metal: 0 },
  orange: { colour: '#df8a37', roughness: 0.5, metal: 0 },
  apple: { colour: '#8fb04c', roughness: 0.4, metal: 0 },
  crust: { colour: '#a8693a', roughness: 0.75, metal: 0 },
  crumb: { colour: '#e4c999', roughness: 0.9, metal: 0 },
  // Street.
  asphalt: { colour: '#4b4b4a', roughness: 0.9, metal: 0 },
  concrete: fromLibrary('concrete'),
  'cast-iron': { colour: '#3a3a39', roughness: 0.7, metal: 0.5 },
  'safety-orange': { colour: '#d9703a', roughness: 0.55, metal: 0 },
  'signal-white': { colour: '#eeeee9', roughness: 0.4, metal: 0 },
  'signal-blue': { colour: '#3d5f86', roughness: 0.45, metal: 0 },
  'signal-red': { colour: '#a8402f', roughness: 0.45, metal: 0 },
  snow: { colour: '#f4f6f8', roughness: 0.75, metal: 0 },
  // Light and screens.
  'warm-light': { colour: '#fff2d6', roughness: 0.5, metal: 0, glow: '#ffd9a0' },
  'cool-light': { colour: '#eef4ff', roughness: 0.5, metal: 0, glow: '#dce9ff' },
  'led-warm': { colour: '#ffe8c2', roughness: 0.5, metal: 0, glow: '#ffbf6b' },
  screen: { colour: '#0d1013', roughness: 0.08, metal: 0 },
  'screen-on': { colour: '#1a2633', roughness: 0.1, metal: 0, glow: '#4a6c8c' },
  'status-green': { colour: '#7fd18b', roughness: 0.4, metal: 0, glow: '#5fd977' },
  mirror: { colour: '#eef1f2', roughness: 0.09, metal: 1 },
  water: { colour: '#7fa6b8', roughness: 0.05, metal: 0 },
  gold: { colour: '#d4ac52', roughness: 0.28, metal: 1 },
  // Weathered municipal yellow: a grit bin after a few winters, dull and chalky.
  'weathered-yellow': { colour: '#9a8a5e', roughness: 0.88, metal: 0 },
} as const satisfies Record<string, Swatch>;

export type SwatchId = keyof typeof SWATCHES;

export const isSwatchId = (value: string): value is SwatchId => Object.hasOwn(SWATCHES, value);

/** Cells per side of the atlas; each cell is a flat 16 px square. */
const GRID = 8;
const CELL = 16;
export const ATLAS_SIZE = GRID * CELL;

const IDS = Object.keys(SWATCHES) as SwatchId[];

/** The UV at the centre of a swatch's cell. */
export function swatchUv(id: SwatchId): [number, number] {
  const i = IDS.indexOf(id);
  return [((i % GRID) + 0.5) / GRID, (Math.floor(i / GRID) + 0.5) / GRID];
}

const hex = (value: string): [number, number, number] => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
];

export interface PaletteImages {
  readonly colour: Buffer;
  readonly orm: Buffer;
  readonly glow: Buffer;
}

let atlas: PaletteImages | null = null;

/** The three atlases (colour, occlusion-roughness-metal, glow) as PNG. */
export async function paletteImages(): Promise<PaletteImages> {
  if (atlas) return atlas;
  if (IDS.length > GRID * GRID) throw new Error('palette atlas is full');
  const colour = Buffer.alloc(ATLAS_SIZE * ATLAS_SIZE * 3);
  const orm = Buffer.alloc(ATLAS_SIZE * ATLAS_SIZE * 3);
  const glow = Buffer.alloc(ATLAS_SIZE * ATLAS_SIZE * 3);
  IDS.forEach((id, i) => {
    const swatch: Swatch = SWATCHES[id];
    const c = hex(swatch.colour);
    const g = swatch.glow ? hex(swatch.glow) : [0, 0, 0];
    const cx = (i % GRID) * CELL;
    const cy = Math.floor(i / GRID) * CELL;
    for (let y = 0; y < CELL; y += 1) {
      for (let x = 0; x < CELL; x += 1) {
        const o = ((cy + y) * ATLAS_SIZE + cx + x) * 3;
        colour.set(c, o);
        orm.set([255, Math.round(swatch.roughness * 255), Math.round(swatch.metal * 255)], o);
        glow.set(g, o);
      }
    }
  });
  const png = (data: Buffer): Promise<Buffer> =>
    sharp(data, { raw: { width: ATLAS_SIZE, height: ATLAS_SIZE, channels: 3 } })
      .png()
      .toBuffer();
  atlas = { colour: await png(colour), orm: await png(orm), glow: await png(glow) };
  return atlas;
}

/** True when a swatch is used by any glowing part (the palette then carries its glow map). */
export const glows = (id: SwatchId): boolean => 'glow' in SWATCHES[id];
