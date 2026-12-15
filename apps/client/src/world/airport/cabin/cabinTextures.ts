/**
 * The cabin's two painted surfaces: the seat-back flight map (FLY-013) and
 * what a window shows, the field on the ground or cloud in the air.
 */

import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';

const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

function canvas(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c.getContext('2d');
}

function finish(g: CanvasRenderingContext2D): Texture {
  const made = new CanvasTexture(g.canvas);
  made.colorSpace = SRGBColorSpace;
  return made;
}

/** The moving map: sea, two coasts, a dotted arc, the little plane on it. */
export function flightMapTexture(): Texture | null {
  const g = canvas(256, 160);
  if (g === null) return null;
  g.fillStyle = '#16324a';
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#2f5a4a';
  g.beginPath();
  g.moveTo(0, 30);
  g.bezierCurveTo(50, 50, 60, 110, 20, 160);
  g.lineTo(0, 160);
  g.fill();
  g.beginPath();
  g.moveTo(256, 10);
  g.bezierCurveTo(200, 40, 190, 120, 256, 150);
  g.fill();
  g.strokeStyle = '#f2c75c';
  g.lineWidth = 3;
  g.setLineDash([6, 6]);
  g.beginPath();
  g.moveTo(34, 112);
  g.quadraticCurveTo(128, 20, 224, 80);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(120, 52, 6, 0, Math.PI * 2);
  g.fill();
  g.font = `600 14px ${SANS}`;
  g.fillText('1 h 42 to go', 12, 148);
  return finish(g);
}

/** The view through a window: the field from the ground, or cloud from above it. */
export function windowTexture(airborne: boolean): Texture | null {
  const g = canvas(64, 96);
  if (g === null) return null;
  const sky = g.createLinearGradient(0, 0, 0, 96);
  if (airborne) {
    sky.addColorStop(0, '#5f9fd6');
    sky.addColorStop(0.55, '#bcd9ef');
    sky.addColorStop(0.62, '#ffffff');
    sky.addColorStop(1, '#e6eef4');
  } else {
    sky.addColorStop(0, '#9fc4e2');
    sky.addColorStop(0.55, '#dbe7ef');
    sky.addColorStop(0.58, '#8b9b7a');
    sky.addColorStop(0.66, '#5c6166');
    sky.addColorStop(1, '#6d7276');
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, 64, 96);
  return finish(g);
}
