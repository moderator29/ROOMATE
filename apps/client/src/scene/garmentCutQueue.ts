/**
 * Hands garment cuts to a worker (`garmentCut.worker.ts`) and answers each
 * with a promise. One worker for the whole game, made the first time anyone
 * puts on a skinned garment; where workers are not available the cut runs
 * in place, which is correct, only dearer.
 */

import {
  cutGarment,
  type GarmentCutSpec,
  type SkinnedGarmentArrays,
  type SkinSource,
} from './skinnedGarment.ts';
import type { CutRequest } from './garmentCut.worker.ts';

interface CutReply {
  readonly id: number;
  readonly arrays: SkinnedGarmentArrays | null;
}

let worker: Worker | null = null;
let next = 0;
const waiting = new Map<number, (arrays: SkinnedGarmentArrays | null) => void>();

function workerFor(): Worker | null {
  if (worker !== null) return worker;
  if (typeof Worker === 'undefined') return null;
  worker = new Worker(new URL('./garmentCut.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<CutReply>): void => {
    const done = waiting.get(event.data.id);
    waiting.delete(event.data.id);
    done?.(event.data.arrays);
  };
  return worker;
}

/** The garment cut from this body, off the main thread where it can be. */
export function requestCut(
  source: SkinSource,
  spec: GarmentCutSpec,
): Promise<SkinnedGarmentArrays | null> {
  const target = workerFor();
  if (target === null) return Promise.resolve(cutGarment(source, spec));
  const id = next;
  next += 1;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    const request: CutRequest = { id, source, spec };
    target.postMessage(request);
  });
}
