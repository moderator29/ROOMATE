/**
 * The coin as an outline: the same R as the kit's `Coin`, for rows that take a glyph. One coin, never a second drawing of
 * it: `tools/guards/oneCoin.test.ts` holds them together.
 */

import { createLucideIcon } from 'lucide-react';
import { familyIcon } from './family.tsx';

export const Coins = familyIcon(
  createLucideIcon('coins', [
    ['circle', { cx: '12', cy: '12', r: '10', key: 'rim' }],
    ['path', { d: 'M9 17V7h3.6a3 3 0 0 1 0 6H9m3.4 0 2.9 4', key: 'r' }],
  ]),
);
