/** Paper, print and crust for the food pilot: every picture is painted here, none is loaded. */

import { CanvasTexture, SRGBColorSpace } from 'three';

export type Pen = CanvasRenderingContext2D;
export const DISPLAY = '"Mona Sans", sans-serif';

/** A small seeded dice, so a loaf is the same loaf every time. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function paint(width: number, height: number, draw: (g: Pen) => void): CanvasTexture {
  const page = document.createElement('canvas');
  [page.width, page.height] = [width, height];
  const g = page.getContext('2d');
  if (g !== null) draw(g);
  const texture = new CanvasTexture(page);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function fill(g: Pen, colour: string): void {
  g.fillStyle = colour;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
}

/** Soft blots of a colour (six-digit hex): baking, bruising, the unevenness of real things. */
export function blots(
  g: Pen,
  colour: string,
  count: number,
  size: number,
  alpha: number,
  seed = 7,
): void {
  const roll = dice(seed);
  for (let i = 0; i < count; i += 1) {
    const [x, y] = [roll() * g.canvas.width, roll() * g.canvas.height];
    const r = size * (0.4 + roll());
    const soft = g.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, colour);
    soft.addColorStop(1, `${colour}00`);
    g.globalAlpha = alpha * (0.4 + 0.6 * roll());
    g.fillStyle = soft;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}

/** Words, shrunk until they fit the width they are given. */
export function words(
  g: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  colour: string,
  room: number,
  weight = 850,
): void {
  let at = size;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = colour;
  do {
    g.font = `${String(weight)} ${String(at)}px ${DISPLAY}`;
    at -= 2;
  } while (g.measureText(text).width > room && at > 8);
  g.fillText(text, x, y);
}

/** A raccoon's face in two colours, as a grocer would print it. */
export function mark(g: Pen, x: number, y: number, r: number, dark: string, light: string): void {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.fillStyle = dark;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.ellipse(side * 0.62, -0.62, 0.3, 0.38, side * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.ellipse(0, 0, 1, 0.82, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = light;
  g.beginPath();
  g.ellipse(0, 0.38, 0.5, 0.36, 0, 0, Math.PI * 2);
  g.ellipse(0, -0.46, 0.66, 0.16, 0, 0, Math.PI * 2);
  g.fill();
  for (const side of [-1, 1]) {
    g.beginPath();
    g.arc(side * 0.38, -0.06, 0.13, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = dark;
  g.beginPath();
  g.ellipse(0, 0.24, 0.15, 0.1, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
