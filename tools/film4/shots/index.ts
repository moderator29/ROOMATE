/** Every shot of The World, in the order of `docs/films/world/shots.md`. */

import type { FilmShot } from '../shot.ts';
import { LAKE } from './lake.ts';

export const SHOTS: readonly FilmShot[] = [...LAKE];
