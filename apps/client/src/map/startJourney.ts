/**
 * Setting off, in one call, for any screen that shows a way to a place.
 *
 * It is the map's own Go: the way comes from `waysTo`, the fare leaves the
 * purse through the travel store, and a refusal leaves the player where they
 * are with the reason in `useTravel().refusal`. Nothing else may start one.
 */

import { t } from '@roomate/content';
import type { DestinationRecord, WalletClock } from '@roomate/sim';
import { useTravel } from './travelStore.ts';
import type { Way } from './ways.ts';

export function startJourney(record: DestinationRecord, way: Way, at: WalletClock): boolean {
  const travel = useTravel.getState();
  if (!way.available || travel.journey !== null) return false;
  travel.departOn(
    {
      to: record.place,
      modeId: way.kind,
      coins: way.fareMinor,
      minutes: way.minutes,
      distanceM: way.metres,
    },
    t('nav.paid.note', { way: way.label, place: record.name }),
    at,
    way.route,
  );
  return useTravel.getState().journey !== null;
}
