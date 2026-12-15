/**
 * The library's shelves: where each kind of model goes, how big it may be,
 * and the size range a real one has, so a model in centimetres or inches is
 * caught and put right.
 *
 * Budgets are the phone budgets of `docs/REAL-CITY.md`: a hero building under
 * 60k triangles with LODs, a street prop under 5k, furniture under 15k.
 */

export type Measure = 'height' | 'length';

export interface LibraryCategory {
  /** Folder under `apps/client/public/assets/library/`. */
  readonly folder: string;
  readonly label: string;
  /** Category and subcategory for the gallery register. */
  readonly register: readonly [string, string];
  /** Most triangles the game file may have; the tool simplifies down to it. */
  readonly maxTriangles: number;
  /** Above this, a second file `<slug>.lod1.glb` at a quarter of the triangles is written. */
  readonly lodFrom: number;
  /** Longest texture side in the game file. */
  readonly texturePx: number;
  /** Which dimension the real-size range is about. */
  readonly measure: Measure;
  /** The range in metres a real one of these falls in. */
  readonly realRange: readonly [number, number];
}

export const CATEGORIES = {
  towers: {
    folder: 'towers',
    label: 'Glass office and residential towers',
    register: ['Residential architecture', 'High-rise towers'],
    maxTriangles: 60_000,
    lodFrom: 15_000,
    texturePx: 2048,
    measure: 'height',
    realRange: [40, 320],
  },
  midrise: {
    folder: 'midrise',
    label: 'Mid-rise buildings and shopfronts',
    register: ['Commercial environments', 'Shops'],
    maxTriangles: 60_000,
    lodFrom: 15_000,
    texturePx: 2048,
    measure: 'height',
    realRange: [4, 45],
  },
  houses: {
    folder: 'houses',
    label: 'Modern houses and villas',
    register: ['Residential architecture', 'Villas'],
    maxTriangles: 60_000,
    lodFrom: 15_000,
    texturePx: 2048,
    measure: 'height',
    realRange: [3, 16],
  },
  street: {
    folder: 'street',
    label: 'Street furniture',
    register: ['Streets and infrastructure', 'Street furniture'],
    maxTriangles: 5_000,
    lodFrom: 3_000,
    texturePx: 1024,
    measure: 'height',
    realRange: [0.3, 9],
  },
  trees: {
    folder: 'trees',
    label: 'Realistic trees and palms',
    register: ['Nature and destinations', 'Trees'],
    maxTriangles: 12_000,
    lodFrom: 4_000,
    texturePx: 1024,
    measure: 'height',
    realRange: [1.5, 30],
  },
  vehicles: {
    folder: 'vehicles',
    label: 'Vehicles (generic, no badges or plates)',
    register: ['Vehicles', 'Sedans'],
    maxTriangles: 20_000,
    lodFrom: 6_000,
    texturePx: 1024,
    measure: 'length',
    realRange: [1.6, 14],
  },
  furniture: {
    folder: 'furniture',
    label: 'Modern apartment furniture',
    register: ['Furniture and household objects', 'Decorations'],
    maxTriangles: 15_000,
    lodFrom: 8_000,
    texturePx: 1024,
    measure: 'height',
    realRange: [0.05, 3],
  },
  fittings: {
    folder: 'fittings',
    label: 'Mall and airport fittings',
    register: ['Commercial environments', 'Shopping malls'],
    maxTriangles: 15_000,
    lodFrom: 8_000,
    texturePx: 1024,
    measure: 'height',
    realRange: [0.3, 6],
  },
} as const satisfies Record<string, LibraryCategory>;

export type CategoryId = keyof typeof CATEGORIES;

export function isCategoryId(value: string): value is CategoryId {
  return Object.hasOwn(CATEGORIES, value);
}

/** Unit mistakes seen in uploads: centimetres, inches, decimetres, millimetres, and a 100x blow-up. */
const UNIT_FACTORS = [1, 0.01, 0.0254, 0.1, 0.001, 100, 10] as const;

export type ScaleChoice =
  | { readonly ok: true; readonly factor: number; readonly reason: string }
  | { readonly ok: false; readonly reason: string };

/**
 * How to scale a model to real metres.
 *
 * With a target size the answer is exact. Without one, the measured size is
 * tried in metres, then in the common wrong units, and the first that lands in
 * the category's real range wins. When none does, the caller must say the size.
 */
export function chooseScale(
  measured: number,
  range: readonly [number, number],
  target?: number,
): ScaleChoice {
  if (!(measured > 0) || !Number.isFinite(measured)) {
    return { ok: false, reason: 'the model has no size' };
  }
  if (target !== undefined) {
    if (!(target > 0)) return { ok: false, reason: 'the target size must be above zero' };
    return { ok: true, factor: target / measured, reason: `scaled to the given ${target} m` };
  }
  const [low, high] = range;
  for (const factor of UNIT_FACTORS) {
    const size = measured * factor;
    if (size >= low && size <= high) {
      return {
        ok: true,
        factor,
        reason:
          factor === 1
            ? `already in metres (${size.toFixed(2)} m)`
            : `read as the wrong unit, scaled by ${String(factor)} to ${size.toFixed(2)} m`,
      };
    }
  }
  return {
    ok: false,
    reason: `measured ${measured.toFixed(3)} units fits no unit in ${String(low)}–${String(high)} m; pass --height or --length`,
  };
}

/** A file name from a model's title: lower case words joined by hyphens, at most six words. */
export function slugify(name: string): string {
  const words = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0 && !['free', 'the', 'a', 'model', '3d'].includes(word));
  return words.slice(0, 6).join('-') || 'model';
}
