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

/** The number of shop signs in `signTexture`, one per row. */
export const SIGN_ROWS = 8;

const SIGN_LOOKS: readonly { readonly ground: string; readonly ink: string }[] = [
  { ground: '#b8322a', ink: '#f6ead2' },
  { ground: '#1f6f6a', ink: '#f3efe2' },
  { ground: '#e0a630', ink: '#2b2118' },
  { ground: '#f1ece0', ink: '#2c5a8c' },
  { ground: '#2a3f6b', ink: '#f0c64a' },
  { ground: '#3d7a3a', ink: '#f6f1e2' },
  { ground: '#f2e6c8', ink: '#a2352c' },
  { ground: '#26272b', ink: '#e9d6a3' },
];

/**
 * Shop signs with no words: each row a fascia in its own colours, with a
 * pictogram (a cup, a bowl, a loaf, a key, a leaf, a star) and rows of
 * blocks where a name would be, so a street reads as signed in any language
 * without any script.
 */
export function signTexture(): Texture | null {
  const hit = made.get('signs');
  if (hit !== undefined) return hit;
  const pair = canvas(512, 512);
  if (pair === null) return null;
  const [c, g] = pair;
  const rowH = 512 / SIGN_ROWS;
  SIGN_LOOKS.forEach((look, row) => {
    const y = row * rowH;
    g.fillStyle = look.ground;
    g.fillRect(0, y, 512, rowH);
    g.strokeStyle = look.ink;
    g.globalAlpha = 0.5;
    g.lineWidth = 2;
    g.strokeRect(5, y + 5, 502, rowH - 10);
    g.globalAlpha = 1;
    g.fillStyle = look.ink;
    g.strokeStyle = look.ink;
    g.lineWidth = 4;
    const cx = 40;
    const cy = y + rowH / 2;
    g.beginPath();
    switch (row % 6) {
      case 0:
        g.arc(cx, cy, 16, 0, Math.PI * 2);
        g.fill();
        break;
      case 1:
        g.arc(cx, cy - 4, 18, 0, Math.PI);
        g.fill();
        g.fillRect(cx - 10, cy + 12, 20, 4);
        break;
      case 2:
        g.ellipse(cx, cy, 22, 13, 0, 0, Math.PI * 2);
        g.fill();
        break;
      case 3:
        g.arc(cx - 8, cy, 10, 0, Math.PI * 2);
        g.stroke();
        g.fillRect(cx, cy - 2, 24, 5);
        break;
      case 4:
        g.ellipse(cx, cy, 10, 20, 0.6, 0, Math.PI * 2);
        g.fill();
        break;
      default:
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
          g.lineTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
          const b = a + Math.PI / 5;
          g.lineTo(cx + Math.cos(b) * 8, cy + Math.sin(b) * 8);
        }
        g.closePath();
        g.fill();
    }
    /* Where a name would be: two runs of rounded blocks, never letters. */
    let x = 84;
    for (let k = 0; k < 7 + (row % 3); k++) {
      const w = 22 + ((row * 7 + k * 13) % 5) * 6;
      g.beginPath();
      g.roundRect(x, cy - 12, w, 24, 6);
      g.fill();
      x += w + 10;
      if (x > 470) break;
    }
  });
  return keep('signs', c, false);
}

/** A drinks machine's lit front: shelves of cans in rows, the buttons, the slot below. */
export function vendingTexture(): Texture | null {
  const hit = made.get('vending');
  if (hit !== undefined) return hit;
  const pair = canvas(128, 256);
  if (pair === null) return null;
  const [c, g] = pair;
  g.fillStyle = '#eef2f2';
  g.fillRect(0, 0, 128, 256);
  const cans = ['#c4392f', '#2f6db0', '#e8b23a', '#3a8a4a', '#f1f1ee', '#6b3b2a', '#d4572a'];
  for (let row = 0; row < 5; row++) {
    const y = 10 + row * 30;
    g.fillStyle = '#c9d0d2';
    g.fillRect(6, y + 22, 116, 3);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = cans[(row * 3 + k * 5) % cans.length] ?? '#c4392f';
      g.beginPath();
      g.roundRect(9 + k * 16, y, 12, 21, 3);
      g.fill();
      g.fillStyle = '#2b2d30';
      g.fillRect(11 + k * 16, y + 25, 8, 2);
    }
  }
  g.fillStyle = '#2b2d30';
  g.fillRect(0, 168, 128, 88);
  g.fillStyle = '#4a4d51';
  g.fillRect(18, 214, 92, 26);
  g.fillStyle = '#9aa0a4';
  g.fillRect(96, 178, 18, 26);
  return keep('vending', c, false);
}

/** A departure board's face: amber rows of blocks where times and places would be. */
export function boardTexture(): Texture | null {
  const hit = made.get('board');
  if (hit !== undefined) return hit;
  const pair = canvas(256, 64);
  if (pair === null) return null;
  const [c, g] = pair;
  g.fillStyle = '#111214';
  g.fillRect(0, 0, 256, 64);
  for (let row = 0; row < 2; row++) {
    const y = 10 + row * 26;
    g.fillStyle = '#ffb347';
    let x = 10;
    for (let k = 0; k < 9; k++) {
      const w = k === 0 ? 34 : 10 + ((k * 7 + row * 3) % 4) * 6;
      g.fillRect(x, y, w, 14);
      x += w + (k === 0 ? 14 : 5);
    }
    g.fillStyle = '#7ed36b';
    g.fillRect(222, y, 22, 14);
  }
  return keep('board', c, false);
}

/** The station's name board: an invented name in the game's type over a line-coloured band. */
export function nameBoardTexture(name: string, band: string): Texture | null {
  const key = `name:${name}:${band}`;
  const hit = made.get(key);
  if (hit !== undefined) return hit;
  const pair = canvas(512, 160);
  if (pair === null) return null;
  const [c, g] = pair;
  g.fillStyle = '#f4f3ee';
  g.fillRect(0, 0, 512, 160);
  g.fillStyle = band;
  g.fillRect(0, 98, 512, 16);
  g.strokeStyle = '#d6662f';
  g.lineWidth = 5;
  g.strokeRect(24, 24, 56, 56);
  g.fillStyle = '#2a2b2e';
  g.font = "600 58px 'Baloo 2', 'Trebuchet MS', sans-serif";
  g.textBaseline = 'middle';
  g.fillText(name, 104, 56);
  g.fillStyle = '#6b6e72';
  g.fillRect(24, 128, 120, 12);
  g.fillRect(368, 128, 120, 12);
  return keep(key, c, false);
}

/**
 * An office tower's curtain wall, tiling: one tile is two bays by two
 * floors, dark glazing staggered against pale spandrel panels, with
 * mullions and a lit office here and there.
 */
export function curtainWallTexture(): Texture | null {
  const hit = made.get('curtain');
  if (hit !== undefined) return hit;
  const pair = canvas(256, 256);
  if (pair === null) return null;
  const [c, g] = pair;
  g.fillStyle = '#2a3036';
  g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * 128;
      const y = row * 128;
      const panel = (row + col) % 2 === 0;
      g.fillStyle = panel ? '#8f9396' : '#3a4650';
      g.fillRect(x + 6, y + 6, 116, 74);
      g.fillStyle = panel ? '#3f4b55' : '#868a8c';
      g.fillRect(x + 6, y + 84, 116, 38);
      if (!panel && row === 1 && col === 0) {
        g.fillStyle = '#e8d6a8';
        g.globalAlpha = 0.55;
        g.fillRect(x + 10, y + 12, 50, 62);
        g.globalAlpha = 1;
      }
    }
  }
  g.fillStyle = '#16191c';
  for (const x of [0, 64, 128, 192]) g.fillRect(x, 0, 4, 256);
  return keep('curtain', c, true);
}

/** The warm pool of light a street lamp throws on the ground: bright at the middle, gone at the rim. */
export function lightPoolTexture(): Texture | null {
  const hit = made.get('pool');
  if (hit !== undefined) return hit;
  const pair = canvas(128, 128);
  if (pair === null) return null;
  const [c, g] = pair;
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255, 214, 150, 1)');
  glow.addColorStop(0.45, 'rgba(255, 190, 120, 0.45)');
  glow.addColorStop(1, 'rgba(255, 170, 100, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  return keep('pool', c, false);
}
