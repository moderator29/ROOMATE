/** Every shot of The World, in the order of `docs/films/world/shots.md`. */

import type { FilmShot } from '../shot.ts';
import { CLUB } from './club.ts';
import { COAST } from './coast.ts';
import { LAKE } from './lake.ts';
import { RAIL } from './rail.ts';

export const SHOTS: readonly FilmShot[] = [...LAKE, ...RAIL, ...COAST, ...CLUB];
