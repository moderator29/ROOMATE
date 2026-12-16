/**
 * Cuts skinned garments off the main thread (`garmentCutQueue.ts`).
 *
 * A cut is a few hundred milliseconds of arithmetic on a phone, once per
 * model and garment: here it costs a frame nothing.
 */

import { cutGarment, type GarmentCutSpec, type SkinSource } from './skinnedGarment.ts';

export interface CutRequest {
  readonly id: number;
  readonly source: SkinSource;
  readonly spec: GarmentCutSpec;
}

self.onmessage = (event: MessageEvent<CutRequest>): void => {
  const { id, source, spec } = event.data;
  const arrays = cutGarment(source, spec);
  const transfer: ArrayBuffer[] =
    arrays === null
      ? []
      : [
          arrays.position.buffer,
          arrays.normal.buffer,
          arrays.skinIndex.buffer,
          arrays.skinWeight.buffer,
          arrays.trim.buffer,
          arrays.index.buffer,
        ];
  self.postMessage({ id, arrays }, { transfer });
};
