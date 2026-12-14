/**
 * Everything at Riverside Central that carries words: the name in metal
 * letters, the dot-matrix departure boards, platform numbers, the entrance
 * signs and the pictograms. Drawn on canvases from the network's own data,
 * so a board shows exactly what `tailwayDeparturesAt` says.
 *
 * Numerals and pictograms are wayfinding in every country (DECISIONS,
 * 14 December, D-012); the station's own name is in letters because the
 * founder asked for names on landmarks.
 */

import { CanvasTexture, LinearFilter, SRGBColorSpace, type Texture } from 'three';
import { RAIL_COPY } from '@roomate/content';
import type { RailBoard } from '@roomate/sim';

const SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

function texture(c: HTMLCanvasElement): CanvasTexture {
  const made = new CanvasTexture(c);
  made.colorSpace = SRGBColorSpace;
  made.minFilter = LinearFilter;
  made.anisotropy = 8;
  return made;
}

function make(
  width: number,
  height: number,
): {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  return g === null ? null : { c, g };
}

/** A word in brushed metal letters on a transparent ground (the canopy fascia). */
export function letteringTexture(text: string, colour: string): Texture | null {
  const made = make(2048, 256);
  if (made === null) return null;
  const { c, g } = made;
  g.clearRect(0, 0, c.width, c.height);
  g.font = `600 150px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '18px';
  g.fillStyle = 'rgb(0 0 0 / 35%)';
  g.fillText(text, c.width / 2 + 5, c.height / 2 + 6);
  const metal = g.createLinearGradient(0, 40, 0, 220);
  metal.addColorStop(0, colour);
  metal.addColorStop(0.55, 'rgb(150 154 160)');
  metal.addColorStop(1, colour);
  g.fillStyle = metal;
  g.fillText(text, c.width / 2, c.height / 2);
  return texture(c);
}

/** A train pictogram, white on the sign colour. */
function trainGlyph(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s / 100, s / 100);
  g.fillStyle = 'white';
  g.beginPath();
  g.roundRect(18, 6, 64, 70, 16);
  g.fill();
  g.fillStyle = 'rgb(31 63 102)';
  g.fillRect(28, 18, 44, 24);
  g.beginPath();
  g.arc(34, 60, 6, 0, Math.PI * 2);
  g.arc(66, 60, 6, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'white';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(30, 78);
  g.lineTo(18, 96);
  g.moveTo(70, 78);
  g.lineTo(82, 96);
  g.stroke();
  g.restore();
}

/** The lit sign over each entrance: a train pictogram and an arrow. */
export function entranceSignTexture(background: string): Texture | null {
  const made = make(512, 128);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = background;
  g.fillRect(0, 0, c.width, c.height);
  trainGlyph(g, 22, 14, 100);
  g.strokeStyle = 'white';
  g.lineWidth = 12;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(170, 64);
  g.lineTo(300, 64);
  g.moveTo(260, 28);
  g.lineTo(300, 64);
  g.lineTo(260, 100);
  g.stroke();
  g.fillStyle = 'white';
  g.font = `700 64px ${SANS}`;
  g.textBaseline = 'middle';
  g.fillText('1–8', 340, 66);
  return texture(c);
}

/** A platform number sign: a big numeral, a pictogram, and an arrow. */
export function platformSignTexture(numbers: string, background: string): Texture | null {
  const made = make(512, 160);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = background;
  g.fillRect(0, 0, c.width, c.height);
  trainGlyph(g, 20, 22, 116);
  g.fillStyle = 'white';
  g.font = `800 112px ${SANS}`;
  g.textBaseline = 'middle';
  g.fillText(numbers, 168, 84);
  return texture(c);
}

/** The header over a ticket machine: the pictogram and a ticket glyph, on the sign colour. */
export function machineHeaderTexture(background: string): Texture | null {
  const made = make(512, 96);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = background;
  g.fillRect(0, 0, c.width, c.height);
  trainGlyph(g, 26, 8, 80);
  g.fillStyle = 'white';
  g.beginPath();
  g.roundRect(140, 26, 92, 46, 6);
  g.fill();
  g.fillStyle = background;
  g.fillRect(150, 38, 52, 6);
  g.fillRect(150, 52, 36, 6);
  g.beginPath();
  g.arc(140, 49, 8, -Math.PI / 2, Math.PI / 2);
  g.arc(232, 49, 8, Math.PI / 2, -Math.PI / 2);
  g.fill();
  g.fillStyle = 'rgb(255 255 255 / 85%)';
  g.font = `700 44px ${SANS}`;
  g.textBaseline = 'middle';
  g.fillText(RAIL_COPY['machine.header'], 262, 50);
  return texture(c);
}

/** The lit end of a ticket gate: a green arrow on dark glass, the way through. */
export function gateFaceTexture(): Texture | null {
  const made = make(128, 128);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = '#111417';
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, 18);
  g.fill();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = 16;
  g.strokeStyle = '#3ee07a';
  g.beginPath();
  g.moveTo(64, 104);
  g.lineTo(64, 30);
  g.moveTo(32, 60);
  g.lineTo(64, 28);
  g.lineTo(96, 60);
  g.stroke();
  return texture(c);
}

/** A round station clock face at a time of day. */
export function clockTexture(minuteOfDay: number): Texture | null {
  const made = make(256, 256);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = 'white';
  g.beginPath();
  g.arc(128, 128, 122, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgb(20 20 20)';
  g.lineWidth = 8;
  g.stroke();
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    g.lineWidth = long ? 8 : 3;
    g.beginPath();
    g.moveTo(128 + Math.sin(a) * (long ? 92 : 104), 128 - Math.cos(a) * (long ? 92 : 104));
    g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112);
    g.stroke();
  }
  const hours = (minuteOfDay / 60) % 12;
  const minutes = minuteOfDay % 60;
  const hand = (angle: number, length: number, width: number): void => {
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(128, 128);
    g.lineTo(128 + Math.sin(angle) * length, 128 - Math.cos(angle) * length);
    g.stroke();
  };
  hand((hours / 12) * Math.PI * 2, 62, 12);
  hand((minutes / 60) * Math.PI * 2, 96, 8);
  return texture(c);
}

/** Columns of the board, in dot-matrix pixels. */
const COLUMNS = { time: 2, destination: 34, platform: 150, status: 172 } as const;
const MATRIX_W = 230;
const ROW_H = 10;

function statusText(row: RailBoard['rows'][number]): string {
  if (row.status === 'boarding') return RAIL_COPY['board.status.boarding'];
  if (row.status === 'departed') return RAIL_COPY['board.status.departed'];
  if (row.last) return 'Last';
  return row.inMinutes <= 0 ? RAIL_COPY['board.due'] : `${row.inMinutes} min`;
}

/**
 * The main departure board, drawn as amber dots: the rows of the network's
 * own board for this stop and minute. Rendered small, then every lit pixel
 * becomes a round dot on the large canvas, which is what a real board is.
 */
export function drawBoard(
  target: HTMLCanvasElement,
  board: RailBoard,
  title: string,
  clock: string,
  rows: number,
): void {
  const height = (rows + 1) * ROW_H + 2;
  const small = document.createElement('canvas');
  small.width = MATRIX_W;
  small.height = height;
  const s = small.getContext('2d');
  const g = target.getContext('2d');
  if (s === null || g === null) return;
  s.fillStyle = 'black';
  s.fillRect(0, 0, MATRIX_W, height);
  s.fillStyle = 'white';
  s.font = '8px "DejaVu Sans Mono", monospace';
  s.textBaseline = 'top';
  s.fillText(title, COLUMNS.time, 1);
  s.fillText(clock, MATRIX_W - 28, 1);
  board.rows.slice(0, rows).forEach((row, i) => {
    const y = (i + 1) * ROW_H + 1;
    s.fillText(row.clock, COLUMNS.time, y);
    s.fillText(row.destination.slice(0, 19), COLUMNS.destination, y);
    s.fillText(row.platform ?? '', COLUMNS.platform, y);
    s.fillText(statusText(row), COLUMNS.status, y);
  });
  if (board.rows.length === 0) {
    s.fillText(RAIL_COPY['board.none'].slice(0, 36), COLUMNS.time, ROW_H + 1);
    const first = board.resumes[0];
    if (first !== undefined) s.fillText(`First: ${first.clock}`, COLUMNS.time, ROW_H * 2 + 1);
  }
  const pixels = s.getImageData(0, 0, MATRIX_W, height).data;
  const dot = target.width / MATRIX_W;
  g.fillStyle = 'rgb(12 12 12)';
  g.fillRect(0, 0, target.width, target.height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < MATRIX_W; x += 1) {
      const lit = (pixels[(y * MATRIX_W + x) * 4] ?? 0) > 90;
      g.fillStyle = lit ? 'rgb(255 177 46)' : 'rgb(40 30 18)';
      g.beginPath();
      g.arc((x + 0.5) * dot, (y + 0.5) * dot, dot * (lit ? 0.46 : 0.3), 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** A canvas sized for a board of `rows` departures, and its texture. */
export function boardSurface(
  rows: number,
): { canvas: HTMLCanvasElement; map: CanvasTexture } | null {
  const height = (rows + 1) * ROW_H + 2;
  const made = make(MATRIX_W * 5, height * 5);
  if (made === null) return null;
  return { canvas: made.c, map: texture(made.c) };
}

/** The board's width over height, so the panel it sits on is the right shape. */
export function boardAspect(rows: number): number {
  return MATRIX_W / ((rows + 1) * ROW_H + 2);
}

/** A stop's route flag: a bus pictogram over the line's letter, on the line's colour. */
export function routeFlagTexture(letter: string, colour: string): Texture | null {
  const made = make(256, 256);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(8, 8, 240, 240, 36);
  g.fill();
  g.fillStyle = 'white';
  g.beginPath();
  g.roundRect(64, 30, 128, 100, 18);
  g.fill();
  g.fillStyle = colour;
  g.fillRect(80, 46, 96, 40);
  g.beginPath();
  g.arc(92, 112, 9, 0, Math.PI * 2);
  g.arc(164, 112, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'white';
  g.font = `800 96px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(letter, 128, 190);
  return texture(c);
}

/** The kerb panel's matrix: fewer, larger dots, so it reads from the street camera. */
const KERB_MATRIX_W = 132;
const KERB_ROW_H = 11;

/**
 * A stop's panel: the stop name, then time, where to and minutes to go, in
 * big amber dots. Built for the street's default camera at 844x390.
 */
export function drawKerbBoard(target: HTMLCanvasElement, board: RailBoard, title: string, rows: number): void {
  const height = (rows + 1) * KERB_ROW_H + 2;
  const small = document.createElement('canvas');
  small.width = KERB_MATRIX_W;
  small.height = height;
  const s = small.getContext('2d');
  const g = target.getContext('2d');
  if (s === null || g === null) return;
  s.fillStyle = 'black';
  s.fillRect(0, 0, KERB_MATRIX_W, height);
  s.fillStyle = 'white';
  s.font = 'bold 9px "DejaVu Sans Mono", monospace';
  s.textBaseline = 'top';
  s.fillText(title.slice(0, 21), 2, 1);
  board.rows.slice(0, rows).forEach((row, i) => {
    const y = (i + 1) * KERB_ROW_H + 1;
    s.fillText(row.clock, 2, y);
    const due = row.status === 'boarding' ? 'Now' : row.inMinutes <= 0 ? 'Due' : `${row.inMinutes}m`;
    s.fillText(due, KERB_MATRIX_W - 4 - s.measureText(due).width, y);
  });
  if (board.rows.length === 0) {
    const first = board.resumes[0];
    s.fillText(first === undefined ? 'No service' : `First ${first.clock}`, 2, KERB_ROW_H + 1);
  }
  const pixels = s.getImageData(0, 0, KERB_MATRIX_W, height).data;
  const dot = target.width / KERB_MATRIX_W;
  g.fillStyle = 'rgb(8 8 8)';
  g.fillRect(0, 0, target.width, target.height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < KERB_MATRIX_W; x += 1) {
      const lit = (pixels[(y * KERB_MATRIX_W + x) * 4] ?? 0) > 90;
      if (!lit) continue;
      g.fillStyle = 'rgb(255 184 52)';
      g.beginPath();
      g.arc((x + 0.5) * dot, (y + 0.5) * dot, dot * 0.48, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** A canvas for a kerb panel of `rows` departures, and its texture. */
export function kerbBoardSurface(rows: number): { canvas: HTMLCanvasElement; map: CanvasTexture; aspect: number } | null {
  const height = (rows + 1) * KERB_ROW_H + 2;
  const made = make(KERB_MATRIX_W * 6, height * 6);
  if (made === null) return null;
  return { canvas: made.c, map: texture(made.c), aspect: KERB_MATRIX_W / height };
}
