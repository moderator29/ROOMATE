/**
 * The scenes the budget harness measures.
 *
 * Every lane adds its own place here when it builds one: an id, whether it
 * is out of doors or inside, and the query that stands a raccoon in it. The
 * query uses the dev-only instruments the screenshot specs already use:
 * `?at=<venue or place>` (`apps/client/src/world/venue/stands.ts`) and
 * `?hour=` for the street's clock. With no `at`, the game opens in the flat.
 *
 * `ci: true` marks the few scenes the CI job measures on every push; the
 * full list runs locally and writes `docs/perf/BUDGETS.md`.
 */

import type { SceneKind } from '../../packages/content/src/perf/budgets.ts';

export interface PerfScene {
  readonly id: string;
  readonly label: string;
  readonly kind: SceneKind;
  /** The query string, without `debug=1`, which the harness always adds. */
  readonly query: string;
  readonly ci: boolean;
}

export const PERF_SCENES: readonly PerfScene[] = [
  { id: 'flat', label: 'Flat 3B, the opening', kind: 'interior', query: '', ci: true },
  {
    id: 'street-day',
    label: 'Market Row by the corner shop, 11:00',
    kind: 'outdoor',
    query: 'at=corner-shop&hour=11',
    ci: true,
  },
  {
    id: 'street-night',
    label: 'Market Row by the corner shop, 22:00',
    kind: 'outdoor',
    query: 'at=corner-shop&hour=22',
    ci: false,
  },
  {
    id: 'market-hall',
    label: 'Market Row from the market hall, 11:00',
    kind: 'outdoor',
    query: 'at=market-stalls&hour=11',
    ci: false,
  },
  {
    id: 'square',
    label: 'Fairlight Square, 13:00',
    kind: 'outdoor',
    query: 'at=square&hour=13',
    ci: false,
  },
  {
    id: 'mend-front',
    label: 'The Mend from the street, 13:00',
    kind: 'outdoor',
    query: 'at=the-mend-front&hour=13',
    ci: false,
  },
  {
    id: 'mend-desk',
    label: 'The Mend, front desk',
    kind: 'interior',
    query: 'at=the-mend',
    ci: false,
  },
  {
    id: 'mend-ward',
    label: 'The Mend, the ward',
    kind: 'interior',
    query: 'at=the-mend-ward',
    ci: false,
  },
  {
    id: 'long-night',
    label: 'The Long Night, inside',
    kind: 'interior',
    query: 'at=the-long-night',
    ci: false,
  },
  {
    id: 'grocer',
    label: 'The grocer, at the counter',
    kind: 'interior',
    query: 'at=grocer',
    ci: false,
  },
  /* The public interiors, one row a vantage (lane `places`, 22 December). */
  {
    id: 'airport-hall',
    label: 'Riverside International, the landside hall',
    kind: 'interior',
    query: 'at=airport',
    ci: false,
  },
  {
    id: 'airport-checkin',
    label: 'Riverside International, check-in',
    kind: 'interior',
    query: 'at=airport-checkin',
    ci: false,
  },
  {
    id: 'airport-security',
    label: 'Riverside International, security',
    kind: 'interior',
    query: 'at=airport-security',
    ci: false,
  },
  {
    id: 'airport-gate',
    label: 'Riverside International, the gate',
    kind: 'interior',
    query: 'at=airport-gate',
    ci: false,
  },
  {
    id: 'glasswharf',
    label: 'Glasswharf Plaza, arriving',
    kind: 'interior',
    query: 'at=glasswharf',
    ci: false,
  },
  {
    id: 'glasswharf-fronts',
    label: 'Glasswharf Plaza, the shopfronts',
    kind: 'interior',
    query: 'at=glasswharf-fronts',
    ci: false,
  },
  {
    id: 'forkyard',
    label: 'Forkyard, the food court',
    kind: 'interior',
    query: 'at=forkyard',
    ci: false,
  },
  {
    id: 'keyturn',
    label: 'Keyturn Motors, the showroom',
    kind: 'interior',
    query: 'at=keyturn',
    ci: false,
  },
  {
    id: 'short-lease',
    label: 'The Short Lease, Glasswharf',
    kind: 'interior',
    query: 'at=short-lease-glasswharf',
    ci: false,
  },
  {
    id: 'deep-end',
    label: 'The Deep End, on the deck',
    kind: 'interior',
    query: 'at=the-deep-end',
    ci: false,
  },
  {
    id: 'overnight-lobby',
    label: 'The Overnight, the lobby',
    kind: 'interior',
    query: 'at=the-overnight-lobby',
    ci: false,
  },
  {
    id: 'overnight-9',
    label: 'The Overnight, ninth floor',
    kind: 'interior',
    query: 'at=the-overnight-9',
    ci: false,
  },
  {
    id: 'overnight-904',
    label: 'The Overnight, room 904',
    kind: 'interior',
    query: 'at=the-overnight-904',
    ci: false,
  },
  {
    id: 'overnight-roof',
    label: 'The Overnight, the roof',
    kind: 'interior',
    query: 'at=the-overnight-roof',
    ci: false,
  },
  {
    id: 'mend-bed',
    label: 'The Mend, at bed one',
    kind: 'interior',
    query: 'at=the-mend-bed',
    ci: false,
  },
  {
    id: 'galleria',
    label: 'The Galleria, inside the doors',
    kind: 'interior',
    query: 'at=galleria',
    ci: false,
  },
  {
    id: 'galleria-atrium',
    label: 'The Galleria, the atrium',
    kind: 'interior',
    query: 'at=galleria-atrium',
    ci: false,
  },
  {
    id: 'station',
    label: 'Riverside Central, the hall',
    kind: 'interior',
    query: 'at=station',
    ci: false,
  },
];
