/**
 * The pens the goods' labels are drawn with: words that shrink to fit, the
 * small marks, and the few layouts a label is printed in.
 */

export type Pen = CanvasRenderingContext2D;

export const INK = '#1b2338';
export const SOFT = '#5b6478';
export const PAPER = '#ffffff';

export type Draw = (g: Pen, w: number, h: number) => void;

export interface Spec {
  /** Units wide and tall. */
  readonly size: readonly [number, number];
  readonly draw: Draw;
}

export function wash(g: Pen, colour: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
}

/** Words round a middle, shrunk until they fit the room they are given. */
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
    g.font = `${String(weight)} ${String(at)}px "Mona Sans", sans-serif`;
    at -= 1;
  } while (g.measureText(text).width > room && at > 7);
  g.fillText(text, x, y);
}

export function blob(
  g: Pen,
  colour: string,
  x: number,
  y: number,
  rx: number,
  ry = rx,
  turn = 0,
): void {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

export type Mark = (g: Pen, x: number, y: number, r: number) => void;

export const drop: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x, y - r);
  g.bezierCurveTo(x + r * 1.1, y + r * 0.1, x + r * 0.7, y + r, x, y + r);
  g.bezierCurveTo(x - r * 0.7, y + r, x - r * 1.1, y + r * 0.1, x, y - r);
  g.fill();
  blob(g, PAPER, x - r * 0.22, y + r * 0.35, r * 0.14, r * 0.26, 0.5);
};

export const spark: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  for (const [dx, dy, k] of [
    [0, 0, 1],
    [0.95, -0.7, 0.42],
    [-0.9, 0.62, 0.34],
  ] as const) {
    const [cx, cy, s] = [x + dx * r, y + dy * r, r * k];
    g.beginPath();
    g.moveTo(cx, cy - s);
    g.quadraticCurveTo(cx, cy, cx + s, cy);
    g.quadraticCurveTo(cx, cy, cx, cy + s);
    g.quadraticCurveTo(cx, cy, cx - s, cy);
    g.quadraticCurveTo(cx, cy, cx, cy - s);
    g.fill();
  }
};

export const sprig: Mark = (g, x, y, r) => {
  g.strokeStyle = INK;
  g.lineWidth = r * 0.14;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y + r);
  g.lineTo(x, y - r * 0.2);
  g.stroke();
  blob(g, INK, x - r * 0.42, y - r * 0.2, r * 0.5, r * 0.24, -0.7);
  blob(g, INK, x + r * 0.42, y - r * 0.5, r * 0.5, r * 0.24, 0.7);
  blob(g, INK, x, y - r * 0.72, r * 0.2, r * 0.34);
};

export const flame: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x, y - r);
  g.bezierCurveTo(x + r * 0.2, y - r * 0.3, x + r * 0.8, y, x + r * 0.55, y + r * 0.6);
  g.bezierCurveTo(x + r * 0.3, y + r * 1.1, x - r * 0.3, y + r * 1.1, x - r * 0.55, y + r * 0.6);
  g.bezierCurveTo(x - r * 0.85, y + r * 0.1, x - r * 0.2, y - r * 0.2, x, y - r);
  g.fill();
  blob(g, PAPER, x + r * 0.02, y + r * 0.55, r * 0.2, r * 0.32);
};

export const bubbles: Mark = (g, x, y, r) => {
  g.strokeStyle = INK;
  g.lineWidth = r * 0.14;
  for (const [dx, dy, k] of [
    [-0.35, 0.3, 0.6],
    [0.5, -0.1, 0.42],
    [-0.1, -0.68, 0.26],
  ] as const) {
    g.beginPath();
    g.arc(x + dx * r, y + dy * r, r * k, 0, Math.PI * 2);
    g.stroke();
  }
};

/**
 * A product's front: a mark and the name, large enough to read at one screen
 * pixel for each texture pixel, with a rule above and below.
 */
export const product =
  (name: string, mark: Mark): Draw =>
  (g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    wash(g, INK, 0, 0, w, h * 0.05);
    wash(g, INK, 0, h * 0.95, w, h * 0.05);
    mark(g, w / 2, h * 0.3, h * 0.17);
    words(g, name, w / 2, h * 0.68, h * 0.34, INK, w * 0.92);
  };

/** A box front, wider than tall: the name large, the remark, a block of ink at the foot. */
export const carton =
  (maker: string, name: readonly [string, string?], remark: string, mark: Mark): Draw =>
  (g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    wash(g, INK, 0, h * 0.8, w, h * 0.2);
    words(g, maker, w * 0.5, h * 0.9, h * 0.075, PAPER, w * 0.86, 700);
    mark(g, w * 0.5, h * 0.17, h * 0.1);
    const two = name[1] !== undefined;
    words(g, name[0], w / 2, h * (two ? 0.37 : 0.43), h * 0.17, INK, w * 0.88);
    if (name[1] !== undefined) words(g, name[1], w / 2, h * 0.53, h * 0.17, INK, w * 0.88);
    words(g, remark, w / 2, h * 0.69, h * 0.07, SOFT, w * 0.88, 650);
  };

/** A small tag: one word. */
export const tag =
  (name: string): Draw =>
  (g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    g.strokeStyle = INK;
    g.lineWidth = h * 0.05;
    g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
    words(g, name, w / 2, h * 0.52, h * 0.5, INK, w * 0.8);
  };

/** Paper-coloured words on a block of ink: the label that reads furthest off. */
export const solid =
  (name: readonly [string, string?], mark?: Mark): Draw =>
  (g, w, h) => {
    wash(g, INK, 0, 0, w, h);
    const [first, second] = name;
    const top = mark === undefined ? 0 : 0.2;
    if (mark !== undefined) {
      blob(g, PAPER, w / 2, h * 0.27, h * 0.19);
      mark(g, w / 2, h * 0.27, h * 0.13);
    }
    if (second === undefined) {
      words(g, first, w / 2, h * (0.51 + top), h * 0.4, PAPER, w * 0.88);
      return;
    }
    words(g, first, w / 2, h * (0.33 + top), h * 0.32, PAPER, w * 0.88);
    words(g, second, w / 2, h * (0.67 + top * 0.8), h * 0.32, PAPER, w * 0.88);
  };

/** Pixels on each side of the sheet, and of one unit of it. */
export const SHEET_SIDE = 2048;
export const SHEET_UNIT = 64;
