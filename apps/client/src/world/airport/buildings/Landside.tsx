/**
 * The airport from the road: the terminal's two glazed wings under long
 * curved metal roofs either side of the hall, the kerb canopy, the
 * departures road with a planted median of palms, the monorail viaduct and
 * its station, the multi-storey car park and the open one, the rail link's
 * platform, and the control tower.
 *
 * Nothing is built over the hall's own plan (x 0 to 50, z 14 to 34): the
 * game's camera looks down into it, so the wings stand either side and the
 * kerb canopy stays low. Everything is merged per material, like the piers.
 */

import { useMemo } from 'react';
import { Structure } from './structure.ts';
import { StructureMeshes } from './StructureMeshes.tsx';
import { LANDSIDE } from './landsidePlan.ts';

const L = LANDSIDE;

/** Along the road, where the median has no palms: the stretch in front of the hall's doors. */
const FRONT_CLEAR = [-24, 72] as const;

/** A flat slab whose top is at a height, so roads and paving never share a plane. */
function slab(
  s: Structure,
  slot: 'road' | 'paving' | 'green' | 'white' | 'dark' | 'concrete',
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: number,
  thick = 0.3,
): void {
  s.box(slot, [(x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2], [x1 - x0, thick, z1 - z0]);
}

/** A palm: a leaning ringed trunk and a crown of drooping fronds. */
export function palm(s: Structure, x: number, z: number, height: number, seed: number): void {
  const lean = ((seed * 37) % 9) / 60;
  const turn = (seed * 2.399) % (Math.PI * 2);
  const segments = 6;
  for (let i = 0; i < segments; i += 1) {
    const t = i / segments;
    const r = 0.26 - t * 0.08;
    s.cylinder(
      'bark',
      [
        x + Math.cos(turn) * lean * height * t * t,
        (height * i) / segments,
        z + Math.sin(turn) * lean * height * t * t,
      ],
      r * 0.92,
      r,
      height / segments + 0.02,
      7,
    );
  }
  const tx = x + Math.cos(turn) * lean * height;
  const tz = z + Math.sin(turn) * lean * height;
  for (let k = 0; k < 9; k += 1) {
    const a = (k / 9) * Math.PI * 2 + seed;
    const frond = new Structure()
      .box('foliage', [0, 0, 2.1], [0.9, 0.06, 4.2])
      .build()
      .get('foliage');
    if (frond === undefined) continue;
    frond.rotateX(0.35 + (k % 3) * 0.12);
    frond.rotateY(a);
    frond.translate(tx, height + 0.1, tz);
    s.add('foliage', frond);
  }
}

/** A glass curtain wall along x, mullions every 1.8 m and a transom. */
function curtainX(s: Structure, x0: number, x1: number, z: number, height: number): void {
  s.box('glass', [(x0 + x1) / 2, height / 2, z], [x1 - x0, height, 0.12]);
  for (let x = x0; x <= x1 + 0.01; x += 1.8)
    s.box('steel', [x, height / 2, z], [0.1, height, 0.24]);
  for (const y of [4.2, 8.4]) {
    if (y < height) s.box('steel', [(x0 + x1) / 2, y, z], [x1 - x0, 0.14, 0.24]);
  }
}

function buildWings(s: Structure): void {
  const [z0, z1] = L.wingZ;
  for (const wing of L.wings) {
    const mid = (wing.from + wing.to) / 2;
    const length = wing.to - wing.from;
    /* Glazed to the road and to the ends; clad toward the piers behind. */
    curtainX(s, wing.from, wing.to, z1, L.wingEaves);
    s.box('cladding', [mid, L.wingEaves / 2, z0 + 0.3], [length, L.wingEaves, 0.6]);
    s.box(
      'cladding',
      [mid, L.wingEaves / 2, (z0 + z1) / 2],
      [length - 1, L.wingEaves - 0.2, z1 - z0 - 1],
    );
    for (const x of [wing.from, wing.to]) {
      s.box('glass', [x, L.wingEaves / 2, (z0 + z1) / 2], [0.12, L.wingEaves, z1 - z0]);
    }
    /* A dark plinth band, and the floor slab line across the glass. */
    s.box('dark', [mid, 0.4, z1 + 0.05], [length, 0.8, 0.2]);
    /* The long curved roof, overhanging the glass deep, a white fascia under its edge. */
    s.vault('roof', wing.from - 3, wing.to + 3, z0 - 2, z1 + 6, L.wingEaves, L.wingRise, 18);
    s.box('white', [mid, L.wingEaves - 0.3, z1 + 6], [length + 6, 0.6, 0.4]);
    s.box('white', [mid, L.wingEaves - 0.3, z0 - 2], [length + 6, 0.6, 0.4]);
    /* Raking struts carrying the overhang. */
    for (let x = wing.from + 6; x < wing.to; x += 12) {
      s.beam('steel', [x, z1 + 0.2], [x, z1 + 5.6], 0.3, L.wingEaves - 1.2, 0.3);
    }
    /* Skylight bands along the crown. */
    s.box(
      'glass',
      [mid, L.wingEaves + L.wingRise + 0.04, (z0 + z1 + 4) / 2 - 3],
      [length - 4, 0.1, 1.6],
    );
    s.box(
      'glass',
      [mid, L.wingEaves + L.wingRise + 0.04, (z0 + z1 + 4) / 2 + 3],
      [length - 4, 0.1, 1.6],
    );
  }
}

/**
 * What he sees through the hall's front doors: a kerb laid in slabs, the line
 * along it, two bollards, the cab stand and a row of trolleys. In the slots
 * the forecourt is drawn in already, so it adds no draw. The way out of the
 * doors (x 5.5 to 8.5) is clear of all of it.
 */
function buildDoorstep(s: Structure): void {
  const [f0, f1] = L.forecourt;
  const { x0, x1, z0 } = L.cabStand;
  const top = 0.18;
  /* Joints between the slabs. */
  for (let z = f0 + 1.6; z < z0; z += 1.6)
    s.box('concrete', [8, top + 0.002, z], [28, 0.008, 0.035]);
  for (let x = -5.2; x < 22; x += 1.6)
    s.box('concrete', [x, top + 0.002, (f0 + z0) / 2], [0.035, 0.008, z0 - f0]);
  /* The line nobody waits beyond, and the stand's own paint. */
  s.box('hivis', [8, top + 0.004, z0 - 0.75], [28, 0.012, 0.16]);
  slab(s, 'road', x0, x1, z0, f1, 0.08);
  s.box('concrete', [(x0 + x1) / 2, 0.11, z0 + 0.1], [x1 - x0, 0.22, 0.2]);
  for (const x of [x0 + 0.35, x1 - 0.35])
    s.box('white', [x, 0.09, (z0 + f1) / 2 + 0.15], [0.12, 0.02, 1.9]);
  s.box('white', [(x0 + x1) / 2, 0.09, f1 - 0.12], [x1 - x0 - 0.6, 0.02, 0.12]);
  for (const x of [x0 - 0.3, x1 + 0.3]) {
    s.cylinder('steel', [x, top, z0 - 0.35], 0.11, 0.12, 0.92, 14);
    s.cylinder('hivis', [x, top + 0.66, z0 - 0.35], 0.123, 0.123, 0.12, 14);
  }
  for (let k = 0; k < 6; k += 1) trolley(s, 2.2, f0 + 3 + k * 0.42, top);
}

/** One luggage trolley nosed into the next, its bar towards the doors. */
function trolley(s: Structure, x: number, z: number, y: number): void {
  s.box('steel', [x, y + 0.24, z + 0.1], [0.56, 0.04, 0.9]);
  for (const side of [-0.26, 0.26]) {
    s.box('steel', [x + side, y + 0.62, z - 0.32], [0.035, 0.78, 0.035]);
    s.box('dark', [x + side, y + 0.08, z - 0.24], [0.05, 0.16, 0.16]);
  }
  s.box('steel', [x, y + 0.56, z - 0.31], [0.5, 0.26, 0.02]);
  s.box('dark', [x, y + 1.02, z - 0.36], [0.6, 0.06, 0.06]);
  s.box('dark', [x, y + 0.08, z + 0.46], [0.08, 0.16, 0.16]);
}

function buildForecourt(s: Structure): void {
  const c = L.canopy;
  const [f0, f1] = L.forecourt;
  const stand = L.cabStand;
  slab(s, 'paving', c.from - 20, c.to + 20, f0, stand.z0, 0.18);
  /* The kerb and its edge, but for the cab stand let into it. */
  for (const [x0, x1] of [
    [c.from - 20, stand.x0],
    [stand.x1, c.to + 20],
  ] as const) {
    slab(s, 'paving', x0, x1, stand.z0, f1, 0.18);
    s.box('concrete', [(x0 + x1) / 2, 0.12, f1 - 0.2], [x1 - x0, 0.24, 0.4]);
  }
  buildDoorstep(s);
  /* The low canopy over the doors: white slab, glass strips, steel columns. */
  s.box('white', [(c.from + c.to) / 2, c.y, (c.z0 + c.z1) / 2], [c.to - c.from, 0.5, c.z1 - c.z0]);
  for (let x = c.from + 8; x < c.to - 4; x += 16) {
    s.box('glass', [x + 4, c.y + 0.27, (c.z0 + c.z1) / 2], [6, 0.06, c.z1 - c.z0 - 2]);
  }
  for (let x = c.from + 2; x <= c.to - 2; x += 12) {
    s.cylinder('steel', [x, 0.18, c.z1 - 1], 0.16, 0.22, c.y - 0.2, 10);
  }
  /* Planters along the forecourt with palms between the canopy columns. */
  let seed = 1;
  for (let x = L.canopy.from - 14; x <= L.canopy.to + 14; x += 24) {
    if (x > -4 && x < 54) continue;
    s.box('concrete', [x, 0.45, f0 + 6], [5, 0.6, 2.2]);
    s.box('green', [x, 0.76, f0 + 6], [4.6, 0.04, 1.8]);
    palm(s, x, f0 + 6, 8 + (seed % 3), seed);
    seed += 1;
  }
}

function buildRoads(s: Structure): void {
  const [x0, x1] = L.roadX;
  const [k0, k1] = L.kerbRoad;
  const [m0, m1] = L.median;
  const [t0, t1] = L.throughRoad;
  slab(s, 'road', x0, x1, k0, k1, 0.08);
  slab(s, 'road', x0, x1, t0, t1, 0.08);
  slab(s, 'concrete', x0, x1, m0, m1, 0.3, 0.5);
  slab(s, 'green', x0, x1, m0 + 0.3, m1 - 0.3, 0.34);
  /* Lane lines: dashed between lanes, solid at the edges. */
  for (const z of [k0 + 4, k0 + 8, t0 + 4, t0 + 8]) {
    for (let x = x0; x < x1; x += 12) s.box('white', [x + 3, 0.1, z], [6, 0.03, 0.16]);
  }
  for (const z of [k0 + 0.4, k1 - 0.4, t0 + 0.4, t1 - 0.4]) {
    s.box('white', [(x0 + x1) / 2, 0.1, z], [x1 - x0, 0.03, 0.16]);
  }
  /* Zebra crossings from the car parks to the doors. */
  for (const cx of [-40, 92]) {
    for (let z = k0 + 0.8; z < t1 - 0.6; z += 1.2) {
      if (z > m0 - 0.2 && z < m1 + 0.2) continue;
      s.box('white', [cx, 0.11, z], [5, 0.03, 0.6]);
    }
  }
  /* Palms along the median, street lights between them. */
  let seed = 3;
  for (let x = x0 + 10; x < x1; x += 18) {
    /* The median in front of the doors stays open: the terminal's face is read across it. */
    const clear = x > FRONT_CLEAR[0] && x < FRONT_CLEAR[1];
    if (!clear) palm(s, x, (m0 + m1) / 2, 7.5 + (seed % 4) * 0.6, seed);
    seed += 1;
    s.cylinder('steel', [x + 9, 0.34, (m0 + m1) / 2], 0.09, 0.14, 9, 8);
    s.box('steel', [x + 9, 9.3, (m0 + m1) / 2], [0.25, 0.2, 5.2]);
    s.box('lit', [x + 9, 9.18, (m0 + m1) / 2 - 2.2], [0.3, 0.06, 0.7]);
    s.box('lit', [x + 9, 9.18, (m0 + m1) / 2 + 2.2], [0.3, 0.06, 0.7]);
  }
}

function buildMonorail(s: Structure): void {
  const [x0, x1] = L.monorailX;
  const z = L.monorailZ;
  const deck = L.monorailDeck;
  /* The viaduct: a box girder on round piers, the guide beam on top. */
  s.box('concrete', [(x0 + x1) / 2, deck - 0.9, z], [x1 - x0, 1.8, 5.2]);
  s.box('white', [(x0 + x1) / 2, deck + 0.35, z], [x1 - x0, 0.7, 1.2]);
  for (const side of [-2.5, 2.5])
    s.box('steel', [(x0 + x1) / 2, deck + 0.5, z + side], [x1 - x0, 1, 0.08]);
  for (let x = x0 + 16; x < x1; x += 32) {
    s.cylinder('concrete', [x, 0, z], 1.0, 1.2, deck - 1.8, 16);
    s.box('concrete', [x, deck - 2.1, z], [2.4, 0.6, 5.6]);
  }
  /* The station: platforms either side of the beam under a curved glass-and-metal roof. */
  const st = L.station;
  const mid = (st.from + st.to) / 2;
  const len = st.to - st.from;
  for (const side of [-1, 1]) {
    s.box('concrete', [mid, deck - 0.2, z + side * 4.6], [len, 0.6, 3.6]);
    s.box('glass', [mid, deck + 1.3, z + side * 6.3], [len, 2.6, 0.1]);
  }
  s.vault('roof', st.from - 2, st.to + 2, z - 7.5, z + 7.5, deck + 5, 2.2, 12);
  s.box('white', [mid, deck + 4.7, z - 7.5], [len + 4, 0.5, 0.3]);
  s.box('white', [mid, deck + 4.7, z + 7.5], [len + 4, 0.5, 0.3]);
  for (let x = st.from; x <= st.to; x += 10) {
    for (const side of [-1, 1]) s.cylinder('steel', [x, deck, z + side * 6.6], 0.14, 0.14, 5, 8);
  }
  /* The lift and stair core down to the forecourt bridge. */
  s.box('cladding', [mid, deck / 2, z - 8.6], [6, deck + 4, 4]);
  s.box('glass', [mid, deck / 2, z - 10.65], [2.4, deck + 2, 0.1]);
  s.beam('white', [mid, z - 10.6], [mid, L.forecourt[1] - 1], 4, deck - 0.6, 0.8);
  s.box(
    'glass',
    [mid - 1.9, deck + 0.8, (z - 10.6 + L.forecourt[1]) / 2],
    [0.08, 1.6, z - 10.6 - L.forecourt[1] + 1],
  );
  s.box(
    'glass',
    [mid + 1.9, deck + 0.8, (z - 10.6 + L.forecourt[1]) / 2],
    [0.08, 1.6, z - 10.6 - L.forecourt[1] + 1],
  );
}

function buildParking(s: Structure): void {
  const g = L.garage;
  const mx = (g.x0 + g.x1) / 2;
  const mz = (g.z0 + g.z1) / 2;
  for (let d = 0; d < g.decks; d += 1) {
    const y = d * g.storey;
    if (d > 0) s.box('concrete', [mx, y - 0.2, mz], [g.x1 - g.x0, 0.4, g.z1 - g.z0]);
    /* Spandrel bands with a slatted metal screen. */
    if (d > 0) {
      for (const z of [g.z0, g.z1]) s.box('cladding', [mx, y + 0.5, z], [g.x1 - g.x0, 1.1, 0.3]);
      for (const x of [g.x0, g.x1]) s.box('cladding', [x, y + 0.5, mz], [0.3, 1.1, g.z1 - g.z0]);
    }
    /* Bay lines. */
    for (let x = g.x0 + 3; x < g.x1 - 3; x += 2.6) {
      for (const z of [g.z0 + 5, g.z1 - 5, mz - 5, mz + 5])
        s.box('white', [x, y + 0.03, z], [0.1, 0.02, 4.6]);
    }
  }
  for (let x = g.x0; x <= g.x1; x += 10) {
    for (const z of [g.z0 + 0.4, mz, g.z1 - 0.4]) {
      s.box(
        'concrete',
        [x, (g.decks * g.storey) / 2 - 1.6, z],
        [0.6, g.decks * g.storey - 3.2, 0.6],
      );
    }
  }
  /* The roof deck's lamp posts and the stair towers; its lit name is the brand's (`AirportBrand`). */
  const roof = (g.decks - 1) * g.storey;
  for (let x = g.x0 + 10; x < g.x1; x += 20) s.cylinder('steel', [x, roof, mz], 0.08, 0.1, 6, 8);
  for (const x of [g.x0 - 2, g.x1 + 2]) {
    s.box('glass', [x, (roof + 4) / 2, g.z0 + 4], [4, roof + 4, 5]);
    s.box('cladding', [x, roof + 4.2, g.z0 + 4], [4.4, 0.4, 5.4]);
  }
  slab(s, 'road', g.x0 - 6, g.x1 + 6, g.z0 - 6, g.z1 + 4, 0.06);
  /* The access road from the through lanes. */
  slab(s, 'road', mx - 5, mx + 5, L.throughRoad[1], g.z0 - 6, 0.07);

  const o = L.openPark;
  slab(s, 'road', o.x0, o.x1, o.z0, o.z1, 0.06);
  slab(s, 'road', (o.x0 + o.x1) / 2 + 5, (o.x0 + o.x1) / 2 + 15, L.throughRoad[1], o.z0, 0.07);
  for (let z = o.z0 + 8; z < o.z1 - 4; z += 14) {
    for (let x = o.x0 + 2; x < o.x1 - 2; x += 2.6) {
      s.box('white', [x, 0.08, z - 2.6], [0.1, 0.02, 4.6]);
      s.box('white', [x, 0.08, z + 2.6], [0.1, 0.02, 4.6]);
    }
    /* A planted island at the end of each row, a tree in each. */
    s.box('concrete', [o.x1 - 3, 0.25, z], [4, 0.5, 9]);
    palm(s, o.x1 - 3, z, 7, Math.round(z));
  }
}

function buildRail(s: Structure): void {
  const [x0, x1] = L.railX;
  const z = L.railZ;
  slab(s, 'dark', x0, x1, z - 2.6, z + 2.6, 0.25, 0.5);
  for (const side of [-0.72, 0.72])
    s.box('steel', [(x0 + x1) / 2, 0.33, z + side], [x1 - x0, 0.16, 0.08]);
  /* Catenary masts. */
  for (let x = x0 + 25; x < x1; x += 50) {
    s.cylinder('steel', [x, 0, z + 3.4], 0.12, 0.16, 6.4, 8);
    s.box('steel', [x, 6.2, z + 1.8], [0.12, 0.12, 3.4]);
  }
  s.box('dark', [(x0 + x1) / 2, 5.6, z], [x1 - x0, 0.03, 0.03]);
  /* The platform under a long canopy, a glass screen at the back. */
  const p = L.platform;
  const mid = (p.from + p.to) / 2;
  s.box('concrete', [mid, 0.55, (p.z0 + p.z1) / 2], [p.to - p.from, 1.1, p.z1 - p.z0]);
  s.box('hivis', [mid, 1.11, p.z1 - 0.4], [p.to - p.from, 0.02, 0.3]);
  s.vault('roof', p.from, p.to, p.z0 - 1, p.z1 + 0.6, 5.2, 0.9, 8);
  for (let x = p.from + 5; x < p.to; x += 15)
    s.cylinder('steel', [x, 1.1, p.z0 + 0.6], 0.14, 0.14, 4.1, 8);
  s.box('glass', [mid, 2.6, p.z0 - 0.2], [p.to - p.from, 3, 0.1]);
  /* The covered walk from the platform to the car parks. */
  s.beam('white', [40, p.z0 - 0.4], [40, L.garage.z1 + 1], 4, 3.2, 0.4);
  for (let zz = L.garage.z1 + 3; zz < p.z0; zz += 4)
    s.cylinder('steel', [38.2, 0, zz], 0.08, 0.08, 3.2, 6);
  slab(s, 'paving', 36, 44, L.garage.z1 + 1, p.z0, 0.1);
}

function buildTower(s: Structure): void {
  const t = L.tower;
  /* The base building, round with a glazed band. */
  s.cylinder('cladding', [t.x, 0, t.z], 15, 15.5, 7, 40);
  s.cylinder('glass', [t.x, 2, t.z], 15.6, 15.6, 3, 40);
  s.cylinder('roof', [t.x, 7, t.z], 13, 15.8, 0.8, 40);
  /* The shaft, tapering, with a dark slot of stair windows. */
  s.cylinder('white', [t.x, 7, t.z], 3.0, 3.8, t.shaft - 7, 24);
  s.box('dark', [t.x, t.shaft / 2 + 4, t.z + 3.3], [0.9, t.shaft - 14, 0.6]);
  /* The cab: an equipment floor, the outward-leaning glazing, the roof and the mast. */
  s.cylinder('cladding', [t.x, t.shaft, t.z], 6.4, 4, 3, 32);
  s.cylinder('dark', [t.x, t.shaft + 3, t.z], 6.6, 6.6, 0.4, 32);
  s.cylinder('glass', [t.x, t.shaft + 3.4, t.z], 7.4, 6.6, 4.2, 32);
  s.cylinder('roof', [t.x, t.shaft + 7.6, t.z], 6, 7.8, 0.8, 32);
  s.cylinder('steel', [t.x, t.shaft + 8.4, t.z], 0.12, 0.2, 9, 8);
  s.box('lit', [t.x, t.shaft + 17.4, t.z], [0.3, 0.3, 0.3]);
  slab(s, 'paving', t.x - 24, t.x + 24, t.z - 24, t.z + 24, 0.12);
}

/** Lawns and shrubs to soften the edges between the hard surfaces. */
function buildPlanting(s: Structure): void {
  let seed = 11;
  for (let x = -400; x < 500; x += 9) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const z = L.throughRoad[1] + 3 + (seed % 5);
    if (x > L.openPark.x0 - 8 && x < L.garage.x1 + 8) continue;
    s.box('foliage', [x, 0.5, z], [2.2 + (seed % 3), 1 + (seed % 2) * 0.4, 1.8]);
  }
  for (let x = -380; x < 500; x += 40) {
    if (x > L.platform.from - 10 && x < L.platform.to + 10) continue;
    palm(s, x, L.railZ - 9, 7 + ((x / 40) % 3), Math.abs(x));
  }
}

/** What stands before the hall, and casts a shadow where he can see it. */
function buildFront(): Structure {
  const s = new Structure();
  buildWings(s);
  buildForecourt(s);
  buildRoads(s);
  buildMonorail(s);
  return s;
}

/** What stands beyond the road, further off than the sun's shadows are drawn. */
function buildBeyond(): Structure {
  const s = new Structure();
  buildParking(s);
  buildRail(s);
  buildTower(s);
  buildPlanting(s);
  return s;
}

/** From inside he looks along a few of these at a time, metres along the road. */
const FRONT_CUTS = [-300, -200, -120, -70, -35, 0, 25, 50, 75, 110, 160, 250, 380] as const;

export function Landside(): React.JSX.Element {
  const front = useMemo(() => buildFront().build(), []);
  const beyond = useMemo(() => buildBeyond().build(), []);
  return (
    <>
      <StructureMeshes parts={front} name="airport-landside" shadows="takes" cuts={FRONT_CUTS} />
      <StructureMeshes
        parts={beyond}
        name="airport-beyond-the-road"
        shadows="none"
        cuts={FRONT_CUTS}
      />
    </>
  );
}
