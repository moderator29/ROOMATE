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

import { HOME_UNIT } from '../../packages/content/src/city/places.ts';
import type { SceneKind } from '../../packages/content/src/perf/budgets.ts';

export interface PerfScene {
  readonly id: string;
  readonly label: string;
  readonly kind: SceneKind;
  /** The query string, without `debug=1`, which the harness always adds. */
  readonly query: string;
  readonly ci: boolean;
}

/** Flat 3B room by room: `flat-<room>`, stood where a player crosses it, facing the lens. */
const FLAT_ROOMS = [
  ['hall', 1.3, 2.6],
  ['living', 5.2, 3.2],
  ['kitchen', 10.2, 2.2],
  ['corridor', 7, 5.5],
  ['study', 13.6, 2.6],
  ['terrace', 16.4, 2.4],
  ['laundry', 14.2, 5.5],
  ['bedroom-a', 2.4, 7.8],
  ['bedroom-b', 5.8, 7.1],
  ['balcony', 8.3, 7.5],
  ['bathroom', 10.5, 7.8],
  ['bedroom-c', 13.4, 7.8],
  ['dressing', 16.4, 7],
] as const;

export const PERF_SCENES: readonly PerfScene[] = [
  { id: 'flat', label: 'Flat 3B, the opening', kind: 'interior', query: '', ci: true },
  ...FLAT_ROOMS.map(([room, x, z]): PerfScene => ({
    id: `flat-${room}`,
    label: `Flat 3B, ${room}, 12:00`,
    kind: 'interior',
    query: `at=place:${HOME_UNIT}&x=${String(x)}&z=${String(z)}&f=0.785&hour=12`,
    ci: false,
  })),
  {
    id: 'street-day',
    /* The stand every number since 20 December was taken from, on the road by the counter. */
    label: 'Market Row by the corner shop, 11:00',
    kind: 'outdoor',
    query: 'at=spot:-32.054:20.05:180&hour=11',
    ci: true,
  },
  {
    id: 'street-night',
    label: 'Market Row by the corner shop, 22:00',
    kind: 'outdoor',
    query: 'at=spot:-32.054:20.05:180&hour=22',
    ci: false,
  },
  {
    id: 'row-day',
    label: 'Market Row from the arrival, along the shops, 12:00',
    kind: 'outdoor',
    query: 'at=row&hour=12',
    ci: false,
  },
  {
    id: 'row-night',
    label: 'Market Row from the arrival, along the shops, 22:00',
    kind: 'outdoor',
    query: 'at=row&hour=22',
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
    id: 'airport',
    label: 'Riverside International, the hall from its doors, 12:00',
    kind: 'interior',
    query:
      'at=place:mainland/riverside/airport-edge/terminal-block/riverside-international&x=7&z=27.6&f=3.1416&hour=12',
    ci: false,
  },
  {
    id: 'grocer',
    label: 'The grocer, at the counter',
    kind: 'interior',
    query: 'at=grocer',
    ci: false,
  },
];
