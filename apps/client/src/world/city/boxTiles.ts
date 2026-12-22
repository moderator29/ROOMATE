/** Upright boxes turned about y, merged and tiled: brackets, frames and lit strips. */

import { MERGED_TILES } from '@roomate/content';
import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import type { BannerPiece } from './bannerPlan.ts';

const UP = new Vector3(0, 1, 0);

/** Each piece in its own colour, or in `plain` where it has none. */
export function boxTiles(pieces: readonly BannerPiece[], plain: string): readonly BufferGeometry[] {
  if (pieces.length === 0) return [];
  const unit = new BoxGeometry(1, 1, 1).toNonIndexed();
  unit.deleteAttribute('uv');
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const tone = new Color();
  const boxes = pieces.map((piece) => {
    const box = unit.clone();
    turn.setFromAxisAngle(UP, piece.rotationY);
    box.applyMatrix4(
      matrix.compose(
        new Vector3(piece.x, piece.y, piece.z),
        turn,
        new Vector3(piece.sx, piece.sy, piece.sz),
      ),
    );
    tone.set(piece.colour ?? plain);
    const count = box.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) colours.set([tone.r, tone.g, tone.b], i * 3);
    box.setAttribute('color', new BufferAttribute(colours, 3));
    return box;
  });
  const merged = mergeGeometries(boxes);
  for (const box of boxes) box.dispose();
  unit.dispose();
  return tileGeometry(merged, MERGED_TILES.closeTileM);
}
