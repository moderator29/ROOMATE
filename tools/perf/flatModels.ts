/** The gallery models Flat 3B stands, as the paths the game asks for. */

import { FLAT_3B, furnitureModelFor } from '../../packages/content/src/index.ts';

export function flatModels(): readonly string[] {
  const stood = FLAT_3B.objects.flatMap((object) => {
    const model = furnitureModelFor(object);
    return model === undefined ? [] : [`/assets/gallery/${model.asset}/${model.asset}.glb`];
  });
  return [...new Set(stood)].sort();
}
