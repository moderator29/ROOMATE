/**
 * The hero corner's pieces by what they are drawn with, each surface merged
 * and cut into tiles, so the windows behind the camera are not drawn.
 *
 * As an instanced mesh a colour, the corner was eighteen draw calls and
 * every piece of it was drawn wherever the camera looked. Plain colours of
 * much the same roughness are one surface here, coloured by vertex.
 */

import { HERO_CORNER, MERGED_TILES } from '@roomate/content';
import { BufferAttribute, type BufferGeometry, Color } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import type { Piece, PieceShape } from './heroPieces.ts';

/** `matte` is stonework, pots and leaves; `sheen` is painted wood. */
export interface Surface {
  readonly key: string;
  /** Set where the surface takes its colour from the piece. */
  readonly colour?: string;
}

/** What a piece's material is drawn with. */
export function surfaceOf(material: string): Surface {
  const { window: w, shop, entrance, cornice, plinth } = HERO_CORNER;
  if (material.startsWith('paint:')) return { key: 'sheen', colour: material.slice(6) };
  /* Cells 0 to 3 of the room atlas are lit rooms, the rest dark ones. */
  if (material.startsWith('room:'))
    return { key: Number(material.slice(5)) < 4 ? 'rooms:lit' : 'rooms:dark' };
  switch (material) {
    case 'stone':
      return { key: 'matte', colour: w.stone };
    case 'cornice':
      return { key: 'matte', colour: cornice.stone };
    case 'plinth':
      return { key: 'matte', colour: plinth.stone };
    case 'cream':
      return { key: 'matte', colour: shop.cream };
    case 'pot':
      return { key: 'matte', colour: entrance.shrub.pot };
    case 'leaf':
      return { key: 'matte', colour: entrance.shrub.leaf };
    case 'bars':
      return { key: 'sheen', colour: w.bars };
    case 'doorPanel':
      return { key: 'door' };
    default:
      return { key: material };
  }
}

/** Surfaces with a picture on them; the rest have no use for a UV. */
const pictured = (key: string): boolean =>
  /^(rooms|awning|fascia)/.test(key) || ['shop', 'fanlight', 'plaque', 'pool'].includes(key);

export interface SurfaceTiles {
  readonly key: string;
  readonly tiles: readonly BufferGeometry[];
  /** Pools of light, glass and pictures lie flat: they throw no shadow. */
  readonly casts: boolean;
}

export function heroSurfaces(
  pieces: readonly Piece[],
  shapeOf: (shape: PieceShape, material: string) => BufferGeometry,
): readonly SurfaceTiles[] {
  const lists = new Map<string, { geometries: BufferGeometry[]; casts: boolean }>();
  const tint = new Color();
  for (const piece of pieces) {
    const { key, colour } = surfaceOf(piece.material);
    const shape = shapeOf(piece.shape, piece.material);
    /* One kind for all: `tileGeometry` joins the shared corners again. */
    const geometry = shape.index === null ? shape.clone() : shape.toNonIndexed();
    geometry.applyMatrix4(piece.matrix);
    if (!pictured(key)) geometry.deleteAttribute('uv');
    if (colour !== undefined) {
      tint.set(colour);
      const count = geometry.getAttribute('position').count;
      const colours = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) colours.set([tint.r, tint.g, tint.b], i * 3);
      geometry.setAttribute('color', new BufferAttribute(colours, 3));
    }
    const list = lists.get(key) ?? { geometries: [], casts: false };
    lists.set(key, list);
    list.geometries.push(geometry);
    list.casts ||= piece.shape !== 'plane';
  }
  return [...lists].map(([key, { geometries, casts }]) => {
    const merged = mergeGeometries(geometries);
    for (const geometry of geometries) geometry.dispose();
    return { key, tiles: tileGeometry(merged, MERGED_TILES.closeTileM), casts };
  });
}
