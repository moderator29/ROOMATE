/** How the mall's materials take shadow, and in what order they are drawn. */

import type { MallMaterialKey } from './mallMaterials.ts';

/** Glass and light lines neither cast shadows nor catch them. */
export const NO_SHADOW: ReadonlySet<MallMaterialKey> = new Set([
  'warmPool',
  'dusk',
  'glass',
  'skyGlass',
  'lightLine',
  'leafCard',
  'goods',
  'goodsGlow',
  'print',
  'printGlow',
]);

/** Glass, light and print draw after the solid fabric, glowing print last. */
export const ORDER: Partial<Record<MallMaterialKey, number>> = {
  printGlow: 2,
  glass: 1,
  skyGlass: 1,
  warmPool: 1,
  dusk: 1,
  print: 1,
};
