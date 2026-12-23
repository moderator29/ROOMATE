/** Nights out, the hotel, showrooms and lettings. Pictures: `tools/render/thresholds/entrances/nights.py`. */

import type { Entrance } from './types.js';

export const NIGHTS_ENTRANCES = {} as const satisfies Readonly<Record<string, Entrance>>;
