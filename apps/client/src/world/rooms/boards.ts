/**
 * The boards that hang in a public room (`HangingBoard`), as one mesh: every
 * face is a strip of one painted sheet, and the rods are cut from its dark
 * edge, so a hall full of signs is one draw call.
 */

import {
  BoxGeometry,
  CanvasTexture,
  PlaneGeometry,
  SRGBColorSpace,
  type BufferGeometry,
  type Texture,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOARD_SHAPE, type HangingBoard } from '@roomate/content';

const STRIP = { width: 512, height: 128 } as const;
/** Two plain strips at the foot of the sheet: dark for a board's edges, the ceiling's colour for its rods. */
const PLAIN_PX = 8;
const FOOT_PX = PLAIN_PX * 2;
const DARK = '#26282b';
const THICK_M = 0.05;
const ROD_M = 0.012;
const DEG = Math.PI / 180;

const sheetHeight = (count: number): number => count * STRIP.height + FOOT_PX;

/** Everything of a shape cut from one of the plain strips: the first up from the foot is the ceiling's. */
function plain(geometry: BufferGeometry, count: number, strip: 0 | 1): BufferGeometry {
  const uv = geometry.getAttribute('uv');
  const v = (PLAIN_PX * (strip + 0.5)) / sheetHeight(count);
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, 0.5, v);
  return geometry;
}

export function boardsGeometry(boards: readonly HangingBoard[], ceiling: number): BufferGeometry {
  const count = boards.length;
  const tall = sheetHeight(count);
  const parts = boards.flatMap(({ x, y, z, width, facing, lies = false, onWall = false }, row) => {
    const height = width / BOARD_SHAPE;
    /* One against a wall has nobody behind it. */
    const faces = (onWall ? [0] : [0, Math.PI]).map((turn) => {
      const face = new PlaneGeometry(width, height);
      const uv = face.getAttribute('uv');
      const foot = FOOT_PX + (count - 1 - row) * STRIP.height;
      for (let i = 0; i < uv.count; i += 1) uv.setY(i, (foot + uv.getY(i) * STRIP.height) / tall);
      return face.translate(0, 0, THICK_M / 2 + 0.002).rotateY(turn);
    });
    if (lies) {
      const [up, down] = faces;
      down?.dispose();
      return up === undefined
        ? []
        : [
            up
              .rotateX(-Math.PI / 2)
              .rotateY(facing * DEG)
              .translate(x, y - THICK_M / 2, z),
          ];
    }
    /* Paint on the wall, and no box: an edge of it standing clear of a wall that is not drawn is a black bar in the air. */
    if (onWall) return faces.map((part) => part.rotateY(facing * DEG).translate(x, y, z));
    const drop = Math.max(0, ceiling - (y + height / 2));
    const rods = [-1, 1].map((side) =>
      new BoxGeometry(ROD_M, drop, ROD_M).translate(side * width * 0.4, height / 2 + drop / 2, 0),
    );
    const body = new BoxGeometry(width, height, THICK_M);
    return [...faces, plain(body, count, 1), ...rods.map((rod) => plain(rod, count, 0))].map(
      (part) => part.rotateY(facing * DEG).translate(x, y, z),
    );
  });
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

export function boardsTexture(boards: readonly HangingBoard[], overhead: string): Texture {
  const element = document.createElement('canvas');
  element.width = STRIP.width;
  element.height = sheetHeight(boards.length);
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const pen = element.getContext('2d');
  if (pen === null) return texture;
  pen.fillStyle = DARK;
  pen.fillRect(0, 0, element.width, element.height);
  pen.fillStyle = overhead;
  pen.fillRect(0, element.height - PLAIN_PX, element.width, PLAIN_PX);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  boards.forEach(({ title, line, ground, ink }, row) => {
    const top = row * STRIP.height;
    pen.fillStyle = ground;
    pen.fillRect(0, top, STRIP.width, STRIP.height);
    pen.strokeStyle = ink;
    pen.lineWidth = 3;
    pen.strokeRect(8, top + 8, STRIP.width - 16, STRIP.height - 16);
    pen.fillStyle = ink;
    pen.font = '800 50px "Mona Sans", system-ui, sans-serif';
    pen.fillText(title, STRIP.width / 2, top + 50, STRIP.width - 48);
    pen.font = '600 24px "Mona Sans", system-ui, sans-serif';
    pen.fillText(line, STRIP.width / 2, top + 94, STRIP.width - 48);
  });
  return texture;
}
