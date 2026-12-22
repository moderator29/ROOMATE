/**
 * Small tech: cables, chargers, things with batteries and things you hold.
 * No maker's mark but the flat's own. Metres, standing on zero, front to +z.
 */

import type { BufferGeometry } from 'three';
import { GOODS_TONE as T } from '@roomate/content';
import { type At, block, cut, flat, hoop, PROUD, roundedRect, roundel, set } from './form.ts';
import {
  bar,
  board,
  box,
  coil,
  drum,
  facing,
  laid,
  patch,
  stuck,
  token,
  turned,
  wire,
} from './kit.ts';
import { glass, glow, gloss, type GoodsMaker, matte, type Piece, print } from './piece.ts';

const chargingCable: GoodsMaker = (fine, [flex = T.tomato, plug = T.white]) => [
  matte(flex, coil(fine, 0.05, 3, 0.004, [0, 0, 0])),
  matte(T.black, box(fine, [0.018, 0.026, 0.02], 0.004, [0.05, 0.013, 0])),
  matte(
    flex,
    wire(
      fine,
      [
        [0.02, 0.014, 0.046],
        [0.05, 0.012, 0.064],
        [0.085, 0.008, 0.06],
      ],
      0.004,
      6,
    ),
  ),
  gloss(plug, box(fine, [0.03, 0.013, 0.022], 0.004, [0.1, 0.0075, 0.056])),
  gloss(T.steel, box(fine, [0.018, 0.007, 0.014], 0.002, [0.122, 0.0075, 0.054])),
];

const wallCharger: GoodsMaker = (fine, [body = T.white, flex = T.cobalt]) => [
  gloss(body, block([0.056, 0.062, 0.05], 0.01, [0, 0.031, 0], fine)),
  matte(T.black, box(fine, [0.018, 0.007, 0.004], 0.002, [0, 0.022, 0.0245])),
  glow(T.leafLight, box(false, [0.005, 0.005, 0.002], 0, [0, 0.05, 0.0255])),
  ...[-0.012, 0.012].map((x) =>
    gloss(T.brass, bar(fine, [x, 0.036, -0.024], [x, 0.036, -0.046], 0.0032, 7)),
  ),
  matte(flex, coil(fine, 0.032, 2, 0.0035, [0.076, 0, 0])),
  gloss(body, box(fine, [0.02, 0.01, 0.014], 0.003, [0.076, 0.005, 0.045])),
];

const powerBank: GoodsMaker = (fine, [body = T.cobalt, trim = T.black]) => [
  gloss(body, block([0.082, 0.15, 0.028], 0.012, [0, 0.075, 0], fine)),
  gloss(trim, box(fine, [0.05, 0.008, 0.016], 0.003, [0, 0.149, 0])),
  ...[0, 1, 2, 3].map((i) =>
    glow(
      i < 1 ? T.lemon : T.graphite,
      box(false, [0.007, 0.004, 0.002], 0, [-0.02 + i * 0.013, 0.13, 0.0142]),
    ),
  ),
  stuck('battery', 0.05, 0.075, [0, 0.07, 0.014], T.paper),
];

const extensionLead: GoodsMaker = (fine, [body = T.white, flex = T.tomato]) => {
  const long = 0.27;
  const sockets = [0, 1, 2, 3].flatMap((i): Piece[] => {
    const x = -0.088 + i * 0.058;
    return [
      gloss(
        T.stone,
        laid(token(fine, 0.0215, 0.0215, 0.003, 0.0008, 18), 0.0365).translate(x, 0, 0),
      ),
      ...(fine ? [-0.007, 0.007] : []).map((dx) =>
        matte(T.black, laid(token(false, 0.003, 0.003, 0.002, 0), 0.038).translate(x + dx, 0, 0)),
      ),
    ];
  });
  return [
    gloss(body, block([long, 0.036, 0.06], 0.01, [0, 0.018, 0], fine)),
    ...sockets,
    glow(T.tomato, box(fine, [0.014, 0.004, 0.022], 0.001, [0.121, 0.0365, 0])),
    matte(
      flex,
      wire(
        fine,
        [
          [-long / 2, 0.016, 0],
          [-0.165, 0.008, 0.01],
          [-0.155, 0.006, 0.07],
          [-0.05, 0.006, 0.082],
          [0.03, 0.006, 0.07],
        ],
        0.0052,
        18,
      ),
    ),
    gloss(body, box(fine, [0.034, 0.026, 0.028], 0.006, [0.045, 0.013, 0.07])),
  ];
};

const batteries: GoodsMaker = (fine, [body = T.black, top = T.copper]) => {
  const one = (x: number, z: number): Piece[] => [
    gloss(body, drum(fine, 0.0165, 0.07, 0.002, { near: 16, far: 7 }).translate(x, 0, z)),
    gloss(top, drum(fine, 0.0167, 0.02, 0.002, { near: 16, far: 7 }).translate(x, 0.07, z)),
    ...(fine
      ? [gloss(T.steel, drum(true, 0.006, 0.006, 0.001, { near: 10 }).translate(x, 0.09, z))]
      : []),
  ];
  return [
    ...[-0.052, -0.0173, 0.0173, 0.052].flatMap((x) => one(x, 0)),
    matte(T.paper, box(fine, [0.142, 0.034, 0.038], 0.004, [0, 0.036, 0])),
    stuck('battery', 0.022, 0.032, [-0.04, 0.036, 0.0192], T.lemon),
    stuck('memory', 0.05, 0.025, [0.03, 0.036, 0.0192], T.lemon),
  ];
};

/** A torch lying down, or standing: a head, a knurled grip, a button. */
function torchParts(fine: boolean, body: string, ring: string, long: number): Piece[] {
  return [
    gloss(
      body,
      turned(
        fine,
        [
          [0, 0],
          [0.018, 0, 0.004],
          [0.019, long * 0.62],
          [0.031, long * 0.78, 0.01],
          [0.032, long, 0.003],
          [0.027, long],
          [0.024, long - 0.006],
        ],
        { near: 20, far: 9 },
      ),
    ),
    ...(fine ? [gloss(ring, hoop(0.0195, 0.0028, long * 0.16, 18, 4))] : []),
    gloss(ring, hoop(0.0195, 0.0028, long * 0.56, fine ? 18 : 8, 4)),
    gloss(ring, hoop(0.0318, 0.003, long * 0.96, fine ? 20 : 8, 4)),
    glow(
      T.bulb,
      turned(
        fine,
        [
          [0.0255, long - 0.005],
          [0, long - 0.002],
        ],
        { near: 16, far: 7 },
      ),
    ),
    gloss(T.tomato, box(fine, [0.012, 0.02, 0.008], 0.003, [0, long * 0.42, 0.019])),
  ];
}

const handTorch: GoodsMaker = (fine, [body = T.mustard, ring = T.black]) =>
  torchParts(fine, body, ring, 0.2).map((piece) => ({
    ...piece,
    shape: set(piece.shape, [0.09, 0.033, 0], [0, 0, Math.PI / 2 - 0.02]).rotateY(Math.PI),
  }));

const headTorch: GoodsMaker = (fine, [strap = T.tomato, body = T.black]) => {
  const band = turned(
    fine,
    [
      [0.078, 0],
      [0.079, 0.012],
      [0.078, 0.03],
      [0.074, 0.03],
      [0.074, 0],
      [0.078, 0],
    ],
    { deep: 1.15, near: 30, far: 12, ease: 0 },
  );
  return [
    matte(strap, band),
    gloss(body, block([0.056, 0.044, 0.026], 0.009, [0, 0.022, 0.098], fine)),
    gloss(
      T.steel,
      facing(
        turned(
          fine,
          [
            [0.018, 0],
            [0.019, 0.007],
            [0.015, 0.008],
            [0.013, 0.004],
          ],
          { near: 18 },
        ),
        [0, 0.023, 0.109],
      ),
    ),
    glow(T.bulb, roundel(0.0145, fine ? 16 : 7, [0, 0.023, 0.1145])),
    gloss(T.mustard, box(fine, [0.014, 0.006, 0.012], 0.002, [0.012, 0.046, 0.098])),
  ];
};

/** A fan's caged head, facing +z, its middle at `at`. */
export function fanHead(fine: boolean, r: number, cage: string, blades: string, at: At): Piece[] {
  const place = (shape: BufferGeometry): BufferGeometry => shape.translate(...at);
  const ring = (k: number, z: number, thick: number): BufferGeometry =>
    set(hoop(k, thick, 0, fine ? 22 : 9, fine ? 4 : 3), [0, 0, z], [Math.PI / 2, 0, 0]);
  const n = fine ? 14 : 6;
  const spokes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return wire(
      fine,
      [
        [s * r * 0.2, c * r * 0.2, r * 0.36],
        [s * r * 0.7, c * r * 0.7, r * 0.3],
        [s * r, c * r, 0],
      ],
      r * 0.012,
      fine ? 3 : 1,
    );
  });
  const vanes = [0, 1, 2, 3].map((i) => {
    const blade = cut(
      [
        [-0.04, 0.1],
        [0.16, 0.14],
        [0.34, 0.5],
        [0.24, 0.82],
        [-0.06, 0.88],
        [-0.2, 0.55],
      ].map(([x, y]) => [(x ?? 0) * r, (y ?? 0) * r]),
      r * 0.03,
      r * 0.008,
      fine,
    );
    return blade.rotateY(0.42).rotateZ((i * Math.PI) / 2);
  });
  return [
    ...vanes.map((shape) => gloss(blades, place(shape))),
    ...spokes.map((shape) => gloss(cage, place(shape))),
    gloss(cage, place(ring(r, 0, r * 0.035))),
    ...(fine ? [gloss(cage, place(ring(r * 0.62, r * 0.31, r * 0.014)))] : []),
    /* The shaft the blades turn on. */
    ...(fine
      ? [gloss(blades, place(bar(true, [0, 0, -r * 0.14], [0, 0, r * 0.34], r * 0.07, 5)))]
      : []),
    gloss(
      blades,
      place(facing(drum(fine, r * 0.2, r * 0.08, r * 0.02, { near: 14 }), [0, 0, r * 0.33])),
    ),
    gloss(
      cage,
      place(
        facing(
          turned(
            fine,
            [
              [0, 0],
              [r * 0.2, 0, r * 0.05],
              [r * 0.3, r * 0.4],
              [0, r * 0.4],
            ],
            { near: 16, far: 6 },
          ),
          [0, 0, -r * 0.5],
        ),
      ),
    ),
  ];
}

const deskFan: GoodsMaker = (fine, [body = T.teal, blades = T.white]) => [
  ...fanHead(fine, 0.08, body, blades, [0, 0.13, 0]),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.055, 0, 0.006],
        [0.05, 0.016, 0.008],
        [0.012, 0.026, 0.01],
        [0.009, 0.124],
        [0, 0.124],
      ],
      { near: 22 },
    ).translate(0, 0, -0.02),
  ),
];

const wiredHeadphones: GoodsMaker = (fine, [bud = T.white, flex = T.tomato]) => [
  matte(flex, coil(fine, 0.042, 3, 0.0024, [0, 0, 0], 0.8)),
  ...[-1, 1].flatMap((side): Piece[] => [
    matte(
      flex,
      wire(
        fine,
        [
          [side * 0.01, 0.014, 0.036],
          [side * 0.03, 0.012, 0.062],
          [side * 0.052, 0.024, 0.058],
        ],
        0.0024,
        6,
      ),
    ),
    gloss(
      bud,
      set(
        turned(
          fine,
          [
            [0, 0],
            [0.008, 0.002, 0.003],
            [0.013, 0.014, 0.004],
            [0.008, 0.02, 0.003],
            [0, 0.021],
          ],
          { near: 14, far: 6 },
        ),
        [side * 0.056, 0.014, 0.06],
        [0.5, 0, side * -0.8],
      ),
    ),
    matte(
      T.black,
      set(
        turned(
          fine,
          [
            [0.005, 0.02],
            [0.0085, 0.025, 0.003],
            [0, 0.031],
          ],
          { near: 10, far: 5 },
        ),
        [side * 0.056, 0.014, 0.06],
        [0.5, 0, side * -0.8],
      ),
    ),
  ]),
  gloss(T.brass, bar(fine, [0.03, 0.02, -0.036], [0.062, 0.018, -0.05], 0.003, 7)),
  matte(T.black, bar(fine, [0.01, 0.021, -0.028], [0.034, 0.02, -0.038], 0.005, 7)),
];

const earbuds: GoodsMaker = (fine, [shell = T.white, accent = T.leafLight]) => {
  const lid = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.032, -0.026], [-1.15, 0, 0]);
  return [
    gloss(shell, block([0.084, 0.034, 0.056], 0.014, [0, 0.017, 0], fine)),
    matte(T.graphite, box(fine, [0.07, 0.002, 0.042], 0.001, [0, 0.0342, 0])),
    gloss(shell, lid(block([0.084, 0.018, 0.056], 0.008, [0, 0.009, 0.028], fine))),
    glow(accent, box(false, [0.006, 0.004, 0.002], 0, [0, 0.022, 0.0282])),
    ...[-1, 1].flatMap((side): Piece[] => [
      gloss(
        shell,
        turned(
          fine,
          [
            [0, 0],
            [0.01, 0.002, 0.005],
            [0.011, 0.012, 0.005],
            [0, 0.017],
          ],
          { near: 14, far: 6 },
        ).translate(side * 0.018, 0.036, 0.004),
      ),
      gloss(shell, box(fine, [0.008, 0.02, 0.008], 0.003, [side * 0.022, 0.042, -0.006])),
    ]),
  ];
};

const overEar: GoodsMaker = (fine, [shell = T.brick, pads = T.black]) => {
  const cup = (side: 1 | -1): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry =>
      set(shape, [side * 0.074, 0.048, 0], [0, 0, side * (-Math.PI / 2)]);
    return [
      gloss(
        shell,
        place(
          turned(
            fine,
            [
              [0, 0.026],
              [0.03, 0.026, 0.006],
              [0.042, 0.012, 0.006],
              [0.042, 0],
              [0, 0],
            ].reverse() as [number, number, number?][],
            { deep: 1.0, near: 22, far: 9 },
          ),
        ),
      ),
      matte(
        pads,
        place(
          turned(
            fine,
            [
              [0.018, -0.02],
              [0.034, -0.024, 0.008],
              [0.044, -0.012, 0.01],
              [0.04, 0.001],
            ],
            { near: 22, far: 8 },
          ),
        ),
      ),
      matte(
        T.graphite,
        place(
          turned(
            fine,
            [
              [0, -0.014],
              [0.02, -0.014],
            ],
            { near: 16, far: 7 },
          ),
        ),
      ),
      gloss(T.steel, box(fine, [0.008, 0.05, 0.02], 0.003, [side * 0.088, 0.088, 0])),
    ];
  };
  const bow: At[] = [
    [-0.088, 0.1, 0],
    [-0.08, 0.15, 0],
    [-0.045, 0.185, 0],
    [0, 0.196, 0],
    [0.045, 0.185, 0],
    [0.08, 0.15, 0],
    [0.088, 0.1, 0],
  ];
  return [
    ...cup(1),
    ...cup(-1),
    gloss(shell, wire(fine, bow, 0.0085, 20).scale(1, 1, 1.7)),
    matte(
      pads,
      wire(
        fine,
        [
          [-0.05, 0.17, 0],
          [0, 0.185, 0],
          [0.05, 0.17, 0],
        ],
        0.0085,
        10,
      ).scale(1, 1, 1.8),
    ),
  ];
};

/** A lens pointing at +z: barrel, ring and glass. */
function lens(fine: boolean, r: number, long: number, at: At, trim: string): Piece[] {
  return [
    gloss(
      T.black,
      facing(
        turned(
          fine,
          [
            [r * 0.96, 0],
            [r * 0.96, long * 0.4],
            [r, long * 0.44],
            [r, long, 0.002],
            [r * 0.82, long],
            [r * 0.7, long * 0.7],
          ],
          { near: 24, far: 10 },
        ),
        at,
      ),
    ),
    ...(fine
      ? [
          gloss(
            trim,
            set(
              hoop(r * 0.98, 0.0022, 0, 22, 4),
              [at[0], at[1], at[2] + long * 0.42],
              [Math.PI / 2, 0, 0],
            ),
          ),
        ]
      : []),
    gloss(
      '#2b3a66',
      facing(
        turned(
          fine,
          [
            [r * 0.72, long * 0.7],
            [r * 0.4, long * 0.82],
            [0, long * 0.86],
          ],
          { near: 20, far: 8 },
        ),
        at,
      ),
    ),
  ];
}

const filmCamera: GoodsMaker = (fine, [leather = T.walnut, metal = T.steel]) => [
  gloss(metal, block([0.15, 0.024, 0.05], 0.006, [0, 0.088, 0], fine)),
  matte(leather, block([0.152, 0.06, 0.052], 0.006, [0, 0.047, 0], fine, 1)),
  gloss(metal, block([0.15, 0.018, 0.05], 0.005, [0, 0.009, 0], fine, 1)),
  gloss(
    metal,
    cut(
      [
        [-0.03, 0],
        [0.03, 0],
        [0.018, 0.022],
        [-0.018, 0.022],
      ],
      0.04,
      0.004,
      fine,
    ).translate(0, 0.098, 0),
  ),
  ...lens(fine, 0.029, 0.046, [0, 0.05, 0.024], metal),
  gloss(metal, drum(fine, 0.011, 0.012, 0.002, { near: 16 }).translate(0.05, 0.1, 0)),
  gloss(metal, drum(fine, 0.013, 0.008, 0.002, { near: 16 }).translate(-0.052, 0.1, 0)),
  gloss(T.tomato, drum(fine, 0.005, 0.005, 0.001, { near: 10, far: 5 }).translate(0.05, 0.112, 0)),
  gloss('#1d2740', box(fine, [0.018, 0.012, 0.003], 0.001, [0.05, 0.088, 0.0245])),
  matte(
    leather,
    wire(
      fine,
      [
        [-0.076, 0.085, 0],
        [-0.1, 0.05, 0.02],
        [-0.09, 0.006, 0.06],
        [0, 0.005, 0.09],
        [0.09, 0.006, 0.06],
        [0.1, 0.05, 0.02],
        [0.076, 0.085, 0],
      ],
      0.0042,
      22,
    ),
  ),
];

const digitalCamera: GoodsMaker = (fine, [body = T.black, trim = T.tomato]) => [
  gloss(body, block([0.13, 0.082, 0.04], 0.012, [0, 0.041, 0], fine)),
  gloss(body, block([0.034, 0.08, 0.056], 0.014, [-0.05, 0.04, 0.006], fine)),
  gloss(
    body,
    cut(
      [
        [-0.026, 0],
        [0.026, 0],
        [0.016, 0.022],
        [-0.016, 0.022],
      ],
      0.036,
      0.005,
      fine,
    ).translate(0.012, 0.08, 0),
  ),
  ...lens(fine, 0.032, 0.05, [0.014, 0.042, 0.018], trim),
  gloss(T.steel, drum(fine, 0.009, 0.007, 0.002, { near: 14 }).translate(-0.05, 0.08, 0.012)),
  gloss(trim, drum(fine, 0.012, 0.008, 0.002, { near: 16 }).translate(0.05, 0.081, 0)),
];

const tripod: GoodsMaker = (fine, [body = T.black, trim = T.mustard]) => {
  const top: At = [0, 0.4, 0];
  const legs = [0, 1, 2].flatMap((i): Piece[] => {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const [x, z] = [Math.sin(a) * 0.17, Math.cos(a) * 0.17];
    const mid: At = [x * 0.52, 0.2, z * 0.52];
    return [
      gloss(body, bar(fine, [x * 0.08, 0.4, z * 0.08], mid, 0.011, 8)),
      gloss(T.steel, bar(fine, mid, [x, 0.008, z], 0.0075, 8)),
      gloss(trim, bar(fine, [x * 0.48, 0.216, z * 0.48], [x * 0.56, 0.184, z * 0.56], 0.0135, 8)),
      matte(T.black, bar(fine, [x * 0.98, 0.016, z * 0.98], [x * 1.02, 0, z * 1.02], 0.011, 7)),
    ];
  });
  return [
    ...legs,
    gloss(body, drum(fine, 0.026, 0.036, 0.005, { near: 14 }).translate(0, 0.386, 0)),
    gloss(T.steel, bar(fine, [0, 0.25, 0], [0, 0.47, 0], 0.009, 8)),
    gloss(body, box(fine, [0.05, 0.03, 0.05], 0.007, [top[0], 0.478, 0])),
    gloss(trim, box(fine, [0.06, 0.008, 0.06], 0.003, [0, 0.498, 0])),
    gloss(body, bar(fine, [0, 0.475, -0.02], [0.02, 0.43, -0.13], 0.006, 8, 0.0085)),
  ];
};

const streamingStick: GoodsMaker = (fine, [body = T.plum, remote = T.black]) => [
  gloss(body, laid(board(fine, [0.034, 0.09, 0.014], 0.008, 0.004), 0.007).translate(-0.05, 0, 0)),
  gloss(T.brass, box(fine, [0.014, 0.007, 0.018], 0.001, [-0.05, 0.007, -0.052])),
  gloss(remote, laid(board(fine, [0.042, 0.14, 0.018], 0.014, 0.005), 0.009).translate(0.03, 0, 0)),
  gloss(
    T.graphite,
    laid(token(fine, 0.0145, 0.0145, 0.003, 0.001, 18), 0.0192).translate(0.03, 0, -0.038),
  ),
  gloss(body, laid(token(fine, 0.006, 0.006, 0.003, 0.001, 12), 0.0205).translate(0.03, 0, -0.038)),
  ...[0, 1, 2, 3].map((i) =>
    gloss(
      i === 0 ? T.tomato : T.stone,
      laid(token(fine, 0.0045, 0.0045, 0.003, 0.0006, 8), 0.0185).translate(
        0.021 + (i % 2) * 0.018,
        0,
        -0.004 + Math.floor(i / 2) * 0.02,
      ),
    ),
  ),
];

const gamesController: GoodsMaker = (fine, [shell = T.cobalt, trim = T.black]) => {
  const outline: [number, number][] = [
    [-0.05, 0.034],
    [-0.024, 0.036],
    [0.024, 0.036],
    [0.05, 0.034],
    [0.074, 0.02],
    [0.088, -0.02],
    [0.092, -0.054],
    [0.08, -0.068],
    [0.066, -0.062],
    [0.046, -0.03],
    [0.02, -0.022],
    [-0.02, -0.022],
    [-0.046, -0.03],
    [-0.066, -0.062],
    [-0.08, -0.068],
    [-0.092, -0.054],
    [-0.088, -0.02],
    [-0.074, 0.02],
  ];
  const stick = (x: number, z: number): Piece[] => [
    matte(
      trim,
      turned(
        fine,
        [
          [0.012, 0.034],
          [0.0085, 0.04],
          [0.0085, 0.044],
          [0.013, 0.048, 0.002],
          [0.012, 0.052, 0.002],
          [0, 0.0505],
        ],
        { near: 14, far: 6 },
      ).translate(x, 0, z),
    ),
  ];
  return [
    gloss(shell, laid(cut(outline, 0.036, 0.011, fine), 0.018)),
    ...stick(-0.03, 0.006),
    ...stick(0.03, 0.006),
    matte(trim, box(fine, [0.026, 0.006, 0.009], 0.002, [-0.056, 0.037, -0.014])),
    matte(trim, box(fine, [0.009, 0.006, 0.026], 0.002, [-0.056, 0.0372, -0.014])),
    ...(
      [
        [0, -0.012, T.lemon],
        [0, 0.012, T.leafLight],
        [-0.012, 0, T.sky],
        [0.012, 0, T.tomato],
      ] as const
    ).map(([dx, dz, tone]) =>
      gloss(
        tone,
        drum(fine, 0.0055, 0.006, 0.0015, { near: 10, far: 5 }).translate(
          0.056 + dx,
          0.034,
          -0.014 + dz,
        ),
      ),
    ),
    glow(T.bulb, box(false, [0.014, 0.002, 0.005], 0, [0, 0.0364, -0.022])),
  ];
};

/** A slab of glass on a stand, showing something. */
function slab(
  fine: boolean,
  w: number,
  h: number,
  thick: number,
  shell: string,
  label: 'phone' | 'tablet',
  stand: string,
  corner: number,
): Piece[] {
  const lean = (shape: BufferGeometry): BufferGeometry =>
    set(shape, [0, 0.014, 0.01], [-0.28, 0, 0]);
  return [
    gloss(shell, lean(board(fine, [w, h, thick], corner, thick * 0.3, [0, h / 2, 0]))),
    gloss(
      T.black,
      lean(board(fine, [w - 0.004, h - 0.004, 0.002], corner * 0.9, 0.0004, [0, h / 2, thick / 2])),
    ),
    print(label, lean(flat(w - 0.014, h - 0.016, [0, h / 2, thick / 2 + 0.001 + PROUD])), T.white),
    gloss(stand, box(fine, [w * 0.7, 0.012, 0.07], 0.004, [0, 0.006, -0.006])),
    gloss(stand, box(fine, [w * 0.7, 0.014, 0.008], 0.003, [0, 0.018, 0.026])),
    gloss(
      stand,
      set(
        box(fine, [w * 0.3, h * 0.55, 0.005], 0.002, [0, h * 0.27, 0]),
        [0, 0.01, -0.02],
        [-0.28, 0, 0],
      ),
    ),
  ];
}

const phone: GoodsMaker = (fine, [shell = T.ink, stand = T.oak]) =>
  slab(fine, 0.082, 0.168, 0.01, shell, 'phone', stand, 0.012);
const tablet: GoodsMaker = (fine, [shell = T.steel, stand = T.oak]) =>
  slab(fine, 0.24, 0.18, 0.01, shell, 'tablet', stand, 0.012);

const phoneCase: GoodsMaker = (fine, [shell = T.tomato, spare = T.sky]) => {
  const one = (tone: string, x: number, z: number, turn: number): Piece[] => {
    const place = (shape: BufferGeometry): BufferGeometry =>
      set(shape, [x, 0, z], [-0.14, turn, 0]);
    const hole = roundedRect(0.024, 0.03, 0.006, fine ? 3 : 1).map(([px, py]): [number, number] => [
      px - 0.02,
      py + 0.055,
    ]);
    return [
      gloss(
        tone,
        place(
          cut(roundedRect(0.086, 0.172, 0.014, fine ? 4 : 1), 0.013, 0.004, fine, [hole]).translate(
            0,
            0.086,
            0,
          ),
        ),
      ),
      matte(T.black, place(box(false, [0.06, 0.05, 0.003], 0, [-0.008, 0.138, -0.002]))),
      print('face', place(flat(0.05, 0.05, [0, 0.062, 0.0074])), tone),
    ];
  };
  return [...one(shell, -0.036, 0.012, 0.12), ...one(spare, 0.05, -0.02, -0.12)];
};

const screenProtector: GoodsMaker = (fine, [card = T.leaf]) => [
  matte(card, board(fine, [0.11, 0.2, 0.008], 0.008, 0.002, [0, 0.1, 0])),
  glass('#e8f3f6', board(fine, [0.082, 0.15, 0.003], 0.01, 0.0008, [0, 0.082, 0.0075])),
  stuck('sorry', 0.07, 0.03, [0, 0.176, 0.004], T.paper),
  /* The bubble nobody ever got out. */
  glass(
    T.white,
    facing(
      turned(
        fine,
        [
          [0.009, 0],
          [0.006, 0.003],
          [0, 0.004],
        ],
        { near: 12, far: 6 },
      ),
      [0.018, 0.1, 0.009],
    ),
  ),
  matte(card, box(fine, [0.11, 0.008, 0.036], 0.002, [0, 0.004, 0])),
];

const mouse: GoodsMaker = (fine, [shell = T.white, wheel = T.tomato]) => [
  gloss(
    shell,
    turned(
      fine,
      [
        [0.03, 0],
        [0.034, 0.008, 0.006],
        [0.03, 0.03, 0.016],
        [0.012, 0.04, 0.01],
        [0, 0.041],
      ],
      { deep: 1.62, near: 24, far: 11, ease: 3 },
    ),
  ),
  matte(T.black, box(fine, [0.0016, 0.006, 0.05], 0.0005, [0, 0.037, -0.026]).rotateX(0.0)),
  gloss(
    wheel,
    set(
      drum(fine, 0.009, 0.007, 0.002, { near: 14, far: 6 }),
      [0.0035, 0.034, -0.024],
      [0, 0, Math.PI / 2],
    ),
  ),
  matte(
    T.black,
    wire(
      fine,
      [
        [0, 0.01, -0.05],
        [0.004, 0.006, -0.085],
        [0.034, 0.004, -0.1],
        [0.075, 0.004, -0.07],
        [0.08, 0.004, -0.02],
      ],
      0.0028,
      14,
    ),
  ),
];

const microphone: GoodsMaker = (fine, [body = T.black, trim = T.brass]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.055, 0, 0.006],
        [0.054, 0.012, 0.006],
        [0, 0.016],
      ],
      { near: 26 },
    ),
  ),
  gloss(trim, bar(fine, [0, 0.014, 0], [0, 0.06, 0], 0.007, 10)),
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0.056],
        [0.022, 0.056, 0.008],
        [0.026, 0.07],
        [0.026, 0.13],
        [0, 0.13],
      ],
      { near: 22 },
    ),
  ),
  gloss(trim, hoop(0.0262, 0.0028, 0.131, fine ? 22 : 9, 4)),
  print(
    'holes',
    turned(
      fine,
      [
        [0.0255, 0.131],
        [0.027, 0.17, 0.02],
        [0.016, 0.196, 0.014],
        [0, 0.2],
      ],
      { near: 20, ease: 3 },
    ),
    T.steel,
  ),
  gloss(
    T.tomato,
    facing(drum(fine, 0.0055, 0.004, 0.001, { near: 10, far: 5 }), [0, 0.098, 0.0245]),
  ),
  gloss(
    body,
    wire(
      fine,
      [
        [-0.03, 0.09, 0],
        [-0.036, 0.06, 0],
        [0, 0.04, 0],
        [0.036, 0.06, 0],
        [0.03, 0.09, 0],
      ],
      0.0045,
      12,
    ),
  ),
];

const ringLight: GoodsMaker = (fine, [body = T.black]) => {
  const y = 0.3;
  const tube = (k: number, z: number, thick: number): BufferGeometry =>
    set(hoop(k, thick, 0, fine ? 34 : 12, fine ? 6 : 3), [0, y, z], [Math.PI / 2, 0, 0]);
  const legs = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return bar(fine, [0, 0.05, 0], [Math.sin(a) * 0.1, 0.004, Math.cos(a) * 0.1], 0.006, 7);
  });
  return [
    gloss(body, tube(0.1, -0.007, 0.016)),
    glow(T.bulb, tube(0.1, 0.005, 0.0125)),
    gloss(body, bar(fine, [0, 0.046, -0.004], [0, 0.262, -0.004], 0.0065, 8)),
    ...legs.map((leg) => gloss(body, leg)),
    gloss(body, box(fine, [0.05, 0.09, 0.01], 0.006, [0, y, -0.002])),
    print('phone', flat(0.042, 0.08, [0, y, 0.0042]), T.white),
  ];
};

const smartPlug: GoodsMaker = (fine, [body = T.white, light = T.sky]) => [
  gloss(body, block([0.07, 0.07, 0.04], 0.014, [0, 0.035, 0], fine)),
  gloss(
    T.stone,
    facing(
      turned(
        fine,
        [
          [0, 0],
          [0.024, 0],
          [0.024, 0.003, 0.001],
          [0, 0.003],
        ],
        { near: 22 },
      ),
      [0, 0.035, 0.019],
    ),
  ),
  ...[-0.008, 0.008].map((x) =>
    matte(T.black, facing(drum(fine, 0.0032, 0.002, 0, { near: 8, far: 5 }), [x, 0.035, 0.022])),
  ),
  glow(
    light,
    set(hoop(0.0265, 0.0014, 0, fine ? 22 : 9, 3), [0, 0.035, 0.0205], [Math.PI / 2, 0, 0]),
  ),
  ...[-0.009, 0.009].map((x) =>
    gloss(T.brass, bar(fine, [x, 0.035, -0.018], [x, 0.035, -0.038], 0.0032, 7)),
  ),
  matte(body, box(fine, [0.02, 0.006, 0.014], 0.002, [0, 0.072, 0])),
];

const router: GoodsMaker = (fine, [body = T.black, light = T.leafLight]) => [
  gloss(body, block([0.2, 0.034, 0.12], 0.012, [0, 0.02, 0], fine)),
  ...[-0.08, -0.028, 0.028, 0.08].map((x, i) =>
    gloss(
      body,
      bar(fine, [x, 0.03, -0.056], [x * 1.12, 0.18, -0.066 - (i % 2) * 0.006], 0.0055, 8, 0.0045),
    ),
  ),
  ...[0, 1, 2, 3, 4].map((i) =>
    glow(
      i === 4 ? T.tomato : light,
      box(false, [0.008, 0.004, 0.002], 0, [-0.03 + i * 0.015, 0.02, 0.0605]),
    ),
  ),
  ...(fine
    ? [-2, -1, 0, 1, 2].map((i) =>
        matte(T.graphite, box(false, [0.012, 0.0014, 0.07], 0, [i * 0.024, 0.0374, -0.004])),
      )
    : []),
  stuck('bell', 0.03, 0.015, [0.075, 0.021, 0.06], T.sky),
];

/** Something small on a hanging card, propped on its foot. */
function carded(fine: boolean, card: string, ink: Piece, thing: Piece[]): Piece[] {
  return [
    matte(card, board(fine, [0.1, 0.13, 0.004], 0.006, 0.001, [0, 0.065, 0])),
    matte(card, box(fine, [0.1, 0.006, 0.034], 0.002, [0, 0.003, 0.004])),
    ink,
    ...thing,
  ];
}

const memoryCard: GoodsMaker = (fine, [card = T.tomato, body = T.black]) =>
  carded(fine, card, stuck('memory', 0.07, 0.03, [0, 0.106, 0.002], T.paper), [
    gloss(
      body,
      cut(
        [
          [-0.022, 0],
          [0.022, 0],
          [0.022, 0.05],
          [0.014, 0.058],
          [-0.022, 0.058],
        ],
        0.007,
        0.0015,
        fine,
      ).translate(0, 0.022, 0.006),
    ),
    ...[-2, -1, 0, 1, 2].map((i) =>
      gloss(T.brass, box(false, [0.005, 0.011, 0.001], 0, [i * 0.0075 - 0.002, 0.07, 0.0098])),
    ),
    stuck('memory', 0.032, 0.016, [0, 0.043, 0.0096], T.lemon),
  ]);

const usbDrive: GoodsMaker = (fine, [body = T.mustard, metal = T.steel]) => {
  const place = (shape: BufferGeometry): BufferGeometry => set(shape, [0, 0, 0], [0, 0.5, 0]);
  return [
    gloss(body, place(box(fine, [0.034, 0.018, 0.07], 0.006, [0, 0.009, 0.012]))),
    gloss(metal, place(box(fine, [0.026, 0.01, 0.034], 0.001, [0, 0.009, -0.038]))),
    matte(T.black, place(box(false, [0.006, 0.002, 0.006], 0, [-0.006, 0.0142, -0.044]))),
    matte(T.black, place(box(false, [0.006, 0.002, 0.006], 0, [0.006, 0.0142, -0.044]))),
    patch('memory', 0.026, 0.013, [0.006, 0.0192, 0.01], T.paper, 0.5),
    matte(
      T.tomato,
      wire(
        fine,
        [
          [0.02, 0.009, 0.042],
          [0.044, 0.004, 0.052],
          [0.058, 0.004, 0.076],
          [0.036, 0.004, 0.082],
          [0.022, 0.006, 0.05],
        ],
        0.0024,
        14,
      ),
    ),
  ];
};

const hardDrive: GoodsMaker = (fine, [body = T.graphite, sleeve = T.tomato]) => [
  gloss(body, laid(board(fine, [0.1, 0.14, 0.02], 0.01, 0.003), 0.014)),
  matte(
    sleeve,
    laid(board(fine, [0.108, 0.03, 0.026], 0.012, 0.004), 0.014).translate(0, 0, -0.058),
  ),
  matte(
    sleeve,
    laid(board(fine, [0.108, 0.03, 0.026], 0.012, 0.004), 0.014).translate(0, 0, 0.058),
  ),
  glow(T.sky, box(false, [0.012, 0.003, 0.002], 0, [0.03, 0.014, 0.0735])),
  patch('important', 0.064, 0.032, [0, 0.0243, 0], T.paper),
  matte(
    T.black,
    wire(
      fine,
      [
        [0, 0.012, -0.072],
        [0.02, 0.006, -0.1],
        [0.07, 0.005, -0.09],
        [0.074, 0.005, -0.02],
      ],
      0.0035,
      12,
    ),
  ),
];

const shaver: GoodsMaker = (fine, [body = T.ink, trim = T.steel]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0.012],
        [0.024, 0.012, 0.006],
        [0.027, 0.07, 0.04],
        [0.022, 0.13, 0.02],
        [0.02, 0.142],
        [0, 0.142],
      ],
      { deep: 0.8, near: 20 },
    ),
  ),
  gloss(
    trim,
    turned(
      fine,
      [
        [0.02, 0.14],
        [0.034, 0.16, 0.008],
        [0.034, 0.172, 0.004],
        [0, 0.174],
      ],
      { near: 20 },
    ),
  ),
  ...[0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return gloss(
      T.black,
      drum(fine, 0.0115, 0.008, 0.002, { near: 14, far: 6 }).translate(
        Math.sin(a) * 0.0165,
        0.172,
        Math.cos(a) * 0.0165,
      ),
    );
  }),
  gloss(
    T.leafLight,
    facing(drum(fine, 0.008, 0.004, 0.0015, { near: 14, far: 6 }), [0, 0.098, 0.0185]),
  ),
  gloss(T.black, drum(fine, 0.036, 0.014, 0.004, { near: 22 })),
];

const clippers: GoodsMaker = (fine, [body = T.black, trim = T.mustard]) => [
  gloss(
    body,
    turned(
      fine,
      [
        [0, 0],
        [0.018, 0, 0.006],
        [0.021, 0.06, 0.04],
        [0.026, 0.13, 0.02],
        [0.024, 0.142],
        [0, 0.142],
      ],
      { deep: 0.8, near: 18 },
    ),
  ),
  gloss(T.steel, box(fine, [0.05, 0.022, 0.012], 0.002, [0, 0.151, 0.006])),
  gloss(
    T.steel,
    cut(
      fine
        ? Array.from({ length: 11 }, (_, i): [number, number][] => [
            [-0.0245 + i * 0.0046, 0],
            [-0.0232 + i * 0.0046, 0.011],
            [-0.0214 + i * 0.0046, 0.011],
          ])
            .flat()
            .concat([
              [0.0265, 0],
              [0.0265, -0.006],
              [-0.0245, -0.006],
            ])
        : [
            [-0.0245, 0],
            [-0.0245, 0.011],
            [0.0265, 0.011],
            [0.0265, 0],
          ],
      0.004,
      0,
      false,
    ).translate(0, 0.16, 0.009),
  ),
  gloss(trim, box(fine, [0.014, 0.036, 0.008], 0.003, [0, 0.086, 0.017])),
  gloss(trim, box(fine, [0.052, 0.012, 0.02], 0.004, [0, 0.14, 0])),
  matte(T.black, box(fine, [0.046, 0.012, 0.034], 0.004, [0.062, 0.006, 0.01])),
  ...Array.from({ length: fine ? 8 : 3 }, (_, i) =>
    matte(
      T.black,
      box(false, [0.0026, 0.02, 0.026], 0, [0.0425 + (i * 0.039) / (fine ? 7 : 2), 0.02, 0.01]),
    ),
  ),
];

export const GADGETS = {
  'charging-cable': chargingCable,
  'wall-charger': wallCharger,
  'power-bank': powerBank,
  'extension-lead': extensionLead,
  'spare-batteries-pack': batteries,
  'hand-torch-led': handTorch,
  'desk-fan-usb': deskFan,
  'wired-headphones': wiredHeadphones,
  'wireless-earbuds': earbuds,
  'over-ear-cans': overEar,
  'old-camera-film': filmCamera,
  'digital-camera': digitalCamera,
  'tripod-stand': tripod,
  'streaming-stick': streamingStick,
  'games-controller': gamesController,
  'tablet-screen': tablet,
  'phone-handset': phone,
  'phone-case': phoneCase,
  'screen-protector': screenProtector,
  'computer-mouse': mouse,
  'desk-microphone': microphone,
  'ring-light': ringLight,
  'smart-plug': smartPlug,
  'wifi-router': router,
  'memory-card': memoryCard,
  'usb-drive': usbDrive,
  'hard-drive-ext': hardDrive,
  'electric-shaver': shaver,
  'hair-clippers': clippers,
  'torch-head': headTorch,
} as const;
