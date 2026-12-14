/**
 * The Halcyra Solace: an executive saloon, modelled as a car body is drawn.
 *
 * Halcyra's language, from `packages/content/src/brands/makers.ts`: "Long,
 * quiet and polished: a lounge that happens to move." A long bonnet and a
 * short, set-back cabin; champagne brightwork round the windows and nowhere
 * else; one thin horizon line of light across the nose and across the tail.
 *
 * Matching `docs/refs/benchmark/2026-12-14-vehicles-residential/
 * ref-cruiser-bike-grand-tourer.jpg` (the long-bonnet grand tourer: a body
 * that is one skin, wheels that fill their arches) and
 * `2026-12-14-quality-bar/ref-plaza-car.jpg` (glass you can see a cabin
 * through, paint that carries the sky).
 *
 * The body is one skin lofted through cross-sections from nose to tail.
 * Five curves draw it, each a line a designer would put on paper: the roof
 * line, the belt line, the sill, the plan outline and the roof's own width.
 * Glass, lamps and the dark lower body are not stuck on: they are regions of
 * the same skin given to another material, so every shut line is flush.
 * The wheel arches are cut by pushing the skin out to a circle round each
 * wheel, which is what leaves a real well with a tyre inside it.
 */

import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Vector3 } from 'three';
import type { CollectionModel } from '@roomate/content';
import {
  type Pair,
  blob,
  box,
  hoop,
  join,
  mirrored,
  part,
  profile,
  put,
  rod,
  softBox,
  tint,
} from './geo.ts';
import type { VehicleParts, VehicleTier } from './tree.ts';
import { buildWheel } from './wheel.ts';

/* The five lines, as (z, value) pairs. Metres; the nose is +Z. */
const ROOF: readonly Pair[] = [
  [2.36, 0.69],
  [2.24, 0.78],
  [1.9, 0.84],
  [1.48, 0.875],
  [0.8, 0.925],
  [0.46, 1.15],
  [0.12, 1.34],
  [-0.55, 1.4],
  [-1.25, 1.33],
  [-1.62, 1.18],
  [-1.96, 1.03],
  [-2.26, 0.98],
  [-2.42, 0.9],
];
const BELT: readonly Pair[] = [
  [2.36, 0.67],
  [1.9, 0.81],
  [1.48, 0.85],
  [0.8, 0.905],
  [-0.5, 0.93],
  [-1.5, 0.975],
  [-1.96, 1.0],
  [-2.26, 0.955],
  [-2.42, 0.88],
];
const SILL: readonly Pair[] = [
  [2.36, 0.29],
  [2.12, 0.215],
  [1.2, 0.19],
  [-1.3, 0.19],
  [-2.1, 0.25],
  [-2.42, 0.4],
];
const PLAN: readonly Pair[] = [
  [2.36, 0.7],
  [2.28, 0.8],
  [2.08, 0.88],
  [1.6, 0.925],
  [0.8, 0.93],
  [-0.8, 0.93],
  [-1.6, 0.925],
  [-2.12, 0.875],
  [-2.33, 0.78],
  [-2.42, 0.64],
];
const ROOF_WIDTH: readonly Pair[] = [
  [0.8, 0.7],
  [0.12, 0.61],
  [-1.25, 0.585],
  [-1.96, 0.66],
];

/** Where the glass begins and ends along the car. */
const GLASS = {
  screenFront: 0.74,
  screenBack: 0.18,
  sideFront: 0.66,
  sideBack: -1.5,
  pillarFront: -0.36,
  pillarBack: -0.45,
  rearFront: -1.3,
  rearBack: -1.9,
  roofFront: 0.02,
  roofBack: -1.12,
} as const;

/** How many skin points there are between the named lines of a section. */
const SPANS = [3, 2, 4, 3, 5, 5] as const;
/** Index of each named line in a half section, bottom centre first. */
const LINE = { centreLow: 0, floorEdge: 3, sill: 5, waist: 9, belt: 12, cant: 17, centreTop: 22 };
const HALF = 23;
const AROUND = 44;

const DARK = '#17181c';
const CHAMPAGNE = '#c8b68e';

type Slot = 'paint' | 'glass' | 'trim' | 'head' | 'tail';

interface Skin {
  readonly zs: readonly number[];
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly slots: Readonly<Record<Slot, BufferGeometry>>;
}

function stationsOf(step: number, arches: readonly number[], archRadius: number): number[] {
  const marks = new Set<number>([2.36, -2.42]);
  const add = (z: number): void => {
    marks.add(Math.round(z * 1000) / 1000);
  };
  for (const [z] of [...ROOF, ...BELT, ...PLAN]) add(z);
  for (const z of Object.values(GLASS)) add(z);
  for (const z of [0.62, -0.4, -1.1]) add(z);
  for (const z of [2.3, 2.33, 2.06, -2.38, -2.12]) add(z);
  /* Extra sections round each arch, so the cut is a curve, not a notch. */
  for (const arch of arches) {
    const cuts = step < 0.09 ? 10 : 6;
    for (let i = 0; i <= cuts; i += 1) add(arch - archRadius + (2 * archRadius * i) / cuts);
  }
  const sorted = [...marks].sort((a, b) => b - a);
  const out: number[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const from = sorted[i] ?? 0;
    const to = sorted[i + 1];
    if (out.length > 0 && Math.abs((out[out.length - 1] ?? 0) - from) < 0.022) continue;
    out.push(from);
    if (to === undefined) break;
    const fill = Math.floor((from - to) / step);
    for (let k = 1; k <= fill; k += 1) {
      const z = from - ((from - to) * k) / (fill + 1);
      out.push(z);
    }
  }
  return out;
}

/** One half cross-section at `z`, from the bottom centre round to the top. */
function sectionAt(
  z: number,
  lines: {
    roof: (z: number) => number;
    belt: (z: number) => number;
    sill: (z: number) => number;
    plan: (z: number) => number;
    roofWidth: (z: number) => number;
  },
): Vector3[] {
  const top = lines.roof(z);
  const belt = Math.min(lines.belt(z), top - 0.012);
  const low = lines.sill(z);
  const wide = lines.plan(z);
  /* How much of a glasshouse there is here: none over the bonnet and boot. */
  const house = Math.min(1, Math.max(0, (top - belt - 0.02) / 0.24));
  const eased = house * house * (3 - 2 * house);
  const cantWide = wide * 0.8 + (lines.roofWidth(z) - wide * 0.8) * eased;
  const crown = 0.018 + 0.03 * eased;
  /* Towards the nose and the tail the waist climbs to just under the belt,
     which is what makes the band between them a thin line of light. */
  const ends = Math.min(1, Math.max(0, (Math.abs(z + 0.03) - 1.95) / 0.3));
  const waist = Math.min(0.57 + (belt - 0.19 - 0.57) * Math.max(0, ends), belt - 0.07);
  const key: Vector3[] = [
    new Vector3(0, low, z),
    new Vector3(wide - 0.16, low, z),
    new Vector3(wide - 0.035, low + 0.085, z),
    new Vector3(wide, waist, z),
    new Vector3(wide - 0.028, belt, z),
    new Vector3(cantWide, top - crown, z),
    new Vector3(0, top, z),
  ];
  const curve = new CatmullRomCurve3(key, false, 'centripetal');
  const out: Vector3[] = [];
  for (let segment = 0; segment < SPANS.length; segment += 1) {
    const count = SPANS[segment] ?? 1;
    for (let i = 0; i < count; i += 1) {
      const t = (segment + i / count) / SPANS.length;
      out.push(curve.getPoint(t));
    }
  }
  out.push(key[key.length - 1] ?? new Vector3());
  return out;
}

function slotOf(band: number, z: number, cap: 'none' | 'nose' | 'tail'): Slot {
  if (cap !== 'none') {
    if (band < 6) return 'trim';
    if (band === 11) return cap === 'nose' ? 'head' : 'tail';
    return 'paint';
  }
  if (band < LINE.sill) return 'trim';
  /* The horizon line: one thin band under the bonnet edge and the boot lid. */
  if (band === 11 && z > 2.04) return 'head';
  if (band === 11 && z < -2.1) return 'tail';
  if (band >= LINE.belt && band < LINE.cant - 1) {
    const inSide = z < GLASS.sideFront && z > GLASS.sideBack;
    const inPillar = z < GLASS.pillarFront && z > GLASS.pillarBack;
    if (inSide && !inPillar) return 'glass';
  }
  if (band > LINE.cant) {
    if (z < GLASS.screenFront && z > GLASS.screenBack) return 'glass';
    if (z < GLASS.rearFront && z > GLASS.rearBack) return 'glass';
    if (band > LINE.cant + 1 && z < GLASS.roofFront && z > GLASS.roofBack) return 'glass';
  }
  return 'paint';
}

function buildSkin(model: CollectionModel, tier: VehicleTier): Skin {
  const lines = {
    roof: profile(ROOF),
    belt: profile(BELT),
    sill: profile(SILL),
    plan: profile(PLAN),
    roofWidth: profile(ROOF_WIDTH),
  };
  const axle = model.wheelbase / 2;
  const wheel = model.wheelRadius.front;
  const archRadius = wheel + 0.062;
  const wellFrom = model.track / 2 - 0.24;
  const zs = stationsOf(tier === 'hero' ? 0.07 : 0.3, [axle, -axle], archRadius);

  const position = new Float32Array(zs.length * AROUND * 3);
  zs.forEach((z, k) => {
    const half = sectionAt(z, lines);
    for (let i = 0; i < AROUND; i += 1) {
      const from = i < HALF ? i : AROUND - i;
      const side = i < HALF ? 1 : -1;
      const p = half[from] ?? new Vector3();
      let y = p.y;
      let along = p.z;
      /* The arch: anything in the wheel's way is pushed out to a circle
         round the axle. Above the axle it goes up and out; below it, it is
         drawn back along the car, which is what opens the arch's mouth. */
      if (Math.abs(p.x) > wellFrom) {
        for (const arch of [axle, -axle]) {
          const dz = along - arch;
          const dy = y - wheel;
          const away = Math.hypot(dz, dy);
          if (away >= archRadius) continue;
          if (dy >= 0 && away > 0.0001) {
            along = arch + (dz / away) * archRadius;
            y = wheel + (dy / away) * archRadius;
          } else {
            const reach = Math.sqrt(Math.max(0, archRadius * archRadius - dy * dy));
            along = arch + (dz >= 0 ? reach : -reach);
          }
        }
      }
      const at = (k * AROUND + i) * 3;
      position[at] = p.x * side;
      position[at + 1] = y;
      position[at + 2] = along;
    }
  });

  const index: Record<Slot, number[]> = { paint: [], glass: [], trim: [], head: [], tail: [] };
  const all: number[] = [];
  const quad = (slot: Slot, a: number, b: number, c: number, d: number): void => {
    index[slot].push(a, b, c, b, d, c);
    all.push(a, b, c, b, d, c);
  };
  for (let k = 0; k < zs.length - 1; k += 1) {
    const mid = ((zs[k] ?? 0) + (zs[k + 1] ?? 0)) / 2;
    for (let i = 0; i < AROUND; i += 1) {
      const band = i < HALF - 1 ? i : AROUND - 1 - i;
      const next = (i + 1) % AROUND;
      quad(
        slotOf(band, mid, 'none'),
        k * AROUND + i,
        k * AROUND + next,
        (k + 1) * AROUND + i,
        (k + 1) * AROUND + next,
      );
    }
  }
  /* The two ends, closed in rows across the car so a light bar can run the
     full width of the nose and the tail. */
  for (const [k, cap] of [
    [0, 'nose'],
    [zs.length - 1, 'tail'],
  ] as const) {
    for (let band = 0; band < HALF - 1; band += 1) {
      const left = k * AROUND + band;
      const leftUp = k * AROUND + band + 1;
      const right = k * AROUND + ((AROUND - band) % AROUND);
      const rightUp = k * AROUND + AROUND - band - 1;
      if (cap === 'nose') quad(slotOf(band, 0, cap), left, right, leftUp, rightUp);
      else quad(slotOf(band, 0, cap), right, left, rightUp, leftUp);
    }
  }

  const whole = new BufferGeometry();
  const positions = new BufferAttribute(position, 3);
  whole.setAttribute('position', positions);
  whole.setIndex(all);
  whole.computeVertexNormals();
  const normals = whole.getAttribute('normal');

  const slots = {} as Record<Slot, BufferGeometry>;
  for (const slot of ['paint', 'glass', 'trim', 'head', 'tail'] as const) {
    const piece = new BufferGeometry();
    piece.setAttribute('position', positions);
    piece.setAttribute('normal', normals);
    piece.setIndex(index[slot]);
    slots[slot] = piece.toNonIndexed();
  }
  return { zs, position, normal: normals.array as Float32Array, slots };
}

/** A point on the skin, and which way the skin faces there. */
function skinAt(skin: Skin, z: number, line: number): { p: Vector3; n: Vector3 } {
  let best = 0;
  for (let k = 1; k < skin.zs.length; k += 1) {
    if (Math.abs((skin.zs[k] ?? 0) - z) < Math.abs((skin.zs[best] ?? 0) - z)) best = k;
  }
  const at = (best * AROUND + line) * 3;
  return {
    p: new Vector3(skin.position[at], skin.position[at + 1], skin.position[at + 2]),
    n: new Vector3(skin.normal[at], skin.normal[at + 1], skin.normal[at + 2]),
  };
}

/** A fine line laid on the skin through points, standing just proud of it. */
function lineOn(
  skin: Skin,
  points: readonly { readonly z: number; readonly line: number }[],
  radius: number,
  colour: string,
  around = 5,
): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  let before: Vector3 | null = null;
  for (const point of points) {
    const { p, n } = skinAt(skin, point.z, point.line);
    const here = p.clone().addScaledVector(n, radius * 0.4);
    if (before !== null && before.distanceTo(here) > 0.004) {
      out.push(
        tint(rod([before.x, before.y, before.z], [here.x, here.y, here.z], radius, around), colour),
      );
    }
    before = here;
  }
  return out;
}

function brightwork(skin: Skin, around: number): BufferGeometry[] {
  /* Halcyra: "champagne brightwork round the windows, nowhere else". */
  const along = skin.zs.filter((z) => z <= GLASS.sideFront + 0.1 && z >= GLASS.sideBack);
  const belt = along.map((z) => ({ z, line: LINE.belt }));
  const cant = along.map((z) => ({ z, line: LINE.cant - 1 }));
  const back = [LINE.belt, 13, 14, 15, LINE.cant - 1].map((line) => ({ z: GLASS.sideBack, line }));
  const left = [
    ...lineOn(skin, belt, 0.009, CHAMPAGNE, around),
    ...lineOn(skin, cant, 0.008, CHAMPAGNE, around),
    ...lineOn(skin, back, 0.008, CHAMPAGNE, around),
  ];
  return [...left, ...left.map((piece) => mirrored(part(piece)))];
}

function shutLines(skin: Skin, around: number): BufferGeometry[] {
  const rows = [6, 7, 8, 9, 10, 11, 12];
  const left: BufferGeometry[] = [];
  for (const z of [0.62, -0.4, -1.1]) {
    left.push(
      ...lineOn(
        skin,
        rows.map((line) => ({ z, line })),
        0.004,
        '#0b0c0e',
        around,
      ),
    );
  }
  /* Door handles: flush bars in the brightwork's own champagne. */
  for (const z of [-0.2, -0.93]) {
    const { p, n } = skinAt(skin, z, 11);
    left.push(
      tint(
        put(softBox(0.016, 0.022, 0.15, 8, 3), {
          at: [p.x + n.x * 0.004, p.y + 0.02, p.z],
        }),
        CHAMPAGNE,
      ),
    );
  }
  return [...left, ...left.map((piece) => mirrored(part(piece)))];
}

function mirrors(skin: Skin): { paint: BufferGeometry[]; trim: BufferGeometry[] } {
  const { p } = skinAt(skin, 0.62, LINE.belt);
  const pod = put(blob(0.2, 0.085, 0.12, 14, 10), {
    at: [p.x + 0.085, p.y + 0.035, p.z - 0.03],
    turn: [0, 0.18, 0],
  });
  const stalk = tint(
    put(softBox(0.09, 0.026, 0.06, 8, 3), { at: [p.x + 0.02, p.y + 0.008, p.z - 0.02] }),
    DARK,
  );
  return {
    paint: [pod, mirrored(pod)],
    trim: [stalk, mirrored(part(stalk))],
  };
}

function cabin(model: CollectionModel, tier: VehicleTier): BufferGeometry[] {
  const LEATHER = '#e9e2d2';
  const CARPET = '#1a1c20';
  const WOOD = '#6b4a32';
  const seat = model.anchors.seatDriver;
  const out: BufferGeometry[] = [];
  /* The tub: floor and door cards, so nobody sees the road through a window. */
  const walls: readonly (readonly [number, number, number, number, number, number])[] = [
    [1.62, 0.02, 1.9, 0, 0.27, -0.12],
    [0.02, 0.6, 1.9, 0.8, 0.57, -0.12],
    [0.02, 0.6, 1.9, -0.8, 0.57, -0.12],
    [1.62, 0.62, 0.02, 0, 0.58, -1.06],
    [1.62, 0.56, 0.02, 0, 0.55, 0.83],
  ];
  for (const [w, h, d, x, y, z] of walls) {
    out.push(tint(put(box(w, h, d), { at: [x, y, z] }), CARPET));
  }
  const around = tier === 'hero' ? 12 : 6;
  for (const x of [seat.x, -seat.x]) {
    out.push(
      tint(put(softBox(0.52, 0.14, 0.52, around), { at: [x, seat.y - 0.07, seat.z] }), LEATHER),
      tint(
        put(softBox(0.5, 0.64, 0.13, around), {
          at: [x, seat.y + 0.3, seat.z - 0.3],
          turn: [-0.2, 0, 0],
        }),
        LEATHER,
      ),
      tint(put(softBox(0.26, 0.17, 0.1, around), { at: [x, seat.y + 0.7, seat.z - 0.4] }), LEATHER),
    );
  }
  /* The back seat: a bench, as a lounge has. */
  out.push(
    tint(put(softBox(1.44, 0.15, 0.5, around), { at: [0, seat.y - 0.06, -0.72] }), LEATHER),
    tint(
      put(softBox(1.44, 0.62, 0.13, around), { at: [0, seat.y + 0.3, -0.98], turn: [-0.24, 0, 0] }),
      LEATHER,
    ),
    tint(put(box(1.3, 0.03, 0.62), { at: [0, 0.99, -1.4] }), CARPET),
  );
  /* Dashboard, a wood rail across it, the screen, the console, the wheel. */
  out.push(
    tint(put(softBox(1.58, 0.24, 0.4, around, 3.4), { at: [0, 0.8, 0.64] }), '#23262b'),
    tint(put(box(1.5, 0.035, 0.03), { at: [0, 0.84, 0.435] }), WOOD),
    tint(put(box(0.62, 0.15, 0.02), { at: [0.12, 0.96, 0.47], turn: [-0.2, 0, 0] }), '#3d5a7a'),
    tint(put(softBox(0.24, 0.24, 1.2, 8, 3.6), { at: [0, 0.4, -0.05] }), '#23262b'),
    tint(put(box(0.16, 0.012, 0.5), { at: [0, 0.525, 0.0] }), WOOD),
  );
  const wheelAt: readonly [number, number, number] = [seat.x, 0.87, seat.z + 0.5];
  const rim = put(hoop(0.175, 0.017, tier === 'hero' ? 24 : 12, 6), {
    turn: [0, Math.PI / 2, 0],
  });
  put(rim, { turn: [-0.42, 0, 0], at: wheelAt });
  out.push(
    tint(rim, '#23262b'),
    tint(put(box(0.3, 0.03, 0.02), { turn: [-0.42, 0, 0], at: wheelAt }), '#23262b'),
    tint(
      rod(wheelAt, [wheelAt[0], wheelAt[1] - 0.09, wheelAt[2] + 0.2], 0.022, 6),
      '#23262b',
    ),
  );
  if (tier === 'hero') {
    for (const x of [seat.x, -seat.x]) {
      out.push(tint(put(softBox(0.14, 0.05, 0.3, 8), { at: [x - Math.sign(x) * 0.32, 0.6, -0.1] }), LEATHER));
    }
  }
  return out;
}

export function buildCar(model: CollectionModel, tier: VehicleTier): VehicleParts {
  const skin = buildSkin(model, tier);
  const pods = mirrors(skin);
  const trim: BufferGeometry[] = [
    tint(skin.slots.trim, DARK),
    ...shutLines(skin, tier === 'hero' ? 5 : 3),
    ...brightwork(skin, tier === 'hero' ? 5 : 3),
    ...pods.trim,
  ];
  /* The arch liners: a dark shell inside each well, behind the tyre. */
  const axle = model.wheelbase / 2;
  const radius = model.wheelRadius.front;
  for (const z of [axle, -axle]) {
    for (const side of [1, -1]) {
      trim.push(
        tint(
          put(box(0.02, 0.44, radius * 2.2), {
            at: [side * (model.track / 2 - 0.2), 0.49, z],
          }),
          '#0d0e10',
        ),
      );
    }
  }

  const wheel = buildWheel({
    style: 'car',
    radius,
    width: 0.245,
    rimRadius: radius * 0.72,
    around: tier === 'hero' ? 40 : 14,
    rimColour: '#cfd2d6',
    accent: CHAMPAGNE,
    brake: tier === 'hero',
  });
  const half = model.track / 2;
  return {
    body: join([skin.slots.paint, ...pods.paint]),
    glass: skin.slots.glass,
    trim: join(trim),
    interior: join(cabin(model, tier)),
    lampsHead: part(skin.slots.head),
    lampsTail: part(skin.slots.tail),
    wheels: [
      { name: 'wheel-front-left', built: wheel, at: [half, radius, axle], front: true, turnedRound: false, onFork: false },
      { name: 'wheel-front-right', built: wheel, at: [-half, radius, axle], front: true, turnedRound: true, onFork: false },
      { name: 'wheel-rear-left', built: wheel, at: [half, radius, -axle], front: false, turnedRound: false, onFork: false },
      { name: 'wheel-rear-right', built: wheel, at: [-half, radius, -axle], front: false, turnedRound: true, onFork: false },
    ],
    fork: null,
    stand: null,
  };
}
