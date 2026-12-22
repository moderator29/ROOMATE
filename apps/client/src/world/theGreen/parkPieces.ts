/**
 * What stands about the park: benches, lanterns, the board with the rules
 * on it, a bin, the bandstand on its islet, the footbridge, the picnic, and
 * the two things that float, each built once and drawn many times: a
 * claw-foot tub with a shower curtain for a sail, and a duck.
 */

import {
  type BufferGeometry,
  Color,
  CylinderGeometry,
  LatheGeometry,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import {
  GREEN_BENCHES,
  GREEN_COLOURS,
  GREEN_LANTERNS,
  GREEN_PLAN,
  GREEN_SEAT,
  greenBearing,
  greenPoint,
  type TubPaint,
} from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { rod } from './boathouse.ts';
import { stand, type Kit } from './build.ts';
import { BEDS, beside, BOARD, groundAt, RUG } from './greenPlan.ts';
import { SIGN_UV } from './greenMaterials.ts';

const G = GREEN_PLAN;
const IRON = new Color('#2c3a35');
const SLAT = new Color('#a9713f');
const WHITE = new Color('#f7f3ea');
const TRIM = new Color(GREEN_COLOURS.trim);
const LAMP = new Color(GREEN_COLOURS.lamp);
const CREAM = new Color('#f4ead2');
const OAK = new Color('#8a6238');
const BRASS = new Color('#c99a4a');
const RED = new Color('#bf4a36');

/** A park bench: scrolled iron ends, slats you could count, a curved back. */
function bench(kit: Kit): void {
  const { top, depth, width } = GREEN_SEAT;
  for (const s of [-1, 1] as const) {
    const x = s * (width / 2 - 0.1);
    rod(kit.plain, [x, 0, depth / 2 - 0.03], [x, top - 0.03, depth / 2 - 0.06], 0.026, IRON);
    rod(kit.plain, [x, 0, -depth / 2 - 0.05], [x, top + 0.42, -depth / 2 - 0.12], 0.026, IRON);
    rod(kit.plain, [x, top - 0.04, depth / 2], [x, top - 0.04, -depth / 2 - 0.06], 0.024, IRON);
    rod(
      kit.plain,
      [x, top + 0.18, depth / 2 - 0.02],
      [x, top + 0.2, -depth / 2 - 0.08],
      0.022,
      IRON,
    );
    rod(
      kit.plain,
      [x, top - 0.04, depth / 2 - 0.02],
      [x, top + 0.18, depth / 2 - 0.02],
      0.02,
      IRON,
    );
    const curl = new TorusGeometry(0.05, 0.016, 6, 14);
    curl.rotateY(Math.PI / 2);
    curl.translate(x, top + 0.14, depth / 2 + 0.03);
    kit.plain.add(curl, IRON);
  }
  for (let k = 0; k < 5; k++) {
    kit.plain.box(
      [0, top - 0.012, depth / 2 - 0.035 - k * 0.074],
      [width, 0.026, 0.058],
      SLAT.clone().multiplyScalar(0.92 + (k % 3) * 0.08),
    );
  }
  for (let k = 0; k < 4; k++) {
    kit.plain.box(
      [0, top + 0.13 + k * 0.088, -depth / 2 - 0.055 - k * 0.012],
      [width, 0.062, 0.024],
      SLAT.clone().multiplyScalar(0.96 + (k % 2) * 0.08),
      0,
      -0.14,
    );
  }
}

/** A low lantern on a fluted post: waist-high light, not a street lamp. */
function lantern(kit: Kit): void {
  const post = new LatheGeometry(
    [
      [0.17, 0],
      [0.17, 0.08],
      [0.1, 0.16],
      [0.085, 0.4],
      [0.05, 0.5],
      [0.042, 2.05],
      [0.07, 2.12],
      [0.03, 2.2],
      [0.13, 2.28],
    ].map(([x, y]) => new Vector2(x, y)),
    12,
  );
  kit.plain.add(post, IRON);
  kit.glow.add(new CylinderGeometry(0.15, 0.1, 0.32, 6).translate(0, 2.45, 0), LAMP);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    rod(
      kit.plain,
      [Math.sin(a) * 0.11, 2.28, Math.cos(a) * 0.11],
      [Math.sin(a) * 0.17, 2.62, Math.cos(a) * 0.17],
      0.012,
      IRON,
      5,
    );
  }
  kit.plain.add(new CylinderGeometry(0.05, 0.23, 0.15, 6).translate(0, 2.69, 0), IRON);
  kit.plain.add(new SphereGeometry(0.04, 8, 6).translate(0, 2.8, 0), BRASS);
}

/** The park's board on two posts under a tiled cap, tilted up so it can be read. */
function board(kit: Kit): void {
  for (const s of [-1, 1] as const) {
    kit.plain.box([s * 0.66, 0.85, 0], [0.1, 1.7, 0.1], OAK);
    kit.plain.add(new SphereGeometry(0.075, 10, 8).translate(s * 0.66, 1.74, 0), OAK);
  }
  kit.plain.box([0, 1.02, 0.02], [1.24, 1.16, 0.07], OAK);
  kit.signs.quad([0, 1.02, 0.062], 1.12, 1.05, 0, SIGN_UV.park);
  for (const s of [-1, 1] as const) {
    kit.tiles.box([0, 1.79, s * 0.12], [1.6, 0.05, 0.3], undefined, 0, s * 0.5);
  }
}

function bin(kit: Kit): void {
  kit.plain.add(new CylinderGeometry(0.23, 0.2, 0.62, 16).translate(0, 0.35, 0), TRIM);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    kit.plain.box([Math.sin(a) * 0.235, 0.36, Math.cos(a) * 0.235], [0.05, 0.56, 0.02], SLAT, a);
  }
  kit.plain.add(
    new TorusGeometry(0.235, 0.025, 6, 18).rotateX(Math.PI / 2).translate(0, 0.67, 0),
    IRON,
  );
}

/** The bandstand: eight white posts, a railing, and a roof like a bell. */
function bandstand(kit: Kit): void {
  const r = 2.9;
  const base = 0.55;
  kit.stone.add(
    new CylinderGeometry(r + 0.42, r + 0.5, base, 8).rotateY(Math.PI / 8).translate(0, base / 2, 0),
  );
  kit.planks.add(
    new CylinderGeometry(r + 0.34, r + 0.34, 0.06, 8)
      .rotateY(Math.PI / 8)
      .translate(0, base + 0.02, 0),
  );
  const corner = (k: number, radius: number): readonly [number, number] => [
    Math.sin((k / 8) * Math.PI * 2 + Math.PI / 8) * radius,
    Math.cos((k / 8) * Math.PI * 2 + Math.PI / 8) * radius,
  ];
  for (let k = 0; k < 8; k++) {
    const [x, z] = corner(k, r);
    const [nx, nz] = corner(k + 1, r);
    rod(kit.plain, [x, base, z], [x, base + 2.75, z], 0.075, WHITE, 10);
    kit.plain.add(new CylinderGeometry(0.14, 0.08, 0.16, 10).translate(x, base + 2.72, z), WHITE);
    rod(kit.plain, [x, base + 2.72, z], [nx, base + 2.72, nz], 0.06, WHITE);
    /* A bracket each way at the head of every post. */
    for (const [ox, oz] of [corner(k + 1, r), corner(k + 7, r)]) {
      rod(
        kit.plain,
        [x, base + 2.2, z],
        [x + (ox - x) * 0.2, base + 2.68, z + (oz - z) * 0.2],
        0.03,
        WHITE,
        6,
      );
    }
    /* Railings on seven sides: the eighth is the way in. */
    if (k === 6) continue;
    rod(kit.plain, [x, base + 0.62, z], [nx, base + 0.62, nz], 0.035, TRIM);
    rod(kit.plain, [x, base + 0.14, z], [nx, base + 0.14, nz], 0.025, TRIM);
    for (let b = 1; b < 9; b++) {
      const t = b / 9;
      const bx = x + (nx - x) * t;
      const bz = z + (nz - z) * t;
      rod(kit.plain, [bx, base + 0.14, bz], [bx, base + 0.62, bz], 0.014, TRIM, 5);
    }
  }
  const bell = new LatheGeometry(
    [
      [r + 0.75, 2.78],
      [r + 0.72, 2.9],
      [r - 0.2, 3.24],
      [r - 1.2, 3.82],
      [r - 1.9, 4.5],
      [0.45, 5.05],
      [0.12, 5.35],
    ].map(([x, y]) => new Vector2(x, (y ?? 0) + base)),
    8,
    Math.PI / 8,
  );
  const flat = bell.toNonIndexed();
  flat.computeVertexNormals();
  kit.tiles.add(flat, new Color('#6fb0a0'));
  const under = new LatheGeometry(
    [new Vector2(r + 0.72, 2.78 + base), new Vector2(0.05, 3.1 + base)],
    8,
    Math.PI / 8,
  );
  kit.plain.add(under, CREAM);
  kit.plain.add(new SphereGeometry(0.17, 12, 8).translate(0, base + 5.45, 0), BRASS);
  rod(kit.plain, [0, base + 5.5, 0], [0, base + 6.05, 0], 0.025, BRASS);
  kit.glow.add(new SphereGeometry(0.16, 12, 8).translate(0, base + 2.6, 0), LAMP);
  /* Someone's chairs and a music stand, left as if for tonight. */
  for (const a of [-0.8, 0, 0.8]) {
    const x = Math.sin(a) * 1.5;
    const z = Math.cos(a) * 1.5;
    kit.plain.box([x, base + 0.28, z], [0.4, 0.04, 0.36], RED, a);
    kit.plain.box(
      [x + Math.sin(a) * 0.17, base + 0.5, z + Math.cos(a) * 0.17],
      [0.4, 0.34, 0.03],
      RED,
      a,
    );
  }
}

function bridge(kit: Kit): void {
  const from = greenPoint(G.bridge.from);
  const to = greenPoint(G.bridge.to);
  const turn = Math.atan2(to.x - from.x, to.z - from.z);
  const long = Math.hypot(to.x - from.x, to.z - from.z);
  stand(kit, from.x, 0, from.z, turn, (own) => {
    const y = (t: number): number => 0.12 + Math.sin(t * Math.PI) * G.bridge.rise;
    const steps = 44;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const tilt = -Math.atan2((y(t + 0.01) - y(t - 0.01)) / 0.02, long);
      own.planks.box(
        [0, y(t), t * long],
        [G.bridge.width, 0.07, (long / steps) * 0.94],
        undefined,
        0,
        tilt,
      );
      for (const s of [-1, 1] as const) {
        own.plain.box(
          [s * (G.bridge.width / 2), y(t) - 0.12, t * long],
          [0.1, 0.26, long / steps + 0.03],
          WHITE,
          0,
          tilt,
        );
        own.plain.box(
          [s * (G.bridge.width / 2), y(t) + 0.66, t * long],
          [0.07, 0.06, long / steps + 0.03],
          WHITE,
          0,
          tilt,
        );
        if (i % 2 === 0)
          own.plain.box(
            [s * (G.bridge.width / 2), y(t) + 0.34, t * long],
            [0.035, 0.62, 0.035],
            WHITE,
          );
        if (i % 11 === 0)
          own.plain.box([s * (G.bridge.width / 2), y(t) + 0.42, t * long], [0.1, 0.84, 0.1], WHITE);
      }
    }
  });
}

/** A rug with a pattern, a basket, plates, and a cake with a paw already in it. */
function picnic(kit: Kit): void {
  const rug = [RED, CREAM];
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 5; j++) {
      const colour =
        (i + j) % 2 === 0
          ? RED
          : i % 2 === 0
            ? CREAM
            : (rug[1] ?? CREAM).clone().multiplyScalar(0.9);
      kit.plain.box([-0.9 + i * 0.3, 0.035, -0.6 + j * 0.3], [0.3, 0.02, 0.3], colour);
    }
  }
  kit.plain.box([0.02, 0.17, -0.38], [0.52, 0.26, 0.34], SLAT);
  kit.plain.box([0.02, 0.31, -0.38], [0.55, 0.03, 0.37], OAK);
  kit.plain.add(new TorusGeometry(0.2, 0.018, 6, 16, Math.PI).translate(0.02, 0.31, -0.38), OAK);
  kit.plain.add(new CylinderGeometry(0.16, 0.13, 0.02, 16).translate(0.05, 0.06, 0.16), WHITE);
  kit.plain.add(
    new CylinderGeometry(0.12, 0.12, 0.1, 16, 1, false, 0.5, 5).translate(0.05, 0.12, 0.16),
    new Color('#e8b7a6'),
  );
  kit.plain.add(
    new CylinderGeometry(0.122, 0.122, 0.025, 16, 1, false, 0.5, 5).translate(0.05, 0.18, 0.16),
    WHITE,
  );
  for (const [x, z] of [
    [-0.36, 0.42],
    [0.42, 0.36],
  ] as const) {
    kit.plain.add(
      new CylinderGeometry(0.035, 0.03, 0.08, 10).translate(x, 0.09, z),
      new Color('#7ba79a'),
    );
  }
}

/** A tulip or a poppy: a stem, two leaves and a cup of petals. */
function flower(
  b: Kit['detail'],
  x: number,
  y: number,
  z: number,
  tall: number,
  seed: number,
  petal: Color,
): void {
  const green = new Color('#4f8a3a');
  const lean = (hash2(seed, 1.3) - 0.5) * 0.12;
  const top = y + tall;
  b.add(
    new CylinderGeometry(0.008, 0.01, tall, 3, 1, true).translate(x + lean / 2, y + tall / 2, z),
    green,
  );
  for (const s of [-1, 1] as const) {
    const leaf = new CylinderGeometry(0.002, 0.03, tall * 0.7, 3, 1, true);
    leaf.scale(1, 1, 0.3);
    leaf.rotateZ(s * 0.34);
    leaf.rotateY(seed);
    leaf.translate(x + s * 0.04, y + tall * 0.32, z);
    b.add(leaf, green);
  }
  const cup = new CylinderGeometry(0.052, 0.022, 0.085, 6, 1, true);
  cup.translate(x + lean, top, z);
  b.add(cup, petal);
  b.add(
    new CylinderGeometry(0.03, 0.045, 0.03, 6).translate(x + lean, top + 0.03, z),
    petal.clone().multiplyScalar(0.72),
  );
}

/** The beds that open the view, either side of the walk, and a trail of crumbs. */
function beds(kit: Kit): void {
  const petals = ['#e2503d', '#f4c542', '#fbf4e6', '#ea8fa6', '#e2503d', '#f0893a'].map(
    (c) => new Color(c),
  );
  let seed = 0;
  for (const bed of BEDS) {
    for (let a = bed.from; a < bed.to; a += 0.17) {
      for (let row = 0; row < 4; row++) {
        seed += 1;
        const off = G.walk.width / 2 + 0.3 + row * 0.2 + hash2(seed, 2.1) * 0.14;
        const p = beside(a + hash2(seed, 3.7) * 0.15, bed.side * off);
        /* Planted in drifts of one colour, never confetti. */
        const drift = Math.floor(a * 0.9 + row * 0.35 + (bed.side > 0 ? 2 : 0));
        flower(
          kit.detail,
          p.x,
          groundAt(p.x, p.z),
          p.z,
          0.2 + row * 0.055 + hash2(seed, 5.5) * 0.09,
          seed,
          petals[drift % petals.length] ?? WHITE,
        );
      }
    }
  }
  /* Crumbs, all the way down to the ducks: somebody has been leaving a trail. */
  for (let i = 0; i < 130; i++) {
    const p = beside(1.5 + hash2(i, 6.1) * 17, (hash2(i, 7.3) - 0.35) * 0.9);
    const size = 0.012 + hash2(i, 1.9) * 0.016;
    kit.detail.box(
      [p.x, groundAt(p.x, p.z) + 0.056 + size / 2, p.z],
      [size, size, size * 1.3],
      new Color(hash2(i, 4) > 0.5 ? '#e8c98f' : '#c99a55'),
      i,
    );
  }
}

export function addPark(kit: Kit, winter = false): void {
  if (!winter) beds(kit);
  for (const b of GREEN_BENCHES) {
    const p = greenPoint(b.at);
    stand(kit, p.x, groundAt(p.x, p.z), p.z, greenBearing(b.look), bench);
  }
  for (const at of GREEN_LANTERNS) {
    const p = greenPoint(at);
    stand(kit, p.x, groundAt(p.x, p.z) - 0.02, p.z, 0.4, lantern);
  }
  const sign = greenPoint(BOARD.at);
  stand(kit, sign.x, groundAt(sign.x, sign.z), sign.z, greenBearing(BOARD.look), board);
  const can = greenPoint([13.4, 4.9]);
  stand(kit, can.x, groundAt(can.x, can.z), can.z, 0, bin);
  const islet = greenPoint(G.islet.at);
  stand(kit, islet.x, G.islet.height - 0.05, islet.z, greenBearing(0.3), bandstand);
  bridge(kit);
  if (!winter) stand(kit, RUG.x, groundAt(RUG.x, RUG.z), RUG.z, RUG.turn, picnic);
}

const PAINTS: Readonly<Record<TubPaint, readonly [string, string]>> = {
  cream: ['#f4ecd8', '#3f7f86'],
  mint: ['#a9d3bd', '#e0a53a'],
  rose: ['#e79c93', '#c8432f'],
};

/** The water line on a tub, metres up from its foot: it sits this deep. */
export const TUB_DRAUGHT = 0.2;
/** Where a raccoon sits in it, above the water. */
export const TUB_SEAT = 0.12;

/** Two long blades, curled up at the front, bolted to the claw feet. */
function addSkates(b: Batch): void {
  const steel = new Color('#4d5a66');
  for (const s of [-1, 1] as const) {
    const x = s * 0.27;
    b.box([x, -0.18, 0], [0.04, 0.08, 1.84], steel);
    const curl = new TorusGeometry(0.11, 0.03, 6, 10, Math.PI * 0.8);
    curl.rotateY(-Math.PI / 2);
    curl.rotateX(-Math.PI / 2);
    curl.translate(x, -0.09, 0.92);
    b.add(curl, steel);
    for (const z of [-0.5, 0.5]) {
      b.add(new CylinderGeometry(0.03, 0.045, 0.24, 8).translate(x, -0.05, z), BRASS);
      b.add(new SphereGeometry(0.05, 8, 6).translate(x, -0.14, z), BRASS);
    }
  }
}

/** A claw-foot tub, bow to +z: a roll-top rim, taps, and a shower curtain for a sail. */
export function tubGeometry(paint: TubPaint, skates = false): BufferGeometry {
  const b = new Batch();
  if (skates) addSkates(b);
  const [outer, sail] = PAINTS[paint];
  const shell = (points: readonly (readonly [number, number])[], colour: Color): void => {
    const g = new LatheGeometry(
      points.map(([x, y]) => new Vector2(x, y)),
      20,
    );
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const z = at.getZ(i) * 1.02;
      const y = at.getY(i);
      /* The back sweeps up like a slipper; the sides are pinched to an oval. */
      const sweep = z < 0 ? 0.26 * (z / 1.02) ** 2 * Math.max(0, y / 0.62) : 0;
      at.setXYZ(i, at.getX(i) * 0.54, y + sweep, z);
    }
    g.computeVertexNormals();
    b.add(g, colour);
  };
  shell(
    [
      [0.02, 0],
      [0.55, 0],
      [0.74, 0.08],
      [0.86, 0.3],
      [0.92, 0.56],
    ],
    new Color(outer),
  );
  shell(
    [
      [0.92, 0.55],
      [0.99, 0.57],
      [1.01, 0.61],
      [0.98, 0.65],
      [0.91, 0.65],
      [0.87, 0.6],
    ],
    new Color('#fbf8f0'),
  );
  shell(
    [
      [0.87, 0.61],
      [0.82, 0.34],
      [0.68, 0.14],
      [0.02, 0.12],
    ],
    new Color('#efeae0'),
  );
  /* A plank across, brass taps in the bow, and the plug on its chain. */
  b.box([0, 0.5, -0.12], [0.86, 0.04, 0.26], OAK);
  for (const s of [-1, 1] as const) {
    b.add(new CylinderGeometry(0.02, 0.024, 0.16, 8).translate(s * 0.1, 0.72, 0.93), BRASS);
    b.box([s * 0.1, 0.81, 0.93], [0.11, 0.022, 0.03], BRASS);
    b.box([s * 0.1, 0.81, 0.93], [0.03, 0.022, 0.11], BRASS);
  }
  b.add(
    new TorusGeometry(0.07, 0.02, 6, 12, Math.PI).rotateY(Math.PI / 2).translate(0, 0.74, 0.86),
    BRASS,
  );
  /* The mast and its ring, then the curtain hanging in folds and bellied by the wind. */
  b.add(new CylinderGeometry(0.022, 0.026, 2.1, 8).translate(0, 1.55, 0.42), BRASS);
  b.add(
    new CylinderGeometry(0.018, 0.018, 1.36, 8).rotateZ(Math.PI / 2).translate(0, 2.5, 0.42),
    BRASS,
  );
  const bands = 6;
  for (let k = 0; k < bands; k++) {
    const width = 1.26 / bands;
    const g = new PlaneGeometry(width, 1.36, 3, 6);
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i) - 0.63 + width * (k + 0.5);
      const y = at.getY(i);
      const down = 0.5 - y / 1.36;
      const belly = Math.sin(down * Math.PI * 0.8) * 0.32 * (1 - (x / 0.8) ** 2);
      const fold = Math.sin(x * 26) * 0.024 * (0.4 + down);
      at.setXYZ(i, x * (1 - down * 0.08), y + 1.8, 0.44 + belly + fold);
    }
    g.computeVertexNormals();
    const back = g.clone();
    const order = back.index;
    if (order !== null) {
      const flipped = Array.from(order.array).reverse();
      back.setIndex(flipped);
      back.computeVertexNormals();
    }
    const colour = k % 2 === 0 ? new Color(sail) : new Color('#fbf6ea');
    b.add(g, colour);
    b.add(back, colour);
  }
  for (let k = 0; k <= bands; k++) {
    b.add(new TorusGeometry(0.03, 0.007, 5, 10).translate(-0.62 + k * 0.207, 2.49, 0.42), BRASS);
  }
  const built = b.build();
  if (built === null) throw new Error('A tub has no parts.');
  return built;
}

/** A duck, beak to +z, its water line at zero. */
export function duckGeometry(): BufferGeometry {
  const b = new Batch();
  const ball = (
    r: number,
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
    colour: string,
  ): void => {
    const g = new SphereGeometry(r, r > 0.06 ? 9 : 5, r > 0.06 ? 6 : 3);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    b.add(g, new Color(colour));
  };
  ball(0.15, 0.86, 0.72, 1.45, 0, 0.05, 0, '#cfc6b6');
  ball(0.12, 0.92, 0.86, 1, 0, 0.07, 0.1, '#7a4a30');
  for (const s of [-1, 1] as const) ball(0.12, 0.34, 0.62, 1.35, s * 0.1, 0.09, -0.03, '#9b8c78');
  ball(0.06, 0.8, 0.7, 1.7, 0, 0.13, -0.21, '#f3ede0');
  ball(0.05, 1, 1.5, 1, 0, 0.17, 0.17, '#f5f1e6');
  ball(0.07, 0.94, 1, 1.08, 0, 0.27, 0.19, '#1f6b4c');
  ball(0.045, 0.8, 0.34, 1.5, 0, 0.25, 0.28, '#e3a02c');
  for (const s of [-1, 1] as const) ball(0.011, 1, 1, 1, s * 0.055, 0.29, 0.225, '#15120f');
  /* Legs and feet, under the water line until he walks. */
  for (const s of [-1, 1] as const) {
    b.box([s * 0.055, -0.07, 0.01], [0.018, 0.13, 0.018], new Color('#e08a2c'));
    b.box([s * 0.055, -0.135, 0.05], [0.075, 0.012, 0.11], new Color('#e08a2c'));
  }
  const built = b.build();
  if (built === null) throw new Error('A duck has no parts.');
  return built;
}
