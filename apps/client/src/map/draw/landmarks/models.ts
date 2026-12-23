/** The landmarks, built: one joke each, made of solids that stand in the city. */

import {
  ball,
  box,
  face,
  panes,
  pitched,
  plate,
  turned,
  type Face,
  type Model,
  type Part,
  type V3,
} from './build.ts';

const UP: V3 = [0, 1, 0];
const WARM = '#ffcf7d';
const PANE = '#5f7f9c';

/** How high Hillcrest's hill stands, and how far out it reaches at its foot, half way and top. */
const HILL = { top: 34, rings: [44, 33.5, 26], sides: 11 } as const;

/** A spot on the hillside: `turn` radians round from due south, `up` its height. */
function onHill(turn: number, up: number, off = 0): V3 {
  const [foot, half, top] = HILL.rings;
  const share = Math.min(1, Math.max(0, up / HILL.top));
  const out =
    share < 0.5 ? foot + (half - foot) * share * 2 : half + (top - half) * (share * 2 - 1);
  /* It is no cake: it runs out further towards the road and the sun. */
  const uneven = 1 + 0.07 * Math.cos(turn * 2 + 0.5) + 0.05 * Math.cos(turn * 3 - 1);
  const reach = out * (uneven + (1 - uneven) * share) + off;
  return [Math.sin(turn) * reach, up, Math.cos(turn) * reach];
}

/** Hillcrest: a big house on a steep hill, and the path up to it, which goes the long way. */
export function hillcrest(): Model {
  const { top: TOP, sides } = HILL;
  const turnOf = (k: number): number => ((k + 0.5) / sides) * Math.PI * 2;
  const inside: V3 = [0, TOP / 2, 0];
  const flanks = Array.from({ length: sides }, (_, k) =>
    [0, 1].map((band): Face => {
      const [low, high] = [(band * TOP) / 2, ((band + 1) * TOP) / 2];
      return face(
        [
          onHill(turnOf(k), low),
          onHill(turnOf(k + 1), low),
          onHill(turnOf(k + 1), high),
          onHill(turnOf(k), high),
        ],
        inside,
        '#8fae78',
        'slope',
      );
    }),
  ).flat();
  const crown = face(
    Array.from({ length: sides }, (_, k) => onHill(turnOf(k), TOP)),
    inside,
    '#8fae78',
    'slope',
  );
  const WIDE = 3.4;
  /* Where the path turns back on itself, foot to door. */
  const BENDS: readonly (readonly [turn: number, up: number])[] = [
    [0.1, 0.4],
    [-0.62, 8.5],
    [0.66, 16.5],
    [-0.56, 23.5],
    [0.06, TOP - WIDE],
  ];
  const PIECES = 5;
  const leg = (k: number): Part => {
    const [from, to] = [BENDS[k] ?? [0, 0], BENDS[k + 1] ?? [0, 0]];
    const spot = (n: number, raise: number, off: number): V3 => {
      const by = n / PIECES;
      return onHill(
        from[0] + (to[0] - from[0]) * by,
        from[1] + (to[1] - from[1]) * by + raise,
        off,
      );
    };
    return {
      trim: true,
      faces: Array.from({ length: PIECES }, (_, n) => [
        face(
          [spot(n, -1.5, 1), spot(n + 1, -1.5, 1), spot(n + 1, 0, 1.2), spot(n, 0, 1.2)],
          inside,
          '#7a5230',
          'bare',
        ),
        face(
          [spot(n, 0, 1.2), spot(n + 1, 0, 1.2), spot(n + 1, WIDE, 0.8), spot(n, WIDE, 0.8)],
          inside,
          n % 2 === 0 ? '#e8b974' : '#d9a55e',
          'bare',
        ),
      ]).flat(),
    };
  };
  const fir = (turn: number, up: number, tall: number): Part => {
    const [x, y, z] = onHill(turn, up, -1);
    return turned(
      [x, y - 1, z],
      UP,
      [
        [0, 4.4, '#2f5f58'],
        [tall * 0.42, 2.6, '#2f5f58'],
        [tall * 0.44, 3.4, '#3f7468'],
        [tall, 0.2, '#3f7468'],
      ],
      { sides: 7, skin: 'round' },
    );
  };
  const main = { at: [0, TOP, -6] as V3, size: [31, 14, 17] as V3 };
  const wing = (x: number) => ({ at: [x, TOP, -4] as V3, size: [13, 10, 18] as V3 });
  const [seatX, seatY, seatZ] = onHill(0.66, 17.6, 2);
  return {
    lights: [
      { at: [0, TOP + 5, 4], colour: WARM, reach: 24 },
      { at: [seatX, seatY + 5, seatZ], colour: WARM, reach: 13 },
    ],
    parts: [
      { faces: [...flanks, crown] },
      ...[0, 1, 2, 3].map(leg),
      /* And across the top to the front door. */
      plate(
        [
          [-1.4, TOP + 0.2, 27],
          [2.6, TOP + 0.2, 27],
          [2, TOP + 0.2, 3],
          [-2, TOP + 0.2, 3],
        ],
        [0, -1, 0],
        '#e8b974',
      ),
      /* The wood keeps to the side the sun leaves first, back to front. */
      fir(1.9, 4, 16),
      fir(1.62, 16, 12),
      fir(1.5, 3, 17),
      fir(1.28, 10, 13),
      fir(1.0, 2, 15),
      fir(0.62, 1, 11),
      /* Halfway: somewhere to sit and reconsider. */
      box({ at: [seatX, seatY, seatZ], size: [7, 2.2, 3], wall: '#c8372d', top: 'bare' }),
      box({ at: [seatX, seatY, seatZ - 1.8], size: [7, 5.4, 1], wall: '#c8372d', top: 'bare' }),
      box({ ...main, wall: '#f3e6cd' }),
      panes(main, [4, 2], 2, PANE),
      pitched([0, TOP + 14, -6], [34, 10, 20], '#a8483a', '#f3e6cd', 'east'),
      box({ at: [-9, TOP + 18, -10], size: [4, 10, 4], wall: '#8a4634' }),
      box({ at: [10, TOP + 18, -10], size: [4, 10, 4], wall: '#8a4634' }),
      ...[-21, 21].flatMap((x) => [
        box({ ...wing(x), wall: '#f3e6cd' }),
        panes(wing(x), [2, 2], 1, PANE),
        pitched([x, TOP + 10, -4], [15, 8, 20], '#a8483a', '#f3e6cd', 'south'),
      ]),
    ],
  };
}

/** The Old Lanes: two houses that would both fall down if either one moved out. */
export function oldLanes(): Model {
  const left = {
    at: [-21, 1.2, 0] as V3,
    size: [19, 32, 24] as V3,
    lean: [8.4, 0] as const,
  };
  const right = {
    at: [20, 1.2, 1] as V3,
    size: [18, 26, 22] as V3,
    lean: [-7.4, 0] as const,
  };
  const line = (y: number, z: number, x0: number, x1: number): Part =>
    plate(
      [
        [x0, y, z],
        [x1, y, z],
        [x1, y + 0.7, z],
        [x0, y + 0.7, z],
      ],
      [0, 0, -0.5],
      '#3a4356',
    );
  const shirt = (x: number, y: number, z: number, w: number, h: number, colour: string): Part =>
    plate(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y - h, z + 1.4],
        [x, y - h, z + 1.4],
      ],
      [0, 0, -0.6],
      colour,
    );
  return {
    lights: [
      { at: [0, 8, 14], colour: WARM, reach: 22 },
      { at: [-14, 20, 13], colour: WARM, reach: 18 },
      { at: [14, 17, 13], colour: WARM, reach: 18 },
    ],
    parts: [
      box({ ...left, wall: '#a34f36' }),
      panes(left, [2, 2], 3, PANE),
      pitched([-12.6, 33.2, 0], [22, 13, 27], '#5a4a56', '#a34f36', 'south'),
      box({ at: [-17, 36, -6], size: [3.6, 12, 3.6], wall: '#7a3a2a', lean: [-1.6, 0] }),
      box({ ...right, wall: '#d6a45c' }),
      panes(right, [2, 2], 2, PANE),
      pitched([12.6, 27.2, 1], [21, 12, 25], '#7a4a3a', '#d6a45c', 'south'),
      box({ at: [17, 29, -5], size: [3.6, 12, 3.6], wall: '#8a5a34', lean: [1.8, 0] }),
      line(23, 17, -9, 10),
      line(11, 19, -11, 12),
    ],
    moving: [
      {
        parts: [
          shirt(-7.6, 23, 17.4, 6, 9, '#e0442f'),
          shirt(0.6, 23, 17.4, 7, 7.6, '#ffffff'),
          shirt(-9.6, 11, 19.4, 5.6, 8, '#ffc23c'),
          shirt(-2.4, 11, 19.4, 4.6, 9, '#3f8fd0'),
          shirt(4.4, 11, 19.4, 6, 7, '#4f9a45'),
        ],
        /* Pegged along the top, blown at the foot, one after another; a tap is a gust. */
        pose:
          ({ seconds, tapped }) =>
          ([x, y, z]) => {
            const hang = (y > 13 ? 23 : 11) - y;
            const gust = tapped === null ? 0 : Math.max(0, 1 - tapped / 1.6);
            const blow = Math.sin(seconds * 1.7 + x * 0.22) * (0.5 + gust * 0.5) + gust * 0.5;
            return [
              x + hang * blow * 0.16,
              y + hang * Math.abs(blow) * 0.14,
              z + hang * blow * 0.2,
            ];
          },
      },
    ],
  };
}

/** Glasswharf: a hall of glass at the water, and a boat that did not stop in time. */
export function glasswharf(): Model {
  /* The boat came through the west end at a slant: `along` it, `across` it, and up. */
  const at = (along: number, across: number, up: number): V3 => [
    2 - along * 0.9 + across * 0.44,
    up,
    1 + along * 0.44 + across * 0.9,
  ];
  const ribs = [-6, 8, 20, 30, 39] as const;
  const wide = [8.4, 8.6, 8, 5.2, 0.2] as const;
  const line = (side: 1 | -1, low: boolean): readonly V3[] =>
    ribs.map((along, k) => {
      const half = (wide[k] ?? 0) * side * (low ? 0.5 : 1);
      const back = low ? (k / 4) * 6 : 0;
      return at(along - back, half, low ? 1 : 15 + k * k * 0.42);
    });
  const deck = [...line(1, false), ...[...line(-1, false)].reverse()];
  const middle = at(14, 0, 9);
  const side = (from: 1 | -1, top: number, foot: number, colour: string): Part => {
    const high = line(from, false);
    const low = line(from, true);
    const mix = (k: number, by: number): V3 => {
      const [a, b] = [high[k] ?? middle, low[k] ?? middle];
      return [a[0] + (b[0] - a[0]) * by, a[1] + (b[1] - a[1]) * by, a[2] + (b[2] - a[2]) * by];
    };
    return {
      faces: [0, 1, 2, 3].map((k) =>
        face(
          [mix(k, top), mix(k + 1, top), mix(k + 1, foot), mix(k, foot)],
          middle,
          colour,
          'bare',
        ),
      ),
    };
  };
  const port = (along: number, up: number): Part => {
    const half = (along < 20 ? 8.4 : 6.6) * 0.92;
    const [x, y, z] = at(along, half + 0.7, up);
    return {
      ...turned(
        [x, y, z],
        [0.44, 0, 0.9],
        [
          [0, 2, '#22304c'],
          [0.4, 2, '#22304c'],
        ],
        { sides: 10, skin: 'bare', cap: 'glow' },
      ),
      trim: true,
    };
  };
  const hall = { at: [11, 0, -9] as V3, size: [46, 13, 25] as V3 };
  const shard = (x: number, y: number, z: number, tall: number, lean: number): Part =>
    plate(
      [
        [x - 2.4, y, z],
        [x + 2.4, y, z + 0.6],
        [x + lean, y + tall, z + 0.4],
      ],
      [0, 0, -0.5],
      '#d9fbfb',
    );
  return {
    lights: [{ at: [14, 7, 5], colour: '#a5eef0', reach: 28 }],
    parts: [
      plate(
        [
          [-42, 0.4, 2],
          [36, 0.4, 5],
          [32, 0.4, 24],
          [4, 0.4, 33],
          [-34, 0.4, 28],
        ],
        [0, -0.3, 0],
        '#2f6f92',
      ),
      turned(
        [-12, 13, -9],
        [1, 0, 0],
        Array.from({ length: 9 }, (_, k): readonly [number, number, string] => [
          k * 5.75,
          12.5,
          k % 2 === 0 ? '#7fd0d6' : '#a9e4e6',
        ]),
        { sides: 16, skin: 'round', cap: 'bare' },
      ),
      /* Its walls only: the vault is its roof. */
      { faces: box({ ...hall, wall: '#8ed8dc' }).faces.slice(0, 4) },
      panes(hall, [7, 3], 1, '#c9f3f3'),
      /* The hole, and what is left of the glass round it. */
      plate(
        [
          [-12.2, 1, 3.8],
          [8, 1, 3.8],
          [11, 9, 3.8],
          [6, 12, 3.8],
          [3, 19, 1.6],
          [-3, 15, 3.6],
          [-8, 20, 1.2],
          [-12.2, 14, 3.8],
        ],
        [0, 0, -0.3],
        '#1d3550',
      ),
    ],
    moving: [
      {
        lights: [{ at: at(22, 9, 9), colour: WARM, reach: 16 }],
        parts: [
          side(-1, 0, 1, '#c8372d'),
          side(1, 0.28, 1, '#c8372d'),
          side(1, 0, 0.28, '#fff8ee'),
          { faces: [face(deck, middle, '#c99a62', 'roof')] },
          port(9, 10),
          port(16, 10.4),
          port(23, 11),
          turned(
            at(30, 7.4, 9.4),
            [0.44, 0, 0.9],
            [
              [0, 2.6, '#20293c'],
              [0.8, 1, '#20293c'],
            ],
            { sides: 5, skin: 'bare', cap: 'bare' },
          ),
          box({ at: at(6, 0, 15), size: [9, 8, 9], wall: '#ffffff', turn: 0.45 }),
          turned(
            at(2, -1, 23),
            UP,
            [
              [0, 2.6, '#f0b429'],
              [7, 2.4, '#2a3448'],
              [9, 2.4, '#2a3448'],
            ],
            { sides: 10 },
          ),
        ],
        /* It has not stopped since. A tap and it tries once more to leave. */
        pose: ({ seconds, tapped }) => {
          const heave = tapped === null ? 0 : Math.max(0, 1 - tapped / 1.8);
          const roll = Math.sin(seconds * 1.1) * (0.045 + heave * 0.06);
          const lift = Math.sin(seconds * 0.8 + 1) * 0.7 + Math.sin(heave * Math.PI) * 1.4;
          return ([x, y, z]) => {
            const across = (x - 2) * 0.44 + (z - 1) * 0.9;
            const side = -(y - 1) * roll;
            return [x + side * 0.44, y + across * roll + lift, z + side * 0.9];
          };
        },
      },
      {
        /* Broken glass keeps still, in front of the bow. */
        pose: () => (point) => point,
        parts: [shard(-9, 0.4, 9, 7, -1), shard(9.6, 0.4, 7, 9, 2), shard(13, 0.4, 10, 5, -2)],
      },
    ],
  };
}

/** The market hall, its striped awning, and the biggest carrot in Riverside on the roof. */
export function marketRow(): Model {
  const hall = { at: [0, 1.4, -3] as V3, size: [48, 14, 28] as V3 };
  const stripes = Array.from({ length: 8 }, (_, k): Part => {
    const x = -24 + k * 6;
    return plate(
      [
        [x, 13, 11],
        [x + 6, 13, 11],
        [x + 6, 8, 20],
        [x, 8, 20],
      ],
      [0, -0.8, 0],
      k % 2 === 0 ? '#fff6e6' : '#d8542f',
    );
  });
  /* A string of bulbs along the lip of the awning, sagging between its hooks. */
  const bulbs = Array.from({ length: 11 }, (_, k): Part => {
    const x = -24 + k * 4.8;
    return ball(
      [x, 8.6 - Math.abs(Math.sin((k * Math.PI) / 2.5)) * 1.4, 20.8],
      UP,
      1.25,
      1.25,
      '#fff0c0',
      {
        skin: 'glow',
        sides: 6,
      },
    );
  });
  const crown: V3 = [24, 31, -12];
  const leaf = (way: V3, long: number): Part =>
    turned(
      crown,
      way,
      [
        [0, 1.8, '#4f9a45'],
        [long * 0.55, 3.6, '#5fae52'],
        [long, 0.2, '#5fae52'],
      ],
      { sides: 6, skin: 'bare' },
    );
  return {
    lights: [
      { at: [0, 6, 20], colour: WARM, reach: 24 },
      { at: [-6, 24, 6], colour: WARM, reach: 20 },
    ],
    parts: [
      box({ ...hall, wall: '#b9543a', roof: '#8a4a38' }),
      panes(hall, [5, 3], 1, '#e9d3a0'),
      ...stripes,
      ...bulbs,
      box({ at: [-12, 15.4, 3], size: [4, 4, 10], wall: '#8b6a48', top: 'bare' }),
      box({ at: [12, 15.4, -6], size: [4, 7, 10], wall: '#8b6a48', top: 'bare' }),
      leaf([5, 7, -16], 19),
      leaf([15, 4, -13], 18),
      turned(
        [-31, 21, 12],
        [55, 10, -24],
        [
          [0, 0.5, '#f0761d'],
          [9, 4, '#d9611a'],
          [10.6, 4.4, '#f0761d'],
          [23, 7.6, '#d9611a'],
          [24.8, 7.9, '#f0761d'],
          [37, 10.2, '#d9611a'],
          [38.8, 10.4, '#f0761d'],
          [52, 11, '#f0761d'],
          [59, 8, '#d9611a'],
          [61, 2.4, '#d9611a'],
        ],
        { sides: 16, skin: 'round', cap: 'bare' },
      ),
      leaf([17, 8, -4], 20),
      leaf([10, 14, 2], 17),
      leaf([18, 2, 5], 17),
    ],
  };
}

/** The harbour beacon, and the gull that has taken it, with somebody's chips. */
export function waterfront(): Model {
  const wing = (side: 1 | -1): readonly Part[] => [
    plate(
      [
        [side * 5, 47, -8],
        [side * 20, 53, -12],
        [side * 31, 54, -8],
        [side * 28, 53.4, 2],
        [side * 16, 51, 6],
        [side * 5, 47, 7],
      ],
      [0, -1.4, 0],
      '#aab5c8',
    ),
    plate(
      [
        [side * 31, 54.05, -8],
        [side * 42, 51, -2],
        [side * 28, 53.5, 2],
      ],
      [0, -1.2, 0],
      '#39435a',
    ),
  ];
  const chip = (x: number, tall: number): Part =>
    box({ at: [x, 40, 26], size: [2, tall, 2], wall: '#ffd04a', skin: 'bare', top: 'bare' });
  return {
    lights: [{ at: [0, 34, 0], colour: '#ffd76a', reach: 46 }],
    parts: [
      turned(
        [0, 0, 0],
        UP,
        [
          [0, 25, '#7f8897'],
          [5, 20, '#8f98a6'],
        ],
        { sides: 9 },
      ),
      box({ at: [17, 0, 15], size: [10, 5, 9], wall: '#7f8897', turn: 0.5, taper: 0.7 }),
      box({ at: [-18, 0, 13], size: [9, 4, 10], wall: '#848d9b', turn: -0.3, taper: 0.7 }),
      turned(
        [0, 5, 0],
        UP,
        [
          [0, 12, '#d8392f'],
          [8, 11, '#fff8ee'],
          [16, 10, '#d8392f'],
          [24, 9, '#d8392f'],
        ],
        { sides: 14 },
      ),
      turned(
        [0, 29, 0],
        UP,
        [
          [0, 12, '#2a3448'],
          [1.8, 12, '#2a3448'],
        ],
        { sides: 14 },
      ),
      turned(
        [0, 30.8, 0],
        UP,
        [
          [0, 7, '#ffe6a6'],
          [7, 7, '#ffe6a6'],
        ],
        { sides: 12, skin: 'glow' },
      ),
      turned(
        [0, 37.8, 0],
        UP,
        [
          [0, 9, '#d8392f'],
          [3, 6, '#d8392f'],
        ],
        { sides: 12, cap: 'bare' },
      ),
      plate(
        [
          [-7, 45, -23],
          [7, 45, -23],
          [3, 46, -11],
          [-3, 46, -11],
        ],
        [0, -1.2, 0],
        '#ffffff',
      ),
      ...wing(-1),
      ...wing(1),
      ball([0, 46, -2], [0, 0.12, 1], 16, 8.6, '#ffffff', { skin: 'bare', sides: 14 }),
      ball([0, 53, 13], [0, 0, 1], 7.4, 7, '#ffffff', { skin: 'bare' }),
      ball([-4.6, 56.6, 16.6], UP, 1.7, 1.7, '#0d1730', { skin: 'bare', sides: 8 }),
      ball([4.6, 56.6, 16.6], UP, 1.7, 1.7, '#0d1730', { skin: 'bare', sides: 8 }),
      turned(
        [0, 51.6, 18],
        [0, -0.3, 1],
        [
          [0, 3.2, '#f0a020'],
          [9, 0.5, '#e08a10'],
        ],
        {
          sides: 8,
          skin: 'bare',
        },
      ),
      chip(-3, 13),
      chip(0, 15),
      chip(3, 12),
      box({
        at: [0, 34, 26.6],
        size: [7, 11, 6],
        wall: '#e0442f',
        taper: 1.5,
        skin: 'bare',
        top: 'bare',
      }),
      chip(-1.6, 9),
    ],
    moving: [
      {
        parts: [
          box({ at: [0, 0, 0], size: [2.6, 9, 2.6], wall: '#ffd04a', skin: 'bare', top: 'bare' }),
        ],
        /* One chip, over the side, end over end. There are plenty more. */
        pose: ({ tapped }) => {
          if (tapped === null || tapped > 2) return null;
          const fall = Math.min(1, tapped / 0.8);
          const spin = fall * 7.4;
          const high = 6 + 38 * (1 - fall * fall) + Math.sin(fall * Math.PI) * 9;
          return ([x, y, z]) => {
            const up = y - 4.5;
            return [
              6 + fall * 20 + x * Math.cos(spin) - up * Math.sin(spin),
              high + x * Math.sin(spin) + up * Math.cos(spin),
              28 + fall * 9 + z,
            ];
          };
        },
      },
    ],
  };
}

/** Tower Quay: a glass tower with a clock, and its window cleaner on one good rope. */
export function towerQuay(): Model {
  const tower = { at: [0, 8, 0] as V3, size: [24, 50, 22] as V3 };
  const hand = (x: number, y: number): Part =>
    plate(
      [
        [-0.8, 44, 13],
        [0.8, 44, 13],
        [x + 0.6, 44 + y, 13],
        [x - 0.6, 44 + y, 13],
      ],
      [0, 0, -0.3],
      '#0d1730',
    );
  const dial = (r: number): readonly V3[] =>
    Array.from({ length: 18 }, (_, k): V3 => {
      const turn = (k / 18) * Math.PI * 2;
      return [Math.cos(turn) * r, 44 + Math.sin(turn) * r, 11.6 + (12 - r) * 0.2];
    });
  const rope = (x: number, foot: number): Part =>
    plate(
      [
        [x, 58, 14],
        [x + 0.8, 58, 14],
        [x + 0.8, foot, 14],
        [x, foot, 14],
      ],
      [0, 0, -0.4],
      '#2a3448',
    );
  return {
    lights: [
      { at: [0, 44, 13], colour: '#ffe7b0', reach: 26 },
      { at: [0, 6, 14], colour: WARM, reach: 20 },
    ],
    parts: [
      box({ at: [0, 1.6, 0], size: [36, 6.4, 30], wall: '#d8d2c4', roof: '#e4ded1' }),
      panes({ at: [0, 1.6, 0], size: [36, 6.4, 30] }, [6, 4], 1, PANE),
      box({ ...tower, wall: '#edc98b', roof: '#f6dfb4' }),
      panes({ ...tower, size: [24, 27, 22] }, [4, 4], 4, PANE),
      box({ at: [0, 58, 0], size: [27, 2.4, 25], wall: '#d9b06a', roof: '#f0d5a0' }),
      box({ at: [0, 60.4, 0], size: [20, 15, 18], wall: '#3f9a86', taper: 0.12, top: 'bare' }),
      plate(dial(10.4), [0, 0, -0.5], '#0d1730'),
      plate(dial(8.6), [0, 0, -0.3], '#fffaf0', 'glow'),
      hand(0, 7),
      hand(4.4, 1.6),
      rope(-10, 30),
      rope(9, 14),
      plate(
        [
          [-13, 30, 14],
          [11, 13, 14],
          [13, 17, 19],
          [-11, 34, 19],
        ],
        [0, -3.4, 0],
        '#e8542f',
      ),
      ball([-6, 30.6, 17], UP, 5, 4, '#4d4a55', { skin: 'bare', sides: 9 }),
      ball([-6, 37, 17], UP, 3.4, 3.6, '#6b6775', { skin: 'bare', sides: 9 }),
    ],
  };
}

/** The Ring Road: a traffic cone the size of a church, and the bus that found it. */
export function ringRoad(): Model {
  const bus = { at: [21, 2, 19] as V3, size: [30, 13, 11] as V3 };
  const wheel = (x: number): Part =>
    turned(
      [x, 3, 24.6],
      [0, 0, 1],
      [
        [0, 3.2, '#20293c'],
        [0.8, 3.2, '#20293c'],
      ],
      {
        sides: 10,
        skin: 'bare',
        cap: 'bare',
      },
    );
  return {
    lights: [
      { at: [36, 6, 24], colour: '#fff0c4', reach: 18 },
      { at: [0, 30, 10], colour: '#ffb36a', reach: 26 },
    ],
    parts: [
      turned(
        [0, 0, 0],
        UP,
        [
          [0, 38, '#4b566c'],
          [1, 38, '#566279'],
        ],
        { sides: 22, cap: 'bare' },
      ),
      box({ at: [-4, 1, -4], size: [42, 4, 42], wall: '#d9581c', roof: '#e9641f' }),
      turned(
        [-4, 5, -4],
        UP,
        [
          [0, 17, '#f47a24'],
          [12, 13.4, '#ffffff'],
          [23, 10, '#f47a24'],
          [32, 7.2, '#ffffff'],
          [40, 4.8, '#f47a24'],
          [48, 2.6, '#f47a24'],
        ],
        { sides: 16 },
      ),
      box({ ...bus, wall: '#e8b92c', roof: '#f2cf55' }),
      panes({ at: [21, 7, 19], size: [30, 7, 11] }, [5, 2], 1, PANE),
      wheel(12),
      wheel(30),
    ],
  };
}

/** Silk Walk: more shopping bags than one raccoon should carry, stacked on tiptoe. */
export function silkWalk(): Model {
  const bag = (at: V3, size: V3, colour: string, turn: number, lean: number): readonly Part[] => {
    const [w, h, d] = size;
    const loop = (z: number): Part =>
      plate(
        [
          [at[0] + lean - w * 0.24, at[1] + h, at[2] + z],
          [at[0] + lean - w * 0.18, at[1] + h + 6, at[2] + z],
          [at[0] + lean + w * 0.18, at[1] + h + 6, at[2] + z],
          [at[0] + lean + w * 0.24, at[1] + h, at[2] + z],
          [at[0] + lean + w * 0.14, at[1] + h + 4.4, at[2] + z],
          [at[0] + lean - w * 0.14, at[1] + h + 4.4, at[2] + z],
        ],
        [0, 0, -0.8],
        '#fff6ea',
      );
    return [
      box({ at, size, wall: colour, roof: '#fff1dc', turn, lean: [lean, 0], top: 'roof' }),
      loop(-d * 0.24),
      loop(d * 0.24),
    ];
  };
  const heart: readonly V3[] = [
    [0, 7, 14.4],
    [7, 14, 14.4],
    [6.4, 18, 14.4],
    [3, 19, 14.4],
    [0, 16.6, 14.4],
    [-3, 19, 14.4],
    [-6.4, 18, 14.4],
    [-7, 14, 14.4],
  ];
  return {
    lights: [{ at: [0, 14, 18], colour: '#ffb3d0', reach: 34 }],
    parts: [
      ...bag([-1, 1.2, 0], [38, 25, 27], '#d94f86', 0, 1),
      plate(heart, [0, 0, -0.4], '#fff6ea'),
      ...bag([2, 27, -1], [27, 19, 21], '#2f9d8f', 0.22, -2),
      ...bag([-1, 47, -1], [19, 15, 15], '#f2b134', -0.3, 3),
    ],
  };
}

/** Lampside: a street lamp so cool it keeps its glasses on at night. */
export function lampside(): Model {
  const DARK = '#2b2540';
  const IRON = '#443a68';
  /** The lantern: narrow at its foot, wide under its roof. */
  const FOOT = 54;
  const TALL = 31;
  const [NARROW, WIDER] = [7.4, 6.4];
  const half = (up: number): number => NARROW + (up / TALL) * WIDER;
  /** It leans back a little, as anybody in sunglasses does. */
  const back = (up: number): number => (-9 * up) / TALL;
  /** A spot on its front glass, `x` across and `up` from its foot. */
  const front = (x: number, up: number, off = 0.5): V3 => [x, FOOT + up, half(up) + back(up) + off];
  const lens = (x: number): Part =>
    plate(
      [
        front(x - 6.2, 26),
        front(x + 6.2, 26),
        front(x + 5.8, 18),
        front(x + 2.8, 12.4),
        front(x - 2.8, 12.4),
        front(x - 5.8, 18),
      ],
      [0, 0, 1.4],
      '#120e22',
    );
  const bar = (x: 1 | -1, z: 1 | -1): Part =>
    turned(
      [x * half(0), FOOT, z * half(0)],
      [x * WIDER, TALL, z * WIDER - 9],
      [
        [0, 1.3, DARK],
        [Math.hypot(WIDER, TALL, z * WIDER - 9), 1.3, DARK],
      ],
      { sides: 5, skin: 'bare', cap: 'bare' },
    );
  return {
    lights: [
      { at: [0, FOOT + 14, 6], colour: '#c792ff', reach: 58 },
      { at: [0, FOOT + 9, 10], colour: '#f6e4ff', reach: 17 },
    ],
    parts: [
      box({ at: [0, 0, 0], size: [18, 3.4, 18], wall: DARK, roof: IRON, top: 'bare' }),
      box({ at: [0, 3.4, 0], size: [11, 6, 11], wall: DARK, roof: IRON, taper: 0.6, top: 'bare' }),
      turned(
        [0, 8, 0],
        UP,
        [
          [0, 2.6, IRON],
          [FOOT - 11, 2.2, IRON],
        ],
        { sides: 8, skin: 'bare', cap: 'bare' },
      ),
      /* Where the lamplighter leans the ladder. */
      box({ at: [0, FOOT - 13, 0], size: [26, 2.2, 2.6], wall: IRON, top: 'bare' }),
      box({ at: [0, FOOT - 4, 0], size: [7, 4, 7], wall: DARK, taper: 2.1, top: 'bare' }),
      bar(-1, -1),
      bar(1, -1),
      box({
        at: [0, FOOT, 0],
        size: [NARROW * 2, TALL, NARROW * 2],
        wall: '#dcbcff',
        taper: (NARROW + WIDER) / NARROW,
        lean: [0, -9],
        skin: 'bare',
        top: 'bare',
      }),
      bar(-1, 1),
      bar(1, 1),
      lens(-6.7),
      lens(6.7),
      plate([front(-2, 26), front(2, 26), front(2, 23), front(-2, 23)], [0, 0, 1.4], '#120e22'),
      plate(
        [front(-11, 24.6, 2), front(-9, 24.6, 2), front(-6.8, 15.6, 2), front(-8.4, 15.6, 2)],
        [0, 0, 0.2],
        '#9a86e0',
      ),
      box({
        at: [0, FOOT + TALL, -9],
        size: [32, 9, 28],
        wall: IRON,
        taper: 0.12,
        top: 'bare',
      }),
      ball([0, FOOT + TALL + 11, -9], UP, 3, 3, DARK, { skin: 'bare', sides: 8 }),
    ],
  };
}

/** The Green: the boats are bathtubs, and the duck is the captain. */
export function theGreen(): Model {
  return {
    /* Somebody has left the bathroom light on, under the water. */
    lights: [
      { at: [0, 17, 8], colour: '#ffcf7a', reach: 32 },
      { at: [0, 4, 24], colour: WARM, reach: 26 },
    ],
    parts: [
      turned(
        [0, 0.9, 0],
        UP,
        [
          [0, 36, '#2f6f92'],
          [0.3, 36, '#3a7fa4'],
        ],
        { sides: 20, cap: 'bare' },
      ),
      turned(
        [-16, 6, -3],
        UP,
        [
          [0, 1.2, '#7b5a3d'],
          [58, 0.9, '#7b5a3d'],
        ],
        {
          sides: 6,
          cap: 'bare',
        },
      ),
      ...[0, 1, 2, 3].map((k): Part => {
        const [low, high] = [24 + k * 8, 32 + k * 8];
        const reach = (y: number): number => 27 - (y - 24) * 0.66;
        return plate(
          [
            [-15, low, -3],
            [-15 + reach(low), low, 3],
            [-15 + reach(high), high, 3],
            [-15, high, -3],
          ],
          [0, 0, -0.8],
          k % 2 === 0 ? '#fff3dc' : '#e0584a',
        );
      }),
      {
        faces: [
          ...turned(
            [0, 1.2, 0],
            UP,
            [
              [0, 14, '#f4f6fa'],
              [6, 21, '#ffffff'],
              [17, 24, '#ffffff'],
            ],
            {
              sides: 18,
              skin: 'bare',
              cap: 'bare',
            },
          ).faces.map((side) => ({
            ...side,
            points: side.points.map(([x, y, z]): V3 => [x * 1.18, y, z * 0.76]),
          })),
        ],
      },
      {
        faces: turned(
          [0, 18, 0],
          UP,
          [
            [0, 21, '#79b8d6'],
            [0.3, 21, '#79b8d6'],
          ],
          {
            sides: 18,
            skin: 'bare',
            cap: 'bare',
          },
        ).faces.map((side) => ({
          ...side,
          points: side.points.map(([x, y, z]): V3 => [x * 1.18, y, z * 0.76]),
        })),
      },
    ],
    moving: [
      {
        lights: [{ at: [6, 26, 12], colour: WARM, reach: 20 }],
        parts: [
          ball([3, 26, 1], [1, 0.1, 0.5], 18, 13, '#f5c531', { skin: 'round', sides: 12 }),
          ball([12, 42, 7], UP, 10.5, 10.5, '#f5c531', { skin: 'round', sides: 12 }),
          turned(
            [18, 40, 13],
            [0.8, -0.2, 0.7],
            [
              [0, 4.4, '#ef7d22'],
              [10, 1.8, '#ef7d22'],
            ],
            {
              sides: 8,
              skin: 'bare',
              cap: 'bare',
            },
          ),
          ball([10.4, 46.4, 16], UP, 2, 2, '#0d1730', { skin: 'bare', sides: 8 }),
          ball([20.4, 46.4, 9.4], UP, 2, 2, '#0d1730', { skin: 'bare', sides: 8 }),
        ],
        /* Two hops, the second smaller. The captain has been disturbed. */
        pose: ({ tapped }) => {
          const by = tapped === null ? 1 : Math.min(1, tapped / 0.95);
          const hop = Math.abs(Math.sin(by * Math.PI * 2)) * (1 - by * 0.6) * (by < 1 ? 7 : 0);
          return ([x, y, z]) => [x, y + hop, z];
        },
      },
    ],
  };
}

/** Larkhill: a family house, and the hedge somebody let their teenager cut. */
export function larkhill(): Model {
  const home = { at: [-19, 1, 0] as V3, size: [28, 15, 26] as V3 };
  const LEAF = '#3f8a4c';
  const ear = (x: number): Part =>
    turned(
      [x, 44, -1],
      [x > 18 ? 0.35 : -0.35, 1, 0],
      [
        [0, 7, LEAF],
        [14, 0.4, LEAF],
      ],
      { sides: 7, skin: 'bare' },
    );
  const patch = (x: number): Part =>
    ball([x, 40, 11.4], [1, 0, 0.1], 7, 5.4, '#1f4d2c', { skin: 'bare', sides: 10 });
  const eye = (x: number): Part =>
    ball([x, 43, 15.6], UP, 2.7, 2.7, '#ffffff', { skin: 'bare', sides: 8 });
  return {
    lights: [
      { at: [-19, 9, 15], colour: WARM, reach: 24 },
      { at: [18, 2, 16], colour: WARM, reach: 18 },
    ],
    parts: [
      ball([36, 14, -9], [0.2, 1, 0], 13, 5, LEAF, { sides: 9 }),
      ball([36, 24, -9], [0, 1, 0], 4, 5.2, '#1f4d2c', { sides: 9 }),
      box({ ...home, wall: '#f0e2c6' }),
      panes(home, [2, 2], 1, PANE),
      pitched([-19, 16, 0], [32, 13, 30], '#b5533c', '#f0e2c6', 'east'),
      box({ at: [-28, 22, -6], size: [4.4, 12, 4.4], wall: '#8a4634' }),
      turned(
        [18, 1, 0],
        UP,
        [
          [0, 14, LEAF],
          [10, 15, LEAF],
          [20, 13, LEAF],
          [26, 8, LEAF],
        ],
        { sides: 12, skin: 'round' },
      ),
      ear(9),
      ear(27),
      ball([18, 35, 0], [1, 0, 0], 15, 13, LEAF, { sides: 14 }),
      patch(10.6),
      patch(25.4),
      eye(10.6),
      eye(25.4),
      ball([18, 34, 13], [0, 0, 1], 6, 5.4, '#8fc48a', { skin: 'bare', sides: 10 }),
      ball([18, 36.4, 18.4], [1, 0, 0], 3.2, 2.6, '#0d1730', { skin: 'bare', sides: 8 }),
    ],
  };
}

/** Linden Gate: a villa behind gold gates, and what the gates are really guarding. */
export function lindenGate(): Model {
  const villa = { at: [0, 1, -20] as V3, size: [40, 13, 18] as V3 };
  const wall = (x: number, w: number): Part =>
    box({ at: [x, 1, 14], size: [w, 10, 3.6], wall: '#e6dcc6', roof: '#f4ecd9' });
  const pillar = (x: number): Part =>
    box({ at: [x, 1, 14], size: [8, 18, 8], wall: '#efe5d0', roof: '#fff6e2' });
  const bin = (x: number): readonly Part[] => [
    turned(
      [x, 19, 14],
      UP,
      [
        [0, 3.6, '#8d99a8'],
        [10, 4.6, '#8d99a8'],
      ],
      { sides: 10 },
    ),
    turned(
      [x, 29, 14],
      UP,
      [
        [0, 5.6, '#c3ccd8'],
        [1.8, 4.6, '#c3ccd8'],
      ],
      { sides: 10 },
    ),
  ];
  const bars = Array.from({ length: 7 }, (_, k): Part => {
    const x = -10.2 + k * 3.4;
    const tall = 12 + Math.sin((k / 6) * Math.PI) * 7;
    return box({
      at: [x, 1, 14],
      size: [1.3, tall, 1.3],
      wall: '#e9ae2c',
      skin: 'bare',
      top: 'bare',
    });
  });
  const lime = (x: number, z: number): Part => ball([x, 10, z], UP, 9, 6, '#4f7f5c', { sides: 9 });
  return {
    lights: [
      { at: [0, 9, -10], colour: WARM, reach: 30 },
      { at: [-17, 22, 18], colour: WARM, reach: 13 },
      { at: [17, 22, 18], colour: WARM, reach: 13 },
    ],
    parts: [
      box({ ...villa, wall: '#fbf4e6' }),
      panes(villa, [5, 2], 2, PANE),
      pitched([0, 14, -20], [44, 9, 22], '#7a8a96', '#fbf4e6', 'east'),
      ...[-9, -3, 3, 9].map((x): Part =>
        turned(
          [x, 1, -8.6],
          UP,
          [
            [0, 1.2, '#ffffff'],
            [12, 1.2, '#ffffff'],
          ],
          { sides: 8 },
        ),
      ),
      box({ at: [0, 13, -9.6], size: [24, 2.4, 5], wall: '#ffffff', roof: '#ffffff' }),
      lime(-29, -4),
      lime(29, -4),
      wall(-29, 16),
      wall(29, 16),
      ...bars,
      box({ at: [0, 8, 14.6], size: [23, 1.4, 1], wall: '#e9ae2c', skin: 'bare', top: 'bare' }),
      pillar(-17),
      pillar(17),
      ...bin(-17),
      ...bin(17),
    ],
  };
}

/** Airport Edge: a control tower that has heard enough, and the plane it is ignoring. */
export function airportEdge(): Model {
  const arc = Array.from({ length: 11 }, (_, k): V3 => {
    const turn = (k / 10) * Math.PI;
    return [Math.cos(turn) * 20, 48 + Math.sin(turn) * 19, 0];
  });
  const cup = (side: 1 | -1): Part =>
    turned(
      [side * 15, 46, 0],
      [side, 0, 0],
      [
        [0, 9, '#e0442f'],
        [6, 8, '#e0442f'],
      ],
      {
        sides: 12,
        skin: 'bare',
        cap: 'bare',
      },
    );
  return {
    lights: [
      { at: [0, 46, 10], colour: '#a5dcf2', reach: 30 },
      { at: [0, 8, 14], colour: WARM, reach: 18 },
    ],
    parts: [
      box({ at: [6, 0, 10], size: [62, 0.6, 42], wall: '#6f7b90', roof: '#7b879b', top: 'bare' }),
      box({ at: [0, 1, -4], size: [36, 8, 22], wall: '#cfd6de', roof: '#dfe5ea' }),
      panes({ at: [0, 1, -4], size: [36, 8, 22] }, [6, 3], 1, PANE),
      turned(
        [0, 9, 0],
        UP,
        [
          [0, 9, '#eef1f4'],
          [28, 6.4, '#eef1f4'],
        ],
        { sides: 12 },
      ),
      cup(-1),
      turned(
        [0, 37, 0],
        UP,
        [
          [0, 9, '#dfe5ea'],
          [4, 14, '#5fa3c8'],
          [14, 16, '#ffffff'],
          [16, 16, '#ffffff'],
          [20, 9, '#ffffff'],
        ],
        { sides: 12, skin: 'round' },
      ),
      {
        ...turned(
          [0, 41.6, 0],
          UP,
          [
            [0, 14.4, '#a5dcf2'],
            [8.6, 16, '#a5dcf2'],
          ],
          {
            sides: 12,
            skin: 'glow',
            cap: 'bare',
          },
        ),
        trim: true,
      },
      ...arc.slice(1).map((to, k): Part => {
        const from = arc[k] ?? to;
        return turned(
          from,
          [to[0] - from[0], to[1] - from[1], 0],
          [
            [0, 2.2, '#e0442f'],
            [Math.hypot(to[0] - from[0], to[1] - from[1]) + 0.6, 2.2, '#e0442f'],
          ],
          { sides: 6, skin: 'bare', cap: 'bare' },
        );
      }),
      cup(1),
      plate(
        [
          [18, 6, 20],
          [26, 6, 14],
          [20, 6, 2],
          [15, 6, 3],
        ],
        [0, -1, 0],
        '#2467b8',
      ),
      turned(
        [6, 6.4, 24],
        [26, 0, -11],
        [
          [0, 1, '#ffffff'],
          [4, 3.4, '#ffffff'],
          [26, 3.4, '#ffffff'],
          [35, 1.2, '#ffffff'],
        ],
        { sides: 10, skin: 'round' },
      ),
      plate(
        [
          [20, 6.4, 21],
          [28, 6.4, 18],
          [32, 6.4, 33],
          [27, 6.4, 34],
        ],
        [0, -1, 0],
        '#2467b8',
      ),
      plate(
        [
          [33, 8, 12.6],
          [38, 8, 10.6],
          [41, 18, 9.4],
          [37, 18, 11],
        ],
        [0, 0, -1],
        '#2467b8',
      ),
    ],
  };
}

export const MODELS: Readonly<Record<string, () => Model>> = {
  'market-row': marketRow,
  'tower-quay': towerQuay,
  'ring-road': ringRoad,
  'silk-walk': silkWalk,
  lampside,
  'old-lanes': oldLanes,
  'the-green': theGreen,
  waterfront,
  larkhill,
  hillcrest,
  'villa-estate': lindenGate,
  'airport-edge': airportEdge,
  glasswharf,
};
