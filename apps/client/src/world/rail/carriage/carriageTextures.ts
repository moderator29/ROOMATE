/**
 * The carriage's painted surfaces, drawn once in a canvas each: the seat
 * moquette, the floor's speckled vinyl and the ad cards over the windows.
 *
 * The floor carries its own light. Every car's seats, poles and doors stand
 * in the same places, so the shade under the benches, the worn path down
 * the aisle and the yellow edge at each door are painted straight into the
 * floor at their real places, for no cost at run time.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { RAIL_SEAT, RIVERSIDE_CENTRAL } from '@roomate/content';
import { CARRIAGE_DOOR_X } from './carriageKit.ts';

const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';
const T = RIVERSIDE_CENTRAL.train;

/** A tiny repeatable noise, so the same car is painted the same everywhere. */
function noise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c.getContext('2d');
}

function finish(g: CanvasRenderingContext2D, repeat: boolean): Texture {
  const made = new CanvasTexture(g.canvas);
  made.colorSpace = SRGBColorSpace;
  made.anisotropy = 8;
  if (repeat) {
    made.wrapS = RepeatWrapping;
    made.wrapT = RepeatWrapping;
  }
  return made;
}

/**
 * Transit moquette: a deep blue weave with a small broken pattern of gold
 * and teal dashes. Tiles every 0.25 m. White is multiplied by the seat's
 * own colour, so the accent seats keep their gold.
 */
export function moquetteTexture(): Texture | null {
  const g = canvas(256, 256);
  if (g === null) return null;
  const rand = noise(7);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);
  /* The weave: fine light and dark threads. */
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const v = 200 + Math.floor(rand() * 55);
      g.fillStyle = `rgb(${String(v)},${String(v)},${String(v)})`;
      g.fillRect(x, y, 2, 2);
    }
  }
  /* The pattern: offset rows of short dashes and dots. */
  const marks = ['#f2c75c', '#7fd0c8', '#ffffff'];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const x = col * 32 + (row % 2) * 16;
      const y = row * 32 + 8;
      g.fillStyle = marks[(row + col) % marks.length] ?? '#ffffff';
      g.fillRect(x + 4, y, 12, 4);
      g.fillRect(x + 20, y + 12, 4, 4);
    }
  }
  return finish(g, true);
}

/** Pixels per metre on the floor. */
const FLOOR_PX = 64;

/**
 * One car's floor, end to end and wall to wall: grey vinyl with a speckle,
 * a lighter worn path down the aisle, shade under the benches and round the
 * poles, and a yellow strip along each doorway's edge.
 */
export function floorTexture(): Texture | null {
  const width = Math.round(T.carLength * FLOOR_PX);
  const height = Math.round(T.carWidth * FLOOR_PX);
  const g = canvas(width, height);
  if (g === null) return null;
  const rand = noise(11);
  const px = (x: number): number => (x + T.carLength / 2) * FLOOR_PX;
  const pz = (z: number): number => (z + T.carWidth / 2) * FLOOR_PX;

  g.fillStyle = '#6a6f74';
  g.fillRect(0, 0, width, height);
  /* The worn path down the middle: lighter and a little warm. */
  const worn = g.createLinearGradient(0, pz(-0.7), 0, pz(0.7));
  worn.addColorStop(0, 'rgba(160,156,148,0)');
  worn.addColorStop(0.5, 'rgba(160,156,148,0.35)');
  worn.addColorStop(1, 'rgba(160,156,148,0)');
  g.fillStyle = worn;
  g.fillRect(0, pz(-0.7), width, pz(0.7) - pz(-0.7));
  /* The speckle: fine, low-contrast, with the odd fleck of colour. */
  for (let i = 0; i < width * height * 0.025; i += 1) {
    const shade = rand();
    g.fillStyle =
      shade < 0.45
        ? 'rgba(40,42,46,0.3)'
        : shade < 0.95
          ? 'rgba(205,208,212,0.28)'
          : 'rgba(201,160,70,0.5)';
    g.fillRect(rand() * width, rand() * height, 1, 1);
  }
  /* Shade under the benches, deepest at the wall. */
  const half = T.carWidth / 2;
  for (const side of [-1, 1]) {
    for (const [from, to] of RAIL_SEAT.benches) {
      const wall = pz(side * half);
      const edge = pz(side * (half - RAIL_SEAT.inM - 0.3));
      const shade = g.createLinearGradient(0, wall, 0, edge);
      shade.addColorStop(0, 'rgba(10,12,16,0.6)');
      shade.addColorStop(1, 'rgba(10,12,16,0)');
      g.fillStyle = shade;
      g.fillRect(px(from), Math.min(wall, edge), px(to) - px(from), Math.abs(edge - wall));
    }
  }
  /* A soft ring of shade round every pole foot. */
  const poleFeet: [number, number][] = CARRIAGE_DOOR_X.flatMap((x) => [
    [x, -0.42],
    [x, 0.42],
  ]);
  for (const [x, z] of poleFeet) {
    const ring = g.createRadialGradient(px(x), pz(z), 0, px(x), pz(z), 0.18 * FLOOR_PX);
    ring.addColorStop(0, 'rgba(10,12,16,0.45)');
    ring.addColorStop(1, 'rgba(10,12,16,0)');
    g.fillStyle = ring;
    g.fillRect(px(x) - 12, pz(z) - 12, 24, 24);
  }
  /* The doorway: a yellow edge on both sides, and a ribbed threshold plate. */
  for (const x of CARRIAGE_DOOR_X) {
    for (const side of [-1, 1]) {
      const wall = pz(side * (half - 0.03));
      const inner = pz(side * (half - 0.16));
      g.fillStyle = '#d8b13d';
      g.fillRect(
        px(x - T.doorWidth / 2),
        Math.min(wall, inner),
        T.doorWidth * FLOOR_PX,
        Math.abs(inner - wall),
      );
      g.fillStyle = 'rgba(40,40,40,0.35)';
      for (let r = px(x - T.doorWidth / 2); r < px(x + T.doorWidth / 2); r += 6) {
        g.fillRect(r, Math.min(wall, inner), 2, Math.abs(inner - wall));
      }
    }
  }
  return finish(g, false);
}

/** An ad card: a short invented headline, a line under it and a colour. */
interface Ad {
  readonly name: string;
  readonly line: string;
  readonly ground: string;
  readonly ink: string;
  readonly mark: string;
}

/**
 * Cards from the city's own places, never a real brand. Eight to an atlas,
 * four across and two down.
 */
const ADS: readonly Ad[] = [
  {
    name: 'Green Crate',
    line: 'Picked this morning.',
    ground: '#3f7a4a',
    ink: '#ffffff',
    mark: '#f2c75c',
  },
  {
    name: 'The Mend',
    line: 'We patch raccoons.',
    ground: '#f4f2ec',
    ink: '#2a3a4a',
    mark: '#d9534f',
  },
  {
    name: 'Late Shelf',
    line: 'Open till the owls leave.',
    ground: '#22303f',
    ink: '#f2c75c',
    mark: '#7fd0c8',
  },
  {
    name: 'Long Room',
    line: 'Cars with a story.',
    ground: '#c9a046',
    ink: '#1f2328',
    mark: '#ffffff',
  },
  {
    name: 'Second Thread',
    line: 'Wear it again.',
    ground: '#b4566a',
    ink: '#ffffff',
    mark: '#f4f2ec',
  },
  {
    name: 'Short Lease',
    line: 'Rooms by the week.',
    ground: '#e8e4dc',
    ink: '#33506b',
    mark: '#33506b',
  },
  {
    name: 'The Loop',
    line: 'Seven kerbs, one fare.',
    ground: '#33506b',
    ink: '#ffffff',
    mark: '#c9a046',
  },
  {
    name: 'Nail and Bucket',
    line: 'Fix it before rent day.',
    ground: '#5c6166',
    ink: '#ffffff',
    mark: '#f2c75c',
  },
];

export const AD_COLUMNS = 4;
export const AD_ROWS = 2;
export const AD_COUNT = ADS.length;

/** The ad atlas. Card `i` is column `i % 4`, row `floor(i / 4)` from the top. */
export function adsTexture(): Texture | null {
  const cellW = 512;
  const cellH = 180;
  const g = canvas(cellW * AD_COLUMNS, cellH * AD_ROWS);
  if (g === null) return null;
  ADS.forEach((ad, i) => {
    const x = (i % AD_COLUMNS) * cellW;
    const y = Math.floor(i / AD_COLUMNS) * cellH;
    g.fillStyle = ad.ground;
    g.fillRect(x, y, cellW, cellH);
    g.fillStyle = ad.mark;
    g.beginPath();
    g.arc(x + cellW - 70, y + cellH / 2, 46, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x, y + cellH - 14, cellW, 14);
    g.fillStyle = ad.ink;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.font = `700 50px ${SANS}`;
    g.fillText(ad.name, x + 30, y + 82, cellW - 150);
    g.font = `500 30px ${SANS}`;
    g.fillText(ad.line, x + 30, y + 128, cellW - 150);
  });
  return finish(g, false);
}
