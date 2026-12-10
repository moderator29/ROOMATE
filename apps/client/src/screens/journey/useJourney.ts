/**
 * The Your Journey card's numbers, gathered from the places that own them.
 *
 * Nothing here counts anything. The day and the meters come off the live
 * game, the counters come from `milepostCounters` — the same bag the Den's
 * Mileposts road is drawn from — and the arithmetic is `journeySummary` in
 * `packages/sim`. If this hook and the Den ever disagree it is because one
 * of them has started inventing, and neither of them can.
 *
 * The aspiration is the one in content marked default. Choosing between the
 * three belongs to the aspirations lane; a picker that wrote nowhere would
 * be a control that does nothing, which `docs/FEEL.md` calls a door onto a
 * wall.
 */

import { DEFAULT_ASPIRATION_ID, aspiration } from '@roomate/content';
import { journeySummary, type JourneySummary } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useJar } from '../../state/jar.ts';
import { useProfile } from '../../state/profile.ts';
import { milepostCounters } from '../den/counters.ts';
import type { RentLine } from './JourneyCard.tsx';

export interface JourneyView {
  readonly summary: JourneySummary;
  readonly rent: RentLine;
}

/** Null only if the default aspiration is missing from content. */
export function useJourney(): JourneyView | null {
  const clock = useGameStore((s) => s.clock);
  const meters = useGameStore((s) => s.meters);
  const daysUntilRent = useGameStore((s) => s.daysUntilRent);
  const owedMinor = useGameStore((s) => s.rentOwedMinor);
  const profile = useProfile();
  const jar = useJar();

  const def = aspiration(DEFAULT_ASPIRATION_ID);
  if (!def) return null;

  return {
    summary: journeySummary({
      day: clock.day,
      meters,
      aspiration: def,
      counters: milepostCounters(profile, jar),
    }),
    rent: { daysUntil: daysUntilRent, owedMinor },
  };
}
