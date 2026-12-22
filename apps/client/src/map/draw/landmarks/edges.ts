/** The landmarks of the city's edges. */

import type { Brush } from './brush.ts';

/** The Green: the boats are bathtubs, and the duck is the captain. */
export function theGreen(b: Brush): void {
  b.oval(b.palette.snowy ? '#2f6f92' : '#58b4d6', [0, -3], 48, 13);
  b.oval('#ffffff', [0, -5], 37, 6, 0.86);
  b.line('#7b5a3d', 2.6, [
    [-18, -28],
    [-18, -100],
  ]);
  b.path('#fff3dc', (c) => {
    c.moveTo(-15, -98);
    c.quadraticCurveTo(16, -84, 17, -58);
    c.lineTo(-15, -50);
  });
  for (const y of [-88, -76, -64])
    b.line('#e0584a', 3, [
      [-14, y],
      [y === -88 ? 0 : 11, y + 3],
    ]);
  b.path('#f5c531', (c) => {
    c.ellipse(9, -34, 19, 14, 0, 0, Math.PI * 2);
    c.ellipse(21, -55, 11.5, 11.5, 0, 0, Math.PI * 2);
  });
  b.shape('#ef7d22', [
    [30, -56],
    [43, -52],
    [30, -48],
  ]);
  b.oval('#0d1730', [24, -58], 2.2, 2.2);
  b.path('#ffffff', (c) => {
    c.moveTo(-38, -34);
    c.lineTo(38, -34);
    c.bezierCurveTo(38, -8, 24, -5, 14, -5);
    c.lineTo(-14, -5);
    c.bezierCurveTo(-28, -5, -38, -10, -38, -34);
  });
  b.path(
    '#ffffff',
    (c) => {
      c.moveTo(16, -34);
      c.lineTo(38, -34);
      c.bezierCurveTo(38, -8, 24, -5, 14, -5);
      c.lineTo(4, -5);
      c.bezierCurveTo(14, -10, 17, -20, 16, -34);
    },
    0.8,
  );
  b.line('#dfe6ee', 5, [
    [-39, -34],
    [39, -34],
  ]);
  b.line('#8a95a8', 3.4, [
    [-34, -34],
    [-34, -44],
    [-27, -44],
  ]);
}

/** The Waterfront: the harbour beacon, and the gull that has taken it, with somebody's chips. */
export function waterfront(b: Brush): void {
  b.shape(
    '#8d8a86',
    [
      [-28, 0],
      [30, 0],
      [22, -12],
      [-20, -12],
    ],
    0.9,
  );
  const stripe = (from: number, to: number, colour: string): void => {
    const half = (y: number): number => 13 - y * 0.1;
    b.shape(colour, [
      [-half(from), -12 - from],
      [half(from), -12 - from],
      [half(to), -12 - to],
      [-half(to), -12 - to],
    ]);
    b.shape(
      colour,
      [
        [half(from) * 0.4, -12 - from],
        [half(from), -12 - from],
        [half(to), -12 - to],
        [half(to) * 0.4, -12 - to],
      ],
      0.72,
    );
  };
  stripe(0, 14, '#d8392f');
  stripe(14, 27, '#fff8ee');
  stripe(27, 40, '#d8392f');
  b.lamp('#ffd76a', [0, -57], 7);
  b.line('#2a3448', 3, [
    [-13, -52],
    [13, -52],
  ]);
  b.path('#ffffff', (c) => {
    c.moveTo(-34, -72);
    c.bezierCurveTo(-20, -86, 0, -86, 9, -92);
    c.bezierCurveTo(12, -108, 32, -106, 30, -92);
    c.bezierCurveTo(30, -76, 14, -62, -6, -64);
    c.bezierCurveTo(-16, -65, -22, -70, -34, -72);
  });
  b.path('#9aa6b8', (c) => {
    c.moveTo(-38, -74);
    c.bezierCurveTo(-22, -84, -4, -82, 6, -80);
    c.bezierCurveTo(2, -68, -16, -68, -38, -74);
  });
  b.shape('#f0a020', [
    [29, -97],
    [43, -90],
    [29, -88],
  ]);
  b.oval('#0d1730', [23, -97], 2.3, 2.3);
  b.line('#f0a020', 2.4, [
    [-4, -64],
    [-4, -58],
  ]);
  b.line('#f0a020', 2.4, [
    [5, -65],
    [5, -58],
  ]);
  b.shape('#e0584a', [
    [36, -90],
    [48, -90],
    [42, -74],
  ]);
  b.line('#ffd76a', 2.4, [
    [38, -90],
    [36, -98],
  ]);
  b.line('#ffd76a', 2.4, [
    [42, -90],
    [42, -100],
  ]);
  b.line('#ffd76a', 2.4, [
    [46, -90],
    [48, -97],
  ]);
}

/** Larkhill: a family house, and the hedge somebody has let their teenager cut. */
export function larkhill(b: Brush): void {
  b.shape('#efe0c4', [
    [-44, 0],
    [-4, 0],
    [-4, -26],
    [-44, -26],
  ]);
  b.shape('#efe0c4', [
    [-44, -26],
    [-4, -26],
    [-24, -46],
  ]);
  b.shape('#b5533c', [
    [-24, -52],
    [-49, -27],
    [-44, -23],
    [-24, -43],
    [-4, -23],
    [1, -27],
  ]);
  b.block('#8a4634', -40, -38, 7, 14, 4);
  b.shape('#7a4a34', [
    [-29, 0],
    [-19, 0],
    [-19, -15],
    [-29, -15],
  ]);
  b.windows(-42, -19, 11, 10, 1, 1, 1);
  b.windows(-17, -19, 11, 10, 1, 1, 1);
  b.snow(
    [
      [-46, -29],
      [-24, -51],
      [-2, -29],
    ],
    4.6,
  );
  const leaf = '#3f8a4c';
  b.path(leaf, (c) => {
    c.roundRect(4, -40, 34, 40, 12);
    c.ellipse(21, -58, 20, 19, 0, 0, Math.PI * 2);
  });
  b.shape(leaf, [
    [3, -66],
    [4, -90],
    [18, -75],
  ]);
  b.shape(leaf, [
    [24, -75],
    [38, -90],
    [39, -66],
  ]);
  b.path('#2a6138', (c) => {
    c.ellipse(12, -60, 8, 5.4, -0.3, 0, Math.PI * 2);
    c.ellipse(30, -60, 8, 5.4, 0.3, 0, Math.PI * 2);
  });
  b.oval('#ffffff', [13, -60], 2.4, 2.4);
  b.oval('#ffffff', [29, -60], 2.4, 2.4);
  b.oval('#0d1730', [21, -49], 3.6, 2.8);
  b.line(leaf, 9, [
    [38, -8],
    [48, -18],
    [48, -36],
  ]);
  b.line('#2a6138', 3, [
    [44, -20],
    [52, -20],
  ]);
  b.line('#2a6138', 3, [
    [44, -29],
    [52, -29],
  ]);
  b.snow(
    [
      [6, -84],
      [9, -78],
    ],
    3.6,
  );
  b.snow(
    [
      [14, -76.5],
      [28, -76.5],
    ],
    4.4,
  );
  b.snow(
    [
      [36, -84],
      [34, -78],
    ],
    3.6,
  );
}

/** Hillcrest: the view was worth it. The stairs were not. */
export function hillcrest(b: Brush): void {
  b.path('#8b97a6', (c) => {
    c.moveTo(-42, 0);
    c.lineTo(-27, -24);
    c.lineTo(-24, -52);
    c.lineTo(-12, -62);
    c.lineTo(28, -62);
    c.lineTo(32, -36);
    c.lineTo(44, 0);
  });
  b.shape(
    '#8b97a6',
    [
      [8, 0],
      [14, -36],
      [10, -62],
      [28, -62],
      [32, -36],
      [44, 0],
    ],
    0.72,
  );
  b.line('#fff6e6', 4, [
    [-24, -1],
    [20, -11],
    [-19, -23],
    [22, -34],
    [-16, -46],
    [6, -58],
  ]);
  b.block('#f4f1ea', -30, -62, 62, 22, 14);
  b.shape(
    '#ffd98c',
    [
      [-26, -65],
      [4, -65],
      [4, -80],
      [-26, -80],
    ],
    1,
  );
  b.shape('#7fb9d6', [
    [8, -65],
    [29, -65],
    [29, -80],
    [8, -80],
  ]);
  b.shape('#ffffff', [
    [-37, -83],
    [36, -83],
    [46, -89],
    [-27, -89],
  ]);
  b.line('#2a3448', 2, [
    [20, -89],
    [15, -96],
  ]);
  b.line('#2a3448', 2, [
    [20, -89],
    [25, -96],
  ]);
  b.line('#2a3448', 5, [
    [11, -94],
    [33, -104],
  ]);
  b.snow(
    [
      [-30, -87],
      [38, -87],
    ],
    4.2,
  );
  b.snow(
    [
      [-39, -4],
      [-27, -24],
    ],
    3.6,
  );
}

/** Linden Gate: gold gates, velvet rope, and what they were put up to protect. */
export function lindenGate(b: Brush): void {
  const pillar = (x: number): void => {
    b.block('#e6dcc6', x, 0, 15, 58, 9);
    b.block('#f4ecd9', x - 3, -58, 21, 6, 10);
    b.shape('#8d99a8', [
      [x + 1, -66],
      [x + 15, -66],
      [x + 17, -84],
      [x - 1, -84],
    ]);
    b.shape(
      '#8d99a8',
      [
        [x + 10, -66],
        [x + 15, -66],
        [x + 17, -84],
        [x + 11, -84],
      ],
      0.72,
    );
    b.oval('#b9c4d0', [x + 8, -85], 11, 3.6);
    b.line('#b9c4d0', 2.4, [
      [x + 5, -88],
      [x + 11, -88],
    ]);
    b.snow(
      [
        [x, -87.5],
        [x + 16, -87.5],
      ],
      3.8,
    );
  };
  pillar(-46);
  for (let k = 0; k < 7; k += 1) {
    const x = -22 + k * 7.4;
    const top = -40 - Math.sin((k / 6) * Math.PI) * 18;
    b.line('#e0a526', 2.8, [
      [x, 0],
      [x, top],
    ]);
    b.oval('#ffd34f', [x, top - 1], 2.6, 3.6);
  }
  b.line('#e0a526', 3.2, [
    [-26, -9],
    [27, -9],
  ]);
  b.line('#e0a526', 3.2, [
    [-26, -32],
    [27, -32],
  ]);
  b.oval('#ffd34f', [0.5, -26], 9, 9);
  b.shape('#ffd34f', [
    [-8, -30],
    [-7, -41],
    [0, -34],
  ]);
  b.shape('#ffd34f', [
    [1, -34],
    [8, -41],
    [9, -30],
  ]);
  b.oval('#8a5a10', [-3, -27], 2, 2);
  b.oval('#8a5a10', [4, -27], 2, 2);
  pillar(28);
}

/** Airport Edge: a control tower that has heard enough, and a plane with a question. */
export function airportEdge(b: Brush): void {
  b.block('#cfd6de', -26, 0, 52, 11, 14);
  b.shape('#eef1f4', [
    [-12, -11],
    [12, -11],
    [8, -62],
    [-8, -62],
  ]);
  b.shape(
    '#eef1f4',
    [
      [3, -11],
      [12, -11],
      [8, -62],
      [2, -62],
    ],
    0.74,
  );
  b.shape('#3f7fa8', [
    [-20, -64],
    [20, -64],
    [26, -84],
    [-26, -84],
  ]);
  b.shape(
    '#a5dcf2',
    [
      [-17, -67],
      [-2, -67],
      [-3, -81],
      [-21, -81],
    ],
    b.palette.light.night > 0.4 ? 1.3 : 1,
  );
  b.shape('#ffffff', [
    [-28, -84],
    [28, -84],
    [20, -92],
    [-20, -92],
  ]);
  b.ctx.lineWidth = 5;
  b.ctx.strokeStyle = b.palette.light.night > 0.5 ? '#a5344a' : b.palette.lit('#e0442f');
  b.ctx.beginPath();
  b.ctx.arc(0, -80, 29, Math.PI * 1.04, Math.PI * 1.96);
  b.ctx.stroke();
  b.oval('#e0442f', [-28, -73], 7, 11.5);
  b.oval('#e0442f', [28, -73], 7, 11.5, 0.8);
  b.snow(
    [
      [-18, -92],
      [18, -92],
    ],
    3.6,
  );
  /* The plane, climbing past the window with its nose in the air. */
  b.ctx.save();
  b.ctx.translate(38, -26);
  b.ctx.rotate(-0.5);
  b.shape('#2467b8', [
    [-19, -1],
    [-26, -15],
    [-19, -15],
    [-10, -3],
  ]);
  b.path('#ffffff', (c) => {
    c.roundRect(-22, -5, 42, 10, [4, 9, 6, 4]);
  });
  b.shape('#2467b8', [
    [-2, 1],
    [-12, 15],
    [-5, 15],
    [9, 1],
  ]);
  for (const x of [-10, -4, 2, 8]) b.oval('#54708c', [x, -1.6], 1.3, 1.5);
  b.ctx.restore();
}

/** Glasswharf: the food hall, and the one fork big enough for it. */
export function glasswharf(b: Brush): void {
  b.path(
    '#6fc3cc',
    (c) => {
      c.moveTo(24, 0);
      c.lineTo(38, -8);
      c.lineTo(38, -30);
      c.quadraticCurveTo(26, -52, 10, -50);
      c.lineTo(24, -24);
    },
    0.66,
  );
  b.path('#8fd8dd', (c) => {
    c.moveTo(-42, 0);
    c.lineTo(-42, -22);
    c.bezierCurveTo(-34, -50, 16, -50, 24, -22);
    c.lineTo(24, 0);
  });
  for (const x of [-28, -9, 10])
    b.line('#ffffff', 2.2, [
      [x, 0],
      [x, x === -9 ? -42 : -36],
    ]);
  b.line('#ffffff', 2.2, [
    [-42, -20],
    [24, -20],
  ]);
  b.shape('#ffd98c', [
    [-17, 0],
    [-1, 0],
    [-1, -15],
    [-17, -15],
  ]);
  b.snow(
    [
      [-34, -33],
      [-20, -41],
      [0, -42],
    ],
    4.4,
  );
  b.line('#aab4c6', 7, [
    [8, -30],
    [23, -74],
  ]);
  b.shape('#c3ccda', [
    [13, -78],
    [36, -70],
    [33, -62],
    [17, -67],
  ]);
  for (const k of [0, 1, 2, 3])
    b.line('#c3ccda', 3.4, [
      [14.5 + k * 6.6, -76 + k * 2.3],
      [22 + k * 6.6, -98 + k * 2.3],
    ]);
  b.oval('#9a4a2b', [31, -92], 11, 10.4);
  b.oval('#c25a34', [28, -95], 5.4, 4.4);
}
