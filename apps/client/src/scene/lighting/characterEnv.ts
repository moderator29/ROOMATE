/** What a day out does to a raccoon's fur. The light he wears is `placeLight.ts`. */

import { createContext } from 'react';

/**
 * How sunburnt a raccoon is, 0 to 1: his own copies of his materials take
 * that share of `SUNBURN_TINT`'s red (`CharacterRig.tsx`). Nobody else's.
 */
export const CharacterSunburn = createContext<number>(0);
