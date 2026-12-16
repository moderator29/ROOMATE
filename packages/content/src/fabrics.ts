/**
 * What clothes are made of, as data (advisor's notes, 16 December: "good
 * clothing"; the coordinator: knit, denim, puffer sheen, leather).
 *
 * A garment's colour and cut come from `garments.ts`; this says what its
 * cloth does to the light. Each fabric is a fine pattern in the garment's own
 * space, drawn as a bump on the shading and a little colour in the weave, so
 * a knit shows its ribs, denim its twill and fade, a puffer its quilted
 * baffles and their sheen, and leather its grain and soft shine. The scene
 * owns the drawing (`scene/fabric.ts`).
 */

import type { GarmentCut } from './garments.js';

export type FabricKind = 'cotton' | 'knit' | 'denim' | 'puffer' | 'leather' | 'nylon';

export interface FabricDef {
  /** Pattern repeats a metre of cloth. */
  readonly scale: number;
  /** How deep the pattern reads on the shading, 0 to about 1. */
  readonly bump: number;
  /** How much the pattern darkens its own hollows, 0 to 1. */
  readonly shade: number;
  readonly roughness: number;
  /** A soft shine across the cloth, 0 to 1: a puffer's sheen, leather's polish. */
  readonly sheen: number;
}

export const FABRICS: Readonly<Record<FabricKind, FabricDef>> = {
  cotton: { scale: 260, bump: 0.18, shade: 0.06, roughness: 0.92, sheen: 0 },
  knit: { scale: 70, bump: 0.55, shade: 0.18, roughness: 0.97, sheen: 0 },
  denim: { scale: 220, bump: 0.3, shade: 0.14, roughness: 0.85, sheen: 0 },
  puffer: { scale: 9, bump: 0.85, shade: 0.22, roughness: 0.42, sheen: 0.35 },
  leather: { scale: 140, bump: 0.22, shade: 0.08, roughness: 0.45, sheen: 0.25 },
  nylon: { scale: 300, bump: 0.12, shade: 0.04, roughness: 0.55, sheen: 0.15 },
};

/** Each cut's usual cloth. */
const BY_CUT: Partial<Readonly<Record<GarmentCut, FabricKind>>> = {
  tee: 'cotton',
  hooded: 'cotton',
  jumper: 'knit',
  jacket: 'denim',
  raincoat: 'nylon',
  puffer: 'puffer',
  overalls: 'denim',
  apron: 'cotton',
  vest: 'nylon',
  shorts: 'cotton',
  trousers: 'denim',
  joggers: 'cotton',
  bobbleHat: 'knit',
  scarf: 'knit',
};

/** Garments whose cloth is not their cut's usual one. */
const BY_ITEM: Readonly<Record<string, FabricKind>> = {
  'leather-jacket': 'leather',
  'rubber-apron': 'leather',
  'wool-scarf': 'knit',
};

/** The cloth a garment is made of. */
export function fabricFor(itemId: string, cut: GarmentCut): FabricKind {
  return BY_ITEM[itemId] ?? BY_CUT[cut] ?? 'cotton';
}
