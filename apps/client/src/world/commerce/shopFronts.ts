/**
 * The plaza's fronts as geometry, after `ref-mall-gallery-boutiques.jpg`:
 * every front in its brand's own finish round full-height glass, a soffit and
 * the fascia for its sign, and behind the glass a lit room. All of them
 * together are four pieces (what stands outside, the rooms, their lamps, the
 * glass), so a wall of shops costs four draws and its signs.
 */

import { Color, Matrix4, type BufferGeometry } from 'three';
import type { Brand, UnitSlot } from '@roomate/content';
import { finishOf, yaw } from './finish.ts';
import { boxAt, mergeTinted, type Tinted } from './tinted.ts';

export interface Front {
  readonly slot: UnitSlot;
  readonly brand: Brand;
  /** Metres its floor stands over the plaza's. */
  readonly floor: number;
}

export interface FrontPieces {
  readonly outside: BufferGeometry;
  readonly rooms: BufferGeometry;
  readonly lamps: BufferGeometry;
  readonly glass: BufferGeometry;
}

type Size = readonly [number, number, number];
type At = readonly [number, number, number];
type Piece = readonly [size: Size, at: At, colour: string];

/** Where a front's parts are, in its own frame: front towards +z. */
export function frontMeasure({ slot, floor }: Pick<Front, 'slot' | 'floor'>): {
  readonly height: number;
  readonly glassTop: number;
  readonly fasciaY: number;
  readonly signWidth: number;
} {
  const { sign, width, height } = slot;
  return {
    height: height - floor,
    glassTop: sign.bottom - floor - 0.25,
    fasciaY: sign.bottom - floor + sign.height / 2,
    signWidth: Math.min(width * 0.82, sign.height * 4),
  };
}

/** The back wall: the brand's paper, darkened, so the goods stand out on it. */
function backOf({ palette }: Brand): string {
  const colour = new Color(palette.paper).lerp(new Color(palette.primary), 0.32);
  return `#${colour.multiplyScalar(0.5).getHexString()}`;
}

/** A front that stands by itself, off the podium, has a roof of its own. */
const standsAlone = (slot: UnitSlot): boolean => slot.facing !== 0;

function piecesOf(front: Front): Readonly<Record<keyof FrontPieces, readonly Piece[]>> {
  const { slot, brand } = front;
  const { width: W, depth: D } = slot;
  const { height: H, glassTop, fasciaY } = frontMeasure(front);
  const z = D / 2;
  const finish = finishOf(brand).colour;
  return {
    outside: [
      /* Two piers and a soffit round the glass, and the band the sign is on. */
      [[0.25, H, 0.3], [-(W - 0.25) / 2, H / 2, z - 0.1], finish],
      [[0.25, H, 0.3], [(W - 0.25) / 2, H / 2, z - 0.1], finish],
      [[W, 0.24, 0.32], [0, glassTop + 0.12, z - 0.1], finish],
      [[W, slot.sign.height + 0.16, 0.26], [0, fasciaY, z - 0.12], finish],
      /* The door's bar, and the two posts it hangs between. */
      [[0.04, 0.9, 0.05], [W / 2 - 1.2, 1.15, z - 0.05], brand.palette.accent],
      [[0.06, glassTop, 0.08], [W / 2 - 1.95, glassTop / 2, z - 0.08], finish],
      [[0.06, glassTop, 0.08], [W / 2 - 0.95, glassTop / 2, z - 0.08], finish],
      ...(standsAlone(slot)
        ? [[[W + 0.2, 0.16, D + 0.2], [0, H + 0.08, 0], '#8f8a80'] satisfies Piece]
        : []),
    ],
    rooms: [
      [[W, H, 0.1], [0, H / 2, -z + 0.22], backOf(brand)],
      [[W, 0.02, D], [0, 0.02, 0], '#9a8a74'],
    ],
    lamps: [-0.8, 0.9].map((at): Piece => [
      [W * 0.8, 0.03, 0.12],
      [0, glassTop + 0.02, at],
      '#fff0d4',
    ]),
    glass: [[[W - 0.5, glassTop, 0.03], [0, glassTop / 2, z - 0.08], '#ffffff']],
  };
}

/** Every front's pieces, in the plaza's own frame. */
export function frontGeometry(fronts: readonly Front[]): FrontPieces {
  const all = fronts.map((front) => {
    const { slot, floor } = front;
    const stand = new Matrix4().makeRotationY(yaw(slot.facing)).setPosition(slot.x, floor, slot.z);
    return { stand, pieces: piecesOf(front) };
  });
  const gather = (key: keyof FrontPieces): BufferGeometry =>
    mergeTinted(
      all.flatMap(({ stand, pieces }) =>
        pieces[key].map(([size, at, colour]): Tinted => [
          boxAt(size, at).applyMatrix4(stand),
          colour,
        ]),
      ),
    );
  return {
    outside: gather('outside'),
    rooms: gather('rooms'),
    lamps: gather('lamps'),
    glass: gather('glass'),
  };
}
