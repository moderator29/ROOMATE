/**
 * The clubhouse (W-12): a hall with a glass front, a gym you can see into, a
 * hard court behind a fence, the events board, and the lawn the film is
 * shown on. Its pool comes from the pool kit.
 *
 * Built in its own space: the hall's front looks toward -x, where the
 * arrival loop is; +z is the pool side and -z the court side.
 */

import { poolFromRect, type LightSlot, type PoolDef } from '@roomate/content';
import { box, drum, mass, place, standing, type Part } from '../kit/parts.ts';
import { framedWindow } from './house.ts';
import { lightSlot, lightSlotParts } from './lights.ts';
import { hedge, palmTree } from './planting.ts';

export interface ClubhouseBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly pool: PoolDef;
  /** Where the events board stands, and where the three facilities are entered. */
  readonly spots: Readonly<Record<'board' | 'pool' | 'gym' | 'court', { x: number; z: number }>>;
}

const G = 0.14;

export function buildClubhouse(x: number, z: number): ClubhouseBuild {
  const local: Part[] = [];
  const lights: LightSlot[] = [];

  /* Ground: a stone forecourt, lawn, and the pool terrace. */
  local.push(
    box('pavingStone', 5, G - 0.2, 0, 30, 0.4, 20, { tag: 'forecourt' }),
    box('lawn', 8, G - 0.21, 0, 70, 0.4, 84, { tint: '#78a25a', tag: 'club-lawn' }),
  );

  /* The hall: pale stone ends, a glass front under a deep slab, a clerestory, bronze fins. */
  const hall = { x: 12, z: 0, w: 12, d: 18, h: 4.5 };
  local.push(
    standing('stonePale', hall.x, G, hall.z, hall.w, hall.h, hall.d, { tag: 'clubhouse' }),
    standing('stoneCharcoal', hall.x, G, hall.z, hall.w + 0.08, 0.5, hall.d + 0.08),
    box('renderWhite', hall.x - 1.6, G + hall.h + 0.22, hall.z, hall.w + 5, 0.44, hall.d + 3, {
      tag: 'slab-eave',
    }),
    box('timber', hall.x - hall.w / 2 - 1.7, G + hall.h - 0.02, hall.z, 3.2, 0.04, hall.d + 2.8, {
      tag: 'soffit',
    }),
    box('roofDark', hall.x - 1.6, G + hall.h + 0.46, hall.z, hall.w + 4.5, 0.04, hall.d + 2.5),
    ...place(
      framedWindow(13, 3.4, true, 'metalDark', 21),
      hall.x - hall.w / 2,
      G + 1.85,
      hall.z,
      Math.PI / 2,
    ),
    /* The doors in the middle of the glass, and a mat. */
    standing('metalDark', hall.x - hall.w / 2 - 0.2, G, hall.z, 0.1, 2.5, 2.2),
    standing('glowLamp', hall.x - hall.w / 2 - 0.27, G + 0.08, hall.z, 0.02, 2.3, 2, {
      tint: '#ffe2b8',
      tag: 'club-doors',
    }),
    box('fabricCharcoal', hall.x - hall.w / 2 - 1, G + 0.012, hall.z, 1.4, 0.02, 2.2),
  );
  for (const dz of [-1, 1]) {
    for (let i = 0; i < 6; i += 1)
      local.push(
        standing(
          'bronze',
          hall.x - hall.w / 2 - 0.3,
          G,
          hall.z + dz * (7.2 + i * 0.3),
          0.4,
          hall.h,
          0.06,
          { tag: 'fin-screen' },
        ),
      );
    local.push(
      standing(
        'steel',
        hall.x - hall.w / 2 - 3.1,
        G,
        hall.z + dz * (hall.d / 2 + 0.9),
        0.12,
        hall.h,
        0.12,
      ),
    );
  }
  for (let i = 0; i < 7; i += 1)
    lights.push(
      lightSlot(
        'soffit-downlight',
        hall.x - hall.w / 2 - 1.7,
        G + hall.h - 0.05,
        hall.z - 7.8 + i * 2.6,
        G,
      ),
    );

  /* The gym, to the court side: a lower wing, all glass, with the kit in silhouette against the light. */
  const gym = { x: 11, z: -15.5, w: 10, d: 9, h: 3.4 };
  local.push(
    standing('stoneCharcoal', gym.x, G, gym.z, gym.w, gym.h, gym.d, { tag: 'gym' }),
    standing('glowCool', gym.x - 0.4, G + 0.3, gym.z, gym.w - 0.6, gym.h - 0.7, gym.d - 0.6, {
      tint: '#e6ecf5',
      tag: 'gym-room',
    }),
    box('renderWhite', gym.x - 0.6, G + gym.h + 0.15, gym.z, gym.w + 2.2, 0.3, gym.d + 1.2),
    standing('glass', gym.x - gym.w / 2 - 0.04, G + 0.3, gym.z, 0.03, gym.h - 0.7, gym.d - 0.6, {
      tag: 'gym-glass',
    }),
    standing('rubber', gym.x - gym.w / 2 + 0.3, G, gym.z, 0.7, 0.3, gym.d - 0.6),
  );
  for (let i = 0; i < 4; i += 1)
    local.push(
      standing(
        'metalDark',
        gym.x - gym.w / 2 - 0.05,
        G,
        gym.z - gym.d / 2 + 0.3 + (i * (gym.d - 0.6)) / 3,
        0.07,
        gym.h - 0.3,
        0.07,
      ),
    );
  for (const [dz, kind] of [
    [-2.8, 'tread'],
    [-1.1, 'tread'],
    [1, 'rack'],
    [2.9, 'bench'],
  ] as const) {
    const gx = gym.x - gym.w / 2 + 1.1;
    if (kind === 'tread') {
      local.push(
        standing('metalDark', gx + 0.5, G + 0.3, gym.z + dz, 1.7, 0.18, 0.7, { tag: 'treadmill' }),
        standing('metalDark', gx - 0.2, G + 0.3, gym.z + dz - 0.32, 0.06, 1.2, 0.06),
        standing('metalDark', gx - 0.2, G + 0.3, gym.z + dz + 0.32, 0.06, 1.2, 0.06),
        box('metalDark', gx - 0.2, G + 1.5, gym.z + dz, 0.1, 0.3, 0.7),
      );
    } else if (kind === 'rack') {
      local.push(
        standing('metalDark', gx, G + 0.3, gym.z + dz - 0.6, 0.08, 2.1, 0.08, { tag: 'rack' }),
        standing('metalDark', gx, G + 0.3, gym.z + dz + 0.6, 0.08, 2.1, 0.08),
        box('steel', gx, G + 1.7, gym.z + dz, 0.04, 0.04, 1.8),
        drum('metalDark', gx, G + 1.48, gym.z + dz - 0.75, 0.44, 0.06, { tiltX: Math.PI / 2 }),
        drum('metalDark', gx, G + 1.48, gym.z + dz + 0.75, 0.44, 0.06, { tiltX: Math.PI / 2 }),
      );
    } else {
      local.push(
        standing('fabricCharcoal', gx + 0.3, G + 0.3, gym.z + dz, 1.3, 0.42, 0.36, {
          tag: 'bench',
        }),
        drum('metalDark', gx + 1.3, G + 0.3, gym.z + dz + 0.5, 0.3, 0.2),
        drum('metalDark', gx + 1.3, G + 0.3, gym.z + dz - 0.4, 0.26, 0.18),
      );
    }
  }

  /* The court: a hard court in two colours, full lines, a net, a fence and four lamps. */
  const court = { x: -8, z: -24, w: 18, d: 10.6 };
  local.push(
    box('courtGreen', court.x, G - 0.19, court.z, court.w + 6, 0.4, court.d + 6, {
      tag: 'court-surround',
    }),
    box('courtBlue', court.x, G + 0.012, court.z, court.w, 0.02, court.d, { tag: 'court' }),
  );
  const line = (lx: number, lz: number, w: number, d: number): Part =>
    box('paintWhite', court.x + lx, G + 0.026, court.z + lz, w, 0.012, d, { tag: 'court-line' });
  local.push(
    line(0, -court.d / 2, court.w, 0.07),
    line(0, court.d / 2, court.w, 0.07),
    line(-court.w / 2, 0, 0.07, court.d),
    line(court.w / 2, 0, 0.07, court.d),
    line(0, -court.d / 2 + 1.3, court.w, 0.05),
    line(0, court.d / 2 - 1.3, court.w, 0.05),
    line(-4.6, 0, 0.05, court.d - 2.6),
    line(4.6, 0, 0.05, court.d - 2.6),
    line(0, 0, 9.2, 0.05),
    standing('metalDark', court.x, G, court.z - court.d / 2 - 0.5, 0.1, 1.1, 0.1),
    standing('metalDark', court.x, G, court.z + court.d / 2 + 0.5, 0.1, 1.1, 0.1),
    standing('glassRail', court.x, G + 0.12, court.z, 0.03, 0.82, court.d + 1, {
      tint: '#e9e7df',
      tag: 'net',
    }),
    box('paintWhite', court.x, G + 0.97, court.z, 0.05, 0.06, court.d + 1),
    /* A bench and two bags at the side. */
    standing('timber', court.x - 3, G + 0.4, court.z + court.d / 2 + 2, 1.9, 0.06, 0.4),
    standing('metalDark', court.x - 3.8, G, court.z + court.d / 2 + 2, 0.06, 0.4, 0.36),
    standing('metalDark', court.x - 2.2, G, court.z + court.d / 2 + 2, 0.06, 0.4, 0.36),
    mass('fabricTerracotta', court.x - 1.4, G + 0.2, court.z + court.d / 2 + 2.1, 0.7, 0.36, 0.34),
  );
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    const px = court.x + sx * (court.w / 2 + 2.6);
    const pz = court.z + sz * (court.d / 2 + 2.6);
    local.push(
      drum('metalDark', px, G, pz, 0.14, 7),
      box('metalDark', px - sx * 0.5, G + 7, pz - sz * 0.3, 1, 0.14, 0.5),
      box('glowCool', px - sx * 0.5, G + 6.92, pz - sz * 0.3, 0.9, 0.03, 0.42, {
        tag: 'court-lamp',
      }),
    );
    lights.push(lightSlot('lamp-head', px - sx * 1.5, G + 6.9, pz - sz * 1.2, G));
  }
  for (const sz of [-1, 1]) {
    const fz = court.z + sz * (court.d / 2 + 2.9);
    local.push(
      standing('glassRail', court.x, G, fz, court.w + 5.8, 3, 0.02, {
        tint: '#9fb0a6',
        tag: 'court-fence',
      }),
      box('metalDark', court.x, G + 3, fz, court.w + 5.8, 0.05, 0.05),
    );
    for (let i = 0; i <= 8; i += 1)
      local.push(
        drum(
          'metalDark',
          court.x - (court.w + 5.8) / 2 + (i * (court.w + 5.8)) / 8,
          G,
          fz,
          0.06,
          3,
        ),
      );
  }

  /* The events board by the door: a timber frame, a cork field, cards pinned to it, a light over it. */
  const board = { x: 3.2, z: 6.4 };
  local.push(
    standing('timberDark', board.x, G, board.z - 0.9, 0.1, 2.2, 0.1, { tag: 'events-board' }),
    standing('timberDark', board.x, G, board.z + 0.9, 0.1, 2.2, 0.1),
    standing('timber', board.x, G + 0.9, board.z, 0.06, 1.2, 1.9),
    box('timberDark', board.x, G + 2.2, board.z, 0.5, 0.06, 2.1),
  );
  const cards = ['#f1ead8', '#d9b23c', '#f1ead8', '#3f8f8a', '#c8643c', '#f1ead8'];
  cards.forEach((tint, i) => {
    local.push(
      box(
        'fabricCream',
        board.x - 0.04,
        G + 1.75 - Math.floor(i / 3) * 0.5,
        board.z - 0.55 + (i % 3) * 0.55,
        0.012,
        0.36,
        0.42,
        { tint, tag: 'event-card' },
      ),
      drum(
        'fabricTerracotta',
        board.x - 0.05,
        G + 1.9 - Math.floor(i / 3) * 0.5,
        board.z - 0.55 + (i % 3) * 0.55,
        0.03,
        0.02,
        { tiltZ: Math.PI / 2 },
      ),
    );
  });
  lights.push(lightSlot('wall-washer', board.x - 0.4, G + 2.15, board.z, G));

  /* Planting and a film lawn: palms at the forecourt, hedges round the pool terrace, a screen frame on the lawn. */
  for (const dz of [-9, 9]) {
    local.push(...palmTree(-3.4, G, dz, 8));
    lights.push(lightSlot('tree-uplight', -2.9, G + 0.1, dz + 0.4, G));
  }
  local.push(...hedge(-4, G, 21, 26, 1, 0.9), ...hedge(26, G, 26, 22, 1.2, 0.9, Math.PI / 2));
  local.push(
    standing('metalDark', 30, G, -6, 0.1, 3.6, 0.1),
    standing('metalDark', 30, G, 0, 0.1, 3.6, 0.1),
    standing('fabricCream', 30, G + 0.7, -3, 0.05, 2.8, 5.9, {
      tint: '#f6f3ec',
      tag: 'lawn-screen',
    }),
  );
  for (let i = 0; i < 5; i += 1)
    local.push(
      box(
        i % 2 === 0 ? 'fabricTerracotta' : 'fabricTeal',
        24.5 - (i % 2) * 1.6,
        G + 0.03,
        -5.4 + i * 1.2,
        1.4,
        0.03,
        1,
        { tag: 'blanket' },
      ),
    );

  const pool = poolFromRect('kingswell-pool', { x: x + 6, z: z + 30, width: 25, depth: 8 }, 2, {
    level: G,
    loungers: 8,
    shallow: 1.1,
  });
  local.push(box('pavingStone', 6, G - 0.2, 30, 33, 0.4, 17, { tag: 'pool-terrace' }));

  const worldLights = lights.map((slot) => ({ ...slot, x: slot.x + x, z: slot.z + z }));
  return {
    parts: [...place(local, x, 0, z), ...lightSlotParts(worldLights)],
    lights: worldLights,
    pool,
    spots: {
      board: { x: x + board.x - 1.3, z: z + board.z },
      pool: { x: x - 2, z: z + 23 },
      gym: { x: x + gym.x - gym.w / 2 - 1.4, z: z + gym.z },
      court: { x: x + court.x, z: z + court.z + court.d / 2 + 3.6 },
    },
  };
}
