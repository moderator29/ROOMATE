/**
 * What is printed on the shop's goods. Every word is ours: the makers are
 * the game's own shops (`packages/content/src/brands`), nothing is a real
 * brand, a country or a currency, and the remarks are in the flat's voice.
 *
 * Most labels are dark ink on white paper, so the thing that wears one can
 * tint the paper its own colour and one label serves every colourway.
 */

import { raccoon } from '../food/labelArt.ts';
import { dice } from './form.ts';

export type Pen = CanvasRenderingContext2D;

/** Pixels on each side of the sheet, and of one unit of it. */
export const SHEET_SIDE = 1024;
export const SHEET_UNIT = 64;

const INK = '#1b2338';
const SOFT = '#5b6478';
const PAPER = '#ffffff';

type Draw = (g: Pen, w: number, h: number) => void;

interface Spec {
  /** Units wide and tall. */
  readonly size: readonly [number, number];
  readonly draw: Draw;
}

export interface Label extends Spec {
  /** Column and row on the sheet, in units. */
  readonly at: readonly [number, number];
}

function wash(g: Pen, colour: string, x: number, y: number, w: number, h: number): void {
  g.fillStyle = colour;
  g.fillRect(x, y, w, h);
}

/** Words round a middle, shrunk until they fit the room they are given. */
function words(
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

function blob(g: Pen, colour: string, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

type Mark = (g: Pen, x: number, y: number, r: number) => void;

const drop: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x, y - r);
  g.bezierCurveTo(x + r * 1.1, y + r * 0.1, x + r * 0.7, y + r, x, y + r);
  g.bezierCurveTo(x - r * 0.7, y + r, x - r * 1.1, y + r * 0.1, x, y - r);
  g.fill();
  blob(g, PAPER, x - r * 0.22, y + r * 0.35, r * 0.14, r * 0.26, 0.5);
};

const spark: Mark = (g, x, y, r) => {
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

const sprig: Mark = (g, x, y, r) => {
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

const flame: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x, y - r);
  g.bezierCurveTo(x + r * 0.2, y - r * 0.3, x + r * 0.8, y, x + r * 0.55, y + r * 0.6);
  g.bezierCurveTo(x + r * 0.3, y + r * 1.1, x - r * 0.3, y + r * 1.1, x - r * 0.55, y + r * 0.6);
  g.bezierCurveTo(x - r * 0.85, y + r * 0.1, x - r * 0.2, y - r * 0.2, x, y - r);
  g.fill();
  blob(g, PAPER, x + r * 0.02, y + r * 0.55, r * 0.2, r * 0.32);
};

const bubbles: Mark = (g, x, y, r) => {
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
 * A product's front: the maker along the top, a mark, the name, and the
 * remark underneath, with a rule above and below.
 */
const product =
  (maker: string, name: string, remark: string, mark: Mark): Draw =>
  (g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    wash(g, INK, 0, 0, w, h * 0.035);
    wash(g, INK, 0, h * 0.965, w, h * 0.035);
    words(g, maker.toUpperCase(), w / 2, h * 0.13, h * 0.085, SOFT, w * 0.86, 700);
    mark(g, w / 2, h * 0.34, h * 0.13);
    words(g, name, w / 2, h * 0.62, h * 0.24, INK, w * 0.9);
    words(g, remark, w / 2, h * 0.83, h * 0.1, SOFT, w * 0.9, 650);
  };

/** A box front, wider than tall: the name large, the remark, a block of ink at the foot. */
const carton =
  (maker: string, name: readonly [string, string?], remark: string, mark: Mark): Draw =>
  (g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    wash(g, INK, 0, h * 0.8, w, h * 0.2);
    words(g, maker.toUpperCase(), w * 0.5, h * 0.9, h * 0.075, PAPER, w * 0.86, 700);
    mark(g, w * 0.5, h * 0.17, h * 0.1);
    const two = name[1] !== undefined;
    words(g, name[0], w / 2, h * (two ? 0.37 : 0.43), h * 0.17, INK, w * 0.88);
    if (name[1] !== undefined) words(g, name[1], w / 2, h * 0.53, h * 0.17, INK, w * 0.88);
    words(g, remark, w / 2, h * 0.69, h * 0.07, SOFT, w * 0.88, 650);
  };

/** A small tag: one word. */
const tag =
  (name: string): Draw =>
  (g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    g.strokeStyle = INK;
    g.lineWidth = h * 0.05;
    g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
    words(g, name, w / 2, h * 0.52, h * 0.5, INK, w * 0.8);
  };

/* Prints for the wall, in the flat's own colours. */
const CREAM = '#f3ead8';
const CLAY = '#c9714f';
const SAGE = '#8fa888';
const DEEP = '#4f6b52';
const OCHRE = '#d9a441';
const NIGHT = '#2c3a55';
const BLUSH = '#e7b9a4';

const arches: Draw = (g, w, h) => {
  wash(g, CREAM, 0, 0, w, h);
  const arch = (x: number, base: number, wide: number, tall: number, colour: string): void => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(x - wide / 2, base);
    g.lineTo(x - wide / 2, base - tall + wide / 2);
    g.arc(x, base - tall + wide / 2, wide / 2, Math.PI, 0);
    g.lineTo(x + wide / 2, base);
    g.fill();
  };
  arch(w * 0.36, h * 0.86, w * 0.4, h * 0.52, CLAY);
  arch(w * 0.62, h * 0.86, w * 0.44, h * 0.66, SAGE);
  blob(g, OCHRE, w * 0.72, h * 0.16, w * 0.09);
};

const hills: Draw = (g, w, h) => {
  wash(g, '#f1dcc0', 0, 0, w, h);
  blob(g, '#e9784f', w * 0.64, h * 0.3, w * 0.17);
  const ridge = (y: number, colour: string, lift: number): void => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(0, h * y);
    g.bezierCurveTo(w * 0.3, h * (y - lift), w * 0.55, h * (y + lift), w, h * (y - lift * 0.6));
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
  };
  ridge(0.56, SAGE, 0.12);
  ridge(0.7, DEEP, 0.1);
  ridge(0.85, NIGHT, 0.06);
};

const frond: Draw = (g, w, h) => {
  wash(g, '#e6ddc8', 0, 0, w, h);
  g.strokeStyle = DEEP;
  g.lineWidth = w * 0.022;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(w * 0.5, h * 0.92);
  g.quadraticCurveTo(w * 0.46, h * 0.5, w * 0.54, h * 0.1);
  g.stroke();
  for (let i = 0; i < 7; i += 1) {
    const y = h * (0.8 - i * 0.1);
    const reach = w * (0.3 - i * 0.025);
    for (const side of [-1, 1]) {
      blob(
        g,
        DEEP,
        w * 0.5 + side * reach * 0.52,
        y - reach * 0.3,
        reach * 0.54,
        reach * 0.17,
        -side * 0.6,
      );
    }
  }
};

const moon: Draw = (g, w, h) => {
  wash(g, NIGHT, 0, 0, w, h);
  blob(g, '#f3e6c2', w * 0.5, h * 0.36, w * 0.24);
  blob(g, NIGHT, w * 0.59, h * 0.32, w * 0.2);
  const roll = dice(7);
  for (let i = 0; i < 14; i += 1) {
    blob(g, '#f3e6c2', roll() * w, roll() * h * 0.6, 1 + roll() * 1.6);
  }
  wash(g, '#1d2740', 0, h * 0.76, w, h * 0.24);
  words(g, 'RENT IS DUE', w / 2, h * 0.87, h * 0.07, '#f3e6c2', w * 0.8, 800);
};

/** A snapshot: somewhere sunny, and the house raccoon in the corner of it. */
const snapshot =
  (sky: string, ground: string, at: number): Draw =>
  (g, w, h) => {
    wash(g, sky, 0, 0, w, h);
    blob(g, '#fff3cf', w * (1 - at), h * 0.26, w * 0.11);
    g.fillStyle = ground;
    g.beginPath();
    g.moveTo(0, h * 0.66);
    g.quadraticCurveTo(w * 0.5, h * 0.5, w, h * 0.7);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    raccoon(g, w * at, h * 0.66, w * 0.17);
  };

const clockFace: Draw = (g, w, h) => {
  wash(g, '#fbf8f0', 0, 0, w, h);
  const [cx, cy, r] = [w / 2, h / 2, Math.min(w, h) / 2];
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const hour = i % 5 === 0;
    g.strokeStyle = INK;
    g.lineWidth = r * (hour ? 0.035 : 0.012);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(
      cx + Math.sin(a) * r * (hour ? 0.78 : 0.84),
      cy - Math.cos(a) * r * (hour ? 0.78 : 0.84),
    );
    g.lineTo(cx + Math.sin(a) * r * 0.9, cy - Math.cos(a) * r * 0.9);
    g.stroke();
  }
  for (const [n, a] of [
    ['12', 0],
    ['3', 0.25],
    ['6', 0.5],
    ['9', 0.75],
  ] as const) {
    const t = a * Math.PI * 2;
    words(
      g,
      n,
      cx + Math.sin(t) * r * 0.6,
      cy - Math.cos(t) * r * 0.6,
      r * 0.24,
      INK,
      r * 0.4,
      750,
    );
  }
  const hand = (turn: number, long: number, thick: number, colour: string): void => {
    const t = turn * Math.PI * 2;
    g.strokeStyle = colour;
    g.lineWidth = r * thick;
    g.beginPath();
    g.moveTo(cx - Math.sin(t) * r * 0.1, cy + Math.cos(t) * r * 0.1);
    g.lineTo(cx + Math.sin(t) * r * long, cy - Math.cos(t) * r * long);
    g.stroke();
  };
  /* Ten past ten, as every clock in every shop is set. */
  hand(10.17 / 12, 0.44, 0.055, INK);
  hand(10 / 60, 0.68, 0.04, INK);
  hand(35 / 60, 0.74, 0.016, CLAY);
  blob(g, CLAY, cx, cy, r * 0.045);
};

/** Speaker cloth: a fine weave of dots, tinted by the thing that wears it. */
const weave: Draw = (g, w, h) => {
  wash(g, '#d9d9d9', 0, 0, w, h);
  const step = w / 22;
  for (let j = 0; j * step < h + step; j += 1) {
    for (let i = 0; i * step < w + step; i += 1) {
      blob(g, '#8c8c8c', (i + (j % 2) * 0.5) * step, j * step, step * 0.26);
    }
  }
};

/** A radio's tuning scale. */
const dial: Draw = (g, w, h) => {
  wash(g, '#f6efdc', 0, 0, w, h);
  for (let i = 0; i <= 24; i += 1) {
    const x = w * (0.06 + (i / 24) * 0.88);
    wash(g, INK, x - 0.6, h * (i % 4 === 0 ? 0.42 : 0.52), 1.2, h * (i % 4 === 0 ? 0.3 : 0.2));
  }
  ['88', '92', '96', '100', '104', '108'].forEach((n, i) => {
    words(g, n, w * (0.1 + i * 0.16), h * 0.24, h * 0.2, INK, w * 0.14, 700);
  });
  wash(g, CLAY, w * 0.61, h * 0.08, 2.2, h * 0.84);
};

/** A shelf-edge ticket: the name as a bar, the price as a line, a gold spot for the offer. */
const ticket: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  wash(g, INK, w * 0.1, h * 0.26, w * 0.46, h * 0.2);
  wash(g, SOFT, w * 0.1, h * 0.6, w * 0.6, h * 0.09);
  blob(g, OCHRE, w * 0.82, h * 0.38, h * 0.15);
};

const SPECS = {
  /* Aisle Nine: under the sink. */
  dishes: {
    size: [2, 2],
    draw: product('Aisle Nine', 'DISHES', 'Whose turn is it.', bubbles),
  },
  surfaces: {
    size: [2, 2],
    draw: product('Aisle Nine', 'SURFACES', 'Wipe. Deny everything.', spark),
  },
  bleach: { size: [2, 2], draw: product('Aisle Nine', 'BLEACH', 'Mix with nothing.', drop) },
  powder: {
    size: [3, 3],
    draw: carton('Aisle Nine', ['LAUNDRY', 'POWDER'], 'Whites. In theory.', bubbles),
  },
  /* Nestwell: the flat. */
  candleNight: {
    size: [2, 2],
    draw: product('Nestwell', 'QUIET NIGHT', 'Burns for forty hours.', flame),
  },
  candleClean: {
    size: [2, 2],
    draw: product('Nestwell', 'CLEAN FLAT', 'Smells like you tidied.', flame),
  },
  cedar: { size: [2, 2], draw: product('Nestwell', 'CEDAR', 'For the hallway smell.', sprig) },
  /* Late Bloom: what grows. */
  basil: { size: [2, 1], draw: tag('BASIL') },
  mint: { size: [2, 1], draw: tag('MINT') },
  chives: { size: [2, 1], draw: tag('CHIVES') },
  /* Pocket Stop: plugs in. */
  mine: { size: [2, 1], draw: tag('MINE') },
  notYours: { size: [2, 1], draw: tag('NOT YOURS') },
  /* The wall. */
  arches: { size: [3, 4], draw: arches },
  hills: { size: [3, 4], draw: hills },
  frond: { size: [3, 4], draw: frond },
  moon: { size: [3, 4], draw: moon },
  snapA: { size: [2, 2], draw: snapshot('#bfe0ee', '#e8d3a2', 0.36) },
  snapB: { size: [2, 2], draw: snapshot(BLUSH, DEEP, 0.62) },
  clock: { size: [4, 4], draw: clockFace },
  weave: { size: [2, 2], draw: weave },
  dial: { size: [4, 1], draw: dial },
  ticket: { size: [2, 1], draw: ticket },
  /* Dog-Ear Books. */
} as const satisfies Record<string, Spec>;

export type LabelId = keyof typeof SPECS;

/** Lays the labels out in rows, in the order they are written above. */
function packed(specs: Readonly<Record<string, Spec>>): Record<string, Label> {
  const units = SHEET_SIDE / SHEET_UNIT;
  /* Tallest first, so a row wastes little under its short ones. */
  const order = Object.entries(specs).sort((a, b) => b[1].size[1] - a[1].size[1]);
  const out: Record<string, Label> = {};
  let [x, y, tall] = [0, 0, 0];
  for (const [id, spec] of order) {
    if (x + spec.size[0] > units) {
      x = 0;
      y += tall;
      tall = 0;
    }
    if (y + spec.size[1] > units) throw new Error(`the goods' label sheet is full at ${id}`);
    out[id] = { ...spec, at: [x, y] };
    x += spec.size[0];
    tall = Math.max(tall, spec.size[1]);
  }
  return out;
}

export const ART = packed(SPECS) as Readonly<Record<LabelId, Label>>;
