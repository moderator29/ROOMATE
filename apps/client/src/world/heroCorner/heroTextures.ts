/**
 * The hero corner's painted pictures, drawn once on canvases: what is seen
 * through a window (four lived-in rooms with the lamps on, four dark panes
 * with the sky in them), a shop's lit interior, an awning's stripes, a
 * fascia's pictogram, Number 14's house number and its fanlight. Nothing
 * is downloaded and nothing has a word on it but the number on the door.
 */

import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';

const made = new Map<string, Texture>();

function draw(
  key: string,
  w: number,
  h: number,
  paint: (g: CanvasRenderingContext2D) => void,
): Texture | null {
  const held = made.get(key);
  if (held !== undefined) return held;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  paint(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  made.set(key, texture);
  return texture;
}

/** One cell of the window atlas, pixels. */
export const ROOM_CELL = { w: 128, h: 160 } as const;
/** Cells 0 to 3 are lit rooms; 4 to 7 are dark panes. */
export const ROOM_CELLS = 8;

const CURTAINS = ['#8e3b32', '#5f7458', '#d9ccb2', '#33456b'] as const;
const DARK_CURTAINS = ['#3a2e33', '#2c3431', '#4a4740', '#232a3a'] as const;

function curtains(g: CanvasRenderingContext2D, x: number, colour: string, open: number): void {
  const { w, h } = ROOM_CELL;
  const side = w * (0.5 - open * 0.36);
  for (const [from, dir] of [
    [x, 1],
    [x + w, -1],
  ] as const) {
    g.fillStyle = colour;
    g.fillRect(dir === 1 ? from : from - side, 0, side, h);
    /* Folds: darker stripes down the cloth. */
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let k = 6; k < side; k += 11) {
      g.fillRect(dir === 1 ? from + k : from - k - 3, 0, 3, h);
    }
  }
  /* The rail and its pelmet. */
  g.fillStyle = 'rgba(30,22,16,0.8)';
  g.fillRect(x, 0, w, 7);
}

/**
 * What a window shows: four lit rooms (a lamp, a shelf, a picture, a
 * plant, curtains in their own colours) and four dark panes (a dim room,
 * curtains half drawn, and the sky's sheen across the glass).
 */
export function roomAtlas(): Texture | null {
  const { w, h } = ROOM_CELL;
  return draw('hero-rooms', w * ROOM_CELLS, h, (g) => {
    for (let i = 0; i < 4; i += 1) {
      const x = i * w;
      const wall = g.createLinearGradient(x, 0, x, h);
      wall.addColorStop(0, ['#f6d6a0', '#f1c98f', '#f4dcb2', '#efc283'][i] ?? '#f6d6a0');
      wall.addColorStop(1, ['#a8683a', '#9a5f33', '#b0784a', '#91552c'][i] ?? '#a8683a');
      g.fillStyle = wall;
      g.fillRect(x, 0, w, h);
      /* The lamp: a bright pool and its shade. */
      const lamp = g.createRadialGradient(
        x + w * 0.55,
        h * 0.32,
        2,
        x + w * 0.55,
        h * 0.32,
        w * 0.6,
      );
      lamp.addColorStop(0, 'rgba(255,246,214,0.95)');
      lamp.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = lamp;
      g.fillRect(x, 0, w, h);
      g.fillStyle = '#5a3a24';
      g.fillRect(x + w * 0.55 - 1, 0, 2, h * 0.22);
      g.fillStyle = '#f3e3c3';
      g.beginPath();
      g.moveTo(x + w * 0.45, h * 0.3);
      g.lineTo(x + w * 0.65, h * 0.3);
      g.lineTo(x + w * 0.6, h * 0.22);
      g.lineTo(x + w * 0.5, h * 0.22);
      g.fill();
      /* Something in each room, low down. */
      g.fillStyle = 'rgba(70,44,28,0.85)';
      if (i === 0) {
        g.fillRect(x + 22, h * 0.62, w - 44, 6);
        g.fillRect(x + 26, h * 0.5, 8, h * 0.12);
        g.fillRect(x + 40, h * 0.53, 6, h * 0.09);
        g.fillRect(x + 52, h * 0.48, 10, h * 0.14);
      } else if (i === 1) {
        g.fillRect(x + 30, h * 0.36, 34, 26);
        g.fillStyle = 'rgba(120,150,170,0.9)';
        g.fillRect(x + 34, h * 0.36 + 4, 26, 18);
      } else if (i === 2) {
        g.fillStyle = 'rgba(46,82,50,0.9)';
        g.beginPath();
        g.ellipse(x + w * 0.32, h * 0.66, 18, 26, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(80,52,36,0.9)';
        g.fillRect(x + w * 0.32 - 9, h * 0.78, 18, 20);
      } else {
        g.fillRect(x + 18, h * 0.7, w - 36, h * 0.3);
        g.fillStyle = 'rgba(160,90,60,0.85)';
        g.fillRect(x + 24, h * 0.64, w - 48, h * 0.1);
      }
      curtains(g, x, CURTAINS[i] ?? '#8e3b32', 0.55 + i * 0.1);
    }
    for (let i = 0; i < 4; i += 1) {
      const x = (i + 4) * w;
      const room = g.createLinearGradient(x, 0, x, h);
      room.addColorStop(0, '#2a3247');
      room.addColorStop(1, '#0d111b');
      g.fillStyle = room;
      g.fillRect(x, 0, w, h);
      if (i === 1) {
        /* A blind, half down. */
        g.fillStyle = '#c9c3b6';
        g.fillRect(x, 0, w, h * 0.45);
        g.fillStyle = 'rgba(0,0,0,0.2)';
        for (let y = 5; y < h * 0.45; y += 8) g.fillRect(x, y, w, 1);
      } else {
        curtains(g, x, DARK_CURTAINS[i] ?? '#3a2e33', i === 3 ? 0.2 : 0.7);
      }
      /* The sky's sheen across the glass, top left to bottom right. */
      const sheen = g.createLinearGradient(x, 0, x + w, h);
      sheen.addColorStop(0, 'rgba(190,205,235,0.38)');
      sheen.addColorStop(0.45, 'rgba(150,170,210,0.1)');
      sheen.addColorStop(1, 'rgba(120,140,180,0.02)');
      g.fillStyle = sheen;
      g.fillRect(x, 0, w, h);
    }
  });
}

/** A shop seen through its window: warm light, shelves, a counter and pendant lamps. */
export function shopInterior(): Texture | null {
  return draw('hero-shop', 512, 192, (g) => {
    const wall = g.createLinearGradient(0, 0, 0, 192);
    wall.addColorStop(0, '#fbe2b4');
    wall.addColorStop(1, '#c48a52');
    g.fillStyle = wall;
    g.fillRect(0, 0, 512, 192);
    /* Shelves along the back, with goods on them in blocks of colour. */
    const goods = ['#b24a3a', '#e0b050', '#6f8f5a', '#f2ead8', '#8a5a3a', '#d27a3a'];
    for (let row = 0; row < 3; row += 1) {
      const y = 30 + row * 34;
      g.fillStyle = '#6b4128';
      g.fillRect(14, y + 22, 484, 5);
      for (let k = 0; k < 26; k += 1) {
        g.fillStyle = goods[(k * 7 + row * 3) % goods.length] ?? '#b24a3a';
        g.fillRect(18 + k * 18.5, y + 4 + ((k + row) % 3) * 3, 13, 18 - ((k + row) % 3) * 3);
      }
    }
    /* Pendant lamps and their glow. */
    for (const x of [96, 256, 416]) {
      const glow = g.createRadialGradient(x, 24, 2, x, 24, 90);
      glow.addColorStop(0, 'rgba(255,248,220,0.9)');
      glow.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = glow;
      g.fillRect(x - 90, 0, 180, 140);
      g.fillStyle = '#2a2520';
      g.fillRect(x - 1, 0, 2, 16);
      g.beginPath();
      g.arc(x, 22, 9, Math.PI, 0);
      g.fill();
    }
    /* The counter, front and centre. */
    g.fillStyle = '#5c3a26';
    g.fillRect(120, 136, 272, 56);
    g.fillStyle = '#e9dcc4';
    g.fillRect(114, 130, 284, 8);
  });
}

/** An awning's canvas: wide stripes of the shop's colour and cream. */
export function awningStripes(colour: string, cream: string): Texture | null {
  return draw(`hero-awning:${colour}`, 256, 64, (g) => {
    for (let k = 0; k < 8; k += 1) {
      g.fillStyle = k % 2 === 0 ? colour : cream;
      g.fillRect(k * 32, 0, 32, 64);
    }
    const shade = g.createLinearGradient(0, 0, 0, 64);
    shade.addColorStop(0, 'rgba(0,0,0,0.18)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 256, 64);
  });
}

/** A fascia's sign: a pictogram in a ring, cream on the shop's paint, no words. */
export function fasciaSign(
  pictogram: 'cup' | 'loaf' | 'leaf' | 'star',
  colour: string,
  cream: string,
): Texture | null {
  return draw(`hero-fascia:${pictogram}:${colour}`, 256, 96, (g) => {
    g.fillStyle = colour;
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = cream;
    g.fillStyle = cream;
    g.lineWidth = 4;
    g.strokeRect(10, 10, 236, 76);
    const cx = 128;
    const cy = 48;
    g.beginPath();
    g.arc(cx, cy, 30, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    if (pictogram === 'cup') {
      g.fillRect(cx - 14, cy - 10, 22, 22);
      g.arc(cx + 10, cy + 1, 7, -Math.PI / 2, Math.PI / 2);
      g.stroke();
      g.fillRect(cx - 18, cy + 13, 30, 3);
    } else if (pictogram === 'loaf') {
      g.ellipse(cx, cy + 2, 20, 12, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = colour;
      for (const dx of [-8, 0, 8]) g.fillRect(cx + dx - 1, cy - 6, 3, 10);
    } else if (pictogram === 'leaf') {
      g.ellipse(cx, cy, 9, 20, 0.6, 0, Math.PI * 2);
      g.fill();
    } else {
      for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        g.lineTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
        const b = a + Math.PI / 5;
        g.lineTo(cx + Math.cos(b) * 8, cy + Math.sin(b) * 8);
      }
      g.closePath();
      g.fill();
    }
    /* Two short bars either side, where a name would be on a real shop. */
    for (const x of [44, 172]) {
      g.fillRect(x, 44, 40, 8);
    }
  });
}

/** Number 14's enamel plaque. */
export function housePlaque(ground: string): Texture | null {
  return draw(`hero-plaque:${ground}`, 160, 120, (g) => {
    g.fillStyle = ground;
    g.beginPath();
    g.roundRect(0, 0, 160, 120, 18);
    g.fill();
    g.strokeStyle = '#efe7d6';
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(9, 9, 142, 102, 12);
    g.stroke();
    g.fillStyle = '#f4ecdb';
    g.font = '700 70px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('14', 80, 64);
  });
}

/** The fanlight over the door: a lit half-sun of glazing bars. */
export function fanlight(): Texture | null {
  return draw('hero-fanlight', 256, 112, (g) => {
    const glow = g.createLinearGradient(0, 0, 0, 112);
    glow.addColorStop(0, '#ffe3a8');
    glow.addColorStop(1, '#f0b060');
    g.fillStyle = glow;
    g.fillRect(0, 0, 256, 112);
    g.strokeStyle = '#2a2b2d';
    g.lineWidth = 6;
    for (let k = 0; k <= 8; k += 1) {
      const a = Math.PI + (k / 8) * Math.PI;
      g.beginPath();
      g.moveTo(128, 112);
      g.lineTo(128 + Math.cos(a) * 160, 112 + Math.sin(a) * 160);
      g.stroke();
    }
    g.beginPath();
    g.arc(128, 112, 34, Math.PI, 0);
    g.stroke();
    g.strokeRect(3, 3, 250, 106);
  });
}

/** A soft warm pool for the pavement in front of a lit shop: bright at the wall, gone at the edge. */
export function poolTexture(): Texture | null {
  return draw('hero-pool', 128, 128, (g) => {
    const glow = g.createRadialGradient(64, 0, 4, 64, 0, 128);
    glow.addColorStop(0, 'rgba(255,200,130,1)');
    glow.addColorStop(0.5, 'rgba(255,180,110,0.35)');
    glow.addColorStop(1, 'rgba(255,170,100,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 128, 128);
  });
}
