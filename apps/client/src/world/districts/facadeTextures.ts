/**
 * Small drawn textures for facade details that would cost thousands of
 * pieces as geometry: a balcony's bar railing, an air-conditioner's grille,
 * the curtains and blinds behind a pane. Drawn once on a canvas, shared by
 * every balcony and every window in a district. Nothing is downloaded.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

const made = new Map<string, Texture>();

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  return g === null ? null : [c, g];
}

function keep(key: string, c: HTMLCanvasElement, repeat: boolean): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
  }
  made.set(key, t);
  return t;
}

/**
 * A balcony railing, one metre wide: a top rail, a bottom rail and vertical
 * bars every 11 cm, transparent between. Tiles along the balcony's length.
 */
export function railingTexture(colour = '#f1f0ea'): Texture | null {
  const key = `railing:${colour}`;
  const held = made.get(key);
  if (held !== undefined) return held;
  const pair = canvas(256, 256);
  if (pair === null) return null;
  const [c, g] = pair;
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = colour;
  g.fillRect(0, 0, 256, 22);
  g.fillRect(0, 236, 256, 14);
  for (let x = 6; x < 256; x += 28) g.fillRect(x, 20, 8, 220);
  /* A soft shade down one side of each bar, so they read as round. */
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 6; x < 256; x += 28) g.fillRect(x + 5, 20, 3, 220);
  return keep(key, c, true);
}

/** The front of an outdoor air-conditioner: a pale casing and a round fan grille. */
export function airConTexture(): Texture | null {
  const held = made.get('aircon');
  if (held !== undefined) return held;
  const pair = canvas(256, 192);
  if (pair === null) return null;
  const [c, g] = pair;
  g.fillStyle = '#e6e4dc';
  g.fillRect(0, 0, 256, 192);
  g.fillStyle = '#cfccc2';
  g.fillRect(0, 170, 256, 22);
  g.save();
  g.beginPath();
  g.arc(96, 92, 70, 0, Math.PI * 2);
  g.fillStyle = '#3a3c3e';
  g.fill();
  g.clip();
  g.strokeStyle = '#a9aaa6';
  g.lineWidth = 3;
  for (let r = 10; r < 72; r += 10) {
    g.beginPath();
    g.arc(96, 92, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  g.fillStyle = '#d4d1c8';
  for (let y = 30; y < 160; y += 12) g.fillRect(184, y, 56, 5);
  return keep('aircon', c, false);
}

/**
 * What hangs behind a pane, four variants side by side across the texture:
 * open curtains, a half-drawn blind, sheer nets, and a dark empty room. A
 * window picks one by its offset, so a facade never repeats one window.
 */
export function interiorTexture(): Texture | null {
  const held = made.get('interior');
  if (held !== undefined) return held;
  const pair = canvas(512, 128);
  if (pair === null) return null;
  const [c, g] = pair;
  const cell = 128;
  const draw = (i: number, paint: (x: number) => void): void => {
    const x = i * cell;
    const grad = g.createLinearGradient(0, 0, 0, cell);
    grad.addColorStop(0, '#3c3a38');
    grad.addColorStop(1, '#1e1d1c');
    g.fillStyle = grad;
    g.fillRect(x, 0, cell, cell);
    paint(x);
  };
  draw(0, (x) => {
    g.fillStyle = '#d8cbb3';
    g.fillRect(x, 0, 26, cell);
    g.fillRect(x + cell - 30, 0, 30, cell);
    g.fillStyle = '#8a6d4f';
    g.fillRect(x + 50, 70, 40, 30);
  });
  draw(1, (x) => {
    g.fillStyle = '#ece6d8';
    g.fillRect(x, 0, cell, 58);
    g.fillStyle = 'rgba(0,0,0,0.15)';
    for (let y = 4; y < 58; y += 7) g.fillRect(x, y, cell, 1);
  });
  draw(2, (x) => {
    g.fillStyle = 'rgba(240,236,226,0.75)';
    g.fillRect(x, 0, cell, cell);
    g.fillStyle = 'rgba(0,0,0,0.06)';
    for (let k = 6; k < cell; k += 12) g.fillRect(x + k, 0, 4, cell);
  });
  draw(3, (x) => {
    g.fillStyle = '#5b4a3c';
    g.fillRect(x + 20, 80, 60, 48);
  });
  return keep('interior', c, false);
}
