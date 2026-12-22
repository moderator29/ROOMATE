/**
 * The Green in winter, the parts that are things and not a coat of white:
 * the banks a shovel left along the walk, the thick snow and icicles on the
 * roofs, red-stemmed bushes where the tulips were, tracks in the snow, the
 * raccoon somebody built, the rope for the ducks' queue and their towels,
 * and the band in its blocks of ice. The thin snow on every other ledge is
 * the street's own (`winter/snowCover.ts`), and the banks take their shape
 * from the street's too (`winter/kerbSnow.ts`).
 */

import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { GREEN_JETTY, GREEN_PLAN, GREEN_WINTER, greenBearing, greenPoint } from '@roomate/content';
import { hash2 } from '../districts/noise.ts';
import { bankProfile } from '../winter/kerbSnow.ts';
import { snowNoise } from '../winter/snowNoise.ts';
import { rod } from './boathouse.ts';
import { adopt, stand, type Kit } from './build.ts';
import {
  BANDSTAND,
  BEDS,
  BOARD,
  beside,
  distanceTo,
  groundAt,
  HOLE,
  house,
  LOOP,
  QUEUE,
  SHORE,
  shoreAt,
  WALK,
  type P,
} from './greenPlan.ts';
import { SIGN_UV } from './greenMaterials.ts';

const G = GREEN_PLAN;
const W = GREEN_WINTER;
const SNOW = new Color(W.colours.snow);
const HOLLOW = new Color(W.colours.hollow);
const SLUSH = new Color(W.colours.slush);
const PRINT = new Color(W.colours.print);
const COAL = new Color('#26282c');
const BRASS = new Color('#c99a4a');
const ROPE = new Color('#b3322c');
const TWIG = new Color('#6b4a33');

/** A grid of points as a surface, facing the sky, each point with its colour. */
function skin(
  rows: number,
  columns: number,
  at: (row: number, column: number) => { p: readonly [number, number, number]; c: Color },
): BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let k = 0; k <= columns; k++) {
      const { p, c } = at(r, k);
      positions.push(...p);
      colours.push(c.r, c.g, c.b);
    }
  }
  const w = columns + 1;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < columns; k++) {
      const a = r * w + k;
      index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  }
  const make = (order: number[]): BufferGeometry => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(colours, 3));
    g.setIndex(order);
    g.computeVertexNormals();
    return g;
  };
  let g = make(index);
  const normals = g.getAttribute('normal');
  let up = 0;
  for (let i = 0; i < normals.count; i++) up += normals.getY(i);
  if (up < 0) {
    g.dispose();
    g = make(index.map((_, i) => index[i - (i % 3) + (2 - (i % 3))] ?? 0));
  }
  const flat = g.toNonIndexed();
  g.dispose();
  return flat;
}

/** Shovelled snow along both sides of a path: heaps and dips, grey where the boots kick it. */
function banks(
  kit: Kit,
  line: readonly P[],
  closed: boolean,
  half: number,
  other: readonly P[],
  otherClosed: boolean,
  mouth: number,
  salt: number,
): void {
  const step = 0.3;
  for (const side of [-1, 1] as const) {
    const points: { x: number; z: number; nx: number; nz: number; s: number }[] = [];
    let s = 0;
    const count = closed ? line.length : line.length - 1;
    for (let i = 0; i < count; i++) {
      const a = line[i];
      const b = line[(i + 1) % line.length];
      if (a === undefined || b === undefined) continue;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      /* Fine where he walks in, coarser round the far side. */
      const far = Math.hypot(a.x - G.arrival.x, a.z - G.arrival.z);
      if (closed && far > 80) {
        s += length;
        continue;
      }
      const each = far < 34 ? step : 1.8;
      const pieces = Math.max(1, Math.round(length / each));
      for (let k = 0; k < pieces; k++) {
        const t = k / pieces;
        points.push({
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          nx: ((b.z - a.z) / length) * side,
          nz: (-(b.x - a.x) / length) * side,
          s: s + length * t,
        });
      }
      s += length;
    }
    /* The way out from the path, eased round each bend, or the bank's edge saws. */
    for (let pass = 0; pass < 6; pass++) {
      const was = points.map((p) => ({ nx: p.nx, nz: p.nz }));
      points.forEach((p, i) => {
        const a = was[Math.max(0, i - 1)] ?? p;
        const b = was[Math.min(was.length - 1, i + 1)] ?? p;
        const nx = a.nx + 2 * p.nx + b.nx;
        const nz = a.nz + 2 * p.nz + b.nz;
        const length = Math.hypot(nx, nz) || 1;
        p.nx = nx / length;
        p.nz = nz / length;
      });
    }
    const across = 8;
    const tone = new Color();
    const strip = skin(points.length - 1, across, (r, k) => {
      const p = points[r] ?? { x: 0, z: 0, nx: 0, nz: 0, s: 0 };
      const profile = bankProfile(salt + side, p.s);
      const t = k / across;
      const clear = Math.min(
        1,
        Math.max(
          0,
          (distanceTo(other, otherClosed, p.x + p.nx * half, p.z + p.nz * half) - mouth) / 1.1,
        ),
      );
      const queue = Math.min(
        1,
        Math.max(0, (distanceTo(QUEUE, false, p.x + p.nx * half, p.z + p.nz * half) - 0.3) / 2.2),
      );
      /* Beside the walk the queue keeps to the path, and the bank stays: only where it crosses is there a gap. */
      const crossed = closed ? queue : 1;
      const open = clear * clear * (3 - 2 * clear) * (crossed * crossed * (3 - 2 * crossed));
      /* Shovelfuls: every metre or so a heap, and between heaps almost nothing. */
      const heaped = 0.18 + 1.25 * snowNoise(p.s / 0.95, salt, side * 2.7, 19) ** 1.5;
      const height = profile.height * 0.78 * heaped * open + 0.012;
      const width = (0.34 + profile.width * 0.72 * (0.45 + 0.55 * heaped)) * (0.5 + 0.5 * open);
      const off = half - 0.12 + width * t;
      const x = p.x + p.nx * off;
      const z = p.z + p.nz * off;
      const shape = Math.sin(Math.min(1, t * 1.12) * Math.PI) ** 0.72;
      const knob =
        k === 0 || k === across
          ? 0
          : ((snowNoise(x * 3.2, z * 3.2, salt, 41) - 0.5) * 0.15 +
              (snowNoise(x * 8, z * 8, salt, 43) - 0.5) * 0.05) *
            open;
      const y = groundAt(x, z) + (k === 0 ? 0.035 : k === across ? -0.03 : shape * height + knob);
      tone.copy(SLUSH).lerp(SNOW, Math.min(1, t * 2.6 + 0.1));
      tone.lerp(HOLLOW, Math.max(0, -knob * 7));
      return { p: [x, y, z], c: tone };
    });
    adopt(kit.snow, strip);
    /* Lumps that rolled off the shovel, down both sides of the bank. */
    points.forEach((p, i) => {
      if (Math.hypot(p.x - G.arrival.x, p.z - G.arrival.z) > 26 || hash2(i, salt + side) < 0.55)
        return;
      const off = half + (hash2(i, 2.2) < 0.4 ? -0.16 : 0.5) + hash2(i, 4.1) * 0.5;
      const size = 0.035 + hash2(i, 6.6) ** 2 * 0.1;
      const x = p.x + p.nx * off;
      const z = p.z + p.nz * off;
      if (distanceTo(QUEUE, false, x, z) < 0.5) return;
      const lump = new SphereGeometry(size, 6, 4);
      lump.scale(1, 0.72, 1.2);
      lump.rotateY(i);
      lump.translate(x, groundAt(x, z) + size * 0.5, z);
      kit.snow.add(lump, SNOW);
    });
  }
}

/** One side of a pitched roof under thick snow: a rounded lip past the eave, thin near the ridge, slid away in places. */
export interface RoofSnow {
  readonly ridge: number;
  readonly pitch: number;
  readonly slope: number;
  readonly from: number;
  readonly to: number;
  readonly thick: number;
}

function roofSnow(kit: Kit, roof: RoofSnow, side: -1 | 1): void {
  const long = roof.to - roof.from;
  const along = Math.round(long / 0.34);
  const down = 9;
  const cos = Math.cos(roof.pitch);
  const sin = Math.sin(roof.pitch);
  /* Where it has slid: warm by the chimney, and one bare tongue in the middle. */
  const start = (z: number): number => {
    const patch = snowNoise(z * 0.55, side * 3.1, 2.2, 9);
    return Math.min(0.72, Math.max(0, (patch - 0.42) * 1.9));
  };
  const end = (z: number): number => 1.015 + (snowNoise(z * 1.7, side * 5.3, 7.7, 21) - 0.5) * 0.06;
  const tone = new Color();
  adopt(
    kit.snow,
    skin(along, down + 2, (r, k) => {
      const z = roof.from + (long * r) / along;
      const a = start(z);
      const b = end(z);
      const t = Math.min(1, k / down);
      const s = (a + (b - a) * t) * roof.slope;
      const rounded =
        Math.sin(Math.min(1, t * 6) * (Math.PI / 2)) * (1 - 0.35 * Math.max(0, t - 0.86) * 7);
      const edge = Math.min(1, Math.min(r, along - r) / 1.5);
      const lift =
        k > down
          ? 0.06 - (k - down) * 0.13
          : roof.thick *
            rounded *
            (0.35 + 0.65 * edge) *
            (0.8 + 0.4 * snowNoise(z * 1.3, s * 1.3, side, 5));
      const out = k > down ? 0.05 - (k - down - 1) * 0.07 : 0;
      tone.copy(SNOW).lerp(HOLLOW, k > down ? 0.75 : 0.18 * snowNoise(z * 0.8, s, 1, 3));
      return {
        p: [side * (s * cos + lift * sin + out), roof.ridge - s * sin + 0.13 + lift * cos, z],
        c: tone,
      };
    }),
  );
  /* Icicles, in runs, longest in the middle of a run. */
  const eave = { x: side * roof.slope * cos, y: roof.ridge - roof.slope * sin + 0.02 };
  for (let i = 0; i < long / 0.19; i++) {
    const z = roof.from + 0.15 + i * 0.19;
    const run = snowNoise(z * 0.9, side, 4.4, 15);
    if (run < 0.42) continue;
    const size = 0.1 + (run - 0.4) * 1.1 * (0.5 + hash2(i, side));
    const ice = new ConeGeometry(0.028, size, 4, 1, true);
    ice.rotateX(Math.PI);
    ice.translate(eave.x + side * 0.02, eave.y - size / 2, z);
    kit.crisp.add(ice, new Color('#cfe4f2'));
  }
}

/** Snow and icicles for the boathouse, in its own frame. */
export function addRoofSnow(kit: Kit): void {
  const b = G.boathouse;
  const half = b.width / 2;
  const over = 0.62;
  const roof: RoofSnow = {
    ridge: b.floor + b.eaves + half * Math.tan(b.pitch),
    pitch: b.pitch,
    slope: (half + over) / Math.cos(b.pitch),
    from: -b.depth - 0.62,
    to: 0.84,
    thick: 0.17,
  };
  roofSnow(kit, roof, -1);
  roofSnow(kit, roof, 1);
}

/** Red and orange stems with the snow at their feet: the beds' winter colour. */
function redStems(kit: Kit): void {
  const red = new Color(W.colours.twig);
  const pale = new Color(W.colours.twigPale);
  let seed = 0;
  for (const bed of BEDS) {
    for (let a = bed.from; a < bed.to; a += 0.42) {
      for (let row = 0; row < 2; row++) {
        seed += 1;
        const p = beside(
          a + hash2(seed, 1.7) * 0.2,
          bed.side * (G.walk.width / 2 + 1.15 + row * 0.62 + hash2(seed, 2.9) * 0.2),
        );
        const y = groundAt(p.x, p.z);
        const mound = new SphereGeometry(
          0.3 + hash2(seed, 5.1) * 0.14,
          9,
          4,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        );
        mound.scale(1, 0.42, 1);
        mound.translate(p.x, y - 0.02, p.z);
        kit.snow.add(mound, SNOW);
        const colour = Math.floor(a * 0.45 + (bed.side > 0 ? 1 : 0)) % 2 === 0 ? red : pale;
        for (let k = 0; k < 9; k++) {
          const turn = (k / 9) * Math.PI * 2 + hash2(seed, k);
          const lean = 0.1 + hash2(k, seed) * 0.2;
          const tall = (0.5 + hash2(seed, k + 0.4) * 0.42) * (bed.low ? 0.42 : 1);
          const g = new CylinderGeometry(0.006, 0.013, tall, 3, 1, true);
          g.translate(0, tall / 2, 0);
          g.rotateX(lean);
          g.rotateY(turn);
          g.translate(p.x + Math.sin(turn) * 0.05, y, p.z + Math.cos(turn) * 0.05);
          kit.crisp.add(g, colour.clone().multiplyScalar(0.8 + hash2(k, 3) * 0.35));
        }
      }
    }
  }
}

/** The low winter sun a track is shaded by, as a way over the ground. */
const SUN = { x: Math.sin(2.5), z: Math.cos(2.5) } as const;
const FLOOR = PRINT.clone().multiplyScalar(0.8);
const SHADE = PRINT.clone().multiplyScalar(0.46);
const GLEAM = SNOW.clone().lerp(PRINT, 0.25);

/**
 * One pad pressed into the snow, laid over the ground point by point so a
 * slope never cuts it off. The wall nearest the sun is in shade and the far
 * one catches it, which is all that tells an eye a flat mark is a hollow.
 * `rim` is how far the snow it pushed up stands round it, 0 for none.
 */
export function pressed(
  kit: Pick<Kit, 'crisp' | 'snow'>,
  x: number,
  z: number,
  rx: number,
  rz: number,
  turn: number,
  sides = 7,
  rim = 0,
): void {
  const seed = x * 13.1 + z * 7.7;
  const lift = distanceTo(WALK, false, x, z) < G.walk.width / 2 ? 0.06 : 0.014;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const at = (k: number, out: number, up: number): [number, number, number] => {
    const a = ((k % sides) / sides) * Math.PI * 2;
    const uneven = out * (0.86 + hash2(seed, k % sides) * 0.3);
    const lx = Math.sin(a) * rx * uneven;
    const lz = Math.cos(a) * rz * uneven;
    const px = x + lx * cos + lz * sin;
    const pz = z - lx * sin + lz * cos;
    return [px, groundAt(px, pz) + lift + up, pz];
  };
  const shadeAt = (p: readonly number[]): Color => {
    const toSun = (((p[0] ?? 0) - x) * SUN.x + ((p[2] ?? 0) - z) * SUN.z) / Math.max(rx, rz);
    return toSun > 0
      ? FLOOR.clone().lerp(SHADE, Math.min(1, toSun * 1.2))
      : FLOOR.clone().lerp(GLEAM, Math.min(0.8, -toSun * 0.9));
  };
  const surface = (
    into: Kit['snow'],
    points: readonly number[][],
    colours: readonly Color[],
  ): void => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    g.setAttribute(
      'color',
      new Float32BufferAttribute(
        colours.flatMap((c) => [c.r, c.g, c.b]),
        3,
      ),
    );
    g.computeVertexNormals();
    adopt(into, g);
  };
  const middle = [x, groundAt(x, z) + lift, z];
  const floor: number[][] = [];
  const tones: Color[] = [];
  const ring: number[][] = [];
  for (let k = 0; k < sides; k++) {
    const [a, b] = [at(k, 1, 0), at(k + 1, 1, 0)];
    floor.push(middle, a, b);
    tones.push(FLOOR, shadeAt(a), shadeAt(b));
    if (rim <= 0) continue;
    const high = (n: number): number => rim * (0.5 + hash2(seed + 3, n % sides));
    const [c, d] = [at(k, 1.16, high(k)), at(k + 1, 1.16, high(k + 1))];
    const [e, f] = [at(k, 1.5, -0.012), at(k + 1, 1.5, -0.012)];
    ring.push(a, c, b, b, c, d, c, e, d, d, e, f);
  }
  surface(kit.crisp, floor, tones);
  if (ring.length > 0)
    surface(
      kit.snow,
      ring,
      ring.map(() => SNOW),
    );
}

/** Tracks: a raccoon's feet, two by two, from one place to another by way of a few more. */
function rackOfPrints(kit: Kit, through: readonly (readonly [number, number])[]): void {
  const line: P[] = through.map((point) => greenPoint(point));
  let foot = 1;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    if (a === undefined || b === undefined) continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const turn = Math.atan2(b.x - a.x, b.z - a.z);
    for (let s = 0; s < length; s += 0.34) {
      foot = -foot;
      const wander = Math.sin(s * 1.1 + i) * 0.12;
      const x = a.x + ((b.x - a.x) * s) / length + Math.cos(turn) * (foot * 0.12 + wander);
      const z = a.z + ((b.z - a.z) * s) / length - Math.sin(turn) * (foot * 0.12 + wander);
      const step = turn + (hash2(s, i) - 0.5) * 0.5;
      const deep = 0.9 + hash2(i + 5, s) * 0.25;
      pressed(kit, x, z, 0.064 * deep, 0.084 * deep, step, 8, 0.014);
      for (let t = 0; t < 4; t++) {
        const spread = (t - 1.5) * 0.034;
        const reach = 0.108 - Math.abs(t - 1.5) * 0.012;
        pressed(
          kit,
          x + Math.cos(step) * spread + Math.sin(step) * reach,
          z - Math.sin(step) * spread + Math.cos(step) * reach,
          0.017 * deep,
          0.026 * deep,
          step + (t - 1.5) * 0.16,
          5,
        );
      }
    }
  }
}

/** Two rows of three-toed marks beside the queue: every duck that has ever run back along it. */
function duckPrints(kit: Kit): void {
  let foot = 1;
  for (let i = 0; i < QUEUE.length - 1; i++) {
    const a = QUEUE[i];
    const b = QUEUE[i + 1];
    if (a === undefined || b === undefined || shoreAt(a.x, a.z) < 0.8) continue;
    const turn = Math.atan2(b.x - a.x, b.z - a.z);
    for (let k = 0; k < 7; k++) {
      foot = -foot;
      const t = k / 7;
      const off = -W.queue.aside + foot * 0.06 + (hash2(i, k) - 0.5) * 0.3;
      const x = a.x + (b.x - a.x) * t - Math.cos(turn) * off;
      const z = a.z + (b.z - a.z) * t + Math.sin(turn) * off;
      for (const toe of [-0.5, 0, 0.5]) {
        pressed(
          kit,
          x + Math.sin(turn + toe) * 0.03,
          z + Math.cos(turn + toe) * 0.03,
          0.009,
          0.036,
          turn + toe,
          4,
        );
      }
    }
  }
}

/** The snow raccoon: coal mask, breadstick arms, a ringed tail and a flowerpot he did not ask for. */
function snowcoon(own: Kit): void {
  const ball = (
    r: number,
    x: number,
    y: number,
    z: number,
    colour: Color,
    sx = 1,
    sy = 1,
    sz = 1,
    into = own.snow,
  ): void => {
    const g = new SphereGeometry(r, 16, 11);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    into.add(g, colour);
  };
  ball(0.36, 0, 0.27, 0, SNOW, 1, 0.9, 1);
  ball(0.33, 0, 0.8, 0.02, SNOW, 1.12, 0.92, 0.95);
  for (const s of [-1, 1] as const) {
    const ear = new ConeGeometry(0.1, 0.17, 8);
    ear.rotateZ(-s * 0.35);
    ear.translate(s * 0.23, 1.1, 0);
    own.snow.add(ear, SNOW);
    /* The mask: two patches of coal dust, and a piece of coal in each. */
    ball(0.1, s * 0.13, 0.85, 0.265, new Color('#5a5f69'), 1.15, 0.72, 0.42, own.crisp);
    ball(0.034, s * 0.12, 0.87, 0.315, COAL, 1, 1, 1, own.crisp);
    /* Breadsticks. The ducks have been at one of them. */
    const long = s === 1 ? 0.46 : 0.24;
    rod(
      own.crisp,
      [s * 0.28, 0.42, 0.06],
      [s * (0.28 + long), 0.42 + long * 0.55, 0.16],
      0.024,
      new Color('#c88a45'),
      7,
    );
  }
  ball(0.045, 0, 0.77, 0.33, COAL, 1.1, 0.9, 0.9, own.crisp);
  for (let k = 0; k < 5; k++) {
    const a = (k - 2) * 0.3;
    ball(0.014, Math.sin(a) * 0.12, 0.7 - Math.cos(a) * 0.045, 0.315, COAL, 1, 1, 1, own.crisp);
  }
  for (const y of [0.24, 0.38])
    ball(0.026, 0, y, 0.35 - (y - 0.24) * 0.2, COAL, 1, 1, 1, own.crisp);
  /* The tail, in rings. */
  for (let k = 0; k < 5; k++) {
    ball(
      0.13 - k * 0.012,
      0.18 + k * 0.1,
      0.16 + k * k * 0.018,
      -0.3 - k * 0.075,
      k % 2 === 0 ? SNOW : new Color('#6d727c'),
      1,
      1,
      1,
      k % 2 === 0 ? own.snow : own.crisp,
    );
  }
  const scarf = new TorusGeometry(0.245, 0.05, 7, 20);
  scarf.rotateX(Math.PI / 2);
  scarf.translate(0, 0.555, 0.01);
  own.crisp.add(scarf, ROPE);
  own.crisp.box([0.15, 0.42, 0.29], [0.085, 0.26, 0.035], ROPE, 0.25, 0.12);
  const pot = new CylinderGeometry(0.2, 0.14, 0.21, 14);
  pot.rotateZ(0.16);
  pot.rotateX(Math.PI);
  pot.translate(-0.03, 1.2, 0);
  own.crisp.add(pot, new Color('#c0643f'));
  own.crisp.add(
    new CylinderGeometry(0.215, 0.215, 0.06, 14).rotateZ(-0.16).translate(-0.03, 1.12, 0),
    new Color('#c9714a'),
  );
}

/** Brass posts and a red rope, for order; and by the hole, a rail of towels and the rules. */
function queueRope(kit: Kit): void {
  let since = 1.4;
  let last: readonly [number, number, number] | null = null;
  for (let i = 0; i < QUEUE.length - 1; i++) {
    const a = QUEUE[i];
    const b = QUEUE[i + 1];
    if (a === undefined || b === undefined) continue;
    since += Math.hypot(b.x - a.x, b.z - a.z);
    if (since < 1.7) continue;
    since = 0;
    const turn = Math.atan2(b.x - a.x, b.z - a.z);
    const x = a.x - Math.cos(turn) * -0.42;
    const z = a.z + Math.sin(turn) * -0.42;
    /* Nobody ropes off the path. */
    if (distanceTo(LOOP, true, x, z) < 1.7 || distanceTo(WALK, false, x, z) < 1.15) {
      last = null;
      continue;
    }
    const y = Math.max(groundAt(x, z), G.water.level);
    kit.crisp.add(new CylinderGeometry(0.1, 0.12, 0.03, 12).translate(x, y + 0.015, z), BRASS);
    rod(kit.crisp, [x, y, z], [x, y + 0.5, z], 0.016, BRASS);
    kit.crisp.add(new SphereGeometry(0.034, 8, 6).translate(x, y + 0.52, z), BRASS);
    const head = [x, y + 0.46, z] as const;
    if (last !== null) {
      const pieces = 6;
      let from = last;
      for (let k = 1; k <= pieces; k++) {
        const t = k / pieces;
        const to = [
          last[0] + (head[0] - last[0]) * t,
          last[1] + (head[1] - last[1]) * t - 0.13 * 4 * t * (1 - t),
          last[2] + (head[2] - last[2]) * t,
        ] as const;
        rod(kit.crisp, from, to, 0.016, ROPE, 5);
        from = to;
      }
    }
    last = head;
  }
  const level = G.water.level;
  stand(kit, HOLE.x, level, HOLE.z, greenBearing(Math.PI - 0.2), (own) => {
    const r = HOLE.radius + 0.35;
    /* Towels, one per household, on a rail. */
    for (const s of [-1, 1] as const)
      rod(own.crisp, [-r + 0.1, 0, s * 0.62 - 0.5], [-r + 0.1, 0.72, s * 0.62 - 0.5], 0.022, TWIG);
    rod(own.crisp, [-r + 0.1, 0.7, -1.16], [-r + 0.1, 0.7, 0.16], 0.02, TWIG);
    ['#e2f0ee', '#d9655a', '#f0c25a'].forEach((colour, k) => {
      for (let band = 0; band < 5; band++) {
        own.crisp.box(
          [-r + 0.12, 0.66 - band * 0.075, -0.94 + k * 0.4],
          [0.035, 0.075, 0.3],
          band % 2 === 0 ? new Color(colour) : SNOW,
        );
      }
    });
    rod(own.crisp, [r - 0.1, 0, -0.9], [r - 0.1, 1.05, -0.9], 0.03, TWIG);
    own.crisp.box([r - 0.1, 0.92, -0.86], [0.94, 0.5, 0.04], TWIG);
    own.signs.quad([r - 0.1, 0.92, -0.835], 0.88, 0.44, 0, SIGN_UV.bath);
  });
}

/** What the wind has piled up on the ice: along the jetty's windward side, under the deck, against the banks. */
function drifts(kit: Kit): void {
  const level = G.water.level;
  const heap = (
    x: number,
    z: number,
    long: number,
    wide: number,
    high: number,
    turn: number,
  ): void => {
    const g = new SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const lump = 0.8 + 0.45 * snowNoise(at.getX(i) * 2 + x, at.getZ(i) * 2 + z, 1.5, 31);
      at.setXYZ(i, at.getX(i) * lump, at.getY(i) * lump, at.getZ(i) * lump);
    }
    g.scale(wide, high, long);
    g.rotateY(turn);
    g.translate(x, level - 0.02, z);
    g.computeVertexNormals();
    kit.snow.add(g, SNOW);
  };
  const h = house();
  for (let k = 0; k < 7; k++) {
    const p = h.world(GREEN_JETTY.x - 0.5 - hash2(k, 1.4) * 0.5, GREEN_JETTY.from + 0.3 + k * 0.92);
    heap(
      p.x,
      p.z,
      0.85 + hash2(k, 2.2) * 0.5,
      0.55 + hash2(k, 3.3) * 0.4,
      0.2 + hash2(k, 4.4) * 0.22,
      h.turn,
    );
  }
  for (let k = 0; k < 7; k++) {
    const p = h.world(-1.6 + k * 1.2, G.boathouse.deck.depth + 0.25 + hash2(k, 7.1) * 0.35);
    heap(p.x, p.z, 0.6 + hash2(k, 8.2) * 0.3, 0.95, 0.2 + hash2(k, 9.3) * 0.2, h.turn);
  }
  SHORE.forEach((p, i) => {
    if (i % 5 !== 0 || hash2(i, 5.7) < 0.35) return;
    const next = SHORE[(i + 1) % SHORE.length] ?? p;
    const turn = Math.atan2(next.x - p.x, next.z - p.z);
    const out = { x: p.x + (HOLE.x - p.x) * 0.02, z: p.z + (HOLE.z - p.z) * 0.02 };
    if (
      Math.hypot(out.x - HOLE.x, out.z - HOLE.z) < HOLE.radius + 2.6 ||
      distanceTo(QUEUE, false, out.x, out.z) < 1.4
    )
      return;
    heap(
      out.x,
      out.z,
      1.6 + hash2(i, 1.1) * 1.4,
      0.8 + hash2(i, 2.6) * 0.5,
      0.18 + hash2(i, 3.9) * 0.2,
      turn,
    );
  });
}

/** A striped sock under the ice: its colours seen through a hand's depth of it. */
function sock(kit: Kit): void {
  const at = greenPoint(W.sock.at);
  const through = new Color('#4f8f98');
  const dye = (colour: string): Color => new Color(colour).lerp(through, 0.42);
  stand(kit, at.x, G.water.level + 0.006, at.z, greenBearing(W.sock.turn), (own) => {
    for (let k = 0; k < 6; k++) {
      own.crisp.box(
        [0, 0, 0.1 + k * 0.075],
        [0.2 - (k === 5 ? -0.02 : 0), 0.002, 0.075],
        dye(k % 2 === 0 ? '#d23f34' : '#f7f0e0'),
      );
    }
    for (let k = 0; k < 4; k++) {
      own.crisp.box(
        [0.05 + k * 0.075, 0, 0.01],
        [0.075, 0.002, 0.19 - k * 0.012],
        dye(k % 2 === 0 ? '#f7f0e0' : '#d23f34'),
      );
    }
    const toe = new CylinderGeometry(0.075, 0.075, 0.002, 12);
    toe.translate(0.32, 0, 0.01);
    own.crisp.add(toe, dye('#f0b64a'));
    const heel = new CylinderGeometry(0.085, 0.085, 0.0021, 12);
    heel.translate(-0.02, 0.0002, 0.03);
    own.crisp.add(heel, dye('#f0b64a'));
  });
}

/** The band, each in his block, with what he was playing; and the notice on the rail. */
function frozenBand(kit: Kit): void {
  const islet = greenPoint(G.islet.at);
  stand(kit, islet.x, BANDSTAND.floor, islet.z, greenBearing(BANDSTAND.look), (own) => {
    for (const player of W.band) {
      const tall = 1.62;
      own.ice.box([player.x, tall / 2, player.z], [0.98, tall, 0.98]);
      own.snow.box([player.x, tall + 0.03, player.z], [1.02, 0.07, 1.02], SNOW);
      const [x, z] = [player.x, player.z + 0.36];
      if (player.plays === 'horn') {
        const bell = new LatheGeometry(
          [
            new Vector2(0.02, 0),
            new Vector2(0.03, 0.22),
            new Vector2(0.06, 0.34),
            new Vector2(0.16, 0.42),
          ],
          14,
        );
        bell.rotateX(Math.PI / 2 - 0.25);
        bell.translate(x, 0.78, z - 0.06);
        own.crisp.add(bell, BRASS);
      } else if (player.plays === 'drum') {
        const drum = new CylinderGeometry(0.3, 0.3, 0.3, 18);
        drum.rotateX(Math.PI / 2);
        drum.translate(x, 0.52, z);
        own.crisp.add(drum, ROPE);
        own.crisp.add(
          new CylinderGeometry(0.29, 0.29, 0.32, 18).rotateX(Math.PI / 2).translate(x, 0.52, z),
          new Color('#f3ecd9'),
        );
      } else {
        const body = new SphereGeometry(0.2, 12, 9);
        body.scale(1, 1.5, 0.45);
        body.translate(x, 0.42, z);
        own.crisp.add(body, new Color('#8a4a2a'));
        rod(own.crisp, [x, 0.7, z], [x, 1.42, z], 0.025, COAL);
      }
    }
    own.crisp.box([0, 0.42, 2.92], [1.9, 0.5, 0.04], TWIG);
    own.signs.quad([0, 0.42, 2.945], 1.8, 0.45, 0, SIGN_UV.band);
  });
}

/** The bandstand's bell and the board's little roof, each under its own weight of snow. */
function smallRoofs(kit: Kit): void {
  const islet = greenPoint(G.islet.at);
  stand(kit, islet.x, G.islet.height - 0.05, islet.z, greenBearing(0.3), (own) => {
    const cap = new LatheGeometry(
      [
        [3.66, 3.4],
        [3.69, 3.52],
        [3.4, 3.62],
        [2.7, 3.9],
        [1.72, 4.5],
        [1.02, 5.16],
        [0.72, 5.36],
      ].map(([x, y]) => new Vector2(x, y)),
      8,
      Math.PI / 8,
    );
    own.snow.add(cap, SNOW);
  });
  const sign = greenPoint(BOARD.at);
  stand(kit, sign.x, groundAt(sign.x, sign.z), sign.z, greenBearing(BOARD.look), (own) => {
    for (let k = 0; k < 9; k++) {
      const size = 0.13 + hash2(k, 5.5) * 0.045;
      const puff = new SphereGeometry(size, 9, 6);
      puff.scale(1.15, 0.62, 1.7);
      puff.translate(-0.66 + k * 0.165, 1.87, 0);
      own.snow.add(puff, SNOW);
    }
  });
}

/** Everything winter adds to the park, in the district's own metres. */
export function addWinterPark(kit: Kit): void {
  banks(kit, WALK, false, G.walk.width / 2, LOOP, true, G.loop.width / 2, 3.7);
  banks(kit, LOOP, true, G.loop.width / 2, WALK, false, G.walk.width / 2, 8.1);
  redStems(kit);
  const at = greenPoint(W.snowcoon.at);
  stand(kit, at.x, groundAt(at.x, at.z), at.z, greenBearing(Math.PI + W.snowcoon.look), snowcoon);
  /* Whoever built him walked off the path, round him twice, and home across the lawn. */
  rackOfPrints(kit, [
    [6.3, 2],
    [7.5, 3.5],
    [8.9, 3.6],
    [9.4, 2.6],
    [8.8, 3.9],
    [6.4, 4.8],
    [3, 6.6],
    [-3, 9.5],
  ]);
  /* And feet up and down the walk itself, where the snow is packed. */
  rackOfPrints(kit, [
    [-3.4, 0.25],
    [2, 0.2],
    [6, 0.1],
    [10.5, -0.1],
    [15, -1.3],
  ]);
  rackOfPrints(kit, [
    [-1, -1.6],
    [4, -4.6],
    [11, -6],
    [17.6, -9.4],
  ]);
  duckPrints(kit);
  smallRoofs(kit);
  queueRope(kit);
  frozenBand(kit);
  sock(kit);
  drifts(kit);
}
