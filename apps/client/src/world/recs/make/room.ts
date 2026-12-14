/**
 * The room the example threshold opens: a living room at the interiors
 * board's level, so the glass has something to be the wall of.
 *
 * Interiors board: a material pair per room (oak and cream here), the window
 * wall as the view, light as layout (a downlight grid, one pendant over the
 * table, a floor lamp, warm light under the shelves), set dressing at three
 * heights, and a threshold to a balcony used as a room.
 *
 * Room space: origin at the north-west corner of the floor, x across, z
 * towards the glass. Lane 7 owns the interior kit; this is a stand-in room
 * built on the yard's parts so the threshold can be judged in a real one.
 */

import { EXAMPLE_THRESHOLD_ROOM, type LightSlot, type ThresholdDef } from '@roomate/content';
import { box, drum, mass, place, standing, type Part } from '../kit/parts.ts';
import { lightSlot } from './lights.ts';
import { smallPlant } from './planting.ts';

export interface RoomBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
}

function sofa(): Part[] {
  return [
    standing('fabricCream', 0, 0.08, 0, 2.5, 0.34, 0.95, { tag: 'sofa' }),
    standing('fabricCream', 0, 0.42, -0.36, 2.5, 0.44, 0.24),
    standing('fabricCream', -1.15, 0.42, 0.02, 0.22, 0.2, 0.9),
    standing('fabricCream', 1.15, 0.42, 0.02, 0.22, 0.2, 0.9),
    standing('fabricCream', -0.6, 0.42, 0.06, 1.05, 0.12, 0.7, { tint: '#f4ecdc' }),
    standing('fabricCream', 0.6, 0.42, 0.06, 1.05, 0.12, 0.7, { tint: '#f4ecdc' }),
    box('fabricTerracotta', -0.85, 0.7, -0.18, 0.44, 0.4, 0.14, { tiltX: -0.25 }),
    box('fabricTeal', -0.35, 0.68, -0.2, 0.4, 0.36, 0.14, { tiltX: -0.25 }),
    box('fabricCharcoal', 0.8, 0.7, -0.18, 0.44, 0.4, 0.14, { tiltX: -0.25 }),
    /* A throw over one arm. */
    box('fabricTerracotta', 1.15, 0.64, 0.1, 0.26, 0.03, 0.7, { tint: '#b9764e' }),
    ...[-1.15, 1.15].flatMap((x) => [
      standing('oak', x, 0, 0.38, 0.06, 0.08, 0.06),
      standing('oak', x, 0, -0.38, 0.06, 0.08, 0.06),
    ]),
  ];
}

function armchair(): Part[] {
  return [
    standing('fabricTeal', 0, 0.1, 0, 0.82, 0.3, 0.8, { tag: 'armchair' }),
    standing('fabricTeal', 0, 0.4, -0.32, 0.82, 0.46, 0.18),
    standing('fabricTeal', -0.36, 0.4, 0.03, 0.12, 0.16, 0.7),
    standing('fabricTeal', 0.36, 0.4, 0.03, 0.12, 0.16, 0.7),
    ...[-0.34, 0.34].flatMap((x) => [
      drum('oak', x, 0, 0.3, 0.05, 0.1),
      drum('oak', x, 0, -0.3, 0.05, 0.1),
    ]),
  ];
}

function coffeeTable(): Part[] {
  return [
    standing('oak', 0, 0.3, 0, 1.2, 0.05, 0.65, { tag: 'coffee-table' }),
    standing('metalDark', -0.5, 0, 0, 0.04, 0.3, 0.55),
    standing('metalDark', 0.5, 0, 0, 0.04, 0.3, 0.55),
    /* Books, a bowl of fruit, a vase: two or three things per surface. */
    standing('fabricTeal', -0.3, 0.35, 0.05, 0.3, 0.035, 0.22),
    standing('fabricTerracotta', -0.28, 0.385, 0.05, 0.26, 0.03, 0.2),
    drum('stonePale', 0.3, 0.35, -0.05, 0.3, 0.07),
    mass('bloom', 0.26, 0.45, -0.05, 0.1, 0.1, 0.1, { tint: '#d98a3c' }),
    mass('bloom', 0.35, 0.45, -0.02, 0.1, 0.1, 0.1, { tint: '#c9502e' }),
    mass('bloom', 0.3, 0.46, -0.11, 0.1, 0.1, 0.1, { tint: '#e2c044' }),
  ];
}

function diningSet(): Part[] {
  const parts: Part[] = [
    standing('oak', 0, 0.72, 0, 1.7, 0.05, 0.85, { tag: 'dining-table' }),
    ...[-0.75, 0.75].flatMap((x) =>
      [-0.34, 0.34].map((z) => standing('oak', x, 0, z, 0.06, 0.72, 0.06)),
    ),
    drum('stonePale', 0, 0.77, 0, 0.16, 0.22),
    ...place(smallPlant('flowering', 4), 0, 0.92, 0).map((p) => ({
      ...p,
      w: p.w * 0.5,
      h: p.h * 0.5,
      d: p.d * 0.5,
      y: 0.92 + (p.y - 0.92) * 0.5,
    })),
  ];
  for (const [x, z, turn] of [
    [-0.45, 0.62, Math.PI],
    [0.45, 0.62, Math.PI],
    [-0.45, -0.62, 0],
    [0.45, -0.62, 0],
  ] as const) {
    parts.push(
      ...place(
        [
          standing('fabricCharcoal', 0, 0.42, 0, 0.42, 0.05, 0.42, { tag: 'chair' }),
          standing('oak', 0, 0.47, -0.19, 0.42, 0.42, 0.04),
          ...[-0.18, 0.18].flatMap((cx) => [
            drum('metalDark', cx, 0, 0.17, 0.03, 0.42),
            drum('metalDark', cx, 0, -0.17, 0.03, 0.42),
          ]),
        ],
        x,
        0,
        z,
        turn,
      ),
    );
  }
  return parts;
}

/** A plant in a pot, at one of three sizes. */
function potPlant(size: 0 | 1 | 2): Part[] {
  const scale = [0.55, 1, 1.7][size] ?? 1;
  return [
    drum('stonePale', 0, 0, 0, 0.36 * scale, 0.34 * scale, {
      tint: size === 1 ? '#c8643c' : '#e2dccd',
    }),
    drum('soil', 0, 0.33 * scale, 0, 0.3 * scale, 0.02),
    ...place(
      smallPlant(size === 2 ? 'broadleaf' : size === 1 ? 'fern' : 'grass-tuft', size + 3),
      0,
      0.34 * scale,
      0,
    ).map((p) => ({
      ...p,
      w: p.w * scale,
      h: p.h * scale,
      d: p.d * scale,
      y: 0.34 * scale + (p.y - 0.34 * scale) * scale,
    })),
  ];
}

export function buildRoom(def: ThresholdDef): RoomBuild {
  const room = EXAMPLE_THRESHOLD_ROOM;
  const { width: w, depth: d, wallHeight: h } = room;
  const parts: Part[] = [];
  const lights: LightSlot[] = [];
  const t = 0.16;

  /* Shell: an oak floor, plaster walls with a skirting, a ceiling. The glass wall is the fourth side. */
  parts.push(
    box('oak', w / 2, -0.06, d / 2, w, 0.12, d, { tag: 'room-floor' }),
    box('plaster', w / 2, h + 0.06, d / 2, w + t * 2, 0.12, d + t * 2, { tag: 'ceiling' }),
    standing('plaster', w / 2, 0, -t / 2, w + t * 2, h, t, { tag: 'room-wall' }),
    standing('plaster', -t / 2, 0, d / 2, t, h, d),
    standing('plaster', w + t / 2, 0, d / 2, t, h, d),
    standing('plaster', def.from[0] / 2, 0, d + t / 2, def.from[0], h, t),
    standing('plaster', (def.to[0] + w) / 2, 0, d + t / 2, w - def.to[0], h, t),
    standing(
      'plaster',
      (def.from[0] + def.to[0]) / 2,
      def.height + 0.07,
      d + t / 2,
      def.to[0] - def.from[0],
      h - def.height - 0.07,
      t,
    ),
    standing('oak', w / 2, 0, 0.012, w, 0.09, 0.024),
    standing('oak', 0.012, 0, d / 2, 0.024, 0.09, d),
    standing('oak', w - 0.012, 0, d / 2, 0.024, 0.09, d),
  );

  /* The back wall: oak slats, a low unit, a screen, and shelves that are full. */
  parts.push(
    standing('oakSlat', w * 0.36, 0, 0.03, w * 0.62, h, 0.05, { tag: 'slat-wall' }),
    standing('metalDark', w * 0.36, 0.14, 0.3, 2.6, 0.4, 0.44, { tag: 'media-unit' }),
    standing('oak', w * 0.36, 0.54, 0.3, 2.66, 0.035, 0.48),
    standing('fabricCharcoal', w * 0.36, 0.95, 0.09, 1.6, 0.92, 0.05, {
      tint: '#16181b',
      tag: 'screen',
    }),
    /* The cable from the screen down to the unit. */
    standing('metalDark', w * 0.36 + 0.2, 0.57, 0.07, 0.02, 0.4, 0.01),
    drum('stonePale', w * 0.36 - 1.05, 0.575, 0.3, 0.14, 0.3),
    standing('fabricTeal', w * 0.36 + 0.95, 0.575, 0.3, 0.3, 0.04, 0.22),
    standing('fabricTerracotta', w * 0.36 + 0.95, 0.615, 0.3, 0.26, 0.035, 0.2),
  );
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const y = 0.95 + shelf * 0.5;
    const x = w - 1.05;
    parts.push(
      standing('oak', x, y, 0.16, 1.7, 0.04, 0.3, { tag: 'shelf' }),
      /* Warm light under each shelf. */
      box('glowWarm', x, y - 0.012, 0.1, 1.6, 0.015, 0.03, { tint: '#ffcf96' }),
    );
    for (let book = 0; book < 6; book += 1) {
      const tint =
        ['#3f8f8a', '#c8643c', '#efe6d4', '#3c3d42', '#b07a4c', '#d9b23c'][
          (book + shelf * 2) % 6
        ] ?? '#efe6d4';
      parts.push(
        standing(
          'fabricCream',
          x - 0.7 + book * 0.075,
          y + 0.04,
          0.16,
          0.055,
          0.24 - (book % 3) * 0.03,
          0.19,
          { tint },
        ),
      );
    }
    parts.push(
      drum('stonePale', x + 0.25, y + 0.04, 0.16, 0.13, 0.2 - shelf * 0.03, {
        tint: shelf === 1 ? '#c8643c' : '#e2dccd',
      }),
    );
    parts.push(
      ...place(smallPlant('trailing', shelf), x + 0.6, y + 0.12, 0.16).map((p) => ({
        ...p,
        w: p.w * 0.6,
        d: p.d * 0.6,
        h: p.h * 0.7,
      })),
    );
  }
  /* A picture, and a mirror by the side wall. */
  parts.push(
    standing('metalDark', 0.03, 1.05, 3.2, 0.03, 0.9, 1.3, { tag: 'picture' }),
    standing('fabricCream', 0.05, 1.1, 3.2, 0.02, 0.8, 1.2, { tint: '#d7c3a1' }),
    standing('fabricTerracotta', 0.062, 1.3, 3.0, 0.012, 0.42, 0.5),
    standing('fabricTeal', 0.062, 1.2, 3.55, 0.012, 0.3, 0.34),
  );

  /* Zones: a rug with the sofa, a chair and the low table; the dining table by the glass. */
  const sx = room.sofa.x;
  const sz = room.sofa.z;
  parts.push(
    box('rug', sx, 0.008, sz + 1.05, 3.4, 0.016, 2.3, { tag: 'rug' }),
    box('rug', sx, 0.012, sz + 1.05, 3.1, 0.016, 2, { tint: '#cfbfa4' }),
    ...place(sofa(), sx, 0, sz, 0),
    ...place(coffeeTable(), sx, 0, sz + 1.15, 0),
    ...place(armchair(), sx + 1.95, 0, sz + 1.2, -Math.PI / 2 - 0.25),
    ...place(diningSet(), 1.55, 0, d - 1.25, 0),
    ...place(potPlant(2), w - 0.5, 0, d - 0.55, 0),
    ...place(potPlant(1), 0.45, 0, 0.6, 0),
    ...place(potPlant(0), sx + 1.55, 0.575, 0.3, 0).map((p) => ({ ...p, y: p.y })),
  );

  /* A floor lamp by the sofa: a slim stem and a shade that glows. */
  parts.push(
    drum('metalDark', sx + 1.75, 0, sz - 0.25, 0.28, 0.03),
    drum('metalDark', sx + 1.75, 0, sz - 0.25, 0.025, 1.45),
    drum('glowLamp', sx + 1.75, 1.36, sz - 0.25, 0.34, 0.3, { tint: '#ffe2b8', tag: 'floor-lamp' }),
  );
  lights.push(lightSlot('wall-washer', sx + 1.75, 1.4, sz - 0.25, 0));

  /* One pendant over the table, about 0.75 m above it. */
  parts.push(
    drum('metalDark', 1.55, 1.92, d - 1.25, 0.012, h - 1.92),
    drum('metalDark', 1.55, 1.5, d - 1.25, 0.5, 0.2, { tag: 'pendant' }),
    drum('glowLamp', 1.55, 1.49, d - 1.25, 0.44, 0.03),
  );
  lights.push(lightSlot('step-light', 1.55, 1.5, d - 1.25, 0.77));

  /* A downlight grid at about 1.2 m. */
  for (let x = 0.9; x < w; x += 1.3) {
    for (let z = 0.9; z < d; z += 1.3) {
      /* The fitting glows on every tier; only the ones over the seats throw a card, or the floor washes out. */
      parts.push(
        drum('metalDark', x, h - 0.012, z, 0.13, 0.012),
        drum('glowWarm', x, h - 0.02, z, 0.09, 0.01),
      );
      if (Math.abs(x - room.sofa.x) < 0.9 && z < 3)
        lights.push(lightSlot('soffit-downlight', x, h, z, 0));
    }
  }

  /* Linen curtains drawn back to either side of the glass. */
  for (const x of [def.from[0] + 0.14, def.to[0] - 0.14]) {
    for (let fold = 0; fold < 4; fold += 1) {
      parts.push(
        standing(
          'fabricCream',
          x + (fold - 1.5) * 0.07,
          0.02,
          d - 0.2 - (fold % 2) * 0.05,
          0.09,
          def.height - 0.06,
          0.07,
          { tint: fold % 2 === 0 ? '#e9dfcc' : '#f4ecdc', tag: 'curtain' },
        ),
      );
    }
  }
  parts.push(
    box(
      'metalDark',
      (def.from[0] + def.to[0]) / 2,
      def.height + 0.02,
      d - 0.2,
      def.to[0] - def.from[0] + 0.4,
      0.03,
      0.03,
    ),
  );

  return { parts, lights };
}

/** The balcony as a room: two chairs, a small table, a lantern. */
export function balconyFurniture(x: number, z: number): Part[] {
  const chair = (cx: number, turn: number): Part[] =>
    place(
      [
        standing('fabricCream', 0, 0.3, 0, 0.6, 0.12, 0.6, { tag: 'balcony-chair' }),
        standing('timber', 0, 0.24, 0, 0.66, 0.06, 0.66),
        standing('timber', 0, 0.3, -0.3, 0.66, 0.44, 0.05, { tiltX: -0.18 }),
        ...[-0.29, 0.29].flatMap((lx) => [
          standing('timber', lx, 0, 0.29, 0.05, 0.42, 0.05),
          standing('timber', lx, 0, -0.29, 0.05, 0.42, 0.05),
        ]),
      ],
      x + cx,
      0,
      z,
      turn,
    );
  return [
    ...chair(-0.75, 0.5),
    ...chair(0.75, -0.5),
    drum('metalDark', x, 0, z + 0.25, 0.4, 0.44),
    drum('timber', x, 0.44, z + 0.25, 0.5, 0.03),
    standing('metalDark', x, 0.47, z + 0.25, 0.12, 0.2, 0.12),
    standing('glowLamp', x, 0.49, z + 0.25, 0.09, 0.15, 0.09, { tag: 'lantern' }),
  ];
}
