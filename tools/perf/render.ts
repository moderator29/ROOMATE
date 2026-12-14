/**
 * Rewrites `docs/perf/BUDGETS.md` from the JSON already on disk, without
 * measuring anything: `pnpm perf:render`, after a budget in
 * `packages/content/src/perf/` changes.
 */

import { refresh } from './files.ts';

refresh();
