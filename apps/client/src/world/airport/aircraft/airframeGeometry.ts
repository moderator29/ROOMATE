/**
 * An airliner's shape, built from its numbers in `content/flight/airfield.ts`.
 *
 * A fuselage of rings (a rounded nose, the cabin, a tail cone that sweeps
 * up), tapered airfoil wings with dihedral, sweep and winglets, a swept fin
 * and tailplane, engines on pylons with dark fan faces (or propellers on the
 * turboprop), and the landing gear. Each part goes to one of a few material
 * slots, so a whole fleet of one shape draws in a handful of instanced
 * calls. The fuselage, fin and nacelles carry the livery atlas's UVs
 * (`liveryAtlas.ts`): u runs nose to tail over the first 80 percent of the
 * atlas, v runs once round the body; the fin's side view fills the last 20.
 *
 * Local frame: the ground under the middle of the fuselage is the origin,
 * +z is forward (the nose), +y is up and +x is the aircraft's left.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AirframeDef } from '@roomate/content';

/** Which material a part is drawn with. */
export type AirframeSlot = 'paint' | 'metal' | 'dark' | 'gearMetal' | 'gearDark';

export const AIRFRAME_SLOTS: readonly AirframeSlot[] = [
  'paint',
  'metal',
  'dark',
  'gearMetal',
  'gearDark',
];

/** Detail levels: near, middle and far. */
export type AirframeLod = 0 | 1 | 2;

/** Where the fuselage stops and the fin's art begins in the atlas, along u. */
export const FIN_U = 0.8;

/**
 * The nacelle column at the end of the fuselage's strip: v under this is
 * the intake lip's colour, the rest the cowl's. The engines read these two.
 */
export const NACELLE_LIP_TOP = 0.08;
const NACELLE_LIP_V = 0.03;
const NACELLE_V = 0.6;

interface Detail {
  readonly around: number;
  readonly stations: number;
  readonly foil: number;
  readonly round: number;
}

const DETAIL: Readonly<Record<AirframeLod, Detail>> = {
  0: { around: 28, stations: 34, foil: 10, round: 14 },
  1: { around: 14, stations: 16, foil: 6, round: 8 },
  2: { around: 8, stations: 8, foil: 4, round: 5 },
};

/** A mesh in the making: flat arrays, appended to. */
class Builder {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly index: number[] = [];

  vertex(
    p: readonly [number, number, number],
    n: readonly [number, number, number],
    u = 0,
    v = 0,
  ): number {
    this.position.push(p[0], p[1], p[2]);
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    this.normal.push(n[0] / len, n[1] / len, n[2] / len);
    this.uv.push(u, v);
    return this.position.length / 3 - 1;
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.index.push(a, b, c, a, c, d);
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setIndex(this.index);
    return g;
  }
}

/* --------------------------------------------------------------- fuselage */

/** The fuselage's radius and centre height at a share of its length, 0 at the nose. */
export function fuselageSection(frame: AirframeDef, s: number): { r: number; y: number } {
  const R = frame.radius;
  const nose = frame.propeller ? 0.1 : 0.13;
  const tail = frame.windows ? 0.7 : 0.74;
  let r = R;
  let lift = 0;
  if (s < nose) {
    const u = s / nose;
    r = R * Math.pow(1 - Math.pow(1 - u, 2.4), 0.5);
    /* The nose sits a little low, as a real one does under the cockpit. */
    lift = -0.18 * R * (1 - u) * (1 - u);
  } else if (s > tail) {
    const u = (s - tail) / (1 - tail);
    r = R * (1 - 0.86 * Math.pow(u, 1.25));
    lift = 0.62 * R * Math.pow(u, 1.4);
  }
  return { r: Math.max(r, 0.02), y: frame.bodyY + lift };
}

function fuselage(frame: AirframeDef, d: Detail): BufferGeometry {
  const b = new Builder();
  const L = frame.length;
  const rings: number[][] = [];
  for (let i = 0; i <= d.stations; i += 1) {
    /* Dense at the nose and tail, where the shape turns. */
    const t = i / d.stations;
    const s = t < 0.5 ? 0.5 * Math.pow(2 * t, 1.35) : 1 - 0.5 * Math.pow(2 * (1 - t), 1.2);
    const here = fuselageSection(frame, s);
    const ahead = fuselageSection(frame, Math.min(1, s + 0.01));
    const slope = (ahead.r - here.r) / (0.01 * L);
    const z = L / 2 - s * L;
    const ring: number[] = [];
    for (let j = 0; j <= d.around; j += 1) {
      const theta = (j / d.around) * Math.PI * 2;
      /* Slightly taller than wide, like a real cabin. */
      const sx = Math.sin(theta);
      const cy = Math.cos(theta);
      ring.push(
        b.vertex(
          [here.r * sx, here.y + here.r * 1.04 * cy, z],
          [sx, cy, slope],
          s * FIN_U,
          j / d.around,
        ),
      );
    }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i += 1) {
    const a = rings[i];
    const c = rings[i + 1];
    if (a === undefined || c === undefined) continue;
    for (let j = 0; j < d.around; j += 1) {
      b.quad(a[j] ?? 0, a[j + 1] ?? 0, c[j + 1] ?? 0, c[j] ?? 0);
    }
  }
  return b.geometry();
}

/* ----------------------------------------------------------------- foils */

/** A unit airfoil outline, chord 0 (leading edge) to 1, closed. */
function foilOutline(points: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const x = 0.5 - 0.5 * Math.cos(a);
    /* Thicker toward the front, a sharp trailing edge. */
    const t = 0.6 * Math.sqrt(Math.max(0, x)) * (1 - x) * 1.6;
    out.push({ x, y: Math.sin(a) >= 0 ? t * 0.62 : -t * 0.38 });
  }
  return out;
}

interface FoilSpan {
  /** Leading edge of the root and tip. */
  readonly root: readonly [number, number, number];
  readonly tip: readonly [number, number, number];
  readonly rootChord: number;
  readonly tipChord: number;
  /** Thickness as a share of the chord. */
  readonly thickness: number;
  /** The foil stands up (a fin) rather than lying flat. */
  readonly upright?: boolean;
  /** Fin art: map the side view into the atlas's fin strip. */
  readonly finArt?: {
    readonly zFrom: number;
    readonly zTo: number;
    readonly yFrom: number;
    readonly yTo: number;
  };
}

/** The fin's outline in the local frame: root and tip heights, leading edges, and root chord. */
export interface FinShape {
  readonly rootY: number;
  readonly rootZ: number;
  readonly tipY: number;
  readonly tipZ: number;
  /** Chord at the root; the tip's is 0.38 of it. */
  readonly chord: number;
}

export function finShape(frame: AirframeDef): FinShape {
  const finS = 0.8;
  const section = fuselageSection(frame, finS);
  const rootY = section.y + section.r * 0.7;
  const rootZ = frame.length / 2 - finS * frame.length;
  const sweep = Math.tan(((frame.propeller ? 30 : 40) * Math.PI) / 180);
  const chord = frame.rootChord * (frame.propeller ? 1.25 : 1.05);
  return {
    rootY,
    rootZ,
    tipY: frame.height,
    tipZ: rootZ - (frame.height - rootY) * sweep,
    chord,
  };
}

/** A tapered foil between two sections, with closed ends. Chord runs toward -z. */
function foil(span: FoilSpan, points: number): BufferGeometry {
  const b = new Builder();
  const outline = foilOutline(points);
  const sections = [
    { at: span.root, chord: span.rootChord },
    { at: span.tip, chord: span.tipChord },
  ];
  const uvOf = (p: readonly [number, number, number]): [number, number] => {
    const art = span.finArt;
    if (art === undefined) return [FIN_U - 0.002, 0.5];
    const u = FIN_U + 0.2 * Math.min(1, Math.max(0, (art.zTo - p[2]) / (art.zTo - art.zFrom)));
    const v = Math.min(1, Math.max(0, (p[1] - art.yFrom) / (art.yTo - art.yFrom)));
    return [u, v];
  };
  const rings = sections.map(({ at, chord }) =>
    outline.map((o) => {
      const thick = o.y * chord * span.thickness * 4;
      const p: [number, number, number] = span.upright
        ? [at[0] + thick, at[1], at[2] - o.x * chord]
        : [at[0], at[1] + thick, at[2] - o.x * chord];
      const n: [number, number, number] = span.upright
        ? [Math.sign(o.y) || 1, 0, 0]
        : [0, Math.sign(o.y) || 1, 0];
      const [u, v] = uvOf(p);
      return b.vertex(p, n, u, v);
    }),
  );
  const [r0, r1] = rings;
  if (r0 === undefined || r1 === undefined) return b.geometry();
  for (let i = 0; i < points; i += 1) {
    const j = (i + 1) % points;
    b.quad(r0[i] ?? 0, r0[j] ?? 0, r1[j] ?? 0, r1[i] ?? 0);
  }
  /* Caps: a fan at each end. */
  for (const [ring, flip] of [
    [r0, -1],
    [r1, 1],
  ] as const) {
    const first = ring[0] ?? 0;
    for (let i = 1; i < points - 1; i += 1) {
      const a = ring[i] ?? 0;
      const c = ring[i + 1] ?? 0;
      if (flip > 0) b.index.push(first, a, c);
      else b.index.push(first, c, a);
    }
  }
  /* Drawn from both sides, so its normals only need to be smooth. */
  const g = b.geometry();
  g.computeVertexNormals();
  return g;
}

/* ----------------------------------------------------------- round parts */

/** A body of revolution along z: radius by distance, from front to back. */
function lathe(
  profile: readonly { readonly z: number; readonly r: number }[],
  around: number,
  centre: readonly [number, number, number],
  u = FIN_U - 0.002,
  v: number | readonly number[] = 0.5,
): BufferGeometry {
  const b = new Builder();
  const rings: number[][] = [];
  profile.forEach((p, i) => {
    const ringV = typeof v === 'number' ? v : (v[i] ?? v[v.length - 1] ?? 0.5);
    const next = profile[Math.min(profile.length - 1, i + 1)] ?? p;
    const prev = profile[Math.max(0, i - 1)] ?? p;
    const slope = (prev.r - next.r) / (Math.abs(next.z - prev.z) || 1);
    const ring: number[] = [];
    for (let j = 0; j <= around; j += 1) {
      const a = (j / around) * Math.PI * 2;
      ring.push(
        b.vertex(
          [centre[0] + Math.sin(a) * p.r, centre[1] + Math.cos(a) * p.r, centre[2] + p.z],
          [Math.sin(a), Math.cos(a), slope],
          u,
          ringV,
        ),
      );
    }
    rings.push(ring);
  });
  /* Wound outward whichever way the profile runs. */
  const backward = (profile[profile.length - 1]?.z ?? 0) < (profile[0]?.z ?? 0);
  for (let i = 0; i < rings.length - 1; i += 1) {
    const a = rings[i];
    const c = rings[i + 1];
    if (a === undefined || c === undefined) continue;
    for (let j = 0; j < around; j += 1) {
      if (backward) b.quad(a[j] ?? 0, a[j + 1] ?? 0, c[j + 1] ?? 0, c[j] ?? 0);
      else b.quad(a[j] ?? 0, c[j] ?? 0, c[j + 1] ?? 0, a[j + 1] ?? 0);
    }
  }
  return b.geometry();
}

/** A flat disc facing +z (or -z), for fan faces and exhausts. */
function disc(
  centre: readonly [number, number, number],
  r: number,
  around: number,
  facing: 1 | -1,
): BufferGeometry {
  const b = new Builder();
  const mid = b.vertex(centre, [0, 0, facing]);
  const ring: number[] = [];
  for (let j = 0; j <= around; j += 1) {
    const a = (j / around) * Math.PI * 2;
    ring.push(
      b.vertex(
        [centre[0] + Math.sin(a) * r, centre[1] + Math.cos(a) * r, centre[2]],
        [0, 0, facing],
      ),
    );
  }
  for (let j = 0; j < around; j += 1) {
    if (facing > 0) b.index.push(mid, ring[j + 1] ?? 0, ring[j] ?? 0);
    else b.index.push(mid, ring[j] ?? 0, ring[j + 1] ?? 0);
  }
  return b.geometry();
}

/** An axis-aligned box. */
function box(
  centre: readonly [number, number, number],
  size: readonly [number, number, number],
): BufferGeometry {
  const b = new Builder();
  const [cx, cy, cz] = centre;
  const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
  const faces: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ][] = [
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    [
      [-1, 0, 0],
      [0, 1, 0],
      [0, 0, -1],
    ],
    [
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 0],
    ],
    [
      [0, -1, 0],
      [0, 0, -1],
      [1, 0, 0],
    ],
    [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ],
    [
      [0, 0, -1],
      [-1, 0, 0],
      [0, 1, 0],
    ],
  ];
  for (const [n, a, c] of faces) {
    const corner = (sa: number, sc: number): [number, number, number] => [
      cx + (n[0] + a[0] * sa + c[0] * sc) * hx,
      cy + (n[1] + a[1] * sa + c[1] * sc) * hy,
      cz + (n[2] + a[2] * sa + c[2] * sc) * hz,
    ];
    const i0 = b.vertex(corner(-1, -1), n);
    const i1 = b.vertex(corner(1, -1), n);
    const i2 = b.vertex(corner(1, 1), n);
    const i3 = b.vertex(corner(-1, 1), n);
    b.quad(i0, i1, i2, i3);
  }
  return b.geometry();
}

/** A wheel, axle along x. */
function wheel(
  centre: readonly [number, number, number],
  r: number,
  width: number,
  around: number,
): BufferGeometry {
  const g = lathe(
    [
      { z: -width / 2, r: r * 0.55 },
      { z: -width / 2, r },
      { z: width / 2, r },
      { z: width / 2, r: r * 0.55 },
    ],
    around,
    [0, 0, 0],
  );
  g.rotateY(Math.PI / 2);
  g.translate(centre[0], centre[1], centre[2]);
  return g;
}

/* ------------------------------------------------------------- assembly */

function merge(parts: readonly BufferGeometry[]): BufferGeometry {
  const prepared = parts.map((p) => (p.index === null ? p : p.toNonIndexed()));
  const merged = mergeGeometries(prepared, false);
  for (const p of parts) p.dispose();
  for (const p of prepared) p.dispose();
  return merged;
}

/** Every slot's geometry for one shape at one detail level. */
export function buildAirframe(
  frame: AirframeDef,
  lod: AirframeLod,
): Record<AirframeSlot, BufferGeometry> {
  const d = DETAIL[lod];
  const L = frame.length;
  const R = frame.radius;
  const half = frame.span / 2;
  const paint: BufferGeometry[] = [fuselage(frame, d)];
  const metal: BufferGeometry[] = [];
  const dark: BufferGeometry[] = [];
  const gearMetal: BufferGeometry[] = [];
  const gearDark: BufferGeometry[] = [];

  /* Wings: low under the cabin floor, or high over the cabin. */
  const wingZ = L / 2 - frame.wingAt * L;
  const wingY = frame.wing === 'low' ? frame.bodyY - 0.55 * R : frame.bodyY + 0.86 * R;
  const sweep = Math.tan((frame.sweep * Math.PI) / 180);
  const dihedral = frame.wing === 'low' ? 0.09 : 0.02;
  const tipChord = frame.rootChord * (frame.propeller ? 0.55 : 0.26);
  for (const side of [1, -1] as const) {
    const rootX = side * R * 0.85;
    const tipX = side * half * (frame.windows || frame.engines === 4 ? 0.985 : 0.99);
    const tipBack = (half - R) * sweep;
    metal.push(
      foil(
        {
          root: [rootX, wingY, wingZ + frame.rootChord * 0.35],
          tip: [tipX, wingY + (half - R) * dihedral, wingZ - tipBack + frame.rootChord * 0.35],
          rootChord: frame.rootChord * 1.25,
          tipChord,
          thickness: 0.1,
        },
        d.foil,
      ),
    );
    /* A winglet standing at each tip of a jet. */
    if (!frame.propeller && lod < 2) {
      const tipY = wingY + (half - R) * dihedral;
      const tz = wingZ - tipBack + frame.rootChord * 0.35;
      paint.push(
        foil(
          {
            root: [tipX, tipY, tz],
            tip: [tipX + side * 0.25, tipY + R * 0.85, tz - R * 0.75],
            rootChord: tipChord * 0.9,
            tipChord: tipChord * 0.35,
            thickness: 0.06,
            upright: true,
          },
          d.foil,
        ),
      );
    }
    /* Engines: under the wing on a pylon, or on top of a high wing with a propeller. */
    const stations = frame.engines === 4 ? [0.36, 0.66] : [frame.propeller ? 0.31 : 0.34];
    for (const share of stations) {
      const ex = side * (R + (half - R) * share);
      const back = (Math.abs(ex) - R) * sweep;
      const lead = wingZ - back + frame.rootChord * 0.35;
      const eLength = frame.propeller ? L * 0.2 : L * (frame.engines === 4 ? 0.09 : 0.115);
      const eRadius = frame.propeller ? R * 0.34 : R * (frame.engines === 4 ? 0.36 : 0.44);
      const eY = frame.propeller ? wingY - eRadius * 0.15 : wingY - eRadius * 1.05;
      const eFront = frame.propeller ? lead + eLength * 0.25 : lead + eLength * 0.55;
      paint.push(
        lathe(
          frame.propeller
            ? [
                { z: 0, r: eRadius * 0.4 },
                { z: -eLength * 0.08, r: eRadius * 0.95 },
                { z: -eLength * 0.5, r: eRadius },
                { z: -eLength, r: eRadius * 0.35 },
              ]
            : [
                { z: 0, r: eRadius * 0.86 },
                { z: -0.03 * eLength, r: eRadius },
                { z: -0.1 * eLength, r: eRadius },
                { z: -0.55 * eLength, r: eRadius * 0.98 },
                { z: -0.9 * eLength, r: eRadius * 0.72 },
                { z: -eLength, r: eRadius * 0.5 },
              ],
          d.round,
          [ex, eY, eFront],
          FIN_U - 0.004,
          /* The intake lip reads the livery's lip colour, the cowl behind it the nacelle's. */
          frame.propeller
            ? [NACELLE_LIP_V, NACELLE_LIP_V, NACELLE_V]
            : [NACELLE_LIP_V, NACELLE_LIP_V, NACELLE_LIP_V, NACELLE_V],
        ),
      );
      if (frame.propeller) {
        /* Spinner and blades. */
        dark.push(
          lathe(
            [
              { z: eLength * 0.12, r: 0.02 },
              { z: eLength * 0.04, r: eRadius * 0.32 },
              { z: 0, r: eRadius * 0.4 },
            ],
            d.round,
            [ex, eY, eFront],
          ),
        );
        if (lod < 2) {
          for (let k = 0; k < 6; k += 1) {
            const a = (k / 6) * Math.PI * 2 + 0.3;
            const blade = box([0, eRadius * 2.3, 0], [0.26, eRadius * 4.1, 0.05]);
            blade.rotateZ(a);
            blade.translate(ex, eY, eFront + eLength * 0.03);
            dark.push(blade);
          }
        }
      } else {
        dark.push(disc([ex, eY, eFront - 0.25], eRadius * 0.84, d.round, 1));
        dark.push(disc([ex, eY, eFront - eLength + 0.02], eRadius * 0.42, d.round, -1));
        if (lod < 2) {
          metal.push(
            box(
              [ex, (eY + wingY) / 2 + eRadius * 0.4, eFront - eLength * 0.55],
              [0.22, Math.max(0.3, wingY - eY), eLength * 0.7],
            ),
          );
        }
      }
    }
  }

  /* The tailplane, swept and a little up. */
  const tailS = 0.92;
  const tailSection = fuselageSection(frame, tailS);
  const tailZ = L / 2 - tailS * L;
  const tailHalf = half * (frame.propeller ? 0.34 : 0.32);
  for (const side of [1, -1] as const) {
    metal.push(
      foil(
        {
          root: [
            side * tailSection.r * 0.6,
            tailSection.y + (frame.propeller ? R * 2.6 : 0),
            tailZ + frame.rootChord * 0.4,
          ],
          tip: [
            side * tailHalf,
            tailSection.y + (frame.propeller ? R * 2.6 : tailHalf * 0.12),
            tailZ - tailHalf * sweep * 1.1 + frame.rootChord * 0.4,
          ],
          rootChord: frame.rootChord * 0.6,
          tipChord: frame.rootChord * 0.24,
          thickness: 0.08,
        },
        d.foil,
      ),
    );
  }

  /* The fin, carrying the carrier's mark. */
  const { rootY: finRootY, rootZ: finRootZ, tipZ: finTipZ, chord: finChord } = finShape(frame);
  paint.push(
    foil(
      {
        root: [0, finRootY, finRootZ],
        tip: [0, frame.height, finTipZ],
        rootChord: finChord,
        tipChord: finChord * 0.38,
        thickness: 0.09,
        upright: true,
        finArt: {
          zFrom: finTipZ - finChord * 0.38,
          zTo: finRootZ,
          yFrom: finRootY,
          yTo: frame.height,
        },
      },
      d.foil,
    ),
  );

  /* Landing gear: a nose leg and two main legs. */
  const tyre = frame.bodyY * (frame.propeller ? 0.18 : 0.22);
  const noseZ = L / 2 - L * (frame.propeller ? 0.1 : 0.12);
  const mainZ = wingZ - frame.rootChord * 0.35;
  const mainX = R * (frame.propeller ? 1.1 : 0.95) + (frame.wing === 'low' ? 1.2 : 0.6);
  const legs: readonly { x: number; z: number; wheels: number }[] = [
    { x: 0, z: noseZ, wheels: 2 },
    { x: mainX, z: mainZ, wheels: frame.length > 50 ? 4 : 2 },
    { x: -mainX, z: mainZ, wheels: frame.length > 50 ? 4 : 2 },
  ];
  for (const leg of legs) {
    const top = leg.x === 0 ? fuselageSection(frame, 0.12).y - R * 0.7 : wingY;
    gearMetal.push(box([leg.x, (top + tyre) / 2, leg.z], [0.22, Math.max(0.2, top - tyre), 0.22]));
    const rows = leg.wheels === 4 ? [0.7, -0.7] : [0];
    for (const dz of rows) {
      for (const side of [1, -1]) {
        const at: [number, number, number] = [
          leg.x + side * (tyre * 0.75 + 0.15),
          tyre,
          leg.z + dz * tyre * 1.6,
        ];
        if (lod < 2) gearDark.push(wheel(at, tyre, tyre * 0.75, Math.max(8, d.round)));
        else gearDark.push(box(at, [tyre * 0.75, tyre * 2, tyre * 2]));
      }
    }
  }

  return {
    paint: merge(paint),
    metal: merge(metal),
    dark: merge(dark),
    gearMetal: merge(gearMetal),
    gearDark: merge(gearDark),
  };
}

/** Triangles in one shape at one detail level, every slot together. */
export function airframeTriangles(frame: AirframeDef, lod: AirframeLod): number {
  const parts = buildAirframe(frame, lod);
  let n = 0;
  for (const slot of AIRFRAME_SLOTS) {
    const g = parts[slot];
    n += (g.index === null ? g.getAttribute('position').count : g.index.count) / 3;
    g.dispose();
  }
  return n;
}
