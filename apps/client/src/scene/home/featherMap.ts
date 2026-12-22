/** One round feathered spot, white in the middle to nothing at the edge: shared by the glows and the shades. */

import { CanvasTexture } from 'three';

let feather: CanvasTexture | null = null;

export function featherMap(): CanvasTexture {
  if (feather !== null) return feather;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const spot = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  spot.addColorStop(0, '#ffffff');
  spot.addColorStop(0.25, '#a8a8a8');
  spot.addColorStop(0.55, '#3c3c3c');
  spot.addColorStop(0.8, '#0e0e0e');
  spot.addColorStop(1, '#000000');
  g.fillStyle = spot;
  g.fillRect(0, 0, 64, 64);
  feather = new CanvasTexture(canvas);
  return feather;
}
