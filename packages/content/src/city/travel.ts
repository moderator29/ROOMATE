/**
 * Getting about, priced.
 *
 * Walking is free and slow; a cab costs coins and still costs minutes,
 * because a shortcut that costs nothing makes the city smaller. These are
 * tuning numbers and they live here, never in the engine
 * (`CLAUDE.md` section 8).
 */

import { coins } from '../money.js';

export const TRAVEL_MODES = [
  {
    id: 'walk',
    label: 'Walk',
    kind: 'walk' as const,
    fareBase: 0,
    farePerKm: 0,
    speedKph: 4.6,
    waitMinutes: 0,
    available: 'always' as const,
    minDistanceM: 0,
  },
  {
    id: 'cab',
    label: 'Cab',
    kind: 'cab' as const,
    /** Flag fall, then distance. Short hops are deliberately poor value. */
    fareBase: coins(18),
    farePerKm: coins(26),
    speedKph: 26,
    /** It does not appear the moment you raise a paw. */
    waitMinutes: 4,
    available: 'district' as const,
    minDistanceM: 150,
  },
] as const;
