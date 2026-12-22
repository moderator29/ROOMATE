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
  /* The same frame with furniture clearing off, so its cost has a before (`scene/camera/foregroundFade.ts`). */
  {
    id: 'flat-plain',
    label: 'Flat 3B, furniture left alone',
    kind: 'interior',
    query: 'camfade=0',
    ci: false,
  },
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
    id: 'grocer',
    label: 'The grocer, at the counter',
    kind: 'interior',
    query: 'at=grocer',
    ci: false,
  },
];
