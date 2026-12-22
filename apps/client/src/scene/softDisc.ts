import { CanvasTexture, type Texture } from 'three';

let disc: Texture | null = null;

/** One soft dark disc for every shadow drawn on a floor by hand, made on first use. */
export function softDisc(): Texture {
  if (disc !== null) return disc;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const fall = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fall.addColorStop(0, 'rgba(0,0,0,1)');
  fall.addColorStop(0.55, 'rgba(0,0,0,0.5)');
  fall.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fall;
  g.fillRect(0, 0, size, size);
  disc = new CanvasTexture(canvas);
  return disc;
}
