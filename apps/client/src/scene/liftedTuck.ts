/**
 * The wearer under a garment: tucked in, never cut open.
 *
 * Leaving out every triangle of his that lay near the cloth cut his paws,
 * his shoes and the fur of his neck along the edges of triangles, and the
 * teeth of that cut were what a close picture showed at every cuff, hem and
 * collar. So the question is asked of his vertices instead. One that is
 * under the cloth stays; one of his own clothes that stands outside it is
 * brought in under it; a triangle is left out only when all three of its
 * corners are under. What crosses the edge of the cloth is therefore whole,
 * and its cut end is always inside the garment.
 *
 * Between his fur and his own clothes there is always a triangle that is
 * partly both. Tucked by its clothes alone it would smear his shirt over the
 * gap, so the fur's corners of it go in under the cloth too, and what is
 * seen at the edge is his own fur running in. Nothing on him is repainted.
 * His model is not touched: this makes a second set of
 * numbers over the same skeleton.
 */

import { ClothGrid, weld } from './clothGrid.ts';
import { COVER, type ClothSurface, type CoverRule, type SkinnedSurface } from './liftedFit.ts';
import { TRUNK, frontOf, seenThrough } from './liftedFront.ts';
import { BEYOND, LEG, LIMBS, OWN, beyond, jointAt, reachOf } from './liftedReach.ts';

export interface TuckOptions {
  /**
   * The garment replaces his own top to the neck: his own collar goes under
   * it. An open jacket or a pair of trousers leaves it alone.
   */
  readonly closed: boolean;
  /** One entry a triangle, 1 where the model has his own clothes there (`meshPart`), if there is a list. */
  readonly clothes?: ArrayLike<number> | undefined;
}

export interface Tucked {
  /** One entry a triangle: 1 where it is not drawn. */
  readonly hides: Uint8Array<ArrayBuffer>;
  /** His vertices, those outside the cloth that belong under it brought in. */
  readonly position: Float32Array<ArrayBuffer>;
  /** One entry a triangle: 1 where it is his ruff or his tail, which hang outside a garment. */
  readonly hangs: Uint8Array<ArrayBuffer>;
}

interface SleeveFit {
  readonly share: number;
  readonly up: number;
}

/** How far inside the cloth a tucked vertex lies. */
const INSIDE = 0.014;
/** A paw or a shoe fatter than its cuff by no more than this is let in under it. */
const PAW_IN = 0.05;
const SHOE_IN = 0.08;
/** Standing outside a cuff on the sleeve's side of its edge, this much more. */
const CUFF_IN = 0.1;
/** Fur that lies on the cloth, facing as it does, is let in, a throat or a nape from further; a ruff over a shoulder is not. */
const FUR_IN = 0.03;
const NAPE_IN = 0.09;
/** Past a cuff his own sleeve is drawn back this far up inside it. */
const UP_THE_SLEEVE = 0.04;
/** The arm in a sleeve is this share of its width where it goes in. */
const ARM_SHARE = 0.8;
/** A jacket's turned-up cuff is loose: the arm in it is thinner, and goes in further before it ends. */
const LOOSE: SleeveFit = { share: 0.5, up: 0.12 };
const SNUG: SleeveFit = { share: ARM_SHARE, up: UP_THE_SLEEVE };
/** His own collar is drawn in to this share of the garment's, and this far under its edge. */
const COLLAR_IN = 0.72;
const COLLAR_UNDER = 0.05;
/** The foot of a neck stands out past the collar by no more than this. */
const THROAT_OVER = 0.03;
/** What the head moves is a beard over the collar unless it is this far under its edge. */
const CHIN_OVER = 0.03;
/** From this far under the neck joint up, a trunk vertex is judged as a neck. */
const NECK_FROM = 0.1;
/** Bins round a neck. */
const SIDES = 16;
/** Behind the legs by this nothing but a tail reaches. */
const TAIL_CLEAR = 0.33;
/** A tail comes out of him no nearer the legs than this, and no higher than this under the hips. */
const TAIL_ROOT = 0.04;
const TAIL_UNDER_HIPS = 0.06;
/** Fur that lies along the garment within this is the seat or the thigh inside it. */
const SEAT_NEAR = 0.06;
const TAIL_OUT = 0.2;

const HAND = /Hand/;
const FOOT = /Foot|Toe/;
const SHIN = /(Left|Right)Leg$/;
/** Over the ankle joint by this a shoe's heel still is foot. */
const ANKLE_OVER = 0.03;
const HEAD = /Head|headfront/;

const OPEN = 0;
const UNDER = 1;
/** Under the cloth, and brought there. */
const DRAWN_IN = 2;

export function tuck(
  body: SkinnedSurface,
  cloth: ClothSurface,
  rimEdge: ArrayLike<number>,
  options: TuckOptions,
  rule: CoverRule = COVER,
): Tucked {
  const count = body.position.length / 3;
  const triangles = body.index.length / 3;
  const welded = weld(body.position);
  const position = Float32Array.from(body.position);
  const reach = Math.max(rule.own, rule.under);
  /* A top reaches his chest; trousers stop at the waist. */
  let clothTop = -Infinity;
  for (let i = 1; i < cloth.position.length; i += 3)
    clothTop = Math.max(clothTop, cloth.position[i] ?? 0);
  const isTop = clothTop >= (jointAt(body, 'Spine1')?.[1] ?? -Infinity);
  const front = isTop && !options.closed ? frontOf(body, cloth) : null;
  const grid = new ClothGrid(cloth, rimEdge, 0.04, reach, front !== null);
  const lies = reachOf(body, cloth);
  const joint = leadOf(body);
  const { normal, dressed, links } = survey(body, welded, options.clothes);
  const collar = options.closed ? collarOf(body, cloth) : null;

  let clothFoot = Infinity;
  for (let i = 1; i < cloth.position.length; i += 3)
    clothFoot = Math.min(clothFoot, cloth.position[i] ?? 0);
  const neckAt = jointAt(body, 'Neck');
  const neck = neckAt?.[1] ?? Infinity;
  const neckFrom = neck - NECK_FROM;
  const ankle = (jointAt(body, 'LeftFoot')?.[1] ?? -Infinity) + ANKLE_OVER;
  const tail = tailOf(body, welded, links, dressed, normal, grid);
  const ruff =
    collar === null && front === null
      ? null
      : ruffOf(body, welded, links, dressed, normal, grid, joint);

  const fit = front === null ? SNUG : LOOSE;
  const state = new Uint8Array(count);
  const to = new Float32Array(3);
  /** Just inside the cloth where it is nearest. */
  const inside = (): void => {
    for (let axis = 0; axis < 3; axis += 1)
      to[axis] = (grid.at[axis] ?? 0) - (grid.face[axis] ?? 0) * INSIDE;
  };

  for (let v = 0; v < count; v += 1) {
    if (welded[v] !== v) continue;
    const x = body.position[v * 3] ?? 0;
    const y = body.position[v * 3 + 1] ?? 0;
    const z = body.position[v * 3 + 2] ?? 0;
    const j = joint[v] ?? 0;
    const name = body.joints[j] ?? '';
    grid.nearest(x, y, z);
    const near = grid.distance;
    const none = near === Infinity;
    const out = grid.side >= 0;
    let now = OPEN;
    /* The rigging gave the back of many a heel to the shin: under the ankle and not trouser, it is foot. */
    const paw = HAND.test(name);
    const foot = FOOT.test(name) || (SHIN.test(name) && y < ankle && dressed[v] !== 1);
    if (tail[v] === 1) now = OPEN;
    else if (
      front !== null &&
      (ruff?.[v] !== 1 || front.nape(x, y, z)) &&
      (TRUNK.has(name) || (HEAD.test(name) && front.nape(x, y, z))) &&
      front.within(x, y, z, to)
    ) {
      now = UNDER;
      position.set(to, v * 3);
      state[v] = now;
      continue;
    } else if (dressed[v] === 1 && (paw || foot)) {
      /* His own cuff or turn-up goes back up the sleeve it came out of. */
      if (!none && !grid.rim) {
        if (out) inside();
        now = out ? DRAWN_IN : UNDER;
      } else if (!none) {
        const limb = body.joints.indexOf(limbOf(name));
        upTheSleeve(fit, lies.bone, limb, grid.at, to);
        now = DRAWN_IN;
      }
    } else if (paw || foot) {
      if (!none && !grid.rim && (paw || y > clothFoot)) {
        if (!out)
          now = near <= rule.under && sheathed(body, v, name, lies.bone, grid) ? UNDER : OPEN;
        else if (
          near <= FUR_IN ||
          (near <= (paw ? PAW_IN : SHOE_IN) && (SHIN.test(name) || facing(normal, v, grid) > 0.3))
        ) {
          inside();
          now = UNDER;
        }
      }
      /* Shin fur at the edge of a hem is on its way in. */
      if (
        now === OPEN &&
        !none &&
        grid.rim &&
        y > clothFoot &&
        SHIN.test(name) &&
        near <= SHOE_IN
      ) {
        upTheSleeve(fit, lies.bone, body.joints.indexOf(limbOf(name)), grid.at, to);
        now = UNDER;
        position.set(to, v * 3);
      }
      if (
        !none &&
        grid.rim &&
        out &&
        paw &&
        near <= CUFF_IN &&
        upTheSleeve(fit, lies.bone, body.joints.indexOf(limbOf(name)), grid.at, to, [x, y, z])
      )
        now = UNDER;
    } else if (
      y < neck + RUFF_OVER &&
      collar?.throat(x, HEAD.test(name) && z > (neckAt?.[2] ?? 0) ? y + CHIN_OVER : y, z) ===
        true &&
      dressed[v] !== 1 &&
      (none || out || grid.rim)
    ) {
      /* The foot of his neck stands wider than the collar here and there: it goes down inside it. */
      collar.within(x, y, z, to);
      now = UNDER;
      position.set(to, v * 3);
    } else if (HEAD.test(name) && dressed[v] !== 1) {
      now = OPEN;
    } else if (ruff?.[v] === 1) {
      /* His ruff hangs over his shoulders, whichever joint the rigger gave it to. */
      if (
        !none &&
        !grid.rim &&
        out &&
        near <= (y < neck ? NAPE_IN : FUR_IN) &&
        facing(normal, v, grid) > 0.3
      ) {
        inside();
        now = UNDER;
      }
    } else if (LIMBS.has(name)) {
      const sleeved = lies.sleeves[j] === true;
      if (none) now = OPEN;
      else if (!sleeved && beyond(lies, j, x, y, z)) {
        if (!grid.rim && near <= rule.through) {
          if (out) inside();
          now = out ? DRAWN_IN : UNDER;
        }
      } else if (grid.rim) {
        if (sleeved) {
          upTheSleeve(fit, lies.bone, j, grid.at, to);
          now = DRAWN_IN;
        } else if (!out) now = UNDER;
      } else if (!out) now = near <= rule.under ? UNDER : OPEN;
      else {
        inside();
        now = DRAWN_IN;
      }
    } else if (collar !== null && y > neckFrom && dressed[v] === 1) {
      /* His own collar goes down inside the garment's. */
      if (!none && !out && !grid.rim) now = UNDER;
      else {
        collar.within(x, y, z, to);
        now = DRAWN_IN;
      }
    } else if (name === 'Neck' && y > neckFrom) {
      if (!none && !grid.rim && out && near <= NAPE_IN && facing(normal, v, grid) > 0.3) {
        inside();
        now = UNDER;
      }
    } else if (OWN.has(name) || LEG.test(name) || name === 'Neck') {
      if (none || (out && near > rule.own)) {
        if (options.closed && dressed[v] === 1 && !none) {
          inside();
          now = DRAWN_IN;
        }
      } else if (y < clothFoot - BEYOND) {
        if (!grid.rim && near <= rule.through) {
          if (out) inside();
          now = out ? DRAWN_IN : UNDER;
        }
      } else if (
        grid.rim &&
        !grid.hits(
          x,
          y,
          z,
          normal[v * 3] ?? 0,
          normal[v * 3 + 1] ?? 0,
          normal[v * 3 + 2] ?? 0,
          rule.under,
        ) &&
        !options.closed
      )
        now = OPEN;
      else if (!out) now = near <= rule.under ? UNDER : OPEN;
      else if (near <= rule.through || isTop) {
        inside();
        now = DRAWN_IN;
      }
    }
    if (now === DRAWN_IN || (now === UNDER && out && !none)) position.set(to, v * 3);
    state[v] = now;
  }

  if (options.closed) hideLoose(state, body, links, welded, joint, dressed, tail);
  for (let v = 0; v < count; v += 1) {
    const w = welded[v] ?? v;
    if (w === v) continue;
    state[v] = state[w] ?? OPEN;
    for (let axis = 0; axis < 3; axis += 1) position[v * 3 + axis] = position[w * 3 + axis] ?? 0;
  }

  const hides = new Uint8Array(triangles);
  const hangs = new Uint8Array(triangles);
  const cornersOf = (t: number): number[] =>
    [0, 1, 2].map((k) => welded[body.index[t * 3 + k] ?? 0] ?? 0);
  /* The seam of his fur and his own clothes: which corners follow the clothes in, and to where. */
  const follows = new Map<number, number>();
  for (let t = 0; t < triangles; t += 1) {
    const corners = cornersOf(t);
    if (corners.some((v) => tail[v] === 1 || ruff?.[v] === 1)) hangs[t] = 1;
    const led = corners.find((v) => state[v] === DRAWN_IN && dressed[v] === 1);
    const open = corners.filter((v) => state[v] === OPEN);
    if (led === undefined || open.length === 0) continue;
    for (const v of open) follows.set(v, led);
  }
  const inTo = Float32Array.from(position);
  for (const [v, led] of follows) {
    state[v] = UNDER;
    for (let axis = 0; axis < 3; axis += 1) inTo[v * 3 + axis] = position[led * 3 + axis] ?? 0;
  }
  welded.forEach((w, v) => {
    for (let axis = 0; axis < 3; axis += 1) inTo[v * 3 + axis] = inTo[w * 3 + axis] ?? 0;
  });
  /* An open front shows what is under it: of a jacket's wearer, only what no gap shows is left out. */
  for (let t = 0; t < triangles; t += 1) {
    const corners = cornersOf(t);
    if (corners.some((v) => state[v] === OPEN)) continue;
    if (front !== null && corners.some((v) => TRUNK.has(body.joints[joint[v] ?? 0] ?? ''))) {
      if (seenThrough(inTo, corners, grid)) continue;
    }
    hides[t] = 1;
  }
  return { hides, position: inTo, hangs };
}

/** Outside the cloth by less than this is on it. */
const ON_IT = 0.004;
/** How far from the cloth a body still counts as standing out through it. */
const STANDS_OUT_REACH = 0.3;

/**
 * How much of the wearer stands out through a garment once he is tucked, as
 * one number: over every triangle of his trunk and limbs that is still drawn
 * and lies over the cloth (not past its open edge), its area times how far
 * outside the cloth it stands. In the mesh's units cubed, times a thousand.
 * His ruff and his tail hang outside by nature and are not counted; nor are
 * his head, paws and feet. `tools/garments/fits.ts` lists the cast by it.
 */
export function standsOut(
  body: SkinnedSurface,
  cloth: ClothSurface,
  rimEdge: ArrayLike<number>,
  { hides, position, hangs }: Tucked,
): number {
  const grid = new ClothGrid(cloth, rimEdge, 0.04, STANDS_OUT_REACH);
  const joint = leadOf(body);
  let total = 0;
  for (let t = 0; t < hides.length; t += 1) {
    if (hides[t] === 1 || hangs[t] === 1) continue;
    const c = [0, 1, 2].map((k) => body.index[t * 3 + k] ?? 0);
    if (!c.every((v) => OWN.has(body.joints[joint[v] ?? 0] ?? ''))) continue;
    const at = (k: number, axis: number): number => position[(c[k] ?? 0) * 3 + axis] ?? 0;
    const middle = [0, 1, 2].map((axis) => (at(0, axis) + at(1, axis) + at(2, axis)) / 3);
    grid.nearest(middle[0] ?? 0, middle[1] ?? 0, middle[2] ?? 0);
    if (grid.distance === Infinity || grid.rim || grid.side < ON_IT) continue;
    const u = [0, 1, 2].map((axis) => at(1, axis) - at(0, axis));
    const w = [0, 1, 2].map((axis) => at(2, axis) - at(0, axis));
    const area =
      Math.hypot(
        (u[1] ?? 0) * (w[2] ?? 0) - (u[2] ?? 0) * (w[1] ?? 0),
        (u[2] ?? 0) * (w[0] ?? 0) - (u[0] ?? 0) * (w[2] ?? 0),
        (u[0] ?? 0) * (w[1] ?? 0) - (u[1] ?? 0) * (w[0] ?? 0),
      ) / 2;
    total += area * grid.distance;
  }
  return total * 1000;
}

/** The joint that moves most of each vertex. */
function leadOf(body: SkinnedSurface): Uint16Array {
  const out = new Uint16Array(body.position.length / 3);
  for (let v = 0; v < out.length; v += 1) {
    let best = 0;
    for (let k = 1; k < 4; k += 1)
      if ((body.skinWeight[v * 4 + k] ?? 0) > (body.skinWeight[v * 4 + best] ?? 0)) best = k;
    out[v] = body.skinIndex[v * 4 + best] ?? 0;
  }
  return out;
}

interface Survey {
  /** Each welded vertex's own outward way. */
  readonly normal: Float32Array;
  /** 1 where most of the triangles round a welded vertex are his own clothes. */
  readonly dressed: Uint8Array;
  /** The welded vertices each one shares an edge with. */
  readonly links: readonly number[][];
}

function survey(
  body: SkinnedSurface,
  welded: Uint32Array,
  clothes: ArrayLike<number> | undefined,
): Survey {
  const count = welded.length;
  const normal = new Float32Array(count * 3);
  const round = new Uint16Array(count);
  const worn = new Uint16Array(count);
  const links: number[][] = Array.from({ length: count }, () => []);
  for (let t = 0; t < body.index.length / 3; t += 1) {
    const c = [0, 1, 2].map((k) => welded[body.index[t * 3 + k] ?? 0] ?? 0);
    const at = (k: number, axis: number): number => body.position[(c[k] ?? 0) * 3 + axis] ?? 0;
    const u = [0, 1, 2].map((axis) => at(1, axis) - at(0, axis));
    const w = [0, 1, 2].map((axis) => at(2, axis) - at(0, axis));
    const n = [
      (u[1] ?? 0) * (w[2] ?? 0) - (u[2] ?? 0) * (w[1] ?? 0),
      (u[2] ?? 0) * (w[0] ?? 0) - (u[0] ?? 0) * (w[2] ?? 0),
      (u[0] ?? 0) * (w[1] ?? 0) - (u[1] ?? 0) * (w[0] ?? 0),
    ];
    for (let k = 0; k < 3; k += 1) {
      const v = c[k] ?? 0;
      for (let axis = 0; axis < 3; axis += 1)
        normal[v * 3 + axis] = (normal[v * 3 + axis] ?? 0) + (n[axis] ?? 0);
      round[v] = (round[v] ?? 0) + 1;
      if (clothes?.[t] === 1) worn[v] = (worn[v] ?? 0) + 1;
      links[v]?.push(c[(k + 1) % 3] ?? 0, c[(k + 2) % 3] ?? 0);
    }
  }
  for (let v = 0; v < count; v += 1) {
    const length =
      Math.hypot(normal[v * 3] ?? 0, normal[v * 3 + 1] ?? 0, normal[v * 3 + 2] ?? 0) || 1;
    for (let axis = 0; axis < 3; axis += 1)
      normal[v * 3 + axis] = (normal[v * 3 + axis] ?? 0) / length;
  }
  const dressed = Uint8Array.from(round, (all, v) => ((worn[v] ?? 0) * 2 > all ? 1 : 0));
  return { normal, dressed, links };
}

function facing(normal: Float32Array, v: number, grid: ClothGrid): number {
  return (
    (normal[v * 3] ?? 0) * grid.face[0] +
    (normal[v * 3 + 1] ?? 0) * grid.face[1] +
    (normal[v * 3 + 2] ?? 0) * grid.face[2]
  );
}

/**
 * Where something goes that is to be drawn back from the edge of a cuff, up
 * the sleeve and in towards the bone. Says whether `from`, if given, stands
 * outside the sleeve, on its own side of the edge.
 */
function upTheSleeve(
  fit: SleeveFit,
  bone: Float32Array,
  joint: number,
  edge: readonly number[],
  to: Float32Array,
  from: readonly number[] = edge,
): boolean {
  const o = joint * 7;
  const length = Math.sqrt(bone[o + 6] ?? 1);
  const alongOf = (point: readonly number[]): number =>
    [0, 1, 2].reduce(
      (sum, axis) =>
        sum +
        (((point[axis] ?? 0) - (bone[o + axis] ?? 0)) * (bone[o + 3 + axis] ?? 0)) /
          (bone[o + 6] ?? 1),
      0,
    );
  const along = alongOf(edge);
  for (let axis = 0; axis < 3; axis += 1) {
    const run = bone[o + 3 + axis] ?? 0;
    const on = (bone[o + axis] ?? 0) + run * along;
    to[axis] = on + ((edge[axis] ?? 0) - on) * fit.share - (run / length) * fit.up;
  }
  return alongOf(from) < along;
}

/**
 * Whether a paw or a foot is up inside a sleeve or a trouser leg here:
 * looking out from the limb's bone there is cloth all round it. Depth alone
 * called a toe under a hem covered, and left holes in the shoe.
 */
function sheathed(
  body: SkinnedSurface,
  v: number,
  name: string,
  bone: Float32Array,
  grid: ClothGrid,
): boolean {
  const o = body.joints.indexOf(limbOf(name)) * 7;
  const x = body.position[v * 3] ?? 0;
  const y = body.position[v * 3 + 1] ?? 0;
  const z = body.position[v * 3 + 2] ?? 0;
  const p = [x, y, z];
  let along = 0;
  for (let axis = 0; axis < 3; axis += 1)
    along +=
      (((p[axis] ?? 0) - (bone[o + axis] ?? 0)) * (bone[o + 3 + axis] ?? 0)) / (bone[o + 6] ?? 1);
  const off = p.map((at, axis) => at - (bone[o + axis] ?? 0) - (bone[o + 3 + axis] ?? 0) * along);
  const far = Math.hypot(off[0] ?? 0, off[1] ?? 0, off[2] ?? 0) || 1;
  const [dx = 0, dy = 0, dz = 0] = off.map((one) => one / far);
  return grid.hits(x, y, z, dx, dy, dz, 0.2) && grid.hits(x, y, z, -dx, -dy, -dz, 0.4);
}

/** The limb a paw or a foot is on the end of. */
function limbOf(name: string): string {
  const side = name.startsWith('Left') ? 'Left' : 'Right';
  return HAND.test(name) ? `${side}ForeArm` : `${side}Leg`;
}

/** Fur this far over the neck joint is certainly his head. */
const HEAD_OVER = 0.12;
/** Fur that lies along the garment within this is his own shoulder, not a ruff over it. */
const SHOULDER_NEAR = 0.12;
/** Over the neck joint by this, what lies along a shoulder is a ruff's tip. */
const RUFF_OVER = 0.02;
/** Further from the neck than this it is a ruff's tip that lies on the shoulder. */
const RUFF_FROM = 0.28;

/**
 * His ruff: the fur that runs down from his head, along his own surface, as
 * far as his clothes or the shoulder it hangs over. The rigging gave it to
 * the shoulders and the arms as often as to the head, so no joint says it.
 */
function ruffOf(
  body: SkinnedSurface,
  welded: Uint32Array,
  links: readonly number[][],
  dressed: Uint8Array,
  normal: Float32Array,
  grid: ClothGrid,
  joint: Uint16Array,
): Uint8Array {
  const at = jointAt(body, 'Neck') ?? [0, Infinity, 0];
  const neck = at[1];
  const out = new Uint8Array(welded.length);
  const stack: number[] = [];
  for (let v = 0; v < welded.length; v += 1) {
    if (welded[v] !== v || (body.position[v * 3 + 1] ?? 0) < neck + HEAD_OVER) continue;
    out[v] = 1;
    stack.push(v);
  }
  for (let v = stack.pop(); v !== undefined; v = stack.pop())
    for (const other of links[v] ?? []) {
      if (out[other] === 1 || dressed[other] === 1) continue;
      const x = body.position[other * 3] ?? 0;
      const y = body.position[other * 3 + 1] ?? 0;
      const z = body.position[other * 3 + 2] ?? 0;
      if (y < neck - NECK_FROM) continue;
      grid.nearest(x, y, z);
      const low = y < neck - 0.02;
      const about = Math.hypot(x - at[0], z - at[2]) < RUFF_FROM;
      /* A bare throat or a nape that his trunk moves is under a shirt, whichever way it faces. */
      if (
        low &&
        about &&
        grid.distance < SHOULDER_NEAR &&
        OWN.has(body.joints[joint[other] ?? 0] ?? '')
      )
        continue;
      if (
        about &&
        y < neck + RUFF_OVER &&
        grid.distance < SHOULDER_NEAR &&
        !grid.rim &&
        facing(normal, other, grid) > 0.3
      )
        continue;
      out[other] = 1;
      stack.push(other);
    }
  return out;
}

interface Collar {
  /** Where a point of his own collar goes: inside the garment's, under its edge. */
  within: (x: number, y: number, z: number, to: Float32Array) => void;
  /** Whether a point is on the foot of his neck: under the edge of the collar and close about it. */
  throat: (x: number, y: number, z: number) => boolean;
}

/** The garment's collar as it stands round his neck: how wide it is each way, and how high. */
function collarOf(body: SkinnedSurface, cloth: ClothSurface): Collar | null {
  const neck = jointAt(body, 'Neck');
  if (neck === null) return null;
  const wide = new Float32Array(SIDES).fill(Infinity);
  const high = new Float32Array(SIDES).fill(-Infinity);
  const side = (x: number, z: number): number =>
    Math.floor(((Math.atan2(z - neck[2], x - neck[0]) / (2 * Math.PI) + 1) % 1) * SIDES) % SIDES;
  for (const v of new Set(Array.from(cloth.index))) {
    const x = cloth.position[v * 3] ?? 0;
    const y = cloth.position[v * 3 + 1] ?? 0;
    const z = cloth.position[v * 3 + 2] ?? 0;
    const far = Math.hypot(x - neck[0], z - neck[2]);
    if (y < neck[1] - NECK_FROM || far > 0.3) continue;
    const s = side(x, z);
    wide[s] = Math.min(wide[s] ?? Infinity, far);
    high[s] = Math.max(high[s] ?? -Infinity, y);
  }
  const known = wide.filter((far) => far < Infinity);
  if (known.length === 0) return null;
  const least = Math.min(...known);
  return {
    throat: (x, y, z) => {
      const s = side(x, z);
      const far = Math.hypot(x - neck[0], z - neck[2]);
      return y < (high[s] ?? -Infinity) && far < (wide[s] ?? Infinity) + THROAT_OVER;
    },
    within: (x, y, z, to) => {
      const s = side(x, z);
      const far = Math.hypot(x - neck[0], z - neck[2]);
      const most = COLLAR_IN * ((wide[s] ?? Infinity) < Infinity ? (wide[s] ?? least) : least);
      const share = far > 0 ? Math.min(1, most / far) : 1;
      const top = (high[s] ?? -Infinity) > -Infinity ? (high[s] ?? neck[1]) : neck[1];
      to[0] = neck[0] + (x - neck[0]) * share;
      to[1] = Math.min(y, top - COLLAR_UNDER);
      to[2] = neck[2] + (z - neck[2]) * share;
    },
  };
}

/**
 * His tail: from what reaches far out behind him, back along his own fur as
 * far as the seat it comes out of. The rigging gave it to a thigh or a calf
 * as often as to the hips.
 */
function tailOf(
  body: SkinnedSurface,
  welded: Uint32Array,
  links: readonly number[][],
  dressed: Uint8Array,
  normal: Float32Array,
  grid: ClothGrid,
): Uint8Array {
  let legBack = Infinity;
  body.joints.forEach((name, j) => {
    if (LEG.test(name)) legBack = Math.min(legBack, body.jointPosition[j * 3 + 2] ?? 0);
  });
  const top = (jointAt(body, 'Hips')?.[1] ?? Infinity) - TAIL_UNDER_HIPS;
  const out = new Uint8Array(welded.length);
  const stack: number[] = [];
  const back = (v: number): number => legBack - (body.position[v * 3 + 2] ?? 0);
  const waist = jointAt(body, 'Spine1')?.[1] ?? Infinity;
  for (let v = 0; v < welded.length; v += 1) {
    if (welded[v] !== v || dressed[v] === 1 || back(v) < TAIL_CLEAR) continue;
    if ((body.position[v * 3 + 1] ?? 0) > waist) continue;
    out[v] = 1;
    stack.push(v);
  }
  for (let v = stack.pop(); v !== undefined; v = stack.pop())
    for (const other of links[v] ?? []) {
      if (out[other] === 1 || dressed[other] === 1 || back(other) < TAIL_ROOT) continue;
      if ((body.position[other * 3 + 1] ?? 0) > top && back(other) < TAIL_CLEAR) continue;
      grid.nearest(
        body.position[other * 3] ?? 0,
        body.position[other * 3 + 1] ?? 0,
        body.position[other * 3 + 2] ?? 0,
      );
      if (
        back(other) < TAIL_OUT &&
        grid.distance < SEAT_NEAR &&
        !grid.rim &&
        facing(normal, other, grid) > 0.3
      )
        continue;
      out[other] = 1;
      stack.push(other);
    }
  return out;
}

/**
 * What hangs loose on his own clothes (a pass on its cord, a drawstring, a
 * tool pouch) goes with them. A loose piece is one no edge joins to the rest
 * of him; if any of it is under the garment and none of it is his head, paw,
 * foot or tail, it is all under.
 */
function hideLoose(
  state: Uint8Array,
  body: SkinnedSurface,
  links: readonly number[][],
  welded: Uint32Array,
  joint: Uint16Array,
  dressed: Uint8Array,
  tail: Uint8Array,
): void {
  const seen = new Uint8Array(state.length);
  const pieces: number[][] = [];
  for (let start = 0; start < state.length; start += 1) {
    if (welded[start] !== start || seen[start] === 1) continue;
    const piece: number[] = [];
    const stack = [start];
    seen[start] = 1;
    for (let v = stack.pop(); v !== undefined; v = stack.pop()) {
      piece.push(v);
      for (const other of links[v] ?? []) {
        if (seen[other] === 1) continue;
        seen[other] = 1;
        stack.push(other);
      }
    }
    pieces.push(piece);
  }
  const most = Math.max(...pieces.map((piece) => piece.length));
  for (const piece of pieces) {
    if (piece.length === most || piece.length > state.length / 20) continue;
    if (piece.some((v) => tail[v] === 1)) continue;
    const under = piece.filter((v) => state[v] !== OPEN).length;
    const own = piece.every((v) => {
      const name = body.joints[joint[v] ?? 0] ?? '';
      return !HEAD.test(name) && !HAND.test(name) && !FOOT.test(name);
    });
    const worn = piece.filter((v) => dressed[v] === 1).length * 3 > piece.length;
    if ((own && under > 0) || worn) for (const v of piece) state[v] = UNDER;
  }
}
