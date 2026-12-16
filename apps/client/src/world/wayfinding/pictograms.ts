/**
 * The kit's pictograms, drawn by us on a 100-unit square: plain rounded
 * strokes and a few fills, one weight, Lucide-simple, so every sign in every
 * place speaks the same picture language. Drawn in the ink colour given.
 */

import type { PictoId, SignArrow } from '@roomate/content';

type Pen = CanvasRenderingContext2D;

const STROKE = 8;

function line(g: Pen, points: readonly (readonly [number, number])[]): void {
  g.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.stroke();
}

function dot(g: Pen, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function rounded(
  g: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill = false,
): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) g.fill();
  else g.stroke();
}

/** A walking figure: head, body, arms and legs mid-stride. */
function walker(g: Pen, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  dot(g, 52, 14, 8);
  line(g, [
    [50, 28],
    [44, 56],
  ]);
  line(g, [
    [44, 56],
    [56, 72],
    [54, 92],
  ]);
  line(g, [
    [44, 56],
    [36, 74],
    [24, 88],
  ]);
  line(g, [
    [30, 46],
    [48, 32],
    [62, 44],
    [72, 46],
  ]);
  g.restore();
}

/** A standing figure (toilets, lift, priority). */
function stander(g: Pen, x: number, y: number, s: number, skirt: boolean): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  dot(g, 50, 13, 9);
  if (skirt) {
    g.beginPath();
    g.moveTo(38, 28);
    g.lineTo(62, 28);
    g.lineTo(70, 64);
    g.lineTo(30, 64);
    g.closePath();
    g.fill();
  } else {
    rounded(g, 37, 27, 26, 38, 6, true);
  }
  g.fillRect(40, 60, 8, 34);
  g.fillRect(52, 60, 8, 34);
  g.restore();
}

function stairs(g: Pen, up: boolean): void {
  line(g, [
    [12, 86],
    [32, 86],
    [32, 68],
    [50, 68],
    [50, 50],
    [68, 50],
    [68, 32],
    [88, 32],
  ]);
  const from: readonly [number, number] = up ? [26, 48] : [60, 14];
  const to: readonly [number, number] = up ? [56, 18] : [28, 46];
  line(g, [from, to]);
  const head = up
    ? ([
        [40, 18],
        [56, 18],
        [56, 34],
      ] as const)
    : ([
        [28, 30],
        [28, 46],
        [44, 46],
      ] as const);
  line(g, head);
}

const DRAW: Readonly<Record<PictoId, (g: Pen) => void>> = {
  train: (g) => {
    rounded(g, 22, 8, 56, 68, 14);
    g.fillRect(30, 18, 40, 22);
    dot(g, 34, 58, 5);
    dot(g, 66, 58, 5);
    line(g, [
      [34, 78],
      [24, 94],
    ]);
    line(g, [
      [66, 78],
      [76, 94],
    ]);
  },
  exit: (g) => {
    line(g, [
      [58, 10],
      [88, 10],
      [88, 90],
      [58, 90],
    ]);
    walker(g, 2, 6, 0.86);
    line(g, [
      [62, 50],
      [80, 50],
    ]);
    line(g, [
      [72, 42],
      [80, 50],
      [72, 58],
    ]);
  },
  stairsUp: (g) => stairs(g, true),
  stairsDown: (g) => stairs(g, false),
  lift: (g) => {
    rounded(g, 14, 8, 72, 84, 8);
    stander(g, 26, 22, 0.48, false);
    stander(g, 50, 22, 0.48, true);
    g.beginPath();
    g.moveTo(74, 24);
    g.lineTo(80, 34);
    g.lineTo(68, 34);
    g.closePath();
    g.fill();
  },
  escalator: (g) => {
    line(g, [
      [10, 84],
      [30, 84],
      [70, 34],
      [90, 34],
    ]);
    walker(g, 34, 6, 0.5);
  },
  toilets: (g) => {
    stander(g, 2, 6, 0.9, false);
    stander(g, 46, 6, 0.9, true);
    line(g, [
      [50, 8],
      [50, 92],
    ]);
  },
  accessible: (g) => {
    dot(g, 42, 12, 8);
    line(g, [
      [42, 26],
      [42, 54],
      [66, 54],
      [76, 80],
      [86, 76],
    ]);
    line(g, [
      [42, 38],
      [62, 38],
    ]);
    g.beginPath();
    g.arc(42, 68, 22, -0.6, Math.PI + 1.2);
    g.stroke();
  },
  info: (g) => {
    g.beginPath();
    g.arc(50, 50, 40, 0, Math.PI * 2);
    g.stroke();
    dot(g, 50, 30, 6);
    line(g, [
      [50, 44],
      [50, 72],
    ]);
  },
  ticket: (g) => {
    g.beginPath();
    g.moveTo(10, 26);
    g.lineTo(90, 26);
    g.lineTo(90, 42);
    g.arc(90, 50, 8, -Math.PI / 2, Math.PI / 2, true);
    g.lineTo(90, 74);
    g.lineTo(10, 74);
    g.lineTo(10, 58);
    g.arc(10, 50, 8, Math.PI / 2, -Math.PI / 2, true);
    g.closePath();
    g.stroke();
    g.setLineDash([6, 6]);
    line(g, [
      [64, 30],
      [64, 70],
    ]);
    g.setLineDash([]);
  },
  bus: (g) => {
    rounded(g, 16, 10, 68, 70, 10);
    g.fillRect(24, 20, 52, 26);
    dot(g, 30, 62, 5);
    dot(g, 70, 62, 5);
    g.fillRect(24, 80, 12, 10);
    g.fillRect(64, 80, 12, 10);
  },
  taxi: (g) => {
    g.fillRect(38, 12, 24, 10);
    g.beginPath();
    g.moveTo(20, 50);
    g.lineTo(30, 26);
    g.lineTo(70, 26);
    g.lineTo(80, 50);
    g.stroke();
    rounded(g, 10, 50, 80, 24, 8);
    dot(g, 26, 62, 5);
    dot(g, 74, 62, 5);
    g.fillRect(18, 76, 14, 12);
    g.fillRect(68, 76, 14, 12);
  },
  plane: (g) => {
    g.beginPath();
    g.moveTo(50, 6);
    g.quadraticCurveTo(58, 10, 56, 34);
    g.lineTo(92, 56);
    g.lineTo(92, 64);
    g.lineTo(56, 54);
    g.lineTo(55, 78);
    g.lineTo(66, 88);
    g.lineTo(66, 94);
    g.lineTo(50, 89);
    g.lineTo(34, 94);
    g.lineTo(34, 88);
    g.lineTo(45, 78);
    g.lineTo(44, 54);
    g.lineTo(8, 64);
    g.lineTo(8, 56);
    g.lineTo(44, 34);
    g.quadraticCurveTo(42, 10, 50, 6);
    g.fill();
  },
  shop: (g) => {
    g.beginPath();
    g.moveTo(18, 34);
    g.lineTo(82, 34);
    g.lineTo(76, 90);
    g.lineTo(24, 90);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.arc(50, 34, 16, Math.PI, 0);
    g.stroke();
  },
  coffee: (g) => {
    g.beginPath();
    g.moveTo(16, 38);
    g.lineTo(72, 38);
    g.lineTo(66, 82);
    g.lineTo(22, 82);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.arc(76, 54, 10, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    line(g, [
      [32, 12],
      [32, 26],
    ]);
    line(g, [
      [48, 8],
      [48, 26],
    ]);
  },
  help: (g) => {
    g.beginPath();
    g.arc(50, 50, 40, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(50, 38, 12, Math.PI, Math.PI * 2.4);
    g.lineTo(50, 58);
    g.stroke();
    dot(g, 50, 72, 6);
  },
  gate: (g) => {
    rounded(g, 14, 30, 16, 60, 4);
    rounded(g, 70, 30, 16, 60, 4);
    line(g, [
      [30, 52],
      [46, 52],
    ]);
    line(g, [
      [54, 52],
      [70, 52],
    ]);
    line(g, [
      [40, 16],
      [60, 16],
    ]);
    line(g, [
      [52, 8],
      [60, 16],
      [52, 24],
    ]);
  },
  checkIn: (g) => {
    rounded(g, 8, 52, 60, 38, 4);
    rounded(g, 62, 22, 30, 42, 6);
    line(g, [
      [70, 22],
      [70, 12],
      [84, 12],
      [84, 22],
    ]);
    stander(g, 4, 0, 0.5, false);
  },
  security: (g) => {
    rounded(g, 10, 40, 80, 50, 4);
    line(g, [
      [10, 40],
      [24, 12],
      [76, 12],
      [90, 40],
    ]);
    g.beginPath();
    g.arc(50, 64, 12, 0, Math.PI * 2);
    g.stroke();
  },
  baggage: (g) => {
    rounded(g, 22, 30, 56, 56, 8);
    line(g, [
      [38, 30],
      [38, 14],
      [62, 14],
      [62, 30],
    ]);
    line(g, [
      [36, 44],
      [36, 74],
    ]);
    line(g, [
      [64, 44],
      [64, 74],
    ]);
    dot(g, 32, 92, 4);
    dot(g, 68, 92, 4);
  },
  phone: (g) => {
    rounded(g, 28, 6, 44, 88, 9);
    g.fillRect(34, 16, 32, 58);
    dot(g, 50, 84, 4);
  },
  priority: (g) => {
    stander(g, 0, 4, 0.9, false);
    g.beginPath();
    g.moveTo(66, 24);
    g.lineTo(66, 92);
    g.stroke();
    line(g, [
      [56, 40],
      [66, 34],
    ]);
  },
  walk: (g) => walker(g, 4, 4, 0.92),
};

/** Draws a pictogram into the square (x, y, size) in the given ink. */
export function drawPicto(
  g: Pen,
  id: PictoId,
  x: number,
  y: number,
  size: number,
  ink: string,
): void {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = STROKE;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  DRAW[id](g);
  g.restore();
}

const ARROW_TURN: Readonly<Record<SignArrow, number>> = {
  ahead: 0,
  up: 0,
  aheadRight: Math.PI / 4,
  right: Math.PI / 2,
  back: Math.PI,
  down: Math.PI,
  left: -Math.PI / 2,
  aheadLeft: -Math.PI / 4,
};

/** A bold arrow in the square (x, y, size), pointing the way asked. */
export function drawArrow(
  g: Pen,
  arrow: SignArrow,
  x: number,
  y: number,
  size: number,
  ink: string,
): void {
  g.save();
  g.translate(x + size / 2, y + size / 2);
  g.rotate(ARROW_TURN[arrow]);
  g.scale(size / 100, size / 100);
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(0, -44);
  g.lineTo(38, -4);
  g.lineTo(13, -4);
  g.lineTo(13, 44);
  g.lineTo(-13, 44);
  g.lineTo(-13, -4);
  g.lineTo(-38, -4);
  g.closePath();
  g.fill();
  g.restore();
}
