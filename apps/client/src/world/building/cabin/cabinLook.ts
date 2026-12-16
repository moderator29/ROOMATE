/**
 * The cabin's painted surfaces, drawn once on canvases: the stone floor,
 * the wood wall panels, and the lit digits of an indicator. No files, so
 * the cabin costs nothing to load.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  return [c, g];
}

function texture(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  return t;
}

/** A seeded speckle, so the stone is the same every time it is drawn. */
function speckle(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  tones: readonly string[],
): void {
  let s = seed;
  const next = (): number => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = 0; i < (w * h) / 18; i += 1) {
    g.fillStyle = tones[Math.floor(next() * tones.length)] ?? '#000';
    g.globalAlpha = 0.18 + next() * 0.3;
    g.fillRect(next() * w, next() * h, 1 + next() * 2, 1 + next() * 2);
  }
  g.globalAlpha = 1;
}

/** Warm grey stone tiles with soft grout: the cabin floor. */
export function stoneFloor(): CanvasTexture {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#8f8a82';
  g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, 7, ['#6f6a63', '#b2ada4', '#7d776f', '#a39c91']);
  g.strokeStyle = 'rgb(60 56 52 / 55%)';
  g.lineWidth = 4;
  for (let i = 0; i <= 2; i += 1) {
    g.beginPath();
    g.moveTo(i * 256, 0);
    g.lineTo(i * 256, 512);
    g.moveTo(0, i * 256);
    g.lineTo(512, i * 256);
    g.stroke();
  }
  return texture(c, 1.5, 1.5);
}

/** A runner of dark carpet with a fine loop: the third-floor landing. */
export function carpet(): CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#5a3b3a';
  g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 23, ['#3f2827', '#6e4a48', '#4b3130']);
  return texture(c, 4, 4);
}

/** Terrazzo for the ground-floor lobby. */
export function terrazzo(): CanvasTexture {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#d9d2c6';
  g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, 41, ['#8a8277', '#b5a48d', '#6f6b66', '#efe9de', '#a7786a']);
  return texture(c, 3, 3);
}

/** Warm oak laminate, grain running up: the cabin's wall panels. */
export function oakPanel(): CanvasTexture {
  const [c, g] = canvas(256, 512);
  g.fillStyle = '#9a6a45';
  g.fillRect(0, 0, 256, 512);
  let s = 3;
  const next = (): number => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let x = 0; x < 256; x += 2 + next() * 5) {
    g.fillStyle = next() > 0.5 ? 'rgb(120 78 48 / 35%)' : 'rgb(178 128 88 / 30%)';
    g.fillRect(x, 0, 1 + next() * 2, 512);
  }
  return texture(c);
}

/** The lit face of an indicator: the floor, and the arrow when it moves. */
export function drawDigits(
  c: HTMLCanvasElement,
  plate: string,
  direction: -1 | 0 | 1,
  colour = '#ffb547',
): void {
  const g = c.getContext('2d');
  if (g === null) return;
  g.fillStyle = '#121214';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = colour;
  g.shadowColor = colour;
  g.shadowBlur = c.height * 0.12;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${String(Math.round(c.height * 0.72))}px "Baloo 2", system-ui, sans-serif`;
  g.fillText(plate, c.width * 0.62, c.height * 0.54);
  if (direction !== 0) {
    const x = c.width * 0.22;
    const y = c.height * 0.5;
    const r = c.height * 0.22;
    g.beginPath();
    g.moveTo(x, y - r * direction);
    g.lineTo(x + r, y + r * 0.6 * direction);
    g.lineTo(x - r, y + r * 0.6 * direction);
    g.closePath();
    g.fill();
  }
  g.shadowBlur = 0;
}

/** A canvas with its texture, for a face that is redrawn as it changes. */
export function liveFace(
  w: number,
  h: number,
): { canvas: HTMLCanvasElement; texture: CanvasTexture } {
  const [c] = canvas(w, h);
  return { canvas: c, texture: texture(c) };
}

/** An engraved plate label: a character on brushed steel. */
export function engraved(text: string): CanvasTexture {
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#b9bcc0';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#3a3c40';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 84px "Baloo 2", system-ui, sans-serif';
  g.fillText(text, 64, 70);
  return texture(c);
}

/** A painted sign on the landing wall: big floor number and a line under it. */
export function landingSign(plate: string, line: string): CanvasTexture {
  const [c, g] = canvas(512, 512);
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = '#2f3a44';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 300px "Baloo 2", system-ui, sans-serif';
  g.fillText(plate, 256, 220);
  g.font = '600 46px "Baloo 2", system-ui, sans-serif';
  g.fillText(line, 256, 440);
  g.fillStyle = '#d8a33c';
  g.fillRect(156, 380, 200, 10);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
