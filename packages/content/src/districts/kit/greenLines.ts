/**
 * The lines of The Green, worked out from its plan: the shore, the walk and
 * the path round the lake as curves, and every path with its name for the
 * map, the signs and anyone giving directions. In content because the map
 * draws and routes on the same lines the park is built from.
 */

import { GREEN_JETTY, GREEN_PLAN, greenBearing, greenPoint } from './theGreen.js';

const G = GREEN_PLAN;

/** A point on the ground, in the district's own metres. */
export interface GreenSpot {
  readonly x: number;
  readonly z: number;
}

/** A Catmull-Rom curve through the points, `each` pieces between two of them. */
export function greenCurve(points: readonly GreenSpot[], closed: boolean, each = 8): GreenSpot[] {
  const n = points.length;
  const at = (i: number): GreenSpot => {
    const index = closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i));
    return points[index] ?? { x: 0, z: 0 };
  };
  const out: GreenSpot[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < each; k++) {
      const t = k / each;
      const blend = (p: number, q: number, r: number, s: number): number =>
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - s) * t * t +
          (3 * q - p - 3 * r + s) * t * t * t);
      out.push({ x: blend(a.x, b.x, c.x, d.x), z: blend(a.z, b.z, c.z, d.z) });
    }
  }
  if (!closed) out.push(at(n - 1));
  return out;
}

/** Metres from a point to a line of points. */
export function greenDistance(
  line: readonly GreenSpot[],
  closed: boolean,
  x: number,
  z: number,
): number {
  let best = Infinity;
  const last = closed ? line.length : line.length - 1;
  for (let i = 0; i < last; i++) {
    const a = line[i];
    const b = line[(i + 1) % line.length];
    if (a === undefined || b === undefined) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz;
    const t =
      length === 0 ? 0 : Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / length));
    const ex = x - a.x - dx * t;
    const ez = z - a.z - dz * t;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best);
}

/** Whether a point is inside a closed line. */
export function greenInside(line: readonly GreenSpot[], x: number, z: number): boolean {
  let odd = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const a = line[i];
    const b = line[j];
    if (a === undefined || b === undefined) continue;
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd;
  }
  return odd;
}

export const GREEN_SHORE: readonly GreenSpot[] = greenCurve(
  G.shore.map((point) => greenPoint(point)),
  true,
);

/** The path round the lake: the shore, pushed outward and smoothed. */
export const GREEN_LOOP: readonly GreenSpot[] = (() => {
  const pushed = GREEN_SHORE.map((p, i): GreenSpot => {
    const a = GREEN_SHORE[(i + GREEN_SHORE.length - 5) % GREEN_SHORE.length] ?? p;
    const b = GREEN_SHORE[(i + 5) % GREEN_SHORE.length] ?? p;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (b.z - a.z) / length;
    const nz = -(b.x - a.x) / length;
    const out = greenInside(GREEN_SHORE, p.x + nx, p.z + nz) ? -1 : 1;
    return { x: p.x + nx * out * G.loop.out, z: p.z + nz * out * G.loop.out };
  });
  /* Behind the boathouse, not through it: the path takes the landward side. */
  const h = greenHouse();
  const kept = pushed.filter((p) => {
    const l = h.local(p.x, p.z);
    return !(Math.abs(l.x) < 7.6 && l.z < 7 && l.z > -13);
  });
  const back = greenCurve(
    [
      [9.6, -3],
      [8.3, -6.6],
      [7.8, -10.4],
      [6.3, -13.8],
      [3.6, -15.8],
      [1.4, -17.2],
    ].map(([x = 0, z = 0]) => h.world(x, z)),
    false,
    4,
  );
  /* Put the detour where the shore's own points were taken out. */
  let cut = 0;
  let widest = 0;
  kept.forEach((p, i) => {
    const next = kept[(i + 1) % kept.length] ?? p;
    const gap = Math.hypot(next.x - p.x, next.z - p.z);
    if (gap > widest) {
      widest = gap;
      cut = i;
    }
  });
  const from = kept[cut];
  const first = back[0];
  const last = back[back.length - 1];
  if (from === undefined || first === undefined || last === undefined) return kept;
  const forward =
    Math.hypot(from.x - first.x, from.z - first.z) < Math.hypot(from.x - last.x, from.z - last.z);
  const detour = forward ? back : [...back].reverse();
  const coarse = [...kept.slice(0, cut + 1), ...detour, ...kept.slice(cut + 1)];
  let line: GreenSpot[] = coarse;
  for (let pass = 0; pass < 3; pass++) {
    line = line.map((p, i) => {
      const a = line[(i + line.length - 1) % line.length] ?? p;
      const b = line[(i + 1) % line.length] ?? p;
      return { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 };
    });
  }
  return line;
})();

export const GREEN_WALK: readonly GreenSpot[] = greenCurve(
  G.walk.through.map((point) => greenPoint(point)),
  false,
);

/** The boathouse's own frame: +x to its right, +z out over the lake from its front. */
export function greenHouse(): {
  readonly at: GreenSpot;
  readonly turn: number;
  readonly world: (x: number, z: number) => GreenSpot;
  readonly local: (x: number, z: number) => GreenSpot;
} {
  const at = greenPoint(G.boathouse.at);
  const turn = greenBearing(Math.PI + G.boathouse.turn);
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  return {
    at,
    turn,
    world: (x, z) => ({ x: at.x + x * cos + z * sin, z: at.z - x * sin + z * cos }),
    local: (x, z) => {
      const dx = x - at.x;
      const dz = z - at.z;
      return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
    },
  };
}

/** The spot on a line nearest to a point. */
function nearestOn(line: readonly GreenSpot[], to: GreenSpot): GreenSpot {
  return line.reduce((best, p) =>
    Math.hypot(p.x - to.x, p.z - to.z) < Math.hypot(best.x - to.x, best.z - to.z) ? p : best,
  );
}

/** A footpath with a name. */
export interface GreenPath {
  readonly id: string;
  /** `docs/world/NAMING.md`: invented, and short enough for a direction (`STREET_NAME_MAX`). */
  readonly name: string;
  readonly kind: 'walk' | 'loop' | 'bridge' | 'jetty';
  readonly width: number;
  /**
   * The line that is walked, in the district's own metres. The loop ends on
   * its first point; the others start or end on a point of the loop, so a
   * route can go from one to the next.
   */
  readonly points: readonly GreenSpot[];
}

/** Every path in the park. There are no roads here, so there is no road network. */
export const GREEN_PATHS: readonly GreenPath[] = (() => {
  const h = greenHouse();
  const bridge = greenPoint(G.bridge.from);
  const deck = { right: h.world(5.4, 1.2), foot: h.world(GREEN_JETTY.x, GREEN_JETTY.from - 0.6) };
  const first = GREEN_LOOP[0];
  const walkEnd = GREEN_WALK[GREEN_WALK.length - 1] ?? bridge;
  return [
    {
      id: 'crumb-walk',
      name: 'Crumb Walk',
      kind: 'walk',
      width: G.walk.width,
      points: [...GREEN_WALK, nearestOn(GREEN_LOOP, walkEnd)],
    },
    {
      id: 'the-long-waddle',
      name: 'The Long Waddle',
      kind: 'loop',
      width: G.loop.width,
      points: first === undefined ? [] : [...GREEN_LOOP, first],
    },
    {
      id: 'second-thoughts',
      name: 'Second Thoughts',
      kind: 'bridge',
      width: G.bridge.width,
      points: [nearestOn(GREEN_LOOP, bridge), bridge, greenPoint(G.bridge.to)],
    },
    {
      id: 'plug-jetty',
      name: 'Plug Jetty',
      kind: 'jetty',
      width: GREEN_JETTY.width,
      points: [
        nearestOn(GREEN_LOOP, deck.right),
        deck.right,
        deck.foot,
        h.world(GREEN_JETTY.x, GREEN_JETTY.to - 0.5),
      ],
    },
  ];
})();
