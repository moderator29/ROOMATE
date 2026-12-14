/**
 * What is on the raccoon's feet, and which feet verbs that leaves on offer.
 *
 * Pure: the caller says which raccoon he is and what, if anything, he wears
 * on his feet; the rules answer. The founder's bug of 14 December was
 * "Slippers On" offered to a raccoon in shoes, and offered again to one
 * already in slippers.
 */

import { footwearOfItem, type Footwear, type InteractionDef } from '@roomate/content';

/** What shows on his feet: anything worn there, otherwise his own art. */
export function feetOf(own: Footwear, wornFeetItem: string | undefined): Footwear {
  return wornFeetItem === undefined ? own : footwearOfItem(wornFeetItem);
}

/** Whether a verb makes sense with these feet. Verbs with no feet rule always do. */
export function offeredWithFeet(def: InteractionDef, feet: Footwear): boolean {
  return def.feet === undefined || def.feet.offerWhen.includes(feet);
}

/** The verb as he should read it with these feet: "Change Into Slippers" from shoes. */
export function withFeetTag(def: InteractionDef, feet: Footwear): InteractionDef {
  const tag = def.feet?.tagWhen?.[feet];
  return tag === undefined ? def : { ...def, tag };
}
