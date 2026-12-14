/**
 * A brand's faces as textures: the sign atlas, its mark, its menu board.
 *
 * R-33: one vector per brand, everything else made from it. The sign faces
 * are the pipeline's own SVGs (`signSvg`) painted at run time into one atlas
 * per place and time of day (`signAtlas`), so a whole hall of signs is one
 * texture and costs no downloaded byte. A sign takes its cell by sharing the
 * atlas's image under its own offset, which three uploads once.
 *
 * Painting is asynchronous (an SVG decodes as an image), so each texture is
 * handed back blank and filled in place; `needsUpdate` tells the renderer.
 */

import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';
import {
  SIGN_FACE,
  formatCoinsFull,
  markSvg,
  signAtlas,
  signSvg,
  type AtlasCell,
  type Brand,
  type SignTime,
} from '@roomate/content';

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Decodes an SVG string and draws it into a box on a canvas. */
function paintSvg(
  canvas: HTMLCanvasElement,
  svg: string,
  box: { x: number; y: number; width: number; height: number },
  done: () => void,
): void {
  const image = new Image();
  image.onload = () => {
    canvas.getContext('2d')?.drawImage(image, box.x, box.y, box.width, box.height);
    done();
  };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export interface SignSheet {
  readonly texture: CanvasTexture;
  readonly cells: ReadonlyMap<string, AtlasCell>;
}

const sheets = new Map<string, SignSheet>();

/** One atlas for these brands at this time of day, shared by every sign in the place. */
export function signSheet(brands: readonly Brand[], time: SignTime): SignSheet {
  const key = `${time}:${brands.map((brand) => brand.id).join(',')}`;
  const known = sheets.get(key);
  if (known !== undefined) return known;
  const layout = signAtlas(brands);
  const canvas = canvasOf(layout.width, layout.height);
  const texture = textureOf(canvas);
  for (const cell of layout.cells) {
    const brand = brands.find((entry) => entry.id === cell.brandId);
    if (brand === undefined) continue;
    paintSvg(
      canvas,
      signSvg(brand, time),
      { x: cell.x, y: cell.y, width: SIGN_FACE.width, height: SIGN_FACE.height },
      () => {
        texture.needsUpdate = true;
      },
    );
  }
  const sheet = { texture, cells: new Map(layout.cells.map((cell) => [cell.brandId, cell])) };
  sheets.set(key, sheet);
  return sheet;
}

/** The atlas, cut to one brand's cell: the same image, its own offset. */
export function signCell(sheet: SignSheet, brandId: string): Texture | null {
  const cell = sheet.cells.get(brandId);
  if (cell === undefined) return null;
  const texture = sheet.texture.clone();
  texture.repeat.set(cell.u1 - cell.u0, cell.v1 - cell.v0);
  texture.offset.set(cell.u0, cell.v0);
  return texture;
}

const marks = new Map<string, CanvasTexture>();

/** The full-colour mark on its paper tile, square. */
export function markTexture(brand: Brand, size = 256): CanvasTexture {
  const key = `${brand.id}:${String(size)}`;
  const known = marks.get(key);
  if (known !== undefined) return known;
  const canvas = canvasOf(size, size);
  const texture = textureOf(canvas);
  paintSvg(
    canvas,
    markSvg(brand, { background: true }),
    { x: 0, y: 0, width: size, height: size },
    () => {
      texture.needsUpdate = true;
    },
  );
  marks.set(key, texture);
  return texture;
}

const boards = new Map<string, CanvasTexture>();

/** The family the interface's own type scale names, so boards and panels agree. */
const BOARD_FONT = 'ui-rounded, system-ui, sans-serif';

/**
 * The menu board over a counter: the brand's lines and prices on its own
 * colours. The prices are the menu's, the same numbers the till charges.
 */
export function menuBoardTexture(brand: Brand): CanvasTexture {
  const known = boards.get(brand.id);
  if (known !== undefined) return known;
  const width = 768;
  const height = 384;
  const canvas = canvasOf(width, height);
  const texture = textureOf(canvas);
  const g = canvas.getContext('2d');
  if (g !== null) {
    const { primary, paper, accent, ink } = brand.palette;
    g.fillStyle = ink;
    g.fillRect(0, 0, width, height);
    g.fillStyle = primary;
    g.fillRect(10, 10, width - 20, height - 20);
    g.fillStyle = accent;
    g.fillRect(10, 74, width - 20, 6);
    g.fillStyle = paper;
    g.font = `800 44px ${BOARD_FONT}`;
    g.textBaseline = 'middle';
    g.fillText(brand.name, 34, 44);
    const lines = (brand.menu ?? []).slice(0, 5);
    g.font = `700 34px ${BOARD_FONT}`;
    lines.forEach((line, i) => {
      const y = 122 + i * 54;
      g.fillStyle = paper;
      g.textAlign = 'left';
      g.fillText(line.name, 34, y);
      g.fillStyle = accent;
      g.textAlign = 'right';
      g.fillText(formatCoinsFull(line.priceMinor), width - 34, y);
    });
    g.textAlign = 'left';
  }
  texture.needsUpdate = true;
  boards.set(brand.id, texture);
  return texture;
}

/**
 * A tall directory face: a heading and a stack of marks with their names.
 * The Forkyard totem and the plaza's directory are one of these.
 */
export function directoryTexture(
  heading: string,
  brands: readonly Brand[],
  ground: string,
): CanvasTexture {
  const key = `${heading}:${brands.map((brand) => brand.id).join(',')}`;
  const known = boards.get(key);
  if (known !== undefined) return known;
  const width = 256;
  const rowH = 112;
  const height = 128 + rowH * brands.length;
  const canvas = canvasOf(width, height);
  const texture = textureOf(canvas);
  const g = canvas.getContext('2d');
  if (g !== null) {
    g.fillStyle = ground;
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#f4ead8';
    g.font = `800 40px ${BOARD_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(heading, width / 2, 64);
    g.font = `700 22px ${BOARD_FONT}`;
    brands.forEach((brand, i) => {
      const y = 128 + i * rowH;
      g.fillStyle = '#f4ead8';
      g.fillText(brand.name, width / 2, y + 96);
    });
    brands.forEach((brand, i) => {
      const y = 128 + i * rowH;
      paintSvg(
        canvas,
        markSvg(brand, { background: true }),
        { x: width / 2 - 38, y: y + 4, width: 76, height: 76 },
        () => {
          texture.needsUpdate = true;
        },
      );
    });
  }
  texture.needsUpdate = true;
  boards.set(key, texture);
  return texture;
}
