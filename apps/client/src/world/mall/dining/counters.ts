/**
 * Every restaurant's own counter and what stands behind it. Built at the
 * counter's middle facing the customers, `length` long, with the staff,
 * cook, till and queue spots the crowd and the flows hook into.
 */

import type { CounterKind } from '@roomate/content';
import { rgb, type Rgb } from '../fitKit.ts';
import { N, type Cols } from './cols.ts';
import type { Place } from './place.ts';

export type CounterPiece = (p: Place, c: Cols, length: number) => void;

/** The till at one end, and the line that grows back from it toward the door. */
function tillAndQueue(p: Place, x: number): void {
  p.post('till', x, -0.6, [0, 1]);
  const [u, d] = p.at(x, 0.85);
  const [du, dd] = p.dir(0, 1);
  const [fu, fd] = p.dir(0, -1);
  p.f.mark({ kind: 'queue', u, d, du, dd, faceU: fu, faceD: fd });
}

/** Steam over a pot: a short column of soft translucent puffs. */
function steam(p: Place, x: number, y: number, z: number): void {
  for (let i = 0; i < 3; i += 1)
    p.ball('glass', x + i * 0.03, y + i * 0.16, z, 0.09 + i * 0.03, 0.8);
}

/** The diner: a long counter, pies under glass domes, the shake mixer and coffee on the warmer behind. */
const dinerCounter: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.6, c.seat);
  for (const y of [0.25, 0.7]) p.box('steel', 0, y, 0.305, length, 0.03, 0.01);
  p.box('goods', 0, 1.03, 0.04, length + 0.06, 0.05, 0.72, c.top);
  p.box('steel', 0, 1.0, 0.4, length + 0.06, 0.04, 0.02);
  for (let i = 0; i < 3; i += 1) {
    const x = -length / 2 + 0.6 + i * 0.7;
    p.cyl('steel', x, 1.055, 0.05, 0.13, 0.12, undefined, 0.02);
    p.cyl('goods', x, 1.175, 0.05, 0.14, 0.04, N.bread);
    p.ball('glass', x, 1.2, 0.05, 0.16, 0.9);
  }
  /* Napkin box, sugar pourer and a menu stand down the counter. */
  for (let i = 0; i < 3; i += 1) {
    const x = 0.4 + i * 0.9;
    p.box('steel', x, 1.11, 0.12, 0.12, 0.11, 0.08);
    p.cyl('glass', x + 0.14, 1.055, 0.12, 0.035, 0.11);
  }
  /* Behind: the back bar, the green shake mixer, the coffee warmer and a pie case. */
  p.box('steel', 0, 0.45, -1.0, length, 0.9, 0.6);
  p.box('steel', 0, 0.92, -1.0, length, 0.04, 0.62);
  p.box('goods', -length / 2 + 0.5, 1.15, -1.05, 0.22, 0.42, 0.2, rgb('#7fbf9a'));
  for (let i = 0; i < 3; i += 1)
    p.cyl('steel', -length / 2 + 0.42 + i * 0.08, 1.0, -0.92, 0.03, 0.18);
  for (const x of [-0.3, 0]) {
    p.box('darkMetal', x, 0.97, -1.05, 0.26, 0.06, 0.22);
    p.cyl('glass', x, 1.0, -1.05, 0.07, 0.16);
    p.cyl('goods', x, 1.0, -1.05, 0.065, 0.06, N.coffee);
  }
  p.box('glass', length / 2 - 0.7, 1.2, -1.05, 0.9, 0.5, 0.5);
  for (const y of [1.0, 1.24])
    for (const x of [-0.25, 0.05])
      p.cyl('goods', length / 2 - 0.7 + x, y, -1.05, 0.11, 0.05, x < 0 ? N.bread : N.red);
  p.post('staff', -0.5, -0.5);
  p.post('cook', 0.9, -0.5, [0, -1]);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The noodle bar: a long timber counter with a raised pass, stock pots steaming behind it. */
const steamCounter: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.5, c.wood);
  for (let i = 0; i < Math.floor(length / 0.3); i += 1)
    p.box('goods', -length / 2 + 0.15 + i * 0.3, 0.5, 0.255, 0.02, 0.96, 0.01, c.seatTrim);
  p.box('goods', 0, 1.02, 0.1, length + 0.1, 0.05, 0.6, c.top);
  p.box('goods', 0, 1.22, -0.12, length, 0.35, 0.06, c.wood);
  p.box('goods', 0, 1.41, -0.1, length + 0.04, 0.03, 0.24, c.top);
  /* Behind: the burners and the big pots, each steaming. */
  p.box('steel', 0, 0.42, -0.9, length, 0.84, 0.7);
  for (let i = 0; i < 4; i += 1) {
    const x = -length / 2 + 0.7 + i * ((length - 1.4) / 3);
    p.cyl('darkMetal', x, 0.84, -0.9, 0.24, 0.04);
    p.cyl('steel', x, 0.88, -0.9, 0.22, 0.42, undefined, 0.23, 16);
    p.hoop('steel', x, 1.3, -0.9, 0.23, 0.015);
    steam(p, x, 1.45, -0.9);
  }
  /* The pulling board, flour on it, and a stack of bowls at each end of the pass. */
  p.box('marble', 0.2, 0.9, -0.5, 1.2, 0.05, 0.45);
  for (const x of [-length / 2 + 0.3, length / 2 - 0.3])
    for (let k = 0; k < 5; k += 1)
      p.cyl('goods', x, 1.43 + k * 0.035, -0.1, 0.09, 0.035, N.white, 0.11);
  /* The cloth curtain over the kitchen door, split in four. */
  for (let k = 0; k < 4; k += 1)
    p.box('goods', length / 2 - 0.25 - k * 0.22, 1.95, -1.35, 0.2, 0.8, 0.01, c.seatTrim);
  p.post('cook', -1.4, -0.48, [0, -1]);
  p.post('cook', 1.5, -0.48, [0, -1]);
  p.post('staff', 0, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The pizzeria's oven: a domed brick oven with a glowing mouth, tiled base, flue to the ceiling. */
const woodOven: CounterPiece = (p, c, length) => {
  const ox = -length / 4;
  p.box('goods', ox, 0.45, -0.9, 1.9, 0.9, 1.7, c.wallTrim);
  for (let i = 0; i < 6; i += 1)
    p.box(
      'goods',
      ox - 0.8 + i * 0.32,
      0.45,
      -0.04,
      0.3,
      0.86,
      0.02,
      i % 2 === 0 ? c.wallTrim : c.seatTrim,
    );
  p.ball('brick', ox, 1.05, -0.95, 0.9, 0.62);
  p.panel('goods', ox, 1.12, -0.18, 0.62, 0.42, 0.05, N.black);
  p.panel('goodsGlow', ox, 1.06, -0.15, 0.46, 0.26, 0.02, rgb('#ff8a3a'));
  p.box('goodsGlow', ox, 0.94, -0.24, 0.5, 0.03, 0.12, rgb('#ffb45a'));
  p.cyl('darkMetal', ox, 1.5, -1.1, 0.18, 3.2);
  /* The log store under the counter end, and the long peel leaning on the oven. */
  for (let i = 0; i < 9; i += 1)
    p.box(
      'goods',
      ox + 1.15,
      0.1 + Math.floor(i / 3) * 0.13,
      -0.6 - (i % 3) * 0.15,
      0.4,
      0.12,
      0.12,
      c.wood,
    );
  p.box('goods', ox + 1.0, 1.0, -0.1, 0.05, 1.8, 0.03, c.wood);
  p.box('goods', ox + 1.0, 0.25, -0.1, 0.3, 0.3, 0.02, c.wood);
  /* The marble prep counter: a pie being dressed, dough balls in a tray. */
  const px = length / 4 + 0.2;
  p.box('marbleDark', px, 0.47, 0, length / 2 - 0.4, 0.94, 0.7);
  p.box('marble', px, 0.97, 0, length / 2 - 0.3, 0.05, 0.75);
  p.cyl('goods', px - 0.3, 1.0, 0, 0.2, 0.015, rgb('#f2dfb6'));
  p.cyl('goods', px - 0.3, 1.015, 0, 0.17, 0.006, rgb('#c8392b'));
  for (let i = 0; i < 6; i += 1)
    p.ball(
      'goods',
      px + 0.2 + (i % 3) * 0.16,
      1.04,
      -0.15 + Math.floor(i / 3) * 0.16,
      0.06,
      0.7,
      rgb('#f0dcb2'),
    );
  p.post('cook', ox + 0.6, 0.45, [0, -1]);
  p.post('cook', px, -0.6);
  tillAndQueue(p, length / 2 - 0.3);
};

/** The cafe's slow bar: timber, pour-over stands in a row, gooseneck kettles, cakes under glass. */
const pourOverBar: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.6, c.wood);
  for (let i = 0; i < Math.floor(length / 0.12); i += 1)
    p.box('goods', -length / 2 + 0.06 + i * 0.12, 0.5, 0.305, 0.06, 0.94, 0.01, c.top);
  p.box('goods', 0, 1.03, 0.02, length + 0.06, 0.05, 0.66, c.top);
  for (let i = 0; i < 4; i += 1) {
    const x = -length / 2 + 0.6 + i * 0.35;
    p.box('darkMetal', x, 1.08, -0.05, 0.16, 0.04, 0.16);
    p.cyl('glass', x, 1.1, -0.05, 0.05, 0.12);
    p.cyl('goods', x, 1.22, -0.05, 0.02, 0.12, N.white, 0.09);
  }
  for (const x of [0.4, 0.75]) {
    p.cyl('steel', x, 1.055, -0.1, 0.07, 0.14);
    p.box('steel', x + 0.11, 1.17, -0.1, 0.16, 0.015, 0.015);
  }
  for (const x of [length / 2 - 1.1, length / 2 - 0.6]) {
    p.cyl('goods', x, 1.055, 0.05, 0.16, 0.02, N.white);
    p.cyl('goods', x, 1.075, 0.05, 0.13, 0.1, x < length / 2 - 0.8 ? N.coffee : N.bread);
    p.ball('glass', x, 1.12, 0.05, 0.17, 0.9);
  }
  /* The grinder and the open shelves of beans and cups behind. */
  p.cyl('darkMetal', -0.6, 1.055, -0.2, 0.08, 0.3);
  p.cyl('glass', -0.6, 1.35, -0.2, 0.06, 0.16, undefined, 0.09);
  for (const y of [1.5, 1.9])
    for (let i = 0; i < 8; i += 1)
      p.box(
        'goods',
        -length / 2 + 0.5 + (i * (length - 1)) / 7,
        y + 0.08,
        -0.95,
        0.14,
        0.16,
        0.12,
        i % 2 === 0 ? c.seatTrim : N.linen,
      );
  for (const y of [1.5, 1.9]) p.box('goods', 0, y, -0.95, length - 0.4, 0.03, 0.26, c.wood);
  p.post('staff', -0.3, -0.5);
  p.post('staff', -length / 2 + 0.8, -0.5, [0, -1]);
  tillAndQueue(p, length / 2 - 0.35);
};

/** The bistro's bar: dark timber with a brass rail, shelves of bottles lit from behind. */
const backLitBar: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.55, 0, length, 1.1, 0.6, c.wood);
  p.box('marbleDark', 0, 1.12, 0.03, length + 0.08, 0.05, 0.7);
  p.box('brass', 0, 0.16, 0.38, length, 0.04, 0.04);
  for (let i = 0; i < Math.floor(length / 0.5); i += 1)
    p.box('brass', -length / 2 + 0.25 + i * 0.5, 0.55, 0.305, 0.015, 0.9, 0.01);
  /* The back: a glowing panel, three glass shelves, bottles in brand plum and amber. */
  p.box('goodsGlow', 0, 1.75, -1.1, length, 1.2, 0.02, rgb('#ffcf91'));
  const tones: readonly Rgb[] = [
    rgb('#6e2a1a'),
    rgb('#3b5a2a'),
    rgb('#c78b2a'),
    c.seat,
    rgb('#20262c'),
  ];
  for (const y of [1.3, 1.7, 2.1]) {
    p.box('glass', 0, y, -1.0, length, 0.02, 0.24);
    for (let i = 0; i < Math.floor(length / 0.16); i += 1)
      p.cyl(
        'goods',
        -length / 2 + 0.1 + i * 0.16,
        y + 0.01,
        -1.0,
        0.035,
        0.22 + (i % 3) * 0.04,
        tones[(i + Math.round(y * 10)) % tones.length],
        0.02,
        8,
      );
  }
  for (let i = 0; i < 6; i += 1)
    p.cyl('glass', -0.8 + i * 0.12, 1.15, -0.1, 0.03, 0.14, undefined, 0.04, 8);
  p.post('staff', 0.4, -0.5);
  p.post('staff', -0.9, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The espresso bar: a board-formed concrete bar, a three-group machine in teal, two grinders. */
const espressoBar: CounterPiece = (p, c, length) => {
  p.box('concrete', 0, 0.5, 0, length, 1.0, 0.65);
  p.box('goods', 0, 1.03, 0.02, length + 0.06, 0.05, 0.7, c.seat);
  const mx = -0.4;
  p.box('goods', mx, 1.28, -0.1, 1.1, 0.44, 0.5, c.wallTrim);
  p.box('steel', mx, 1.52, -0.1, 1.12, 0.04, 0.52);
  for (let i = 0; i < 3; i += 1) {
    p.cyl('steel', mx - 0.35 + i * 0.35, 1.0, 0.18, 0.045, 0.1);
    p.box('darkMetal', mx - 0.35 + i * 0.35, 1.0, 0.24, 0.04, 0.03, 0.14);
  }
  for (let i = 0; i < 8; i += 1)
    p.cyl('goods', mx - 0.45 + i * 0.13, 1.54, -0.1, 0.035, 0.07, N.white, 0.04, 8);
  for (const gx of [0.5, 0.85]) {
    p.box('darkMetal', gx, 1.2, -0.1, 0.2, 0.34, 0.24);
    p.cyl('glass', gx, 1.37, -0.1, 0.05, 0.22, undefined, 0.1, 10);
  }
  p.box('glass', length / 2 - 0.7, 1.22, 0.05, 0.9, 0.34, 0.45);
  for (let i = 0; i < 4; i += 1)
    p.ball('goods', length / 2 - 1.0 + i * 0.2, 1.12, 0.05, 0.06, 0.6, N.bread);
  p.post('staff', mx, -0.5);
  p.post('staff', 0.9, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The bakery: loaves on wire racks, a lit glass case of pastries, the slicer. */
const breadRacks: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.45, 0, length, 0.9, 0.6, c.wood);
  p.box('glass', 0, 1.15, 0.02, length - 0.2, 0.5, 0.56);
  p.box('marble', 0, 0.92, 0.02, length, 0.04, 0.64);
  p.box('goodsGlow', 0, 1.39, 0.02, length - 0.3, 0.01, 0.5, rgb('#fff2d4'));
  for (let i = 0; i < Math.floor(length / 0.22); i += 1) {
    const x = -length / 2 + 0.2 + i * 0.22;
    p.ball('goods', x, 0.98, 0.1, 0.07, 0.5, i % 3 === 0 ? N.crust : N.bread);
    p.ball('goods', x + 0.05, 1.2, -0.08, 0.06, 0.6, i % 2 === 0 ? rgb('#e7c17a') : N.bread);
  }
  for (let r = 0; r < 2; r += 1) {
    const x = r === 0 ? -length / 4 : length / 4;
    for (const side of [-0.6, 0.6]) p.box('darkMetal', x + side, 1.2, -1.05, 0.03, 2.4, 0.4);
    for (let s = 0; s < 5; s += 1) {
      const y = 0.4 + s * 0.42;
      p.box('goods', x, y, -1.05, 1.2, 0.03, 0.4, c.wood);
      for (let k = 0; k < 5; k += 1) {
        if ((s + k) % 4 === 0)
          p.box('goods', x - 0.45 + k * 0.22, y + 0.06, -1.05, 0.1, 0.08, 0.38, N.bread);
        else
          p.ball(
            'goods',
            x - 0.45 + k * 0.22,
            y + 0.08,
            -1.05,
            0.1,
            0.55,
            (s + k) % 2 === 0 ? N.crust : N.bread,
          );
      }
    }
  }
  p.box('steel', length / 2 - 0.4, 1.12, -0.2, 0.36, 0.36, 0.3);
  p.post('staff', -0.6, -0.5);
  p.post('staff', 0.8, -0.5);
  tillAndQueue(p, length / 2 - 0.35);
};

/** The chicken shop: order kiosks out front, heat lamps over the pass, fryers glowing behind. */
const fryLine: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.6, c.wallTrim);
  p.box('goods', 0, 1.02, 0.02, length + 0.04, 0.04, 0.66, c.top);
  for (const x of [-length / 2 + 0.4, -length / 2 + 1.1]) {
    p.box('darkMetal', x, 0.85, 1.2, 0.5, 1.7, 0.1);
    p.box('goodsGlow', x, 1.25, 1.26, 0.42, 0.68, 0.01, rgb('#ffe8c8'));
    p.box('goodsGlow', x, 1.45, 1.262, 0.38, 0.12, 0.01, c.seatTrim);
  }
  for (let i = 0; i < 3; i += 1) {
    const x = -0.4 + i * 0.7;
    p.box('steel', x, 1.6, -0.05, 0.5, 0.06, 0.3);
    p.box('goodsGlow', x, 1.57, -0.05, 0.44, 0.01, 0.24, rgb('#ff7a3a'));
    p.box('goods', x, 1.1, -0.05, 0.2, 0.12, 0.16, c.wallTrim);
    p.box('goods', x + 0.2, 1.08, -0.05, 0.16, 0.08, 0.12, c.seatTrim);
  }
  p.box('steel', 0, 0.45, -1.0, length, 0.9, 0.7);
  for (let i = 0; i < 3; i += 1) {
    const x = -length / 2 + 0.8 + i * 0.7;
    p.box('goodsGlow', x, 0.91, -1.0, 0.5, 0.01, 0.45, rgb('#e3a13b'));
    p.box('steel', x, 1.05, -1.2, 0.5, 0.25, 0.05);
  }
  p.post('cook', -length / 2 + 1.5, -0.5, [0, -1]);
  p.post('staff', 0.3, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The burger grill: an open grill window with live flame, the hood, and a queue rope at the door. */
const openGrill: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.55, c.wallTrim);
  for (let i = 0; i < Math.floor(length / 0.2); i += 1)
    for (let j = 0; j < 4; j += 1)
      p.box(
        'goods',
        -length / 2 + 0.1 + i * 0.2,
        0.15 + j * 0.24,
        0.28,
        0.18,
        0.21,
        0.01,
        (i + j) % 2 === 0 ? c.wall : c.wallTrim,
      );
  p.box('goods', 0, 1.02, 0.02, length + 0.04, 0.05, 0.62, c.top);
  p.box('darkMetal', -0.4, 0.95, -0.9, 1.8, 0.1, 0.7);
  for (let i = 0; i < 7; i += 1)
    p.box('goodsGlow', -1.15 + i * 0.25, 1.01, -0.9, 0.04, 0.01, 0.62, rgb('#ff6a26'));
  for (let i = 0; i < 6; i += 1)
    p.cyl('goods', -1.0 + i * 0.3, 1.02, -0.85 + (i % 2) * 0.2, 0.06, 0.03, rgb('#5a3320'));
  p.box('steel', -0.4, 2.2, -0.95, 2.0, 0.6, 0.9, undefined);
  for (let i = 0; i < 4; i += 1)
    p.cyl('goods', 0.9 + (i % 2) * 0.2, 1.045, -0.2 + Math.floor(i / 2) * 0.2, 0.06, 0.05, N.bread);
  /* The queue rope: brass posts and a rope in the brand's coral. */
  for (let i = 0; i < 3; i += 1) {
    p.cyl('darkMetal', length / 2 - 0.4, 0, 1.0 + i * 0.9, 0.12, 0.03);
    p.cyl('brass', length / 2 - 0.4, 0.03, 1.0 + i * 0.9, 0.025, 0.9);
    p.ball('brass', length / 2 - 0.4, 0.95, 1.0 + i * 0.9, 0.04);
  }
  for (let i = 0; i < 2; i += 1)
    p.box('goods', length / 2 - 0.4, 0.82, 1.45 + i * 0.9, 0.03, 0.03, 0.88, rgb('#e5533c'));
  p.post('cook', -0.7, -0.42, [0, -1]);
  p.post('cook', 0.3, -0.42, [0, -1]);
  tillAndQueue(p, length / 2 - 0.9);
};

/** The bubble tea station: shakers in a row, tea urns with taps, the cup sealer, the pearl pots. */
const shakerStation: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.6, c.top);
  p.box('goods', 0, 0.2, 0.305, length, 0.4, 0.01, c.seat);
  p.box('goods', 0, 1.02, 0.02, length + 0.04, 0.04, 0.66, c.wood);
  for (let i = 0; i < 6; i += 1)
    p.cyl('steel', -length / 2 + 0.5 + i * 0.16, 1.04, -0.1, 0.045, 0.22, undefined, 0.035, 10);
  for (let i = 0; i < 3; i += 1) {
    const x = 0.2 + i * 0.4;
    p.cyl('steel', x, 1.04, -0.15, 0.13, 0.5);
    p.box('darkMetal', x, 1.12, -0.01, 0.04, 0.05, 0.06);
  }
  p.box('goods', length / 2 - 0.5, 1.25, -0.1, 0.34, 0.42, 0.34, N.white);
  p.box('darkMetal', length / 2 - 0.5, 1.2, 0.08, 0.2, 0.12, 0.02);
  for (let i = 0; i < 2; i += 1) {
    p.cyl('steel', -length / 2 + 0.6 + i * 0.4, 0.92, -0.9, 0.16, 0.24);
    p.ball('goods', -length / 2 + 0.6 + i * 0.4, 1.14, -0.9, 0.12, 0.3, rgb('#2a1f1a'));
  }
  p.box('goods', 0, 0.45, -0.9, length, 0.9, 0.6, c.top);
  p.post('staff', -0.6, -0.5);
  p.post('staff', 0.5, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The juice bar: crates of fruit at the front, the cold press, a row of blenders, a fridge of bottles. */
const juicePress: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.5, 0, length, 1.0, 0.6, c.wood);
  for (let i = 0; i < Math.floor(length / 0.15); i += 1)
    p.box(
      'goods',
      -length / 2 + 0.075 + i * 0.15,
      0.5,
      0.305,
      0.13,
      0.96,
      0.01,
      i % 2 === 0 ? c.top : c.wood,
    );
  p.box('goods', 0, 1.02, 0.02, length + 0.04, 0.04, 0.66, c.top);
  const fruit: readonly Rgb[] = [rgb('#f28c28'), rgb('#6ba539'), rgb('#f9e04b'), rgb('#d63b3b')];
  for (let k = 0; k < 4; k += 1) {
    const x = -length / 2 + 0.5 + k * 0.6;
    p.box('goods', x, 0.15, 0.6, 0.5, 0.3, 0.38, c.wood);
    for (let j = 0; j < 6; j += 1)
      p.ball(
        'goods',
        x - 0.16 + (j % 3) * 0.16,
        0.33,
        0.52 + Math.floor(j / 3) * 0.16,
        0.07,
        1,
        fruit[k] ?? N.mustard,
      );
  }
  p.box('steel', -0.5, 1.3, -0.1, 0.5, 0.56, 0.4);
  p.box('goodsGlow', -0.5, 1.35, 0.11, 0.2, 0.08, 0.01, rgb('#bff2a0'));
  for (let i = 0; i < 4; i += 1) {
    const x = 0.3 + i * 0.28;
    p.box('darkMetal', x, 1.1, -0.05, 0.16, 0.12, 0.16);
    p.cyl('glass', x, 1.16, -0.05, 0.065, 0.24, undefined, 0.08, 10);
    p.cyl('goods', x, 1.16, -0.05, 0.06, 0.1, fruit[i] ?? N.mustard, 0.065, 10);
  }
  p.box('glass', 0, 1.1, -1.0, length - 0.6, 2.0, 0.6);
  for (let s = 0; s < 4; s += 1)
    for (let i = 0; i < 12; i += 1)
      p.cyl(
        'goods',
        -length / 2 + 0.6 + (i * (length - 1.2)) / 11,
        0.35 + s * 0.45,
        -1.0,
        0.035,
        0.22,
        fruit[(i + s) % fruit.length],
        0.035,
        8,
      );
  p.box('goodsGlow', 0, 2.08, -1.0, length - 0.7, 0.02, 0.5, rgb('#fffbe6'));
  p.post('staff', -0.5, -0.5);
  p.post('staff', 0.6, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The parlour: a curved glass dipping cabinet of tubs, cone stacks, the waffle iron behind. */
const dippingCabinet: CounterPiece = (p, c, length) => {
  p.box('goods', 0, 0.42, 0, length, 0.84, 0.7, c.wallTrim);
  p.box('goods', 0, 0.12, 0.355, length, 0.24, 0.01, c.wood);
  p.box('glass', 0, 1.05, 0.15, length - 0.2, 0.42, 0.42);
  p.box('steel', 0, 0.86, -0.05, length - 0.2, 0.04, 0.66);
  const tubs: readonly Rgb[] = [
    rgb('#f7a8b8'),
    rgb('#9ed9cf'),
    rgb('#f3e3b5'),
    rgb('#5a3826'),
    rgb('#c7a2e0'),
    rgb('#f9e04b'),
    rgb('#f2f0eb'),
    rgb('#e8613c'),
  ];
  for (let i = 0; i < Math.floor((length - 0.4) / 0.3); i += 1)
    for (let r = 0; r < 2; r += 1) {
      const x = -length / 2 + 0.35 + i * 0.3;
      p.box('steel', x, 0.9, -0.15 + r * 0.26, 0.26, 0.06, 0.22);
      p.ball('goods', x, 0.95, -0.15 + r * 0.26, 0.1, 0.45, tubs[(i * 2 + r) % tubs.length]);
    }
  p.box('goodsGlow', 0, 1.25, 0.0, length - 0.3, 0.01, 0.4, rgb('#fff3f6'));
  for (const x of [length / 2 - 0.25, -length / 2 + 0.25])
    for (let k = 0; k < 6; k += 1)
      p.cyl('goods', x, 0.9 + k * 0.03, 0.1, 0.04, 0.12, rgb('#d9a05a'), 0.005, 8);
  p.box('goods', 0, 0.45, -1.0, length, 0.9, 0.6, c.top);
  p.box('darkMetal', -0.6, 1.0, -1.0, 0.36, 0.14, 0.32);
  p.post('staff', -0.6, -0.5);
  p.post('staff', 0.6, -0.5);
  tillAndQueue(p, length / 2 - 0.4);
};

/** The counters with a row of high stools at them, and how high each one's top is drawn: cut to a bar. */
export const COUNTERS_SAT_AT: Partial<Readonly<Record<CounterKind, number>>> = {
  'diner-counter': 1.055,
  'steam-counter': 1.045,
};

export const COUNTERS: Readonly<Record<CounterKind, CounterPiece>> = {
  'diner-counter': dinerCounter,
  'steam-counter': steamCounter,
  'wood-oven': woodOven,
  'pour-over-bar': pourOverBar,
  'back-lit-bar': backLitBar,
  'espresso-bar': espressoBar,
  'bread-racks': breadRacks,
  'fry-line': fryLine,
  'open-grill': openGrill,
  'shaker-station': shakerStation,
  'juice-press': juicePress,
  'dipping-cabinet': dippingCabinet,
};
