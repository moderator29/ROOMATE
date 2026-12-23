/** How big and how heavy a shop good really is, drawn the way the game draws it. */

import { Matrix4, Vector3 } from 'three';
import type { GoodsId } from '@roomate/content';
import { paintParts, placeParts } from '../shapes.tsx';
import { goodsParts } from './index.ts';

export interface GoodsMeasure {
  /** Painted and merged, nothing shared between faces: what the card is sent. */
  readonly triangles: number;
  /** Metres: width, height, depth of the box round all of it. */
  readonly size: readonly [number, number, number];
  /** How far its lowest point is from zero: it should stand on it. */
  readonly foot: number;
  /** How many surfaces it is drawn in, each one call when it stands alone. */
  readonly surfaces: number;
}

export function measureGoods(id: GoodsId, fine: boolean, way = 0): GoodsMeasure {
  const meshes = paintParts(placeParts(goodsParts(id, fine, way), new Matrix4()));
  let triangles = 0;
  const [low, high] = [new Vector3(9, 9, 9), new Vector3(-9, -9, -9)];
  for (const { geometry } of meshes) {
    triangles += geometry.getAttribute('position').count / 3;
    geometry.computeBoundingBox();
    if (geometry.boundingBox !== null) {
      low.min(geometry.boundingBox.min);
      high.max(geometry.boundingBox.max);
    }
  }
  return {
    triangles,
    size: [high.x - low.x, high.y - low.y, high.z - low.z],
    foot: low.y,
    surfaces: meshes.length,
  };
}
