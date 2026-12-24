/**
 * The hero car's cabin, modelled in code: everything a lens inside the car
 * or through its open door sees.
 *
 * Dashboard with a hooded cluster and a map screen, vents and a gold decor
 * strip; a steering wheel on its own pivot; two front seats and a rear bench
 * in cloth with vinyl bolsters and headrests; a console with the gear lever
 * and cupholders; carpet, a headliner, sun visors, the mirror, pillar trims
 * and the boot. Door cards are built per door, so each swings with its door.
 *
 * No three.js scene objects here: geometry in, by material slot, out. Every
 * number is in the car's frame (metres, nose +Z, driver's side +X), sized to
 * the shell as `HERO_CAR.scale` draws it.
 */

import { BufferAttribute, BufferGeometry, PlaneGeometry, Vector3 } from 'three';
import {
  HERO_CAR,
  HERO_DRIVER_FORWARD_M,
  HERO_DRIVER_RAISE_M,
  type HeroDoor,
} from '@roomate/content';
import {
  blob,
  box,
  hoop,
  join,
  loft,
  mirrored,
  pipe,
  put,
  rod,
  softBox,
  tint,
  turned,
  type Pair,
} from '../build/geo.ts';

/** The cabin's materials. Each is one mesh; colour rides on the vertices. */
/**
 * `jamb` is drawn in the body's own paint: the door shut faces a real car
 * shows, painted, when a door stands open.
 */
export type CabinSlot = 'cloth' | 'vinyl' | 'plastic' | 'carpet' | 'metal' | 'mirror' | 'jamb';

export type CabinParts = Map<CabinSlot, BufferGeometry[]>;

/** The cabin's colours: warm and bright, the founder's palette, never grey-on-grey. */
export const CABIN_COLOURS = {
  cloth: '#5d6e78',
  clothAccent: '#c9a46a',
  vinyl: '#d9c6a6',
  vinylDark: '#3a3530',
  dashTop: '#26282b',
  dashPad: '#34373a',
  dashLow: '#d6c7ad',
  plastic: '#4a4744',
  headliner: '#e9e2d4',
  carpet: '#3b3733',
  metal: '#c9ccd0',
  gold: '#d4a64a',
  black: '#141517',
  wheel: '#26211e',
  thread: '#a07c4c',
  seam: '#8d6d45',
  visor: '#c9bfad',
  metalDark: '#8f9398',
} as const;

function add(parts: CabinParts, slot: CabinSlot, ...geometries: BufferGeometry[]): void {
  const list = parts.get(slot) ?? [];
  list.push(...geometries);
  parts.set(slot, list);
}

/**
 * A shape drawn in the side view (z, y) swept across the car from `x0` to
 * `x1`, capped at both ends: a dashboard, a parcel shelf.
 */
function sweptAcross(outline: readonly Pair[], x0: number, x1: number, steps = 6): BufferGeometry {
  const rings: Vector3[][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = x0 + ((x1 - x0) * i) / steps;
    rings.push(outline.map(([z, y]) => new Vector3(x, y, z)));
  }
  return loft(rings);
}

/** A curved panel under the roof, facing down. */
function headliner(): BufferGeometry {
  const across = 14;
  const along = 18;
  const halfWidth = 0.57;
  const z0 = 0.24;
  const z1 = -1.6;
  const positions: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= along; j += 1) {
    const v = j / along;
    const z = z0 + (z1 - z0) * v;
    /* Lower at the two ends, where it meets the screens. */
    const ends = Math.max(0, Math.abs(v - 0.45) - 0.4) * 0.5;
    for (let i = 0; i <= across; i += 1) {
      const u = i / across;
      const x = (u * 2 - 1) * halfWidth;
      const y = 1.49 - 0.08 * (x / halfWidth) ** 4 - ends;
      positions.push(x, y, z);
    }
  }
  for (let j = 0; j < along; j += 1) {
    for (let i = 0; i < across; i += 1) {
      const a = j * (across + 1) + i;
      const b = a + 1;
      const c = a + across + 1;
      const d = c + 1;
      /* Wound to face down, into the cabin. */
      index.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return tint(geometry.toNonIndexed(), CABIN_COLOURS.headliner);
}

/** A flat panel, `w` by `d`, lying at height `y`, facing up. */
/** The rear door's lock edge, (z, y) from the sill over the arch to the roof. */
const REAR_LOCK_FACE = [
  [-0.92, 0.36],
  [-0.97, 0.55],
  [-1.07, 0.65],
  [-1.17, 0.73],
  [-1.23, 0.85],
  [-1.27, 1.0],
  [-1.29, 1.15],
  [-1.28, 1.3],
] as const;

/**
 * A shut face: a flat band along a door opening's edge, running across the
 * car from `fromX` to `toX`, drawn from both sides so it reads whichever
 * way the opening is seen.
 */
function shutFace(
  edge: readonly (readonly [number, number])[],
  fromX: number,
  toX: number,
): BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i + 1 < edge.length; i += 1) {
    const a = edge[i];
    const b = edge[i + 1];
    if (a === undefined || b === undefined) continue;
    const quad = [
      [fromX, a[1], a[0]],
      [toX, a[1], a[0]],
      [toX, b[1], b[0]],
      [fromX, b[1], b[0]],
    ] as const;
    for (const [p, q, r] of [
      [0, 1, 2],
      [0, 2, 3],
      [0, 2, 1],
      [0, 3, 2],
    ] as const) {
      positions.push(...quad[p], ...quad[q], ...quad[r]);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
}

function floorPanel(w: number, d: number, at: readonly [number, number, number]): BufferGeometry {
  const positions = new Float32Array([
    -w / 2,
    0,
    -d / 2,
    w / 2,
    0,
    -d / 2,
    -w / 2,
    0,
    d / 2,
    w / 2,
    0,
    -d / 2,
    w / 2,
    0,
    d / 2,
    -w / 2,
    0,
    d / 2,
  ]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  /* Wound so the face looks up. */
  if ((geometry.getAttribute('normal').getY(0) ?? 0) < 0) {
    positions.set([-w / 2, 0, -d / 2, -w / 2, 0, d / 2, w / 2, 0, -d / 2], 0);
    positions.set([w / 2, 0, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2], 9);
    geometry.computeVertexNormals();
  }
  return put(geometry, { at });
}

/** One front seat, its H-point at (x, z): cloth insert, vinyl bolsters, a headrest. */
function frontSeat(parts: CabinParts, x: number, z: number): void {
  const c = CABIN_COLOURS;
  const seatY = HERO_CAR.seats.driver.y;
  /* Cushion: the front edge raised a touch, as a real cushion is. */
  const tilt: readonly [number, number, number] = [0.08, 0, 0];
  add(
    parts,
    'vinyl',
    tint(
      put(softBox(0.5, 0.12, 0.5, 14), { at: [x, seatY - 0.075, z + 0.03], turn: tilt }),
      c.vinyl,
    ),
  );
  add(
    parts,
    'cloth',
    tint(
      put(softBox(0.3, 0.035, 0.42, 12), { at: [x, seatY - 0.012, z + 0.03], turn: tilt }),
      c.cloth,
    ),
  );
  for (const side of [-1, 1]) {
    add(
      parts,
      'vinyl',
      tint(
        put(softBox(0.1, 0.08, 0.46, 10), {
          at: [x + side * 0.205, seatY - 0.005, z + 0.03],
          turn: tilt,
        }),
        c.vinyl,
      ),
    );
  }
  /* The base and rails it sits on. */
  add(
    parts,
    'plastic',
    tint(put(softBox(0.44, 0.13, 0.46, 8), { at: [x, seatY - 0.19, z + 0.02] }), c.vinylDark),
  );

  /* Back: built upright about its bottom edge, then leaned back. */
  const back: BufferGeometry[] = [
    tint(put(softBox(0.5, 0.64, 0.13, 14), { at: [0, 0.32, -0.065] }), c.vinyl),
    tint(put(softBox(0.3, 0.52, 0.03, 12), { at: [0, 0.31, 0.005] }), c.cloth),
    tint(put(softBox(0.27, 0.03, 0.032, 8), { at: [0, 0.48, 0.01] }), c.clothAccent),
  ];
  const backVinyl: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    backVinyl.push(
      tint(put(softBox(0.1, 0.56, 0.12, 10), { at: [side * 0.205, 0.3, -0.02] }), c.vinyl),
    );
  }
  const headrest = [tint(put(softBox(0.27, 0.17, 0.1, 12), { at: [0, 0.79, -0.06] }), c.vinyl)];
  const posts = [-0.07, 0.07].map((dx) =>
    tint(rod([dx, 0.62, -0.06], [dx, 0.72, -0.06], 0.007, 6), c.metal),
  );
  const lean = { turn: [-0.26, 0, 0] as const, at: [x, seatY - 0.02, z - 0.23] as const };
  add(parts, 'vinyl', ...[...back.slice(0, 1), ...backVinyl, ...headrest].map((g) => put(g, lean)));
  add(parts, 'cloth', ...back.slice(1).map((g) => put(g, lean)));
  add(parts, 'metal', ...posts.map((g) => put(g, lean)));
}

/** What he sits up on to see over the wheel: a thick cushion on the driver's seat, piped round. */
function driversCushion(parts: CabinParts, x: number, z: number): void {
  const c = CABIN_COLOURS;
  const high = HERO_DRIVER_RAISE_M / HERO_CAR.fit;
  const y = HERO_CAR.seats.driver.y;
  add(
    parts,
    'cloth',
    tint(put(softBox(0.36, high, 0.36, 16, 5), { at: [x, y + high / 2 - 0.01, z] }), c.clothAccent),
    tint(put(softBox(0.372, 0.014, 0.372, 16, 5), { at: [x, y + high * 0.55, z] }), c.vinylDark),
  );
}

/** The rear bench: three places, three headrests, a fold line down the middle. */
function rearBench(parts: CabinParts): void {
  const c = CABIN_COLOURS;
  const seat = HERO_CAR.seats.rearLeft;
  const z = seat.z;
  const y = seat.y;
  add(
    parts,
    'vinyl',
    tint(
      put(softBox(1.34, 0.13, 0.5, 16), { at: [0, y - 0.075, z + 0.02], turn: [0.06, 0, 0] }),
      c.vinyl,
    ),
  );
  for (const x of [-seat.x, 0, seat.x]) {
    add(
      parts,
      'cloth',
      tint(
        put(softBox(0.34, 0.035, 0.42, 12), { at: [x, y - 0.01, z + 0.02], turn: [0.06, 0, 0] }),
        c.cloth,
      ),
    );
  }
  const back: BufferGeometry[] = [
    tint(put(softBox(1.34, 0.6, 0.13, 16), { at: [0, 0.3, -0.065] }), c.vinyl),
  ];
  const cloth: BufferGeometry[] = [];
  for (const x of [-seat.x, 0, seat.x]) {
    cloth.push(tint(put(softBox(0.34, 0.48, 0.03, 12), { at: [x, 0.29, 0.005] }), c.cloth));
    back.push(tint(put(softBox(0.24, 0.14, 0.09, 12), { at: [x, 0.7, -0.07] }), c.vinyl));
  }
  const lean = { turn: [-0.3, 0, 0] as const, at: [0, y - 0.02, z - 0.24] as const };
  add(parts, 'vinyl', ...back.map((g) => put(g, lean)));
  add(parts, 'cloth', ...cloth.map((g) => put(g, lean)));
}

/** The dashboard, its cluster hood, vents, decor strip and the screen surround. */
function dashboard(parts: CabinParts): void {
  const c = CABIN_COLOURS;
  const outline: Pair[] = [
    [1.08, 1.035],
    [0.9, 1.085],
    [0.72, 1.09],
    [0.64, 1.075],
    [0.6, 1.04],
    [0.585, 0.97],
    [0.6, 0.84],
    [0.64, 0.72],
    [0.72, 0.6],
    [0.86, 0.5],
    [1.0, 0.42],
    [1.1, 0.42],
    [1.12, 0.9],
  ];
  const dash = sweptAcross(outline, -0.72, 0.72, 8);
  /* Two charcoals: an anti-glare top and a softer lower face. */
  const position = dash.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  const top = new Vector3();
  const low = new Vector3();
  top.set(0.02, 0.021, 0.023);
  low.set(0.038, 0.04, 0.043);
  for (let i = 0; i < position.count; i += 1) {
    const isTop = position.getY(i) > 0.82;
    const v = isTop ? top : low;
    colours.set([v.x, v.y, v.z], i * 3);
  }
  dash.setAttribute('color', new BufferAttribute(colours, 3));
  add(parts, 'plastic', dash);

  /* A soft pad along the passenger's side and a ledge under it, each a layer of its own. */
  add(
    parts,
    'vinyl',
    tint(put(softBox(0.86, 0.05, 0.24, 18, 6), { at: [-0.3, 1.079, 0.71] }), c.dashPad),
    tint(put(softBox(1.42, 0.036, 0.05, 16, 6), { at: [0, 0.915, 0.594] }), c.dashPad),
  );
  /* Sewn along the pad's front edge and the hood's. */
  const sewn = (from: number, to: number, y: number, z: number): BufferGeometry[] =>
    Array.from({ length: Math.floor((to - from) / 0.0095) }, (_, i) =>
      tint(put(box(0.0058, 0.0013, 0.0013), { at: [from + i * 0.0095, y, z] }), c.thread),
    );
  add(parts, 'plastic', ...sewn(-0.71, 0.11, 1.095, 0.596));
  /* One thin line of dull metal across under the vents. */
  add(
    parts,
    'metal',
    tint(put(softBox(1.5, 0.01, 0.03, 6), { at: [0, 0.893, 0.594] }), c.metalDark),
  );

  /* Cluster hood over the dials, in front of the driver. */
  const driverX = HERO_CAR.seats.driver.x;
  add(
    parts,
    'plastic',
    tint(
      put(softBox(0.42, 0.05, 0.2, 18, 6), { at: [driverX, 1.09, 0.675], turn: [-0.1, 0, 0] }),
      c.dashTop,
    ),
  );
  add(parts, 'plastic', ...sewn(driverX - 0.185, driverX + 0.19, 1.108, 0.586));
  /* Steering column shroud. */
  add(
    parts,
    'plastic',
    tint(
      put(softBox(0.1, 0.09, 0.24, 10), { at: [driverX, 0.9, 0.54], turn: [0.42, 0, 0] }),
      c.dashTop,
    ),
  );

  /* The screen's surround. */
  add(
    parts,
    'plastic',
    tint(
      put(softBox(0.27, 0.17, 0.03, 10), { at: [0, 1.005, 0.588], turn: [0.18, 0, 0] }),
      c.black,
    ),
  );
  /* Vents: two in the middle under the screen, one at each end. */
  for (const [x, y] of [
    [-0.085, 0.865],
    [0.085, 0.865],
    [0.66, 1.0],
    [-0.66, 1.0],
  ] as const) {
    add(parts, 'plastic', tint(put(softBox(0.13, 0.055, 0.03, 10), { at: [x, y, 0.59] }), c.black));
    for (let k = -1; k <= 1; k += 1) {
      add(
        parts,
        'metal',
        tint(put(softBox(0.115, 0.004, 0.012, 4), { at: [x, y + k * 0.015, 0.577] }), c.metal),
      );
    }
  }
  /* Climate knobs, under the middle vents. */
  for (const x of [-0.07, 0, 0.07]) {
    add(
      parts,
      'metal',
      tint(
        put(
          turned(
            [
              [0, -0.012],
              [0.022, -0.012],
              [0.022, 0.012],
              [0, 0.012],
            ],
            14,
          ),
          { at: [x, 0.79, 0.605], turn: [0, Math.PI / 2, 0] },
        ),
        x === 0 ? c.gold : c.metal,
      ),
    );
  }
}

/** Console, gear lever, armrest, cupholders and the floor tunnel. */
function console_(parts: CabinParts): void {
  const c = CABIN_COLOURS;
  add(
    parts,
    'plastic',
    tint(put(softBox(0.24, 0.3, 0.56, 12), { at: [0, 0.52, 0.34], turn: [0.25, 0, 0] }), c.dashLow),
  );
  add(
    parts,
    'plastic',
    tint(put(softBox(0.22, 0.16, 0.62, 12), { at: [0, 0.48, -0.08] }), c.vinylDark),
  );
  add(parts, 'vinyl', tint(put(softBox(0.2, 0.07, 0.3, 12), { at: [0, 0.6, -0.26] }), c.vinyl));
  add(parts, 'metal', tint(rod([0, 0.56, 0.12], [0, 0.66, 0.09], 0.009, 8), c.metal));
  add(
    parts,
    'vinyl',
    tint(put(blob(0.05, 0.06, 0.05, 14, 10), { at: [0, 0.68, 0.085] }), c.vinylDark),
  );
  add(parts, 'plastic', tint(put(softBox(0.08, 0.012, 0.1, 6), { at: [0, 0.562, 0.12] }), c.black));
  for (const z of [0.01, -0.08]) {
    add(
      parts,
      'plastic',
      tint(
        put(
          turned(
            [
              [0.032, 0],
              [0.034, 0.004],
            ],
            18,
          ),
          { at: [0, 0.561, z], turn: [0, 0, Math.PI / 2] },
        ),
        c.black,
      ),
    );
  }
}

/** Carpet, the boot floor and shelf, pillar trims, headliner, visors and the mirror. */
function shell(parts: CabinParts): void {
  const c = CABIN_COLOURS;
  add(parts, 'carpet', tint(floorPanel(1.62, 2.5, [0, 0.35, -0.28]), c.carpet));
  add(parts, 'carpet', tint(put(softBox(0.26, 0.12, 1.5, 10), { at: [0, 0.39, -0.1] }), c.carpet));
  /* The front footwell rises to the firewall. */
  add(
    parts,
    'carpet',
    tint(put(softBox(1.5, 0.3, 0.05, 6), { at: [0, 0.5, 0.95], turn: [-0.75, 0, 0] }), c.carpet),
  );
  /* The boot: floor, parcel shelf. */
  add(parts, 'carpet', tint(floorPanel(1.5, 0.52, [0, 0.62, -1.6]), c.carpet));
  add(
    parts,
    'plastic',
    tint(put(softBox(1.38, 0.03, 0.48, 8), { at: [0, 1.06, -1.6] }), c.vinylDark),
  );
  add(parts, 'cloth', headliner());

  for (const side of [-1, 1]) {
    /* A-pillar trims, following the screen's edge. */
    add(
      parts,
      'plastic',
      tint(
        pipe(
          [
            [side * 0.7, 1.08, 0.86],
            [side * 0.635, 1.23, 0.6],
            [side * 0.595, 1.34, 0.4],
            [side * 0.54, 1.45, 0.2],
          ],
          0.032,
          8,
          10,
        ),
        c.headliner,
      ),
    );
    /* B-pillar between the doors: it carries the roof when both doors stand open. */
    add(
      parts,
      'plastic',
      tint(
        put(softBox(0.07, 1.14, 0.11, 10), {
          at: [side * 0.66, 0.95, -0.36],
          turn: [0, 0, side * 0.2],
        }),
        c.headliner,
      ),
    );
    /* Its painted shut faces, and the hinge and lock faces of the openings. */
    add(
      parts,
      'jamb',
      tint(put(softBox(0.05, 0.62, 0.16, 6), { at: [side * 0.76, 0.72, -0.36] }), '#ffffff'),
    );
    add(
      parts,
      'jamb',
      tint(put(softBox(0.12, 0.56, 0.04, 6), { at: [side * 0.74, 0.7, 0.71] }), '#ffffff'),
    );
    /* The rear opening's lock face follows the door's back edge up over
       the wheel arch to the roof, so an open rear door shows paint there,
       not the boot through the gap. A flat shut face running in from the
       skin, as a real one is, not a tube standing in the opening. */
    add(
      parts,
      'jamb',
      tint(
        shutFace(
          REAR_LOCK_FACE.map(([z, y]): readonly [number, number] => [z, y]),
          side * 0.6,
          side * 0.76,
        ),
        '#ffffff',
      ),
    );
    add(
      parts,
      'plastic',
      tint(put(softBox(0.05, 0.6, 0.06, 8), { at: [side * 0.77, 0.62, -0.36] }), c.vinylDark),
    );
    /* Sill scuff plate across each door opening. */
    add(
      parts,
      'metal',
      tint(put(softBox(0.12, 0.03, 1.9, 6), { at: [side * 0.8, 0.37, -0.25] }), c.vinylDark),
    );
    /* C-pillar trim behind the rear door. */
    add(
      parts,
      'plastic',
      tint(
        put(softBox(0.06, 0.44, 0.28, 10), {
          at: [side * 0.6, 1.17, -1.42],
          turn: [0.3, 0, side * 0.2],
        }),
        c.headliner,
      ),
    );
    /* Boot sides, kept inside the quarter panel where the body draws in to the tail. */
    add(
      parts,
      'plastic',
      tint(put(softBox(0.04, 0.4, 0.44, 8), { at: [side * 0.64, 0.84, -1.58] }), c.vinylDark),
    );
    /* Sun visor, folded up against the headliner. */
    add(
      parts,
      'vinyl',
      tint(
        put(softBox(0.36, 0.15, 0.014, 14), {
          at: [side * 0.34, 1.468, 0.16],
          turn: [-1.42, 0, 0],
        }),
        c.visor,
      ),
    );
  }
  /* The rear-view mirror on its stem. */
  add(
    parts,
    'plastic',
    tint(
      pipe(
        [
          [0, 1.5, 0.3],
          [0, 1.45, 0.31],
          [0, 1.41, 0.33],
        ],
        0.012,
        6,
        6,
      ),
      c.black,
    ),
  );
  add(
    parts,
    'plastic',
    tint(put(softBox(0.25, 0.075, 0.04, 12), { at: [0, 1.38, 0.33] }), c.black),
  );
  add(
    parts,
    'mirror',
    tint(put(softBox(0.23, 0.058, 0.006, 8), { at: [0, 1.38, 0.308] }), '#ffffff'),
  );
  /* Pedals. */
  for (const [x, w] of [
    [0.48, 0.06],
    [0.36, 0.1],
    [0.24, 0.08],
  ] as const) {
    add(
      parts,
      'metal',
      tint(put(softBox(w, 0.08, 0.015, 6), { at: [x, 0.47, 0.82], turn: [-0.5, 0, 0] }), c.metal),
    );
  }
}

/** Everything in the cabin that never moves. */
export function buildCabin(): CabinParts {
  const parts: CabinParts = new Map();
  const { driver, front } = HERO_CAR.seats;
  frontSeat(parts, driver.x, driver.z);
  frontSeat(parts, front.x, front.z);
  driversCushion(parts, driver.x, driver.z + HERO_DRIVER_FORWARD_M / HERO_CAR.fit);
  rearBench(parts);
  dashboard(parts);
  console_(parts);
  shell(parts);
  return parts;
}

/** The steering wheel rim's radius, metres, to the middle of its padding. */
export const STEERING_RIM_M = 0.175;

/** The rim's own thickness: half its width and half its depth, metres. */
const RIM_TUBE = [0.0165, 0.0145] as const;

/** Thread round the inside of the rim, over and under, as a sewn cover has it. */
function stitches(): BufferGeometry[] {
  const count = 116;
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const r = STEERING_RIM_M - RIM_TUBE[0] * 0.72;
    /* Flat, and facing him: a stitch has no other side to see. */
    return put(new PlaneGeometry(0.0013, 0.0046), {
      at: [Math.cos(a) * r, Math.sin(a) * r, -RIM_TUBE[1] * 0.76],
      turn: [0, Math.PI, -(a + 0.5)],
    });
  });
}

/**
 * The steering wheel, centred on its own hub with its face towards -Z: a
 * sewn rim, three spokes with a bright inlay, a soft hub with an amber
 * ring. The caller tilts it onto the column and turns it about Z.
 */
export function buildSteeringWheel(): CabinParts {
  const c = CABIN_COLOURS;
  const parts: CabinParts = new Map();
  const rim = turned(
    Array.from({ length: 13 }, (_, i): Pair => {
      const a = (i / 12) * Math.PI * 2;
      return [STEERING_RIM_M + Math.cos(a) * RIM_TUBE[0], Math.sin(a) * RIM_TUBE[1]];
    }),
    64,
  );
  /* `turned` spins about X; the wheel's axis is Z. */
  add(parts, 'vinyl', tint(put(rim, { turn: [0, Math.PI / 2, 0] }), c.wheel));
  add(parts, 'plastic', ...stitches().map((g) => tint(g, c.seam)));
  for (const angle of [Math.PI, 0, -Math.PI / 2]) {
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    const long = STEERING_RIM_M - 0.05;
    const flat = { turn: [0, 0, angle] as const };
    add(
      parts,
      'plastic',
      tint(
        put(put(softBox(long, 0.034, 0.016, 12), flat), {
          at: [x * (0.045 + long / 2), y * (0.045 + long / 2), 0.012],
        }),
        c.wheel,
      ),
    );
    add(
      parts,
      'metal',
      tint(
        put(put(softBox(long * 0.62, 0.011, 0.005, 8), flat), {
          at: [x * 0.112, y * 0.112, 0.002],
        }),
        c.metalDark,
      ),
    );
  }
  /* The column it comes back to him on, seen from outside (`DRIVER_WHEEL.outside`): in the dash otherwise. */
  add(
    parts,
    'plastic',
    tint(put(softBox(0.05, 0.05, 0.3, 10), { at: [0, -0.004, 0.17] }), c.metalDark),
  );
  add(
    parts,
    'vinyl',
    tint(put(blob(0.125, 0.1, 0.05, 28, 14), { at: [0, -0.004, 0.002] }), c.wheel),
  );
  add(
    parts,
    'metal',
    tint(
      put(
        turned(
          [
            [0.0405, -0.002],
            [0.043, 0.001],
            [0.0405, 0.004],
          ],
          40,
        ),
        { at: [0, -0.004, -0.0185], turn: [0, Math.PI / 2, 0] },
      ),
      c.gold,
    ),
  );
  return parts;
}

/** The steering wheel's hub in the car, and its tilt back from upright. */
export const STEERING_MOUNT = {
  at: [HERO_CAR.seats.driver.x, 0.96, 0.43] as const,
  tilt: 0.42,
};

/** The instrument dials' face: centre, width and height, tilt. */
export const DIALS_MOUNT = {
  at: [HERO_CAR.seats.driver.x, 0.994, 0.577] as const,
  size: [0.292, 0.1255] as const,
  tilt: -0.16,
};

/** The map screen. */
export const SCREEN_MOUNT = {
  at: [0, 1.005, 0.571] as const,
  size: [0.235, 0.14] as const,
  tilt: 0.18,
};

/**
 * One door's card, in the car's frame as the door stands closed: a moulded
 * panel, a cloth insert, an armrest with the pull, the opening handle, a
 * speaker and a pocket. Left doors are built and the right ones mirrored.
 */
export function buildDoorCard(door: HeroDoor): CabinParts {
  const c = CABIN_COLOURS;
  const parts: CabinParts = new Map();
  const frontDoor = door === 'fl' || door === 'fr';
  /* Where the card runs along the car, front to back. */
  const [z0, z1] = frontDoor ? [0.7, -0.3] : [-0.39, -0.95];
  const mid = (z0 + z1) / 2;
  const len = z0 - z1;
  const x = 0.775;
  /* The card's inner face: the card is 12 cm deep, a door's depth when open. */
  const face = x - 0.06;
  const pieces: { slot: CabinSlot; g: BufferGeometry }[] = [
    {
      slot: 'plastic',
      /* Down to the sill, so an open door is a door's depth, not a skin. */
      g: tint(put(softBox(0.12, 0.74, len, 10), { at: [x - 0.03, 0.66, mid] }), c.dashLow),
    },
    {
      slot: 'vinyl',
      /* The capping rail along the window line, standing proud of the card. */
      g: tint(put(softBox(0.14, 0.07, len + 0.02, 10), { at: [x - 0.04, 1.03, mid] }), c.dashTop),
    },
    {
      slot: 'cloth',
      g: tint(
        put(softBox(0.02, 0.2, len * 0.62, 10), { at: [face - 0.005, 0.88, mid + len * 0.05] }),
        c.cloth,
      ),
    },
    {
      slot: 'vinyl',
      /* The armrest: a padded shelf with the pull moulded under it. */
      g: tint(
        put(softBox(0.13, 0.07, len * 0.44, 12), { at: [face - 0.05, 0.76, mid - len * 0.08] }),
        c.vinyl,
      ),
    },
    {
      slot: 'plastic',
      g: tint(
        put(softBox(0.05, 0.05, len * 0.3, 8), { at: [face - 0.06, 0.7, mid - len * 0.08] }),
        c.vinylDark,
      ),
    },
    {
      slot: 'metal',
      g: tint(put(softBox(0.02, 0.035, 0.1, 6), { at: [face - 0.01, 0.93, z0 - 0.17] }), c.metal),
    },
    {
      slot: 'plastic',
      /* The door pocket, a lip standing off the card. */
      g: tint(
        put(softBox(0.06, 0.13, len * 0.5, 8), { at: [face - 0.02, 0.5, mid - len * 0.1] }),
        c.vinylDark,
      ),
    },
    {
      slot: 'plastic',
      /* The speaker: a grille dished into the card, in a bright ring. */
      g: tint(
        put(
          turned(
            [
              [0.0, -0.004],
              [0.07, -0.004],
              [0.075, 0.006],
              [0, 0.006],
            ],
            22,
          ),
          { at: [face - 0.002, 0.56, z0 - 0.17] },
        ),
        c.black,
      ),
    },
  ];
  for (const r of [0.025, 0.045]) {
    pieces.push({
      slot: 'plastic',
      g: tint(
        put(hoop(r, 0.003, 22, 4), {
          at: [face - 0.006, 0.56, z0 - 0.17],
          turn: [0, Math.PI / 2, 0],
        }),
        c.vinylDark,
      ),
    });
  }
  pieces.push({
    slot: 'metal',
    g: tint(
      put(hoop(0.076, 0.005, 26, 6), {
        at: [face - 0.006, 0.56, z0 - 0.17],
        turn: [0, Math.PI / 2, 0],
      }),
      c.metal,
    ),
  });
  const left = door === 'fl' || door === 'rl';
  for (const { slot, g } of pieces) add(parts, slot, left ? g : mirrored(g));
  return parts;
}

/** All the parts of one slot as one geometry. */
export function joined(parts: CabinParts, slot: CabinSlot): BufferGeometry | null {
  const list = parts.get(slot);
  return list === undefined || list.length === 0 ? null : join(list);
}
