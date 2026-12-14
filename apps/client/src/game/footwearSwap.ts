/**
 * Changing into slippers, drawn as it happens.
 *
 * The founder, 14 December: slippers should not appear on the feet the
 * moment the button is pressed. The action plays the bend-and-pick-up clip
 * (`slippers-on` in `interactions.ts`), and this says what is on his feet
 * at each point of it: the shoes until he is bent to the floor, bare feet
 * while he swaps, then the slippers. When the action finishes the swap is
 * made for real through the wardrobe (`putOn`), so the shoes go back into
 * the bag and the slippers stay on after the action is over.
 *
 * It needs a pair he owns. The flat's slippers on the floor are where he
 * changes, not a free pair: with none in his things the action plays and
 * his feet stay as they were, rather than showing slippers he does not
 * have. Offering the action only to a raccoon who can do it is the
 * option logic's job (Lane 6).
 */

import { FOOTWEAR_SWAP, type Outfit } from '@roomate/content';

export type SwapStage = 'before' | 'bare' | 'after';

/** Where in the change he is, from the action's progress, 0 to 1. */
export function swapStage(progress: number): SwapStage {
  if (progress < FOOTWEAR_SWAP.shoesOff) return 'before';
  if (progress < FOOTWEAR_SWAP.slippersOn) return 'bare';
  return 'after';
}

/** The slippers he owns and will put on, or undefined when he has none. */
export function slippersToWear<T extends { readonly itemId: string }>(
  lines: readonly T[],
): T | undefined {
  for (const itemId of FOOTWEAR_SWAP.slippers) {
    const line = lines.find((one) => one.itemId === itemId);
    if (line !== undefined) return line;
  }
  return undefined;
}

/** What to draw on him at this stage of the change. */
export function swappedOutfit(outfit: Outfit, stage: SwapStage, slippers: string): Outfit {
  if (stage === 'before') return outfit;
  const { feet: _feet, ...rest } = outfit;
  return stage === 'bare' ? rest : { ...rest, feet: slippers };
}
