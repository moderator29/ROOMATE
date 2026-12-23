/**
 * What lies in the snow outside Number 14: the drift the wind left against
 * the wall, the path somebody swept from the door as far as the two
 * neighbours' heap, and the track of a sledge that went by on the kerb side.
 * One small mesh laid on the pavement; without it the lower half of the first
 * picture was a single flat white.
 *
 * Pure, so its shape and its cost are tested without a renderer.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { FRONTAGE, HOME_LOT, KERB_SNOW, SNOW_RELIEF } from '@roomate/content';
import { snowNoise } from './snowNoise.ts';

type Spot = readonly [number, number];

/** A point of a cross-section: metres to the left of the way it runs, up off the pavement, and how shaded. */
export interface Rib {
  readonly across: number;
  readonly up: number;
  readonly shade: number;
}

export interface Skin {
  readonly position: number[];
  readonly colour: number[];
  readonly index: number[];
}

const clean = new Color(KERB_SNOW.colour);
const hollow = new Color(KERB_SNOW.hollow);
const tone = new Color();

/** Lays a cross-section along a line of corners, a rib every `step` metres, over ground at `ground`. */
export function run(
  into: Skin,
  points: readonly Spot[],
  step: number,
  ribs: (along: number, length: number, at: Spot) => readonly Rib[],
  ground: number = FRONTAGE.surfaceY + SNOW_RELIEF.liftM,
): void {
  const legs = points.slice(1).map((to, i) => {
    const from = points[i] ?? to;
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  const length = legs.reduce((sum, leg) => sum + leg.length, 0);
  const count = Math.max(1, Math.round(length / step));
  const place = (s: number): Spot => {
    let left = Math.min(length, Math.max(0, s));
    for (const { from, to, length: leg } of legs) {
      if (left <= leg) {
        const t = leg > 0 ? left / leg : 0;
        return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      }
      left -= leg;
    }
    return points[points.length - 1] ?? [0, 0];
  };
  let before = -1;
  for (let k = 0; k <= count; k += 1) {
    const s = (length * k) / count;
    const [x, z] = place(s);
    /* The way it runs, read a little either side, so a corner is walked round and not cut. */
    const [ax, az] = place(s - 0.4);
    const [bx, bz] = place(s + 0.4);
    const long = Math.hypot(bx - ax, bz - az) || 1;
    const leftX = (bz - az) / long;
    const leftZ = -(bx - ax) / long;
    const section = ribs(s, length, [x, z]);
    const first = into.position.length / 3;
    for (const { across, up, shade } of section) {
      into.position.push(x + leftX * across, ground + up, z + leftZ * across);
      tone.copy(clean).lerp(hollow, shade);
      into.colour.push(tone.r, tone.g, tone.b);
    }
    if (before >= 0)
      for (let j = 0; j < section.length - 1; j += 1) {
        const a = before + j;
        const b = first + j;
        into.index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    before = first;
  }
}

/** Up from nothing over the first `over` metres and down to it over the last. */
const ends = (s: number, length: number, over: number): number => {
  const t = Math.min(1, Math.max(0, Math.min(s, length - s) / over));
  return t * t * (3 - 2 * t);
};

function drift(into: Skin, from: number, to: number): void {
  const D = SNOW_RELIEF.drift;
  const wall = HOME_LOT.z + HOME_LOT.depth / 2;
  run(
    into,
    [
      [from, wall],
      [to, wall],
    ],
    D.stepM,
    (s, length) => {
      const heap = snowNoise((from + s) / D.heapM, 1.7, 3.1, 83);
      const high = (D.heightM[0] + (D.heightM[1] - D.heightM[0]) * heap) * ends(s, length, 0.7);
      const wide = D.widthM * (0.6 + 0.7 * snowNoise((from + s) / 0.9, 4.3, 1.1, 89));
      /* From a thin lip on the pavement, scooped by the wind, up to the brick. */
      return [1, 0.85, 0.55, 0.25, 0].map((t) => ({
        across: -t * wide * Math.max(0.05, ends(s, length, 0.4)),
        up: high * (1 - t) ** 1.6,
        shade: t === 0.55 ? 0.35 : 0.08,
      }));
    },
  );
}

function sweptPath(into: Skin): void {
  const P = SNOW_RELIEF.path;
  run(into, P.line, P.stepM, (s, length) => {
    const side = (sign: 1 | -1): readonly Rib[] => {
      const rough = snowNoise(s / 0.45, sign * 3.3, 2.2, 97);
      const high = P.bermM * (0.45 + rough) * ends(s, length, 0.6);
      const half = P.widthM / 2 + (rough - 0.5) * 0.12;
      return [
        { across: sign * (half + 0.24), up: 0, shade: 0.05 },
        { across: sign * (half + 0.1), up: high, shade: 0 },
        { across: sign * half, up: high * 0.25, shade: 0.7 },
      ];
    };
    return [...side(-1), { across: 0, up: 0.002, shade: 0.42 }, ...[...side(1)].reverse()];
  });
}

function sledge(into: Skin): void {
  const T = SNOW_RELIEF.sledge;
  for (const runner of [-1, 1] as const)
    run(into, T.line, T.stepM, (s, length) => {
      const deep = T.lipM * ends(s, length, 1.2);
      const at = (runner * T.apartM) / 2;
      return [
        { across: at - 0.075, up: 0, shade: 0.1 },
        { across: at - 0.04, up: deep, shade: 0 },
        { across: at - 0.022, up: 0.001, shade: 0.95 },
        { across: at + 0.022, up: 0.001, shade: 0.95 },
        { across: at + 0.04, up: deep, shade: 0 },
        { across: at + 0.075, up: 0, shade: 0.1 },
      ];
    });
}

export function snowReliefGeometry(): BufferGeometry {
  const skin: Skin = { position: [], colour: [], index: [] };
  const { doorM, reachM } = SNOW_RELIEF.drift;
  drift(skin, HOME_LOT.x - reachM, HOME_LOT.x - doorM);
  drift(skin, HOME_LOT.x + doorM, HOME_LOT.x + reachM);
  sweptPath(skin);
  sledge(skin);
  return skinGeometry(skin);
}

/** What was laid, as one geometry with its colours. */
export function skinGeometry(skin: Skin): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(skin.position), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(skin.colour), 3));
  geometry.setIndex(skin.index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
