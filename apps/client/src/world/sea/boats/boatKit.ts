/**
 * The boats, built from a lofted hull (`hullGeometry.ts`) and a few simple
 * solids, and merged into one geometry per paint so a whole kind of boat
 * draws in a handful of instanced calls. Local frame: bow towards +x,
 * starboard towards +z, waterline at y 0.
 *
 * - Sailing boat: a low coachroof with a window band, an open cockpit
 *   aft, a mast and boom with the mainsail furled in its cover, guard rails
 *   on stanchions, a pulpit, fenders over the side.
 * - Motor boat: a cabin forward with a raked windscreen, an open cockpit,
 *   a radar arch, fenders.
 * - Fishing boat: a wheelhouse forward, a mast with a working light and a
 *   gantry aft, the net drum, crates and orange buoys on the working deck.
 */

import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { REST, type BoatSpec } from '@roomate/content';
import { halfBeamAt, hullGeometry, sheerAt } from './hullGeometry.ts';

/** The benches in a cockpit nobody drives from: a raccoon's height, metres. */
const SEAT_M = REST.seat.cut.cushionM;

/** The paints a boat is drawn in, one draw call each per kind. */
export const BOAT_SLOTS = ['hull', 'deck', 'white', 'glass', 'metal', 'canvas', 'accent'] as const;
export type BoatSlot = (typeof BOAT_SLOTS)[number];
export type BoatParts = Readonly<Record<BoatSlot, BufferGeometry | null>>;

const scratch = new Matrix4();
const q = new Quaternion();
const euler = new Euler();

export function placed(
  geometry: BufferGeometry,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0],
): BufferGeometry {
  euler.set(turn[0], turn[1], turn[2]);
  q.setFromEuler(euler);
  scratch.compose(new Vector3(...at), q, new Vector3(1, 1, 1));
  geometry.applyMatrix4(scratch);
  if (geometry.index === null) throw new Error('A boat part must be indexed.');
  geometry.deleteAttribute('uv');
  return geometry;
}

export const box = (
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  turn?: readonly [number, number, number],
): BufferGeometry => placed(new BoxGeometry(...size), at, turn);

/** A rod between two points. */
export function rod(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  radius: number,
  sides = 6,
): BufferGeometry {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const length = a.distanceTo(b);
  const geometry = new CylinderGeometry(radius, radius, length, sides, 1);
  const dir = b.clone().sub(a).normalize();
  q.setFromUnitVectors(new Vector3(0, 1, 0), dir);
  scratch.compose(a.add(b).multiplyScalar(0.5), q, new Vector3(1, 1, 1));
  geometry.applyMatrix4(scratch);
  geometry.deleteAttribute('uv');
  return geometry;
}

export const ball = (radius: number, at: readonly [number, number, number]): BufferGeometry =>
  placed(new SphereGeometry(radius, 10, 7), at);

function merge(parts: BufferGeometry[]): BufferGeometry | null {
  if (parts.length === 0) return null;
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

function strip(geometry: BufferGeometry): BufferGeometry {
  geometry.deleteAttribute('uv');
  return geometry;
}

/** Guard rails down both sides, on stanchions, following the sheer. */
function guardRails(spec: BoatSpec, from: number, to: number, out: BufferGeometry[]): void {
  const steps = 6;
  for (const side of [-1, 1]) {
    let last: [number, number, number] | null = null;
    for (let i = 0; i <= steps; i += 1) {
      const t = from + ((to - from) * i) / steps;
      const x = (t - 0.5) * spec.length;
      const z = side * (halfBeamAt(spec, t) - 0.12);
      const y = sheerAt(spec, t);
      out.push(rod([x, y, z], [x, y + 0.62, z], 0.018, 5));
      const top: [number, number, number] = [x, y + 0.62, z];
      if (last !== null) out.push(rod(last, top, 0.014, 5));
      last = top;
    }
  }
}

/** Fenders hung over the side amidships. */
function fenders(spec: BoatSpec, out: BufferGeometry[]): void {
  for (const side of [-1, 1]) {
    for (const t of [0.3, 0.5]) {
      const x = (t - 0.5) * spec.length;
      const z = side * (halfBeamAt(spec, t) + 0.12);
      out.push(rod([x, 0.25, z], [x, 0.75, z], 0.11, 8));
    }
  }
}

export function sailBoat(spec: BoatSpec): BoatParts {
  const { hull, deck } = hullGeometry(spec);
  const L = spec.length;
  const deckY = sheerAt(spec, 0.5) - 0.14;
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const canvas: BufferGeometry[] = [];
  const accent: BufferGeometry[] = [];
  const deckParts: BufferGeometry[] = [strip(deck)];
  /* The coachroof, its window band, and the hatch on top. */
  const roofW = spec.beam * 0.58;
  white.push(box([L * 0.34, 0.5, roofW], [L * 0.05, deckY + 0.25, 0]));
  white.push(box([L * 0.3, 0.06, roofW * 1.04], [L * 0.05, deckY + 0.52, 0]));
  glass.push(box([L * 0.22, 0.16, roofW + 0.02], [L * 0.06, deckY + 0.3, 0]));
  white.push(box([0.6, 0.1, 0.6], [L * 0.12, deckY + 0.58, 0]));
  /* The cockpit: seats down both sides and the wheel. */
  for (const side of [-1, 1]) {
    deckParts.push(
      box([L * 0.28, SEAT_M, 0.42], [-L * 0.24, deckY + SEAT_M / 2, side * roofW * 0.5]),
    );
  }
  metal.push(
    placed(
      new CylinderGeometry(0.34, 0.34, 0.04, 16),
      [-L * 0.36, deckY + 0.75, 0],
      [0, 0, Math.PI / 2],
    ),
  );
  metal.push(rod([-L * 0.36, deckY, 0], [-L * 0.36, deckY + 0.72, 0], 0.03));
  /* Mast, spreaders, stays, boom and the furled main. */
  const mastX = L * 0.16;
  const mastTop = deckY + L * 1.25;
  metal.push(rod([mastX, deckY, 0], [mastX, mastTop, 0], 0.07, 8));
  metal.push(
    rod(
      [mastX, deckY + L * 0.7, -spec.beam * 0.42],
      [mastX, deckY + L * 0.7, spec.beam * 0.42],
      0.03,
    ),
  );
  metal.push(rod([mastX, mastTop, 0], [L * 0.5, sheerAt(spec, 1) + 0.1, 0], 0.012, 4));
  metal.push(rod([mastX, mastTop, 0], [-L * 0.5, sheerAt(spec, 0) + 0.1, 0], 0.012, 4));
  for (const side of [-1, 1]) {
    metal.push(
      rod(
        [mastX, mastTop - 0.4, 0],
        [mastX - 0.4, deckY + 0.05, side * (spec.beam * 0.47)],
        0.01,
        4,
      ),
    );
  }
  const boomY = deckY + 1.25;
  metal.push(rod([mastX, boomY, 0], [-L * 0.3, boomY, 0], 0.05, 6));
  canvas.push(rod([mastX - 0.2, boomY + 0.16, 0], [-L * 0.28, boomY + 0.12, 0], 0.16, 8));
  /* The pulpit at the bow, guard rails, and the fenders. */
  metal.push(
    rod([L * 0.46, sheerAt(spec, 0.96), -0.3], [L * 0.46, sheerAt(spec, 0.96) + 0.6, -0.3], 0.02),
  );
  metal.push(
    rod([L * 0.46, sheerAt(spec, 0.96), 0.3], [L * 0.46, sheerAt(spec, 0.96) + 0.6, 0.3], 0.02),
  );
  guardRails(spec, 0.08, 0.9, metal);
  fenders(spec, accent);
  return {
    hull,
    deck: merge(deckParts),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: merge(canvas),
    accent: merge(accent),
  };
}

export function motorBoat(spec: BoatSpec): BoatParts {
  const { hull, deck } = hullGeometry(spec);
  const L = spec.length;
  const deckY = sheerAt(spec, 0.5) - 0.14;
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const accent: BufferGeometry[] = [];
  const deckParts: BufferGeometry[] = [strip(deck)];
  const w = spec.beam * 0.7;
  /* The cabin forward, its side windows and the raked windscreen. */
  white.push(box([L * 0.34, 0.85, w], [L * 0.12, deckY + 0.42, 0]));
  white.push(box([L * 0.36, 0.07, w * 1.05], [L * 0.1, deckY + 0.88, 0]));
  glass.push(box([L * 0.26, 0.3, w + 0.02], [L * 0.1, deckY + 0.56, 0]));
  glass.push(box([0.06, 0.55, w * 0.92], [-L * 0.06, deckY + 1.05, 0], [0, 0, -0.45]));
  /* Cockpit bench across the stern, and the helm seat. */
  deckParts.push(box([0.5, SEAT_M, w * 0.95], [-L * 0.4, deckY + SEAT_M / 2, 0]));
  deckParts.push(box([0.5, 0.5, 0.55], [-L * 0.14, deckY + 0.25, w * 0.22]));
  /* The radar arch over the cockpit. */
  for (const side of [-1, 1]) {
    metal.push(
      rod([-L * 0.2, deckY, side * w * 0.48], [-L * 0.24, deckY + 1.7, side * w * 0.42], 0.05),
    );
  }
  metal.push(rod([-L * 0.24, deckY + 1.7, -w * 0.42], [-L * 0.24, deckY + 1.7, w * 0.42], 0.05));
  white.push(placed(new CylinderGeometry(0.32, 0.32, 0.14, 14), [-L * 0.24, deckY + 1.82, 0]));
  guardRails(spec, 0.55, 0.92, metal);
  fenders(spec, accent);
  return {
    hull,
    deck: merge(deckParts),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: null,
    accent: merge(accent),
  };
}

export function fishingBoat(spec: BoatSpec): BoatParts {
  const { hull, deck } = hullGeometry(spec);
  const L = spec.length;
  const deckY = sheerAt(spec, 0.5) - 0.14;
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const canvas: BufferGeometry[] = [];
  const accent: BufferGeometry[] = [];
  const deckParts: BufferGeometry[] = [strip(deck)];
  const w = spec.beam * 0.62;
  /* The wheelhouse forward of amidships, windows all round, a flat roof. */
  const hx = L * 0.14;
  white.push(box([L * 0.24, 1.9, w], [hx, deckY + 0.95, 0]));
  white.push(box([L * 0.27, 0.1, w * 1.08], [hx, deckY + 1.95, 0]));
  glass.push(box([L * 0.245, 0.55, w + 0.02], [hx, deckY + 1.45, 0]));
  /* Bulwarks round the working deck aft. */
  for (const side of [-1, 1]) {
    deckParts.push(
      box([L * 0.5, 0.5, 0.1], [-L * 0.2, deckY + 0.25, side * (halfBeamAt(spec, 0.3) - 0.12)]),
    );
  }
  /* The mast with its working light, and the gantry over the stern. */
  metal.push(rod([hx, deckY + 2, 0], [hx, deckY + 6.2, 0], 0.08));
  metal.push(rod([hx, deckY + 5.2, -1.2], [hx, deckY + 5.2, 1.2], 0.05));
  for (const side of [-1, 1]) {
    metal.push(rod([-L * 0.44, deckY, side * w * 0.6], [-L * 0.4, deckY + 4, side * 0.3], 0.09));
  }
  metal.push(rod([-L * 0.4, deckY + 4, -0.5], [-L * 0.4, deckY + 4, 0.5], 0.08));
  /* The net drum, the nets heaped on it, crates and buoys. */
  metal.push(
    placed(
      new CylinderGeometry(0.5, 0.5, w * 0.9, 14),
      [-L * 0.26, deckY + 0.7, 0],
      [Math.PI / 2, 0, 0],
    ),
  );
  canvas.push(
    placed(
      new CylinderGeometry(0.62, 0.62, w * 0.82, 14),
      [-L * 0.26, deckY + 0.72, 0],
      [Math.PI / 2, 0, 0],
    ),
  );
  deckParts.push(box([0.6, 0.35, 0.45], [-L * 0.08, deckY + 0.18, w * 0.3]));
  deckParts.push(box([0.6, 0.35, 0.45], [-L * 0.08, deckY + 0.53, w * 0.3]));
  deckParts.push(box([0.6, 0.35, 0.45], [-L * 0.13, deckY + 0.18, -w * 0.32]));
  for (const [x, z] of [
    [-0.36, 0.42],
    [-0.38, 0.3],
    [-0.12, -0.5],
  ] as const) {
    accent.push(ball(0.28, [x * L, deckY + 0.3, z * spec.beam]));
  }
  fenders(spec, accent);
  return {
    hull,
    deck: merge(deckParts),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: merge(canvas),
    accent: merge(accent),
  };
}

/** A speedboat's bucket seat cushion, above the cockpit sole, metres. */
export const HELM_SEAT_HEIGHT = 0.56;

/**
 * The driver's bucket seat on a speedboat, in its own frame: its cushion's
 * centre over the cockpit sole (`y` is the sole; the cushion is
 * `HELM_SEAT_HEIGHT` above it). The passenger's is the mirror, at -z.
 */
export function helmSeat(spec: BoatSpec): { x: number; y: number; z: number } {
  return { x: spec.length * 0.08 - 0.78, y: sheerAt(spec, 0.5) - 0.5, z: spec.beam * 0.2 };
}

export function speedBoat(spec: BoatSpec): BoatParts {
  const { hull, deck } = hullGeometry(spec);
  const L = spec.length;
  const W = spec.beam;
  /* The cockpit sole sits low inside the hull, so the seats and wheel are seen into. */
  const sole = sheerAt(spec, 0.5) - 0.5;
  const deckParts: BufferGeometry[] = [];
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const canvas: BufferGeometry[] = [];
  /* A foredeck over the bow, open aft of it. */
  deck.deleteAttribute('uv');
  deckParts.push(box([L * 0.95, 0.04, W * 0.84], [0, sole, 0]));
  white.push(box([L * 0.3, 0.12, W * 0.8], [L * 0.3, sheerAt(spec, 0.8) - 0.1, 0]));
  const accent: BufferGeometry[] = [];
  /*
   * The cockpit, seen into from the pontoon and from over the driver's
   * shoulder (founder, 16 December: "show inside it"): two consoles with
   * the screen framed across them, the helm's dark dash with its gauges and
   * chart screen, the wheel and the throttle, two bucket seats with
   * bolsters and headrests, padded sides, the bench aft, a rail round the bow.
   */
  const consoleX = L * 0.08;
  const helmZ = helmSeat(spec).z;
  for (const side of [-1, 1]) {
    white.push(box([0.7, 0.75, 0.72], [consoleX, sole + 0.38, side * helmZ]));
    /* The dash: a dark panel raked toward whoever sits behind it. */
    glass.push(box([0.46, 0.05, 0.66], [consoleX - 0.12, sole + 0.8, side * helmZ], [0, 0, 0.45]));
  }
  glass.push(box([0.05, 0.42, W * 0.8], [consoleX + 0.42, sole + 0.95, 0], [0, 0, -0.55]));
  metal.push(
    rod([consoleX + 0.53, sole + 1.14, -W * 0.4], [consoleX + 0.53, sole + 1.14, W * 0.4], 0.025),
  );
  for (const side of [-1, 1]) {
    metal.push(
      rod(
        [consoleX + 0.3, sole + 0.76, side * W * 0.4],
        [consoleX + 0.53, sole + 1.14, side * W * 0.4],
        0.02,
      ),
    );
  }
  /* Two gauges and the chart screen on the helm's dash. */
  for (const dz of [-0.17, 0.17]) {
    metal.push(
      placed(
        new TorusGeometry(0.065, 0.012, 5, 14),
        [consoleX - 0.15, sole + 0.86, helmZ + dz],
        [0, Math.PI / 2, 0.45],
      ),
    );
  }
  glass.push(box([0.03, 0.17, 0.26], [consoleX + 0.02, sole + 0.93, helmZ], [0, 0, 0.3]));
  metal.push(box([0.04, 0.2, 0.3], [consoleX + 0.035, sole + 0.93, helmZ], [0, 0, 0.3]));
  /* The wheel on its column, and the throttle by the driver's right hand. */
  metal.push(
    placed(
      new TorusGeometry(0.19, 0.025, 6, 18),
      [consoleX - 0.3, sole + 0.9, helmZ],
      [0, Math.PI / 2, -0.5],
    ),
  );
  metal.push(rod([consoleX - 0.3, sole + 0.9, helmZ], [consoleX - 0.05, sole + 0.75, helmZ], 0.03));
  metal.push(
    rod(
      [consoleX - 0.2, sole + 0.72, helmZ + 0.42],
      [consoleX - 0.32, sole + 0.92, helmZ + 0.42],
      0.018,
    ),
  );
  accent.push(ball(0.045, [consoleX - 0.32, sole + 0.94, helmZ + 0.42]));
  for (const side of [-1, 1]) {
    const z = side * helmZ;
    /* A bucket seat: cushion, back, two bolsters, a headrest, piped in the accent. */
    canvas.push(box([0.5, 0.12, 0.5], [consoleX - 0.75, sole + 0.5, z]));
    canvas.push(box([0.12, 0.55, 0.5], [consoleX - 1.0, sole + 0.78, z], [0, 0, 0.12]));
    canvas.push(box([0.13, 0.2, 0.18], [consoleX - 1.03, sole + 1.14, z], [0, 0, 0.12]));
    for (const edge of [-1, 1]) {
      canvas.push(box([0.42, 0.2, 0.08], [consoleX - 0.78, sole + 0.6, z + edge * 0.24]));
    }
    accent.push(box([0.52, 0.03, 0.52], [consoleX - 0.75, sole + 0.43, z]));
    metal.push(rod([consoleX - 0.75, sole, z], [consoleX - 0.75, sole + 0.44, z], 0.04));
    /* The cockpit's padded sides, from the bench to the consoles. */
    canvas.push(
      box([L * 0.5, 0.36, 0.08], [-L * 0.17, sheerAt(spec, 0.33) - 0.28, side * W * 0.41]),
    );
    accent.push(
      box([L * 0.5, 0.03, 0.09], [-L * 0.17, sheerAt(spec, 0.33) - 0.08, side * W * 0.41]),
    );
  }
  /* The bench across the stern, its back, and the stripe along it. */
  canvas.push(box([0.55, 0.42, W * 0.8], [-L * 0.38, sole + 0.21, 0]));
  canvas.push(box([0.14, 0.4, W * 0.8], [-L * 0.44, sole + 0.6, 0]));
  accent.push(box([0.57, 0.04, W * 0.81], [-L * 0.38, sole + 0.4, 0]));
  /* A rail round the bow, on stanchions. */
  const railY = sheerAt(spec, 0.8) + 0.28;
  for (const side of [-1, 1]) {
    const pts: [number, number, number][] = [0.55, 0.7, 0.85, 0.95].map((t) => [
      (t - 0.5) * L,
      railY,
      side * halfBeamAt(spec, t) * 0.88,
    ]);
    for (let i = 1; i < pts.length; i += 1) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      if (p0 && p1) metal.push(rod(p0, p1, 0.018));
    }
    for (const p of pts) metal.push(rod([p[0], railY - 0.3, p[2]], p, 0.015));
  }
  /* The outboard on the transom: a rounded cowl with a band of the accent, the leg below. */
  white.push(box([0.55, 0.62, 0.5], [-L * 0.5 - 0.25, sheerAt(spec, 0) + 0.02, 0]));
  white.push(
    placed(new SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 0.85), [
      -L * 0.5 - 0.25,
      sheerAt(spec, 0) + 0.32,
      0,
    ]),
  );
  accent.push(box([0.57, 0.08, 0.52], [-L * 0.5 - 0.25, sheerAt(spec, 0) + 0.12, 0]));
  metal.push(box([0.2, 0.9, 0.16], [-L * 0.5 - 0.3, -0.25, 0]));
  return {
    hull,
    deck: merge([deck, ...deckParts]),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: merge(canvas),
    accent: merge(accent),
  };
}

export function jetSki(spec: BoatSpec): BoatParts {
  const { hull, deck } = hullGeometry(spec);
  deck.deleteAttribute('uv');
  const L = spec.length;
  const top = sheerAt(spec, 0.5);
  return {
    hull,
    deck: merge([deck]),
    white: merge([box([L * 0.32, 0.26, spec.beam * 0.6], [L * 0.22, top + 0.1, 0])]),
    glass: null,
    metal: merge([
      rod([L * 0.15, top + 0.25, 0], [L * 0.08, top + 0.62, 0], 0.03),
      rod([L * 0.08, top + 0.62, -0.34], [L * 0.08, top + 0.62, 0.34], 0.025),
    ]),
    canvas: merge([box([L * 0.5, 0.2, 0.42], [-L * 0.12, top + 0.12, 0])]),
    accent: null,
  };
}

export function yacht(spec: BoatSpec): BoatParts {
  const { hull, deck } = hullGeometry(spec);
  deck.deleteAttribute('uv');
  const L = spec.length;
  const W = spec.beam;
  const deckY = sheerAt(spec, 0.5) - 0.14;
  const white: BufferGeometry[] = [];
  const glass: BufferGeometry[] = [];
  const metal: BufferGeometry[] = [];
  const deckParts: BufferGeometry[] = [deck];
  /* The saloon, its long windows, the flybridge deck and its hardtop on posts. */
  white.push(box([L * 0.48, 1.7, W * 0.82], [L * 0.02, deckY + 0.85, 0]));
  glass.push(box([L * 0.44, 0.8, W * 0.82 + 0.03], [L * 0.0, deckY + 1.0, 0]));
  glass.push(box([0.06, 0.9, W * 0.7], [L * 0.26, deckY + 1.15, 0], [0, 0, -0.5]));
  white.push(box([L * 0.4, 0.14, W * 0.86], [-L * 0.04, deckY + 1.75, 0]));
  deckParts.push(box([0.6, 0.45, W * 0.6], [-L * 0.16, deckY + 2.05, 0]));
  white.push(box([L * 0.22, 0.1, W * 0.7], [-L * 0.06, deckY + 3.0, 0]));
  for (const [x, z] of [
    [-0.15, -0.32],
    [-0.15, 0.32],
    [0.03, -0.32],
    [0.03, 0.32],
  ] as const) {
    metal.push(rod([x * L, deckY + 1.8, z * W], [x * L, deckY + 2.95, z * W], 0.04));
  }
  /* The swim platform, the cockpit table, and the rails. */
  deckParts.push(box([1.1, 0.12, W * 0.8], [-L * 0.5 - 0.45, 0.35, 0]));
  deckParts.push(box([0.9, 0.06, 0.7], [-L * 0.36, deckY + 0.72, 0]));
  guardRails(spec, 0.5, 0.92, metal);
  return {
    hull,
    deck: merge(deckParts),
    white: merge(white),
    glass: merge(glass),
    metal: merge(metal),
    canvas: null,
    accent: null,
  };
}

export function buildBoat(spec: BoatSpec): BoatParts {
  if (spec.kind === 'sail') return sailBoat(spec);
  if (spec.kind === 'motor') return motorBoat(spec);
  if (spec.kind === 'yacht') return yacht(spec);
  if (spec.kind === 'speed') return speedBoat(spec);
  if (spec.kind === 'jetski') return jetSki(spec);
  return fishingBoat(spec);
}

/** The span of hull a name plate is fitted over, as a share of the boat's length (at most 2.6 m). */
const PLATE_SHARE = 0.42;

/**
 * Where a boat's two name plates sit, in its own frame: port and starboard
 * quarters. The hull widens forward of the quarter, so a flat plate laid at
 * its centre sinks into the topsides at its front end and the name is cut.
 * It stands on the wider end and turns to follow the hull's line instead.
 */
export function plateSpots(spec: BoatSpec): readonly Matrix4[] {
  const t = 0.2;
  const span = Math.min(2.6, spec.length * PLATE_SHARE) / spec.length / 2;
  const aft = halfBeamAt(spec, Math.max(0, t - span));
  const fore = halfBeamAt(spec, t + span);
  const x = (t - 0.5) * spec.length;
  const y = sheerAt(spec, t) * 0.55;
  const z = (aft + fore) / 2 + 0.04;
  const toe = Math.atan2(fore - aft, span * 2 * spec.length);
  return [1, -1].map((side) =>
    new Matrix4().compose(
      new Vector3(x, y, side * z),
      new Quaternion().setFromEuler(new Euler(0, side === 1 ? -toe : Math.PI + toe, 0)),
      new Vector3(1, 1, 1),
    ),
  );
}
