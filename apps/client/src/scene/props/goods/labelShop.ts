/**
 * The labels of the rest of the shop, aisle by aisle: what is on the
 * bottles, the boxes, the covers of the books and the screens. Few words,
 * large, and in the flat's voice where there is room for one.
 */

import { raccoon } from '../food/labelArt.ts';
import { dice } from './form.ts';
import {
  blob,
  bubbles,
  type Draw,
  drop,
  flame,
  INK,
  type Mark,
  PAPER,
  type Pen,
  product,
  SOFT,
  solid,
  spark,
  type Spec,
  sprig,
  tag,
  wash,
  words,
} from './labelPen.ts';

const RED = '#c33d28';
const BLUE = '#1f4f9e';
const GREEN = '#24502f';
const GOLD = '#e0a52a';
const CREAM = '#f3ead8';
const NIGHT = '#1d2740';
const SKY = '#8fc4dd';
const CLAY = '#c9714f';

const sun: Mark = (g, x, y, r) => {
  blob(g, INK, x, y, r * 0.55);
  g.strokeStyle = INK;
  g.lineWidth = r * 0.18;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75);
    g.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1);
    g.stroke();
  }
};

const cross: Mark = (g, x, y, r) => {
  wash(g, INK, x - r * 0.32, y - r, r * 0.64, r * 2);
  wash(g, INK, x - r, y - r * 0.32, r * 2, r * 0.64);
};

const bolt: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  g.beginPath();
  for (const [dx, dy] of [
    [0.2, -1],
    [-0.6, 0.15],
    [-0.05, 0.15],
    [-0.2, 1],
    [0.6, -0.2],
    [0.05, -0.2],
  ] as const)
    g.lineTo(x + dx * r, y + dy * r);
  g.fill();
};

const heart: Mark = (g, x, y, r) => {
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  g.fill();
};

/** The house raccoon's face as a mark. */
const face: Mark = (g, x, y, r) => raccoon(g, x, y, r * 0.8);

/** A book's front: a block of colour, a picture in the middle, the title above it. */
const cover =
  (paper: string, ink: string, title: readonly [string, string?], picture: Draw): Draw =>
  (g, w, h) => {
    wash(g, paper, 0, 0, w, h);
    g.save();
    g.translate(w * 0.14, h * 0.42);
    picture(g, w * 0.72, h * 0.44);
    g.restore();
    words(g, title[0], w / 2, h * (title[1] === undefined ? 0.23 : 0.14), h * 0.15, ink, w * 0.86);
    if (title[1] !== undefined) words(g, title[1], w / 2, h * 0.29, h * 0.15, ink, w * 0.86);
    wash(g, ink, w * 0.14, h * 0.92, w * 0.72, h * 0.015);
  };

const door: Draw = (g, w, h) => {
  wash(g, GOLD, 0, 0, w, h);
  wash(g, NIGHT, w * 0.3, h * 0.12, w * 0.4, h * 0.88);
  blob(g, GOLD, w * 0.62, h * 0.58, w * 0.035);
  blob(g, '#f3e6c2', w * 0.42, h * 0.38, w * 0.045);
  blob(g, '#f3e6c2', w * 0.56, h * 0.38, w * 0.045);
};

const toast: Draw = (g, w, h) => {
  blob(g, '#a9682c', w * 0.35, h * 0.3, w * 0.22, h * 0.24);
  blob(g, '#a9682c', w * 0.65, h * 0.3, w * 0.22, h * 0.24);
  wash(g, '#a9682c', w * 0.18, h * 0.3, w * 0.64, h * 0.66);
  wash(g, '#efca86', w * 0.24, h * 0.26, w * 0.52, h * 0.62);
  wash(g, '#ffe9a0', w * 0.4, h * 0.42, w * 0.2, h * 0.2);
};

/** Streets, a park, a river and one red pin. */
const streets: Draw = (g, w, h) => {
  wash(g, '#e9dfc9', 0, 0, w, h);
  wash(g, '#a9c08e', w * 0.56, h * 0.1, w * 0.3, h * 0.3);
  g.strokeStyle = '#7fb0c8';
  g.lineWidth = h * 0.12;
  g.beginPath();
  g.moveTo(0, h * 0.8);
  g.bezierCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.95, w, h * 0.62);
  g.stroke();
  g.strokeStyle = '#8c7a5c';
  g.lineWidth = Math.max(1, h * 0.018);
  for (const [x0, y0, x1, y1] of [
    [0.1, 0, 0.2, 1],
    [0.4, 0, 0.45, 1],
    [0.92, 0, 0.9, 1],
    [0, 0.2, 1, 0.06],
    [0, 0.5, 1, 0.46],
    [0.2, 1, 1, 0.8],
  ] as const) {
    g.beginPath();
    g.moveTo(x0 * w, y0 * h);
    g.lineTo(x1 * w, y1 * h);
    g.stroke();
  }
  blob(g, RED, w * 0.42, h * 0.3, h * 0.07);
  blob(g, PAPER, w * 0.42, h * 0.3, h * 0.025);
};

/** Sea, sand and a towel nobody is on. */
const beach: Draw = (g, w, h) => {
  wash(g, SKY, 0, 0, w, h * 0.45);
  wash(g, '#2f7f9c', 0, h * 0.42, w, h * 0.25);
  wash(g, '#ecd29a', 0, h * 0.64, w, h * 0.36);
  blob(g, '#fff1c4', w * 0.76, h * 0.2, h * 0.11);
  raccoon(g, w * 0.32, h * 0.7, h * 0.2);
};

const skyline: Draw = (g, w, h) => {
  wash(g, '#f0a25f', 0, 0, w, h);
  blob(g, '#ffe2a6', w * 0.5, h * 0.58, h * 0.24);
  const roll = dice(11);
  for (let i = 0; i < 9; i += 1) {
    const tall = h * (0.25 + roll() * 0.45);
    wash(g, i % 2 === 0 ? NIGHT : '#34425a', (i / 9) * w, h - tall, w / 8.5, tall);
  }
};

/** What a mirror shows: a bright window, the wall beside it, and the top of somebody's ears. */
const reflection: Draw = (g, w, h) => {
  const wall = g.createLinearGradient(0, 0, w, h);
  wall.addColorStop(0, '#dfe9ec');
  wall.addColorStop(0.5, '#9fb4bd');
  wall.addColorStop(1, '#6c808b');
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [x, wide] of [
    [0.42, 0.2],
    [0.7, 0.07],
  ] as const) {
    g.beginPath();
    g.moveTo(w * x, 0);
    g.lineTo(w * (x + wide), 0);
    g.lineTo(w * (x + wide - 0.34), h);
    g.lineTo(w * (x - 0.34), h);
    g.fill();
  }
};

/** Something on television: the flat's own drama. */
const show: Draw = (g, w, h) => {
  skyline(g, w, h);
  wash(g, NIGHT, 0, h * 0.8, w, h * 0.2);
  words(g, 'THE LODGER: SERIES 9', w * 0.42, h * 0.9, h * 0.1, '#f3e6c2', w * 0.74);
  blob(g, RED, w * 0.91, h * 0.9, h * 0.04);
};

/** A desk's screen: windows, one of them the rent. */
const desk: Draw = (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, w, h);
  sky.addColorStop(0, '#2b5f8f');
  sky.addColorStop(1, '#8fc0bd');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  wash(g, PAPER, w * 0.1, h * 0.13, w * 0.5, h * 0.62);
  wash(g, GOLD, w * 0.1, h * 0.13, w * 0.5, h * 0.09);
  words(g, 'RENT', w * 0.35, h * 0.36, h * 0.17, INK, w * 0.4);
  wash(g, SOFT, w * 0.16, h * 0.5, w * 0.36, h * 0.035);
  wash(g, SOFT, w * 0.16, h * 0.59, w * 0.24, h * 0.035);
  wash(g, NIGHT, w * 0.52, h * 0.34, w * 0.38, h * 0.44);
  raccoon(g, w * 0.7, h * 0.58, h * 0.16);
  wash(g, 'rgba(255,255,255,0.75)', w * 0.25, h * 0.88, w * 0.5, h * 0.08);
};

/** A phone's front: the time, and three messages from the flat. */
const phone: Draw = (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#24355c');
  sky.addColorStop(1, '#e08a5a');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  words(g, '03:12', w / 2, h * 0.2, h * 0.13, PAPER, w * 0.8);
  [GOLD, SKY, '#9ed08a'].forEach((colour, i) => {
    const y = h * (0.42 + i * 0.16);
    wash(g, 'rgba(255,255,255,0.9)', w * 0.08, y, w * 0.84, h * 0.12);
    blob(g, colour, w * 0.2, y + h * 0.06, w * 0.07);
    wash(g, INK, w * 0.34, y + h * 0.035, w * (0.4 - i * 0.08), h * 0.02);
    wash(g, SOFT, w * 0.34, y + h * 0.072, w * 0.46, h * 0.016);
  });
};

const tablet: Draw = (g, w, h) => {
  wash(g, '#24355c', 0, 0, w, h);
  const tones = [GOLD, SKY, CLAY, '#9ed08a', PAPER, '#c98bb0'];
  for (let j = 0; j < 4; j += 1) {
    for (let i = 0; i < 5; i += 1) {
      const colour = tones[(i * 2 + j * 3) % tones.length] ?? PAPER;
      wash(g, colour, w * (0.09 + i * 0.17), h * (0.12 + j * 0.2), w * 0.12, h * 0.13);
    }
  }
};

/** Keys in rows, as white caps on the board's own colour. */
const keys: Draw = (g, w, h) => {
  wash(g, '#8f8f8f', 0, 0, w, h);
  const step = w / 14;
  const tall = h / 5;
  for (let j = 0; j < 5; j += 1) {
    for (let i = 0; i < 14; i += 1) {
      if (j === 4 && i > 3 && i < 9) continue;
      const shade = j === 0 && i === 0 ? GOLD : i === 13 || i === 0 ? '#c9c9c9' : PAPER;
      wash(g, shade, i * step + step * 0.08, j * tall + tall * 0.08, step * 0.84, tall * 0.8);
    }
  }
  wash(g, PAPER, step * 4.08, tall * 4.08, step * 4.84, tall * 0.8);
};

const piano: Draw = (g, w, h) => {
  wash(g, '#fbf8f0', 0, 0, w, h);
  const n = 21;
  for (let i = 0; i < n; i += 1) {
    wash(g, '#8d8d8d', (i / n) * w, 0, 1.4, h);
    if ([0, 1, 3, 4, 5].includes(i % 7))
      wash(g, '#17181b', ((i + 0.68) / n) * w, 0, w / n / 1.6, h * 0.6);
  }
};

const chess: Draw = (g, w, h) => {
  wash(g, '#e9d2a6', 0, 0, w, h);
  for (let j = 0; j < 8; j += 1)
    for (let i = j % 2; i < 8; i += 2) wash(g, '#5b3a24', (i * w) / 8, (j * h) / 8, w / 8, h / 8);
};

/** Wells of paint, wet. */
const wells =
  (tones: readonly string[], across: number, ground: string): Draw =>
  (g, w, h) => {
    wash(g, ground, 0, 0, w, h);
    const down = Math.ceil(tones.length / across);
    tones.forEach((tone, i) => {
      const [x, y] = [
        (((i % across) + 0.5) * w) / across,
        ((Math.floor(i / across) + 0.5) * h) / down,
      ];
      const r = Math.min(w / across, h / down) * 0.4;
      blob(g, tone, x, y, r);
      blob(g, 'rgba(255,255,255,0.35)', x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.16, -0.6);
    });
  };

/** A month, with the day the rent is due ringed twice. */
const month: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  wash(g, RED, 0, 0, w, h * 0.24);
  words(g, 'RENT MONTH', w / 2, h * 0.125, h * 0.14, PAPER, w * 0.86);
  for (let i = 0; i < 28; i += 1) {
    const [x, y] = [w * (0.12 + (i % 7) * 0.127), h * (0.36 + Math.floor(i / 7) * 0.16)];
    words(g, String(i + 1), x, y, h * 0.09, i % 7 > 4 ? RED : INK, w * 0.1, 700);
    if (i === 17) {
      g.strokeStyle = RED;
      g.lineWidth = h * 0.018;
      g.beginPath();
      g.ellipse(x, y, w * 0.065, h * 0.075, 0.2, 0, Math.PI * 2);
      g.ellipse(x, y, w * 0.075, h * 0.085, -0.1, 0, Math.PI * 2);
      g.stroke();
    }
  }
};

const planner: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  wash(g, BLUE, 0, 0, w, h * 0.16);
  words(g, 'THIS YEAR, PROBABLY', w / 2, h * 0.085, h * 0.1, PAPER, w * 0.8);
  const tones = [GOLD, '#e7b9a4', '#a9c08e', SKY];
  const roll = dice(23);
  for (let j = 0; j < 6; j += 1)
    for (let i = 0; i < 12; i += 1) {
      const colour = roll() > 0.68 ? (tones[Math.floor(roll() * 4)] ?? GOLD) : '#e8e6df';
      wash(g, colour, w * (0.03 + i * 0.079), h * (0.21 + j * 0.128), w * 0.07, h * 0.11);
    }
};

const board: Draw = (g, w, h) => {
  wash(g, '#fdfdfb', 0, 0, w, h);
  words(g, 'WHO ATE', w * 0.48, h * 0.28, h * 0.22, BLUE, w * 0.8);
  words(g, 'MY PIE?', w * 0.5, h * 0.56, h * 0.26, RED, w * 0.86);
  words(g, 'not me', w * 0.68, h * 0.83, h * 0.13, GREEN, w * 0.4, 700);
};

/** Cloth, for tinting: wide stripes. */
const stripes: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  for (let i = 0; i < 4; i += 1) wash(g, '#5a5f6b', 0, h * (0.04 + i * 0.25), w, h * 0.115);
};

const gingham: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  g.fillStyle = 'rgba(40,40,46,0.42)';
  for (let i = 0; i < 6; i += 1) {
    g.fillRect((i * w) / 6, 0, w / 12, h);
    g.fillRect(0, (i * h) / 6, w, h / 12);
  }
};

const dots: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  for (let j = 0; j < 6; j += 1)
    for (let i = 0; i < 6; i += 1)
      blob(g, '#6a6f7b', ((i + (j % 2) * 0.5 + 0.25) * w) / 6, ((j + 0.5) * h) / 6, w * 0.032);
};

/** A mesh, a grille, a grater: dark holes in the thing's own metal. */
const holes: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  for (let j = 0; j < 9; j += 1)
    for (let i = 0; i < 9; i += 1)
      blob(
        g,
        '#3b3d42',
        ((i + (j % 2) * 0.5 + 0.25) * w) / 9,
        ((j + 0.5) * h) / 9,
        w * 0.03,
        h * 0.038,
      );
};

const gauge: Draw = (g, w, h) => {
  wash(g, '#ffd23d', 0, 0, w, h);
  for (let i = 0; i < 40; i += 1)
    wash(g, INK, (i / 40) * w, 0, 1.6, h * (i % 5 === 0 ? 0.6 : 0.32));
  for (let i = 1; i < 8; i += 1)
    words(g, String(i), (i / 8) * w + h * 0.24, h * 0.72, h * 0.4, INK, h, 750);
};

const cassette: Draw = (g, w, h) => {
  wash(g, CREAM, 0, 0, w, h);
  words(g, 'BIN DAY MIX', w / 2, h * 0.2, h * 0.24, INK, w * 0.86);
  [RED, GOLD, '#4f8a8b'].forEach((tone, i) => wash(g, tone, 0, h * (0.38 + i * 0.09), w, h * 0.08));
  wash(g, NIGHT, w * 0.22, h * 0.5, w * 0.56, h * 0.34);
  blob(g, PAPER, w * 0.35, h * 0.67, h * 0.12);
  blob(g, PAPER, w * 0.65, h * 0.67, h * 0.12);
};

const record: Draw = (g, w, h) => {
  wash(g, '#17181b', 0, 0, w, h);
  g.strokeStyle = '#3a3c42';
  for (let i = 0; i < 9; i += 1) {
    g.lineWidth = i % 3 === 0 ? 2.4 : 1;
    g.beginPath();
    g.arc(w / 2, h / 2, w * (0.22 + i * 0.03), 0, Math.PI * 2);
    g.stroke();
  }
  blob(g, GOLD, w / 2, h / 2, w * 0.19);
  words(g, 'SIDE B', w / 2, h * 0.43, h * 0.07, INK, w * 0.3);
  blob(g, '#17181b', w / 2, h / 2, w * 0.022);
};

const stub: Draw = (g, w, h) => {
  wash(g, CREAM, 0, 0, w, h);
  wash(g, RED, 0, 0, w * 0.2, h);
  words(g, 'ADMIT ONE', w * 0.6, h * 0.34, h * 0.3, INK, w * 0.68);
  words(g, 'and a plus none', w * 0.6, h * 0.7, h * 0.18, SOFT, w * 0.68, 650);
};

const postage: Draw = (g, w, h) => {
  wash(g, CREAM, 0, 0, w, h);
  const tones = [RED, BLUE, GREEN, GOLD];
  for (let j = 0; j < 2; j += 1)
    for (let i = 0; i < 3; i += 1) {
      const [x, y] = [w * (0.06 + i * 0.31), h * (0.07 + j * 0.46)];
      wash(g, tones[(i + j * 2) % 4] ?? RED, x, y, w * 0.27, h * 0.4);
      raccoon(g, x + w * 0.125, y + h * 0.24, w * 0.075);
    }
};

const envelope: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  g.strokeStyle = '#b9b3a9';
  g.lineWidth = h * 0.03;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w / 2, h * 0.58);
  g.lineTo(w, 0);
  g.stroke();
  wash(g, RED, w * 0.82, h * 0.7, w * 0.12, h * 0.2);
};

const poster: Draw = (g, w, h) => {
  wash(g, GOLD, 0, 0, w, h);
  blob(g, RED, w / 2, h * 0.42, w * 0.36);
  raccoon(g, w * 0.48, h * 0.45, w * 0.2);
  words(g, 'BIN NIGHT', w / 2, h * 0.79, h * 0.13, INK, w * 0.86);
  words(g, 'Live. Loud. Leftovers.', w / 2, h * 0.9, h * 0.05, INK, w * 0.8, 650);
};

const oldMap: Draw = (g, w, h) => {
  streets(g, w, h);
  g.fillStyle = 'rgba(120,80,30,0.24)';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#6b4a26';
  g.lineWidth = w * 0.02;
  g.strokeRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94);
  words(g, 'HERE BE RENT', w * 0.5, h * 0.6, h * 0.09, '#5a3a1a', w * 0.7);
};

const jigsaw: Draw = (g, w, h) => {
  beach(g, w, h * 0.7);
  wash(g, BLUE, 0, h * 0.7, w, h * 0.3);
  words(g, '999 PIECES', w / 2, h * 0.86, h * 0.17, PAPER, w * 0.88);
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 1.4;
  for (let i = 1; i < 5; i += 1) {
    g.beginPath();
    g.moveTo((i * w) / 5, 0);
    g.lineTo((i * w) / 5, h * 0.7);
    g.moveTo(0, (i * h * 0.7) / 5);
    g.lineTo(w, (i * h * 0.7) / 5);
    g.stroke();
  }
};

const game: Draw = (g, w, h) => {
  wash(g, RED, 0, 0, w, h);
  const tones = [GOLD, SKY, PAPER, '#a9c08e'];
  for (let i = 0; i < 9; i += 1)
    wash(
      g,
      tones[i % 4] ?? GOLD,
      w * (0.05 + i * 0.1),
      h * (0.1 + 0.08 * Math.sin(i)),
      w * 0.085,
      h * 0.16,
    );
  words(g, 'WHOSE', w / 2, h * 0.5, h * 0.27, PAPER, w * 0.86);
  words(g, 'TURN?', w / 2, h * 0.78, h * 0.27, GOLD, w * 0.86);
};

const cards: Draw = (g, w, h) => {
  wash(g, PAPER, 0, 0, w, h);
  wash(g, RED, w * 0.08, h * 0.06, w * 0.84, h * 0.88);
  blob(g, PAPER, w / 2, h / 2, w * 0.3);
  raccoon(g, w * 0.48, h * 0.52, w * 0.18);
};

const aid: Draw = (g, w, h) => {
  wash(g, GREEN, 0, 0, w, h);
  wash(g, PAPER, w * 0.42, h * 0.1, w * 0.16, h * 0.5);
  wash(g, PAPER, w * 0.33, h * 0.27, w * 0.34, h * 0.16);
  words(g, 'OW', w / 2, h * 0.81, h * 0.28, PAPER, w * 0.8);
};

const mapFold: Draw = (g, w, h) => {
  streets(g, w, h);
};

/** A label twice as wide as it is tall, or square: the usual two. */
const wide = (draw: Draw): Spec => ({ size: [2, 1], draw });
const square = (draw: Draw): Spec => ({ size: [2, 2], draw });

const heading =
  (ground: string, ink: string, text: string): Draw =>
  (g: Pen, w: number, h: number) => {
    wash(g, ground, 0, 0, w, h);
    words(g, text, w / 2, h * 0.53, h * 0.56, ink, w * 0.86);
  };

export const SHOP_LABELS = {
  /* Bath. */
  gel: square(solid(['AWAKE'], bubbles)),
  shampoo: square(solid(['DAY', 'ONE'])),
  conditioner: square(solid(['DAY', 'TWO'])),
  hairOil: square(product('SLICK', drop)),
  lotion: square(product('ELBOWS', drop)),
  faceWash: square(product('MORNING', sun)),
  cream: wide(solid(['DEAR FACE'])),
  sunCream: square(solid(['TOO LATE'], sun)),
  lips: wide(tag('LIPS')),
  deodorant: square(solid(['PLEASE'], spark)),
  toothpaste: { size: [3, 1], draw: heading(PAPER, BLUE, 'MOSTLY MINT') },
  shaving: square(solid(['STUBBLE'])),
  soap: wide(tag('SOAP')),
  perfume: wide(tag('OFF OUT')),
  glass: { size: [2, 4], draw: reflection },
  cotton: square(product('FLUFF', heart)),
  razors: square(solid(['CLOSE'], spark)),
  makeUp: {
    size: [3, 2],
    draw: wells(
      ['#e7b9a4', '#c9714f', '#8e3f35', '#c98bb0', '#7f93b8', '#cfa85a', '#6d4a5e', '#f1dcc0'],
      4,
      '#22211f',
    ),
  },
  /* Cleaning. */
  floors: square(solid(['FLOORS'], spark)),
  glassClean: square(product('GLASS', spark)),
  softener: square(product('HUGS', heart)),
  stains: square(solid(['WHAT', 'STAIN?'])),
  toilet: square(solid(['NOT', 'ME'])),
  drains: square(solid(['HAIR', 'AGAIN'])),
  fresh: square(solid(['WHO', 'WAS IT'])),
  bags: wide(heading(PAPER, INK, 'BIN BAGS')),
  scrub: wide(solid(['SCRUB'])),
  /* Kitchen. */
  liners: wide(solid(['LINERS'])),
  foil: { size: [4, 1], draw: heading(BLUE, PAPER, 'FOIL, EVENTUALLY') },
  scales: wide(heading('#c9d8b8', INK, '3 : 16')),
  microwave: wide(heading(NIGHT, '#7fe0b0', '00:59')),
  jugMarks: {
    size: [1, 2],
    draw: (g, w, h) => {
      wash(g, PAPER, 0, 0, w, h);
      for (let i = 0; i < 9; i += 1)
        wash(g, RED, w * 0.12, h * (0.08 + i * 0.1), w * (i % 2 === 0 ? 0.62 : 0.36), h * 0.024);
    },
  },
  holes: square(holes),
  /* Plants. */
  soilBag: { size: [3, 3], draw: solid(['GOOD', 'DIRT']) },
  grow: square(solid(['GROW'], sprig)),
  /* Tools. */
  screws: wide(solid(['SCREWS'])),
  nails: wide(solid(['NAILS'])),
  plugs: square(product('PLUGS', bolt)),
  glue: wide(solid(['OOPS'])),
  grit: square(solid(['GRIT', '80'])),
  paint: { size: [3, 2], draw: solid(['ONE', 'WALL']) },
  aid: { size: [3, 2], draw: aid },
  fire: square(solid(['FIRE'], flame)),
  gauge: { size: [4, 1], draw: gauge },
  puncture: wide(solid(['PSSST'])),
  /* Desk. */
  biros: square(solid(['TEN', 'PENS'])),
  ream: { size: [3, 2], draw: solid(['BLANK', 'PAPER']) },
  bills: {
    size: [1, 2],
    draw: (g, w, h) => {
      wash(g, PAPER, 0, 0, w, h);
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-Math.PI / 2);
      words(g, 'BILLS', 0, 0, w * 0.6, INK, h * 0.84);
      g.restore();
    },
  },
  important: wide(tag('IMPORTANT')),
  rentNote: square((g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    words(g, 'RENT?', w / 2, h * 0.42, h * 0.34, INK, w * 0.84);
    wash(g, INK, w * 0.2, h * 0.66, w * 0.6, h * 0.04);
  }),
  month: { size: [3, 3], draw: month },
  planner: { size: [4, 3], draw: planner },
  board: { size: [4, 3], draw: board },
  postage: { size: [3, 2], draw: postage },
  envelope: wide(envelope),
  /* Books. */
  lodger: { size: [3, 4], draw: cover('#7c2a1e', '#f3e6c2', ['THE', 'LODGER'], door) },
  toast: { size: [3, 4], draw: cover('#2f6a52', '#f8ecd0', ['MOSTLY', 'TOAST'], toast) },
  guide: { size: [3, 4], draw: cover('#1f4f9e', PAPER, ['LOST', 'AGAIN'], streets) },
  plans: wide(tag('PLANS')),
  sketch: {
    size: [3, 3],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      raccoon(g, w * 0.46, h * 0.44, w * 0.26);
      words(g, 'SKETCHES', w / 2, h * 0.86, h * 0.14, INK, w * 0.8);
    },
  },
  /* Hobby. */
  chess: { size: [3, 3], draw: chess },
  cards: { size: [2, 3], draw: cards },
  game: { size: [4, 3], draw: game },
  jigsaw: { size: [4, 3], draw: jigsaw },
  paints: {
    size: [4, 2],
    draw: wells(
      [
        RED,
        '#e0743a',
        GOLD,
        '#f0dc6a',
        '#7fa45a',
        GREEN,
        '#4f8a8b',
        BLUE,
        NIGHT,
        '#6d4a5e',
        '#c98bb0',
        '#e7b9a4',
        '#7a5236',
        '#c79a63',
        '#22211f',
        PAPER,
      ],
      8,
      '#e9e6df',
    ),
  },
  piano: { size: [6, 1], draw: piano },
  /* Tech. */
  keys: { size: [4, 2], draw: keys },
  desk: { size: [4, 3], draw: desk },
  phone: { size: [2, 4], draw: phone },
  tablet: { size: [4, 3], draw: tablet },
  show: { size: [6, 3], draw: show },
  battery: { size: [2, 3], draw: solid(['ALMOST', 'FULL']) },
  memory: wide(solid(['64'])),
  /* Travel. */
  mapFold: { size: [3, 3], draw: mapFold },
  cardBeach: { size: [3, 2], draw: beach },
  cardCity: { size: [3, 2], draw: skyline },
  notThis: wide(tag('MINE, HONEST')),
  /* Odds and ends. */
  stub: wide(stub),
  shoes: {
    size: [4, 2],
    draw: (g, w, h) => {
      wash(g, CREAM, 0, 0, w, h);
      words(g, 'WELCOME', w / 2, h * 0.36, h * 0.38, GREEN, w * 0.86);
      words(g, 'shoes off', w / 2, h * 0.74, h * 0.24, CLAY, w * 0.7, 700);
    },
  },
  cassette: { size: [3, 2], draw: cassette },
  record: { size: [4, 4], draw: record },
  rentJar: square(solid(['RENT'], heart)),
  okayest: {
    size: [3, 2],
    draw: (g, w, h) => {
      wash(g, PAPER, 0, 0, w, h);
      words(g, 'OKAYEST', w / 2, h * 0.36, h * 0.34, RED, w * 0.92);
      words(g, 'ROOMMATE', w / 2, h * 0.7, h * 0.26, INK, w * 0.92);
    },
  },
  poster: { size: [3, 4], draw: poster },
  oldMap: { size: [4, 3], draw: oldMap },
  bell: wide(solid(['3B'])),
  face: square((g, w, h) => {
    wash(g, PAPER, 0, 0, w, h);
    face(g, w * 0.47, h * 0.5, w * 0.36);
  }),
  sorry: wide(tag('SORRY')),
  mostly: wide(solid(['WELCOME', '(MOSTLY)'])),
  fiveMore: wide(tag('5 MORE MINUTES')),
  wakeFood: wide(tag('WAKE FOR FOOD')),
  stay: wide(tag('STAY')),
  realish: wide(tag('REAL-ISH')),
  dontAsk: wide(tag("DON'T ASK")),
  tomorrow: wide(tag('TOMORROW')),
  window: wide(tag('WINDOW SEAT')),
  warm: wide(tag('BEST FRIEND')),
  notIt: wide(tag('NOT IT')),
  helpful: square(product('HELP', cross)),
  /* Cloth, for the thing that wears it to tint. */
  stripes: square(stripes),
  gingham: square(gingham),
  dots: square(dots),
} as const satisfies Record<string, Spec>;
