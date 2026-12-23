/** Homes, halls and landings. Pictures: `tools/render/thresholds/entrances/homes.py`. */

import type { Entrance } from './types.js';

export const HOMES_ENTRANCES = {} as const satisfies Readonly<Record<string, Entrance>>;
