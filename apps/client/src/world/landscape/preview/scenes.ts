/**
 * The planting harness's scenes: the five showcase homes' surroundings, each
 * laid out as data and planted through `showcasePlanting`, the same call
 * Lane 10 and Lane 26 make. The massing here is stand-in boxes for this page
 * only (Lane 10 owns the real kit); everything that grows is the library's.
 */

import type { ClimateBand } from '@roomate/content';
import {
  BUNGALOW_COURT,
  BUNGALOW_PAVILION,
  BUNGALOW_SLAB,
  DUPLEX_SPLIT,
  DUPLEX_STACK,
  TERN_HOUSE,
} from '@roomate/content';
import {
  assembleBuilding,
  plantAlong,
  plantBuilding,
  wallsOf,
  vergeAlong,
  type AssembledBuilding,
  type BuildingPlacement,
  showcasePlanting,
  type Bounds,
  type Keepouts,
  type LawnRecord,
  type PlantRecord,
  type Point,
  type ShowcasePlot,
} from '@roomate/world';

export type Vec3 = readonly [number, number, number];

/** A box of stand-in massing: ground storey, upper storey, parapet, glass. */
export interface Mass {
  readonly bounds: Bounds;
  readonly y0: number;
  readonly y1: number;
  readonly colour: string;
  /** Glass lights up at night. */
  readonly glass?: boolean;
  readonly opacity?: number;
}

export interface HarnessScene {
  /** Lane 10's real buildings, assembled, when the scene uses the kit. */
  readonly kit?: readonly AssembledBuilding[];
  readonly masses: readonly Mass[];
  readonly water: readonly { readonly bounds: Bounds; readonly y: number }[];
  readonly lamps: readonly Point[];
  readonly plants: readonly PlantRecord[];
  readonly lawns: readonly LawnRecord[];
  readonly cameras: Readonly<Record<string, { readonly position: Vec3; readonly aim: Vec3 }>>;
}

const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const box = (minX: number, maxX: number, minZ: number, maxZ: number): Bounds => ({
  minX,
  maxX,
  minZ,
  maxZ,
});
const mass = (
  bounds: Bounds,
  y0: number,
  y1: number,
  colour: string,
  extra: Partial<Mass> = {},
): Mass => ({
  bounds,
  y0,
  y1,
  colour,
  ...extra,
});

const PALETTE = {
  road: '#55585a',
  kerb: '#b9b8b2',
  paving: '#a9a8a2',
  drive: '#c4c1b8',
  stone: '#4a4b4d',
  stoneLight: '#55575a',
  cladding: '#ddd3c0',
  render: '#ece6da',
  parapet: '#2a2b2d',
  glass: '#2b3136',
  wall: '#d8d1c2',
  coping: '#d9d4c6',
} as const;

/** A street section along X: road, kerbs, verges and pavements, both sides. */
function streetSection(
  length: number,
  road: number,
): {
  masses: Mass[];
  keepouts: Pick<Keepouts, 'roads' | 'openings'>;
  verge: (side: 1 | -1) => { run: { from: Point; to: Point }; width: number };
  gardenAt: number;
} {
  const kerb = 0.2;
  const verge = 1.8;
  const pavement = 1.7;
  const half = length / 2;
  const band = (side: 1 | -1, from: number, to: number): Bounds => {
    const [a, b] = span(side * from, side * to);
    return box(-half, half, a, b);
  };
  const roadBox = box(-half, half, -road, road);
  const masses: Mass[] = [mass(roadBox, -0.02, 0, PALETTE.road)];
  const roads: Bounds[] = [roadBox];
  const openings: Bounds[] = [];
  for (const side of [1, -1] as const) {
    const k = band(side, road, road + kerb);
    masses.push(mass(k, -0.02, 0.13, PALETTE.kerb));
    roads.push(k);
    const p = band(side, road + kerb + verge, road + kerb + verge + pavement);
    masses.push(mass(p, -0.02, 0.1, PALETTE.paving));
    openings.push(p);
  }
  return {
    masses,
    keepouts: { roads, openings },
    verge: (side) => ({
      run: {
        from: { x: -half + 2, z: side * (road + kerb + verge / 2) },
        to: { x: half - 2, z: side * (road + kerb + verge / 2) },
      },
      width: verge * 0.7,
    }),
    gardenAt: road + kerb + verge + pavement,
  };
}

/** The image-2 house: charcoal stone ground floor, cream upper storeys, parapet, glass. */
function houseMasses(
  footprint: Bounds,
  storeys: number,
  front: 1 | -1,
  garage: Bounds | null,
): Mass[] {
  const storey = 3.1;
  const top = storey * storeys;
  const out: Mass[] = [mass(footprint, 0, storey, PALETTE.stone)];
  const faceZ = front === 1 ? footprint.minZ : footprint.maxZ;
  const glassBand = (x0: number, x1: number, y0: number, y1: number): Mass =>
    mass(
      box(x0, x1, Math.min(faceZ - front * 0.06, faceZ), Math.max(faceZ - front * 0.06, faceZ)),
      y0,
      y1,
      PALETTE.glass,
      { glass: true },
    );
  out.push(
    glassBand(
      footprint.minX + 1,
      footprint.minX + (footprint.maxX - footprint.minX) * 0.45,
      0.5,
      2.6,
    ),
  );
  if (storeys > 1) {
    const upper = box(
      footprint.minX + 1,
      garage === null ? footprint.maxX - 1 : garage.minX,
      footprint.minZ - (front === 1 ? 1 : -1),
      footprint.maxZ - (front === 1 ? 1 : -1),
    );
    out.push(mass(upper, storey, top, PALETTE.cladding));
    out.push(
      mass(
        box(upper.minX - 0.1, upper.maxX + 0.1, upper.minZ - 0.1, upper.maxZ + 0.1),
        top,
        top + 0.22,
        PALETTE.parapet,
      ),
    );
    const uf = front === 1 ? upper.minZ : upper.maxZ;
    out.push(
      mass(
        box(
          upper.minX + 1,
          upper.minX + 4.6,
          Math.min(uf, uf - front * 0.08),
          Math.max(uf, uf - front * 0.08),
        ),
        storey + 0.6,
        top - 0.5,
        PALETTE.glass,
        { glass: true },
      ),
    );
  } else {
    out.push(
      mass(
        box(
          footprint.minX - 0.15,
          footprint.maxX + 0.15,
          footprint.minZ - 0.15,
          footprint.maxZ + 0.15,
        ),
        storey,
        storey + 0.25,
        PALETTE.parapet,
      ),
    );
  }
  if (garage !== null) {
    out.push(mass(garage, 0, storey, PALETTE.stoneLight));
    const gf = front === 1 ? garage.minZ : garage.maxZ;
    out.push(
      mass(
        box(
          garage.minX + 0.5,
          garage.maxX - 0.5,
          Math.min(gf, gf - front * 0.04),
          Math.max(gf, gf - front * 0.04),
        ),
        0,
        2.4,
        '#2f3134',
      ),
    );
    out.push(
      mass(
        box(
          garage.minX,
          garage.maxX,
          Math.min(gf, gf - front * 0.04),
          Math.max(gf, gf - front * 0.04),
        ),
        storey,
        storey + 1.1,
        '#a9c3c8',
        { opacity: 0.35 },
      ),
    );
  }
  return out;
}

/** Larkhill: bungalows on the north side, the duplex estate on the south. */
export function larkhill(band: ClimateBand): HarnessScene {
  const section = streetSection(180, 3.6);
  const masses = [...section.masses];
  const footprints: Bounds[] = [];
  const doors: Point[] = [];
  const openings: Bounds[] = [...section.keepouts.openings];
  const plotsBy: Record<'n' | 's', ShowcasePlot[]> = { n: [], s: [] };
  const terraces: Record<string, Bounds> = {};
  const at = section.gardenAt;

  for (const side of [1, -1] as const) {
    const bungalow = side === 1;
    const plot = 22;
    for (let i = -3; i <= 3; i += 1) {
      const cx = i * plot + (bungalow ? 0 : plot / 2);
      const depth = bungalow ? 9 : 10;
      const width = bungalow ? 15 : 12;
      const setback = bungalow ? 8.5 : 7.5;
      const [z0, z1] = span(side * (at + setback), side * (at + setback + depth));
      const footprint = box(cx - width / 2, cx + width / 2, z0, z1);
      const garage = bungalow ? null : box(cx + width / 2 - 4.4, cx + width / 2, z0, z1);
      footprints.push(footprint);
      masses.push(
        ...houseMasses(footprint, bungalow ? 1 : 2 + ((i + 5) % 3 === 0 ? 1 : 0), side, garage),
      );
      const front = side === 1 ? footprint.minZ : footprint.maxZ;
      const door = { x: cx - 2.5, z: front - side * 0.4 };
      doors.push(door);
      const driveX = bungalow ? cx + width / 2 - 2 : cx + width / 2 - 2.2;
      const [d0, d1] = span(side * (at - 1.9 - 0.2), front);
      const drive = box(driveX - 1.8, driveX + 1.8, d0, d1);
      const [p0, p1] = span(side * at, door.z);
      const path = box(door.x - 0.7, door.x + 0.7, p0, p1);
      openings.push(drive, path);
      masses.push(mass(drive, 0, 0.11, PALETTE.drive), mass(path, 0, 0.08, PALETTE.drive));
      const [g0, g1] = span(side * (at + 1.1), front - side * 0.2);
      const id = `${bungalow ? 'b' : 'd'}${i + 3}`;
      const boundaryZ = side * (at + 0.55);
      const p: ShowcasePlot = {
        id,
        footprint,
        door,
        garden: box(cx - plot / 2 + 0.6, cx + plot / 2 - 0.6, g0, g1),
        boundary: {
          from: { x: cx - plot / 2, z: boundaryZ },
          to: { x: cx + plot / 2, z: boundaryZ },
        },
        sides: [
          {
            from: { x: cx - plot / 2 + 0.6, z: boundaryZ + side * 0.8 },
            to: { x: cx - plot / 2 + 0.6, z: side * (at + setback + depth) },
          },
        ],
        bed: {
          from: { x: footprint.minX + 0.6, z: front - side * 0.9 },
          to: { x: door.x - 1, z: front - side * 0.9 },
        },
        ...(garage === null
          ? {}
          : {
              terraces: [
                {
                  run: {
                    from: { x: garage.minX + 0.4, z: front + side * 0.5 },
                    to: { x: garage.maxX - 0.4, z: front + side * 0.5 },
                  },
                  y: 3.1,
                },
              ],
            }),
      };
      if (garage !== null) terraces[id] = garage;
      plotsBy[bungalow ? 'n' : 's'].push(p);
    }
  }
  const keepouts: Keepouts = { roads: section.keepouts.roads, footprints, doors, openings };
  const north = showcasePlanting({
    id: 'bungalow',
    band,
    keepouts,
    kerbs: [section.verge(1).run],
    verges: [section.verge(1)],
    plots: plotsBy.n,
  });
  const south = showcasePlanting({
    id: 'duplex-estate',
    band,
    keepouts,
    kerbs: [section.verge(-1).run],
    verges: [section.verge(-1)],
    plots: plotsBy.s,
  });
  const lamps: Point[] = [];
  for (let x = -84; x <= 84; x += 26) lamps.push({ x, z: 4.4 }, { x: x + 13, z: -4.4 });
  /* Verges and gardens are lawn, edged where they meet the paving. */
  const verges: LawnRecord[] = ([1, -1] as const).map((side) => {
    const [a, b] = span(side * 3.8, side * 5.6);
    return { id: `verge-${side}`, bounds: box(-90, 90, a, b), y: 0 };
  });
  return {
    masses,
    water: [],
    lamps,
    plants: [...north.plants, ...south.plants],
    lawns: [...verges, ...north.lawns, ...south.lawns],
    cameras: {
      street: { position: [-86, 4.4, -1.2], aim: [-44, 1.6, 6.5] },
      garden: { position: [-62, 1.9, 9.2], aim: [-44, 2, 16] },
      duplex: { position: [-60, 1.9, -9.6], aim: [-38, 2.6, -16] },
      high: { position: [-95, 26, -26], aim: [-30, 0, 10] },
    },
  };
}

/** Hillcrest: The Crest, a walled villa compound with a pool and a green wall. */
export function compound(band: ClimateBand): HarnessScene {
  const site = box(-30, 30, -4, 40);
  const wallT = 0.35;
  const masses: Mass[] = [
    mass(box(-90, 90, -12, -5), -0.02, 0, PALETTE.road),
    mass(box(-90, 90, -5, -4.2), -0.02, 0.13, PALETTE.kerb),
    /* The boundary wall, with a gate gap on the drive. */
    mass(box(site.minX, -4, site.minZ, site.minZ + wallT), 0, 2.2, PALETTE.wall),
    mass(box(4, site.maxX, site.minZ, site.minZ + wallT), 0, 2.2, PALETTE.wall),
    mass(box(site.minX, site.minX + wallT, site.minZ, site.maxZ), 0, 2.2, PALETTE.wall),
    mass(box(site.maxX - wallT, site.maxX, site.minZ, site.maxZ), 0, 2.2, PALETTE.wall),
    mass(box(site.minX, site.maxX, site.maxZ - wallT, site.maxZ), 0, 2.2, PALETTE.wall),
  ];
  const villa = box(-14, 12, 20, 34);
  const wing = box(12, 22, 24, 34);
  masses.push(...houseMasses(villa, 2, 1, null), ...houseMasses(wing, 1, 1, null));
  const drive = box(-4, 4, site.minZ, villa.minZ);
  masses.push(mass(drive, 0, 0.11, PALETTE.drive));
  const pool = box(-20, -15.5, 8, 22);
  masses.push(
    mass(
      box(pool.minX - 0.5, pool.maxX + 0.5, pool.minZ - 0.5, pool.maxZ + 0.5),
      0,
      0.07,
      PALETTE.coping,
    ),
  );
  const door = { x: -1, z: villa.minZ - 0.4 };
  const keepouts: Keepouts = {
    roads: [box(-90, 90, -12, -4.2)],
    footprints: [villa, wing, pool, ...masses.slice(2, 7).map((m) => m.bounds)],
    doors: [door],
    openings: [drive],
  };
  const inner = 1.3;
  const planted = showcasePlanting({
    id: 'luxury-compound',
    band,
    keepouts,
    plots: [
      {
        id: 'crest',
        footprint: villa,
        door,
        garden: box(site.minX + inner, site.maxX - inner, site.minZ + inner, villa.minZ - 0.5),
        boundary: {
          from: { x: site.minX + inner, z: site.minZ + inner },
          to: { x: site.maxX - inner, z: site.minZ + inner },
        },
        sides: [
          {
            from: { x: site.minX + inner, z: site.minZ + inner + 1 },
            to: { x: site.minX + inner, z: site.maxZ - inner },
          },
          {
            from: { x: site.maxX - inner, z: site.minZ + inner + 1 },
            to: { x: site.maxX - inner, z: site.maxZ - inner },
          },
        ],
        bed: {
          from: { x: villa.minX + 1, z: villa.minZ - 0.9 },
          to: { x: door.x - 1.2, z: villa.minZ - 0.9 },
        },
        pool: { bounds: pool, sides: ['minX', 'maxX', 'minZ'] },
        greenWall: {
          from: { x: wing.maxX + 0.3, z: wing.minZ + 1 },
          to: { x: wing.maxX + 0.3, z: wing.maxZ - 1 },
        },
      },
    ],
  });
  return {
    masses,
    water: [{ bounds: pool, y: 0.08 }],
    lamps: [
      { x: -6, z: -4.6 },
      { x: 6, z: -4.6 },
    ],
    plants: planted.plants,
    lawns: planted.lawns,
    cameras: {
      garden: { position: [10, 2.2, -0.5], aim: [-10, 2, 16] },
      pool: { position: [-8, 4.2, 4], aim: [-18, 0.5, 16] },
      high: { position: [55, 30, -30], aim: [0, 0, 18] },
    },
  };
}

/** Tower Quay: Tern House on its podium, the boulevard, the plaza and the roof park. */
export function highRise(band: ClimateBand): HarnessScene {
  const section = streetSection(200, 6);
  const masses = [...section.masses];
  const at = section.gardenAt;
  const podium = box(-30, 30, at + 10, at + 40);
  const tower = box(-12, 12, at + 18, at + 36);
  const lobby = box(-3, 3, podium.minZ - 0.2, podium.minZ + 1);
  masses.push(mass(podium, 0, 6, PALETTE.stone));
  masses.push(
    mass(
      box(podium.minX + 1, podium.maxX - 1, podium.minZ - 0.05, podium.minZ),
      0.4,
      5.2,
      PALETTE.glass,
      { glass: true },
    ),
  );
  masses.push(mass(tower, 6, 62, PALETTE.render));
  for (let f = 1; f < 19; f += 1) {
    const y = 6 + f * 3;
    masses.push(
      mass(
        box(tower.minX - 0.05, tower.maxX + 0.05, tower.minZ - 0.06, tower.minZ),
        y + 0.7,
        y + 2.5,
        PALETTE.glass,
        { glass: true },
      ),
    );
    if (f % 2 === 0)
      masses.push(
        mass(
          box(tower.minX + 2, tower.minX + 10, tower.minZ - 1.6, tower.minZ),
          y,
          y + 0.18,
          PALETTE.parapet,
        ),
      );
  }
  const roofLobby = box(-2, 2, tower.minZ - 3, tower.minZ);
  masses.push(mass(roofLobby, 6, 8.8, PALETTE.stoneLight));
  const plazaZ = at + 4.5;
  const door = { x: 0, z: podium.minZ - 0.4 };
  const keepouts: Keepouts = {
    roads: section.keepouts.roads,
    footprints: [podium],
    doors: [door],
    openings: [...section.keepouts.openings, lobby, box(-3, 3, at, podium.minZ)],
  };
  masses.push(mass(box(-60, 60, at, podium.minZ), 0, 0.09, '#b8b4aa'));
  const planters: Point[] = [];
  for (let x = -27; x <= 27; x += 6) if (Math.abs(x) > 4) planters.push({ x, z: plazaZ });
  const balconies = Array.from({ length: 9 }, (_, k) => {
    const y = 6 + (k * 2 + 2) * 3;
    return {
      run: {
        from: { x: tower.minX + 2.4, z: tower.minZ - 0.9 },
        to: { x: tower.minX + 9.6, z: tower.minZ - 0.9 },
      },
      y: y + 0.18,
    };
  });
  const planted = showcasePlanting({
    id: 'high-rise',
    band,
    keepouts,
    kerbs: [section.verge(1).run, section.verge(-1).run],
    plots: [{ id: 'tern', footprint: tower, door, garden: podium, terraces: balconies }],
    plaza: { planters },
    roof: {
      bounds: box(podium.minX + 1, podium.maxX - 1, podium.minZ + 1, tower.minZ - 0.5),
      y: 6,
      lobby: box(-4, 4, tower.minZ - 5, tower.minZ),
    },
  });
  /* Stand-in skyline so the frame ends in city. */
  for (let i = 0; i < 8; i += 1) {
    const x = -90 + i * 26;
    masses.push(
      mass(box(x, x + 14, -60, -44), 0, 30 + ((i * 17) % 40), i % 2 === 0 ? '#c9cdd0' : '#9ea7ad'),
    );
  }
  const lamps: Point[] = [];
  for (let x = -90; x <= 90; x += 18) lamps.push({ x, z: 7 }, { x: x + 9, z: -7 });
  return {
    masses,
    water: [],
    lamps,
    plants: planted.plants,
    lawns: planted.lawns,
    cameras: {
      street: { position: [-60, 4.2, -2], aim: [-10, 6, 14] },
      plaza: { position: [-24, 2, at + 1.5], aim: [8, 2.4, plazaZ + 2] },
      roof: { position: [-26, 10, at + 12], aim: [0, 6, at + 15] },
    },
  };
}

/** The Tower Nine penthouse: a roof deck sixty metres up, with a plunge pool. */
export function penthouse(band: ClimateBand): HarnessScene {
  const y = 60;
  const deck = box(-16, 16, -12, 12);
  const suite = box(-16, 4, 2, 12);
  const pool = box(6, 14, -9, -4);
  const masses: Mass[] = [
    mass(box(-17, 17, -13, 13), 0, y, PALETTE.render),
    mass(deck, y, y + 0.1, '#cfc8bb'),
    mass(suite, y, y + 3.4, PALETTE.cladding),
    mass(
      box(suite.minX, suite.maxX, suite.minZ - 0.06, suite.minZ),
      y + 0.2,
      y + 3.1,
      PALETTE.glass,
      { glass: true },
    ),
    mass(
      box(suite.minX - 0.3, suite.maxX + 0.3, suite.minZ - 1.4, suite.maxZ + 0.2),
      y + 3.4,
      y + 3.65,
      PALETTE.parapet,
    ),
    mass(box(deck.minX, deck.maxX, deck.minZ - 0.04, deck.minZ), y + 0.1, y + 1.2, '#a9c3c8', {
      opacity: 0.35,
    }),
    mass(box(deck.maxX - 0.04, deck.maxX, deck.minZ, deck.maxZ), y + 0.1, y + 1.2, '#a9c3c8', {
      opacity: 0.35,
    }),
    mass(
      box(pool.minX - 0.4, pool.maxX + 0.4, pool.minZ - 0.4, pool.maxZ + 0.4),
      y + 0.1,
      y + 0.22,
      PALETTE.coping,
    ),
  ];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const r = 70 + (i % 3) * 30;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    masses.push(
      mass(
        box(x - 8, x + 8, z - 8, z + 8),
        0,
        20 + ((i * 23) % 55),
        i % 2 === 0 ? '#c9cdd0' : '#9ea7ad',
      ),
    );
  }
  const lift = { x: -10, z: 1.6 };
  const planted = showcasePlanting({
    id: 'penthouse',
    band,
    keepouts: { roads: [], footprints: [], doors: [lift], openings: [box(-12, -8, -2, 2)] },
    plots: [
      {
        id: 'nine',
        footprint: suite,
        door: lift,
        garden: deck,
        terraces: [
          {
            run: {
              from: { x: deck.minX + 1, z: deck.minZ + 0.8 },
              to: { x: 2, z: deck.minZ + 0.8 },
            },
            y: y + 0.1,
            kind: 'deck',
          },
          {
            run: {
              from: { x: deck.maxX - 0.8, z: -1 },
              to: { x: deck.maxX - 0.8, z: deck.maxZ - 1 },
            },
            y: y + 0.1,
            kind: 'deck',
          },
        ],
        pool: { bounds: pool, sides: ['minX', 'maxZ'], y: y + 0.1 },
      },
    ],
  });
  return {
    masses,
    water: [{ bounds: pool, y: y + 0.18 }],
    lamps: [],
    plants: planted.plants,
    lawns: planted.lawns,
    cameras: {
      deck: { position: [-12, y + 1.9, -6], aim: [10, y + 1, 0] },
      pool: { position: [-4, y + 2.4, -1.5], aim: [12, y, -7] },
      high: { position: [-40, y + 22, -40], aim: [0, y, 0] },
    },
  };
}

/**
 * Lane 10's real kit: the bungalow shells, two duplexes and Tern House on
 * the kit's own street section, every planting slot they leave filled by
 * `plantBuilding`, and the street trees and verge between their access
 * mouths. Lobbies, lift landings, doors, drives and paths stay clear.
 */
export function kitStreet(band: ClimateBand): HarnessScene {
  /* The kit's street: north building line at z 0, a 3 m pavement each side
     of an 8 m carriageway, south building line at z 14. */
  const NORTH = 0;
  const SOUTH = 14;
  const placements: BuildingPlacement[] = [
    { id: 'b1', design: BUNGALOW_SLAB, x: -40, z: NORTH, facing: 0 },
    { id: 'b2', design: BUNGALOW_PAVILION, x: -20, z: NORTH, facing: 0 },
    { id: 'b3', design: BUNGALOW_COURT, x: 0, z: NORTH, facing: 0 },
    { id: 'd1', design: DUPLEX_STACK, x: 20, z: NORTH, facing: 0 },
    { id: 'd2', design: DUPLEX_SPLIT, x: 35, z: NORTH, facing: 0 },
    { id: 'b4', design: BUNGALOW_COURT, x: -30, z: SOUTH, facing: 2 },
    { id: 'b5', design: BUNGALOW_SLAB, x: -10, z: SOUTH, facing: 2 },
    { id: 't1', design: TERN_HOUSE, x: 22, z: SOUTH, facing: 2 },
  ];
  const kit = placements.map((placement) => assembleBuilding(placement, 'near'));
  const road = box(-80, 80, 3, 11);
  const pavements = [box(-80, 80, 0, 3), box(-80, 80, 11, 14)];
  const masses: Mass[] = [
    mass(road, -0.02, 0, PALETTE.road),
    ...pavements.map((p) => mass(p, -0.02, 0.12, PALETTE.paving)),
    mass(box(-80, 80, 2.85, 3), -0.02, 0.14, PALETTE.kerb),
    mass(box(-80, 80, 11, 11.15), -0.02, 0.14, PALETTE.kerb),
  ];
  /* Every building's access mouth and door, so street trees keep off them. */
  const street: Keepouts = {
    roads: [road],
    footprints: kit.flatMap((b) => wallsOf(b)),
    doors: kit.flatMap((b) => b.doors.map((d) => ({ x: d.x, z: d.z }))),
    openings: kit.flatMap((b) =>
      b.access.map((a) =>
        box(
          a.x - a.width / 2 - 0.4,
          a.x + a.width / 2 + 0.4,
          Math.min(a.z, a.z < 7 ? 3 : 11),
          Math.max(a.z, a.z < 7 ? 3 : 11),
        ),
      ),
    ),
  };
  const plants: PlantRecord[] = [];
  const lawns: LawnRecord[] = [];
  for (const building of kit) {
    const planted = plantBuilding(building, band, street);
    plants.push(...planted.plants);
    lawns.push(...planted.lawns);
  }
  for (const [id, z] of [
    ['kerb-n', 2.2],
    ['kerb-s', 11.8],
  ] as const) {
    plants.push(
      ...plantAlong(
        { id, band, setting: 'residential', keepouts: street },
        { x: -76, z },
        { x: 76, z },
        { spacing: 10 },
      ),
    );
    plants.push(
      ...vergeAlong(
        { id: `${id}-bed`, band, setting: 'verge', keepouts: street },
        { x: -76, z },
        { x: 76, z },
        0.7,
      ).filter(
        (low) =>
          !plants.some(
            (tree) => tree.height > 3 && Math.hypot(tree.x - low.x, tree.z - low.z) < 1.8,
          ),
      ),
    );
  }
  const lamps: Point[] = [];
  for (let x = -78; x <= 78; x += 26) lamps.push({ x, z: 2.6 }, { x: x + 13, z: 11.4 });
  return {
    kit,
    masses,
    water: [],
    lamps,
    plants,
    lawns,
    cameras: {
      street: { position: [-58, 3.4, 7], aim: [-20, 2.2, 0] },
      bungalow: { position: [-28, 2.4, 8.5], aim: [-18, 2, -6] },
      tern: { position: [4, 2.2, 6], aim: [22, 6, 20] },
      high: { position: [-60, 30, 40], aim: [0, 0, 5] },
    },
  };
}

export const SCENES = {
  kit: kitStreet,
  larkhill,
  compound,
  'high-rise': highRise,
  penthouse,
} as const;
export type SceneId = keyof typeof SCENES;
