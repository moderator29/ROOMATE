/**
 * Lane 29's curves for the sound engine: a district's night handing over
 * from its day, and walla by how full a place is.
 *
 * Pure: an hour or a crowd share in, gains out, so each curve is tested
 * without a speaker. The engine reads them through a zone bed's `phase`
 * and `drive: 'walla-…'` (`engine/rules.ts`); the tuning is `NIGHT_BED`
 * and `WALLA_TIERS` in content.
 */

import { NIGHT_BED, WALLA_TIERS, type WallaTier } from '@roomate/content';

/**
 * How far into the night a fractional hour is, 0 (day) to 1 (deep night),
 * eased across the rise and the fall so the night bed arrives over a few
 * real minutes rather than at a stroke.
 */
export function nightShare(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const [riseFrom, riseTo] = NIGHT_BED.rise;
  const [fallFrom, fallTo] = NIGHT_BED.fall;
  const ease = (k: number): number => k * k * (3 - 2 * k);
  if (h >= riseTo || h < fallFrom) return 1;
  if (h >= riseFrom) return ease((h - riseFrom) / (riseTo - riseFrom));
  if (h >= fallFrom && h < fallTo) return 1 - ease((h - fallFrom) / (fallTo - fallFrom));
  return 0;
}

/** What is left of a district's day bed at night: it hands over, never cuts. */
export function dayShare(hour: number): number {
  return 1 - (1 - NIGHT_BED.dayFloor) * nightShare(hour);
}

/** Each walla tier's gain at a crowd share: a triangle, overlapping its neighbours. */
export function wallaGains(share: number): Readonly<Record<WallaTier, number>> {
  const tier = (name: WallaTier): number => {
    const { from, peak, to } = WALLA_TIERS[name];
    if (share <= from || share >= to) return 0;
    return share <= peak ? (share - from) / (peak - from) : (to - share) / (to - peak);
  };
  return { sparse: tier('sparse'), busy: tier('busy'), packed: tier('packed') };
}
