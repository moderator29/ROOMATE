/**
 * The recipe helper and the carcass pieces the flat's furniture shares: legs,
 * door and drawer fronts, the register's room names.
 */

import { place, slab, taperedLeg, type Part } from '../mesh.ts';
import type { KitGroup, KitRecipe } from './types.ts';

const ROOM = 'Furniture and household objects';
export const REG = {
  living: [ROOM, 'Living room'],
  kitchen: [ROOM, 'Kitchen'],
  bath: [ROOM, 'Bathroom'],
  bedroom: [ROOM, 'Bedroom'],
  work: [ROOM, 'Home office'],
  decor: [ROOM, 'Decorations'],
  tech: [ROOM, 'Electronics'],
  light: [ROOM, 'Lighting'],
  hall: [ROOM, 'Hall and balcony'],
  street: ['Streets and infrastructure', 'Street furniture'],
  shop: ['Commercial environments', 'Shops'],
  food: ['Commercial environments', 'Food court'],
} as const satisfies Record<string, readonly [string, string]>;

/** A kit recipe in one line: id, name, register branch, budget kind, mount, tags, use, parts. */
export function recipe(
  group: KitGroup,
  id: string,
  name: string,
  register: readonly [string, string],
  kind: KitRecipe['kind'],
  mount: KitRecipe['mount'],
  tags: readonly string[],
  use: string,
  build: () => Part[],
): KitRecipe {
  return { id, name, group, register, kind, mount, tags, use, source: 'recipe', build };
}

/** Four tapered legs under a carcass, inset from its corners. */
export function legs(
  width: number,
  depth: number,
  height: number,
  inset: number,
  material: string,
  top = 0.018,
): Part[] {
  const out: Part[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      out.push(
        place(taperedLeg(height, top, top * 0.66, material, 10), [
          sx * (width / 2 - inset),
          0,
          sz * (depth / 2 - inset),
        ]),
      );
    }
  }
  return out;
}

/** A row of `count` door or drawer fronts across a carcass face at z = `face`. */
export function fronts(
  width: number,
  height: number,
  count: number,
  centreY: number,
  face: number,
  material: string,
  grain: Part['grain'] = 'y',
): Part[] {
  const gap = 0.004;
  const w = (width - gap * (count + 1)) / count;
  return Array.from({ length: count }, (_, i) =>
    place(slab([w, height, 0.018], 0.004, material, 2, grain), [
      -width / 2 + gap + w / 2 + i * (w + gap),
      centreY,
      face + 0.009,
    ]),
  );
}
