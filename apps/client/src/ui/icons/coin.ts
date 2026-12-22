/**
 * The coin as an outline: the same R as `/brand/coin.svg` and the kit's
 * `Price`, for rows that take a glyph. One coin, never a second drawing of
 * it: `tools/guards/oneCoin.test.ts` holds them together.
 */

import { createLucideIcon } from 'lucide-react';
import { familyIcon } from './family.tsx';

export const Coins = familyIcon(
  createLucideIcon('coins', [
    ['circle', { cx: '12', cy: '12', r: '10', key: 'rim' }],
    ['path', { d: 'M9.5 16V8h3.2a2.4 2.4 0 0 1 0 4.8H9.5m3 0 2.2 3.2', key: 'r' }],
  ]),
);
