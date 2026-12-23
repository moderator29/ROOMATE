/** The rooms `RoomLife` draws, by id alone, and its code, which comes with the first of them. */

import { loadChunk } from '../../platform/loadChunk.ts';
import { fetched } from '../place/placeCode.ts';

export const LIVELY_ROOMS: ReadonlySet<string> = new Set([
  'green-crate',
  'market-hall',
  'the-long-night',
]);

export const RoomLife = fetched(
  async () => (await loadChunk(() => import('./RoomLife.tsx'))).RoomLife,
);
