/** The landmarks of the middle of the city. One joke each, readable at 45 pixels. */

import type { Brush, Point } from './brush.ts';

/** The market hall, its striped awning, and the biggest carrot in Riverside. */
export function marketRow(b: Brush): void {
  b.block('#b9543a', -34, 0, 60, 34, 18);
  b.shape('#ffdf9e', [
    [-28, 0],
    [-28, -13],
    [-14, -13],
    [-14, 0],
  ]);
  b.shape('#ffdf9e', [
    [6, 0],
    [6, -13],
    [20, -13],
    [20, 0],
  ]);
  b.shape('#5b3328', [
    [-10, 0],
    [-10, -15],
    [2, -15],
    [2, 0],
  ]);
  for (let k = 0; k < 8; k += 1) {
    const x = -38 + k * 8.5;
    const colour = k % 2 === 0 ? '#fff6e6' : '#e8a22c';
    b.shape(colour, [
      [x + 3, -29],
      [x + 11.5, -29],
      [x + 8.5, -17],
      [x, -17],
    ]);
    b.oval(colour, [x + 4.25, -17], 4.25, 3);
  }
  b.path('#f0761d', (c) => {
    c.moveTo(-20, -44);
    c.bezierCurveTo(-14, -66, 18, -92, 32, -88);
    c.bezierCurveTo(44, -82, 30, -54, 6, -40);
    c.bezierCurveTo(-8, -34, -24, -36, -20, -44);
  });
  b.line('#c4551f', 1.8, [
    [2, -58],
    [9, -52],
  ]);
  b.line('#c4551f', 1.8, [
    [14, -70],
    [22, -63],
  ]);
  b.line('#c4551f', 1.8, [
    [-8, -48],
    [-3, -43],
  ]);
  for (const [x, y] of [
    [36, -106],
    [47, -98],
    [51, -86],
  ] as readonly Point[])
    b.line('#4f9a45', 6, [
      [31, -86],
      [(31 + x) / 2 + 2, (-86 + y) / 2 - 3],
      [x, y],
    ]);
  b.snow(
    [
      [-16, -47],
      [-6, -61],
      [10, -76],
      [24, -87],
    ],
    3.6,
  );
}

/** A glass tower with a clock, and its window cleaner's cradle hanging by one rope. */
export function towerQuay(b: Brush): void {
  b.block('#d8d2c4', -30, 0, 54, 14, 18);
  b.block('#7fb9d6', -22, -14, 36, 82, 16);
  b.windows(-20, -72, 32, 56, 5, 9, 0.7);
  b.oval('#0d1730', [-4, -83], 11.5, 11.5);
  b.oval('#fffaf0', [-4, -83], 9.4, 9.4);
  b.line('#0d1730', 2, [
    [-4, -83],
    [-4, -89],
  ]);
  b.line('#0d1730', 2, [
    [-4, -83],
    [1, -81],
  ]);
  b.line('#3a4356', 1.4, [
    [-24, -98],
    [-24, -54],
  ]);
  b.line('#3a4356', 1.4, [
    [2, -98],
    [2, -34],
  ]);
  b.shape('#e8542f', [
    [-28, -56],
    [4, -34],
    [1, -27],
    [-31, -49],
  ]);
  b.oval('#4d4a55', [-17, -54], 5, 5);
  b.shape('#4d4a55', [
    [-21, -57],
    [-20, -63],
    [-16, -58],
  ]);
  b.shape('#4d4a55', [
    [-16, -58],
    [-13, -62],
    [-12, -55],
  ]);
  b.line('#a9b2c4', 4, [
    [-6, -39],
    [2, -45],
    [6, -53],
  ]);
}

/** The ring road's own monument: a traffic cone the size of a church, and the bus that hit it. */
export function ringRoad(b: Brush): void {
  b.shape(
    '#e9641f',
    [
      [-34, 0],
      [34, 0],
      [40, -6],
      [-26, -6],
    ],
    0.75,
  );
  b.shape('#f47a24', [
    [-22, -5],
    [22, -5],
    [6, -100],
    [-6, -100],
  ]);
  b.shape(
    '#f47a24',
    [
      [8, -5],
      [22, -5],
      [6, -100],
      [2, -100],
    ],
    0.72,
  );
  b.shape('#ffffff', [
    [-17.6, -31],
    [17.6, -31],
    [14, -51],
    [-14, -51],
  ]);
  b.shape('#ffffff', [
    [-11, -70],
    [11, -70],
    [8.4, -85],
    [-8.4, -85],
  ]);
  b.shape(
    '#ffffff',
    [
      [7, -31],
      [17.6, -31],
      [14, -51],
      [5.6, -51],
    ],
    0.74,
  );
  b.snow(
    [
      [-6, -100],
      [6, -100],
    ],
    4,
  );
  b.block('#e2b62b', 6, 2, 42, 20, 9, '#f2cf55');
  b.windows(8, -16, 38, 9, 5, 1, 1);
  b.oval('#20293c', [16, 2], 4.4, 4.4);
  b.oval('#20293c', [38, 2], 4.4, 4.4);
}

/** Silk Walk: more shopping bags than one raccoon should carry, stacked on tiptoe. */
export function silkWalk(b: Brush): void {
  const bag = (
    colour: string,
    x: number,
    foot: number,
    w: number,
    h: number,
    lean: number,
  ): void => {
    b.shape(
      colour,
      [
        [x + w, foot],
        [x + w + 7, foot - 5],
        [x + w + 7 + lean, foot - h - 5],
        [x + w + lean, foot - h],
      ],
      0.7,
    );
    b.shape(colour, [
      [x, foot],
      [x + w, foot],
      [x + w + lean, foot - h],
      [x + lean, foot - h],
    ]);
    b.line('#fff6ea', 1.8, [
      [x + w * 0.3 + lean, foot - h],
      [x + w * 0.36 + lean, foot - h - 8],
      [x + w * 0.64 + lean, foot - h - 8],
      [x + w * 0.7 + lean, foot - h],
    ]);
  };
  bag('#d94f86', -28, 0, 44, 40, 2);
  b.path('#fff6ea', (c) => {
    c.moveTo(-6, -14);
    c.bezierCurveTo(-22, -26, -12, -34, -6, -26);
    c.bezierCurveTo(0, -34, 10, -26, -6, -14);
  });
  bag('#2f9d8f', -18, -42, 32, 28, -4);
  b.shape('#ffe08a', [
    [-10, -50],
    [8, -50],
    [7, -58],
    [-11, -58],
  ]);
  bag('#f2b134', -14, -72, 22, 20, 5);
  b.snow(
    [
      [-24, -41],
      [-18, -41],
    ],
    3.4,
  );
  b.snow(
    [
      [16, -41],
      [21, -44],
    ],
    3.4,
  );
}

/** Lampside: a street lamp so cool it wears its glasses at night. */
export function lampside(b: Brush): void {
  b.shape('#2b2540', [
    [-13, 0],
    [15, 0],
    [11, -8],
    [-9, -8],
  ]);
  b.line('#2b2540', 6, [
    [1, -6],
    [1, -60],
  ]);
  b.line('#6b5aa0', 1.8, [
    [-0.6, -8],
    [-0.6, -58],
  ]);
  b.lamp('#c792ff', [1, -80], 21);
  b.oval('#f4e6ff', [1, -80], 18.5, 18.5, 1.05);
  b.shape('#161226', [
    [-22, -89],
    [24, -89],
    [24, -86],
    [20, -76],
    [8, -74],
    [3, -84],
    [-1, -84],
    [-6, -74],
    [-18, -76],
    [-22, -86],
  ]);
  b.line('#8f7bd0', 1.8, [
    [-15, -86],
    [-11, -79],
  ]);
  b.line('#8f7bd0', 1.8, [
    [9, -86],
    [13, -79],
  ]);
  b.line('#5a3f86', 2.2, [
    [-6, -68],
    [2, -66],
    [9, -69],
  ]);
  b.shape('#2b2540', [
    [-14, -98],
    [16, -98],
    [9, -107],
    [-7, -107],
  ]);
  b.snow(
    [
      [-9, -106.5],
      [11, -106.5],
    ],
    4,
  );
  b.line('#e5389a', 3.4, [
    [14, -28],
    [32, -50],
    [14, -50],
    [23, -39],
    [23, -26],
  ]);
}

/** The Old Lanes: a warehouse older than its own walls, and a sofa on the hoist for ever. */
export function oldLanes(b: Brush): void {
  b.shape(
    '#a34f36',
    [
      [20, 0],
      [34, -7],
      [41, -68],
      [27, -61],
    ],
    0.62,
  );
  b.shape('#a34f36', [
    [-26, 0],
    [20, 0],
    [27, -61],
    [-17, -66],
  ]);
  b.shape(
    '#6d3b2e',
    [
      [27, -61],
      [41, -68],
      [24, -95],
      [7, -90],
    ],
    0.8,
  );
  b.shape('#a34f36', [
    [-17, -66],
    [27, -61],
    [7, -90],
  ]);
  b.shape('#ffd27a', [
    [-3, -70],
    [7, -69],
    [8, -79],
    [-1, -80],
  ]);
  b.windows(-16, -56, 14, 40, 1, 3, 0.8);
  b.windows(6, -52, 14, 38, 1, 3, 0.8);
  b.shape('#3a2620', [
    [-7, 0],
    [5, 0],
    [6, -17],
    [-6, -17],
  ]);
  b.line('#3a2620', 4.4, [
    [4, -84],
    [-37, -91],
  ]);
  b.line('#3a2620', 1.6, [
    [-34, -90],
    [-34, -52],
  ]);
  b.path('#3f8f7a', (c) => {
    c.roundRect(-49, -50, 30, 13, 5);
    c.roundRect(-52, -43, 8, 15, 4);
    c.roundRect(-24, -43, 8, 15, 4);
    c.rect(-46, -40, 24, 11);
  });
  b.snow(
    [
      [-16, -67],
      [7, -91],
      [22, -94],
    ],
    4,
  );
  b.snow(
    [
      [-46, -50],
      [-23, -50],
    ],
    3.4,
  );
}
