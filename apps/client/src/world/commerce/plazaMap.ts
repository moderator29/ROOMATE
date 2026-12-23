/** The plaza's own map, painted from its data for the totem's sides: north up, and a gold dot where he stands. */

import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';
import {
  FORKYARD_TOTEM,
  GLASSWHARF_DOORS,
  GLASSWHARF_PLAZA,
  GLASSWHARF_UNITS,
  PLAZA_FLOOR,
  PLAZA_KIOSK,
  PLAZA_PLANTER_BEDS,
  PLAZA_WATER,
  WATER_GRID,
  brandById,
} from '@roomate/content';

const W = 256;
/** How many times as tall as it is wide. */
export const MAP_TALL = 2;
const H = W * MAP_TALL;
const FONT = 'ui-rounded, system-ui, sans-serif';
/** Metres to pixels, and where the plan starts. */
const SCALE = (W - 28) / GLASSWHARF_PLAZA.width;
const LEFT = 14;
const TOP = 92;

const KEY = [
  ['#e8a33a', 'Forkyard, upstairs'],
  ['#a3465c', 'Half a Cup'],
  ['#5d8ba3', 'The wet bit'],
  ['#5f8a56', 'Benches, trees'],
] as const;

function paint(g: CanvasRenderingContext2D): void {
  const x = (m: number): number => LEFT + m * SCALE;
  const z = (m: number): number => TOP + m * SCALE;
  const block = (cx: number, cz: number, w: number, d: number, colour: string): void => {
    g.fillStyle = colour;
    g.fillRect(x(cx - w / 2), z(cz - d / 2), w * SCALE, d * SCALE);
  };
  g.fillStyle = '#f4ead8';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#26332d';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 25px ${FONT}`;
  g.fillText('Glasswharf', W / 2, 34);
  g.font = `600 17px ${FONT}`;
  g.fillText('You are the dot', W / 2, 64);
  const { width, depth } = GLASSWHARF_PLAZA;
  block(width / 2, depth / 2, width, depth, '#dcd2bf');
  g.strokeStyle = '#b9a98f';
  for (const way of PLAZA_FLOOR.ways) {
    g.lineWidth = way.width * SCALE;
    g.beginPath();
    g.moveTo(x(way.from[0]), z(way.from[1]));
    g.lineTo(x(way.to[0]), z(way.to[1]));
    g.stroke();
  }
  for (const unit of GLASSWHARF_UNITS) {
    const [w, d] = unit.facing === 90 ? [unit.depth, unit.width] : [unit.width, unit.depth];
    block(unit.x, unit.z, w, d, brandById(unit.brandId)?.palette.primary ?? '#6f6a62');
  }
  const doors = GLASSWHARF_DOORS;
  block(doors.from + doors.width / 2, 2.5, doors.width, 5, KEY[0][0]);
  block(PLAZA_KIOSK.x, PLAZA_KIOSK.z, PLAZA_KIOSK.depth, PLAZA_KIOSK.width, KEY[1][0]);
  block(WATER_GRID.x, WATER_GRID.z, PLAZA_WATER.halfX * 2, PLAZA_WATER.halfZ * 2, KEY[2][0]);
  for (const bed of PLAZA_PLANTER_BEDS) block(bed.x, bed.z, bed.width, bed.depth, KEY[3][0]);
  for (const [r, colour] of [
    [9, '#ffffff'],
    [6.5, '#d98a1c'],
  ] as const) {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x(FORKYARD_TOTEM.x), z(FORKYARD_TOTEM.z), r, 0, Math.PI * 2);
    g.fill();
  }
  g.textAlign = 'left';
  g.font = `600 18px ${FONT}`;
  KEY.forEach(([colour, name], i) => {
    const y = 290 + i * 44;
    g.fillStyle = colour;
    g.fillRect(18, y - 11, 22, 22);
    g.fillStyle = '#26332d';
    g.fillText(name, 50, y);
  });
}

let made: Texture | null = null;

export function plazaMapTexture(): Texture {
  if (made !== null) return made;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  if (g !== null) paint(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  made = texture;
  return texture;
}
