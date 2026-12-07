/**
 * What a Spell does to the needs while it runs.
 *
 * A stage carries `needRate` and `needGain` in exactly the shape
 * `stepNeeds` takes, which is the right shape for the day the flat's own
 * loop runs a Spell. Until then those tables would be inert — a feature
 * that reads as finished and does nothing — so this turns them into the
 * difference a Spell makes over a stretch of sim hours, as deltas that can
 * be applied on top of whatever else moved the needs.
 *
 * Being ill therefore drains energy faster than being well, and a night
 * out fills the social meter while it empties the others, whether or not
 * the flat is on screen. Pure: hours in, deltas out.
 */

import { NEEDS, NEED_KEYS, type NeedKey, type Spell, type SpellDef } from '@roomate/content';
import { spellModifiers } from './spell.js';

/**
 * The extra movement a Spell is responsible for over `hours`.
 *
 * Only the difference: a rate of 1 and no gain contribute nothing, so
 * applying this never double-counts the ordinary decay the needs model
 * already does.
 */
export function spellNeedDrift(
  def: SpellDef,
  spell: Spell,
  hours: number,
): Partial<Record<NeedKey, number>> {
  if (hours <= 0) return {};
  const { rateScale = {}, gainPerHour = {} } = spellModifiers(def, spell);
  const out: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const extraDecay = (rateScale[key] ?? 1) - 1;
    const gain = gainPerHour[key] ?? 0;
    const delta = (gain - NEEDS.decayPerHour[key] * extraDecay) * hours;
    if (delta !== 0) out[key] = delta;
  }
  return out;
}
