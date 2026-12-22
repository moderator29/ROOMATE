/** The first pictures on the sheet: prints for the wall, snapshots, a clock, a dial. */

import { raccoon } from '../food/labelArt.ts';
import { dice } from './form.ts';
import { blob, type Draw, INK, PAPER, SOFT, wash, words } from './labelPen.ts';

/* Prints for the wall, in the flat's own colours. */
const CREAM = '#f3ead8';
const CLAY = '#c9714f';
const SAGE = '#8fa888';
const DEEP = '#4f6b52';
const OCHRE = '#d9a441';
const NIGHT = '#2c3a55';

export const arches: Draw = (g, w, h) => {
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

export const hills: Draw = (g, w, h) => {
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

export const frond: Draw = (g, w, h) => {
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

export const moon: Draw = (g, w, h) => {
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
export const snapshot =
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

export const clockFace: Draw = (g, w, h) => {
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
export const weave: Draw = (g, w, h) => {
  wash(g, '#d9d9d9', 0, 0, w, h);
  const step = w / 22;
  for (let j = 0; j * step < h + step; j += 1) {
    for (let i = 0; i * step < w + step; i += 1) {
      blob(g, '#8c8c8c', (i + (j % 2) * 0.5) * step, j * step, step * 0.26);
    }
  }
};

/** A radio's tuning scale. */
export const dial: Draw = (g, w, h) => {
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
export const ticket: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  wash(g, INK, w * 0.1, h * 0.26, w * 0.46, h * 0.2);
  wash(g, SOFT, w * 0.1, h * 0.6, w * 0.6, h * 0.09);
  blob(g, OCHRE, w * 0.82, h * 0.38, h * 0.15);
};
