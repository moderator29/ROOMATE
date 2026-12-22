/** Every kind's builder in one table, the shop's goods with it: for tests that walk whole interiors. */

import type { ObjectKind } from '@roomate/content';
import { GOODS_BAY_BUILDERS } from './goods/bays.ts';
import { GOODS_BUILDERS } from './goods/index.ts';
import { BUILDERS, type PropBuilder } from './registry.ts';

export const EVERY_BUILDER: Record<ObjectKind, PropBuilder> = {
  ...BUILDERS,
  ...GOODS_BUILDERS,
  ...GOODS_BAY_BUILDERS,
};
