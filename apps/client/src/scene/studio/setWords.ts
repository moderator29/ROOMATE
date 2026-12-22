/**
 * Words written on a thing of the set: marker on a box, dye on a mat. White
 * on black, so the set's material can lay them down in any colour.
 */

import { CanvasTexture } from 'three';

const TALL = 256;

/**
 * @param aspect How wide the face is for its height.
 * @param at Where the words sit, up from the foot of the face, 0 to 1.
 * @param size The letters' height, as a share of the face's.
 */
export function setWords(
  words: readonly string[],
  aspect: number,
  at: number,
  size: number,
  lean = 0,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.height = TALL;
  canvas.width = Math.round(TALL * aspect);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  const write = (): void => {
    const pen = canvas.getContext('2d');
    if (pen === null) return;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = '#000000';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#ffffff';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `800 ${String(Math.round(TALL * size))}px 'Mona Sans', system-ui, sans-serif`;
    pen.translate(canvas.width / 2, TALL * (1 - at));
    pen.rotate(lean);
    const line = TALL * size * 1.02;
    words.forEach((one, row) => {
      pen.fillText(one, 0, (row - (words.length - 1) / 2) * line, canvas.width * 0.84);
    });
    texture.needsUpdate = true;
  };
  write();
  /* The first paint may come before the typeface: written again once it is in. */
  void document.fonts.ready.then(write);
  return texture;
}
