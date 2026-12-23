/**
 * A sleeve that lifts without dragging the shirt up with it.
 *
 * The rigging tool passes a raccoon's side from his arm to his body across
 * one row of triangles under the armpit: three quarters arm at one point,
 * all body at the next. With his arms down nobody sees it. With a paw at
 * his mouth that one row was pulled out by up to 28 cm, a pointed flap of
 * shirt from his waist to his elbow (found 22 December, on all twenty).
 *
 * So where the arm's share falls that fast, each point's joints are
 * averaged with its neighbours', a few rounds, and only there: the same
 * pull is shared by all the cloth between. Nothing moves in the pose he
 * was modelled in.
 */

import {
  Box3,
  Vector3,
  type BufferAttribute,
  type InterleavedBufferAttribute,
  type SkinnedMesh,
} from 'three';

/** An edge the arm's share falls across by this much is where it tears. */
const STEEP = 0.22;
/** How far the pull is shared out to each side of it, as a share of his height. */
const SPREAD = 0.06;
/** The most rounds of averaging, however fine the mesh. */
const MOST_ROUNDS = 40;
const ARM_BONE = /(Left|Right)(Arm|ForeArm|Hand\w*)$/;
/** What is not between an arm and a body: a face, a lap, a tail. These keep their own. */
const KEPT_BONE = /(Head\w*|headfront|Neck|UpLeg|Leg|Foot|ToeBase|Toe_End)$/;
/** With more than this much of such a joint a point is left alone. */
const KEPT_SHARE = 0.15;
/** Points of a mesh this close are one point split for its texture, in the mesh's own units. */
const SAME = 1e-4;

/** The joints of every point of a patch of skin, flat: `joints` across, points down. */
interface Patch {
  /** The mesh's own points, each standing with its twins split off for the texture. */
  readonly members: readonly (readonly number[])[];
  /** Which patch point each of the mesh's points is, or -1. */
  readonly of: Int32Array;
  /** Each point's neighbours, end to end, and where each point's begin. */
  readonly near: Int32Array;
  readonly starts: Int32Array;
}

/**
 * `height` is his, in the mesh's own space.
 *
 * Runs once a model as it loads, so it looks at the whole skin only to find
 * the tears, and works on nothing but the cloth round them. `still` are points
 * that keep what they have: the sheet that closes a collar lies between the
 * two arms and is neither's.
 */
export function easeArmpits(
  { geometry, skeleton }: SkinnedMesh,
  height: number,
  still: Iterable<number> = [],
): void {
  const index = geometry.getIndex();
  if (index === null) return;
  const position = geometry.getAttribute('position');
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const isArm = names.map((name) => ARM_BONE.test(name));
  const isKept = names.map((name) => KEPT_BONE.test(name));

  const count = position.count;
  const arm = new Float32Array(count);
  const kept = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    let held = 0;
    for (let s = 0; s < 4; s += 1) {
      const joint = joints.getComponent(i, s);
      const weight = weights.getComponent(i, s);
      if (isArm[joint] === true) arm[i] = (arm[i] ?? 0) + weight;
      if (isKept[joint] === true) held += weight;
    }
    if (held > KEPT_SHARE) kept[i] = 1;
  }
  for (const point of still) kept[point] = 1;

  /* The edges it tears along, their length, and the boxes they lie in: one each side of him. */
  const reach = 2.5 * SPREAD * height;
  const boxes = [new Box3(), new Box3()] as const;
  const torn = new Uint8Array(count);
  const p = new Vector3();
  const q = new Vector3();
  let long = 0;
  let edges = 0;
  for (let i = 0; i < index.count; i += 3) {
    for (let k = 0; k < 3; k += 1) {
      const a = index.getX(i + k);
      const b = index.getX(i + ((k + 1) % 3));
      if (Math.abs((arm[a] ?? 0) - (arm[b] ?? 0)) <= STEEP) continue;
      if (kept[a] === 1 || kept[b] === 1) continue;
      torn[a] = 1;
      torn[b] = 1;
      p.fromBufferAttribute(position, a);
      q.fromBufferAttribute(position, b);
      long += p.distanceTo(q);
      edges += 1;
      boxes[p.x < 0 ? 0 : 1].expandByPoint(p).expandByPoint(q);
    }
  }
  if (edges === 0) return;
  /* In rows of this mesh's own cloth: a far level has few and long ones. */
  const rows = (SPREAD * height) / (long / edges);
  const rounds = Math.min(MOST_ROUNDS, Math.ceil(4 * rows * rows));

  for (const box of boxes) box.expandByScalar(reach);
  const patch = patchOf(position, index, (point) => boxes.some((box) => box.containsPoint(point)));
  const { members, of, near, starts } = patch;
  const points = members.length;

  /* Outwards from the tears, a row at a time. */
  const eased = new Uint8Array(points);
  let edge: number[] = [];
  const take = (at: number): void => {
    if (eased[at] === 1) return;
    eased[at] = 1;
    edge.push(at);
  };
  const isKeptPoint = members.map((all) => all.some((v) => kept[v] === 1));
  torn.forEach((is, v) => {
    const at = of[v] ?? -1;
    if (is === 1 && at >= 0 && isKeptPoint[at] !== true) take(at);
  });
  const order = [...edge];
  for (let row = 0; row < 2 * rows; row += 1) {
    const from = edge;
    edge = [];
    for (const at of from)
      for (let n = starts[at] ?? 0; n < (starts[at + 1] ?? 0); n += 1) {
        const next = near[n] ?? 0;
        if (isKeptPoint[next] !== true) take(next);
      }
    order.push(...edge);
  }

  /* Only the joints this patch hangs on, packed. */
  const packed = new Map<number, number>();
  for (const all of members)
    for (let s = 0; s < 4; s += 1) {
      const joint = joints.getComponent(all[0] ?? 0, s);
      if (weights.getComponent(all[0] ?? 0, s) > 0 && !packed.has(joint))
        packed.set(joint, packed.size);
    }
  const wide = packed.size;
  const packedJoints = [...packed.keys()];
  let now = new Float32Array(points * wide);
  members.forEach((all, at) => {
    for (let s = 0; s < 4; s += 1) {
      const slot = packed.get(joints.getComponent(all[0] ?? 0, s));
      if (slot !== undefined)
        now[at * wide + slot] = (now[at * wide + slot] ?? 0) + weights.getComponent(all[0] ?? 0, s);
    }
  });
  let after = now.slice();
  for (let round = 0; round < rounds; round += 1) {
    for (const at of order) {
      const begin = starts[at] ?? 0;
      const end = starts[at + 1] ?? 0;
      const share = 0.5 / Math.max(1, end - begin);
      for (let j = 0; j < wide; j += 1) {
        let sum = 0;
        for (let n = begin; n < end; n += 1) sum += now[(near[n] ?? 0) * wide + j] ?? 0;
        after[at * wide + j] = (now[at * wide + j] ?? 0) * 0.5 + sum * share;
      }
    }
    [now, after] = [after, now];
  }

  for (const at of order) {
    const most = packedJoints
      .map((joint, j) => [joint, now[at * wide + j] ?? 0] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const sum = most.reduce((all, [, weight]) => all + weight, 0);
    if (sum <= 0) continue;
    for (const vertex of members[at] ?? []) {
      for (let s = 0; s < 4; s += 1) {
        const [joint, weight] = most[s] ?? [0, 0];
        joints.setComponent(vertex, s, joint);
        weights.setComponent(vertex, s, weight / sum);
      }
    }
  }
}

/** The points of a mesh `inside` says yes to, twins made one, and who is joined to whom. */
function patchOf(
  position: BufferAttribute | InterleavedBufferAttribute,
  index: BufferAttribute,
  inside: (point: Vector3) => boolean,
): Patch {
  /* Points split at a seam are one, or the seam would open. */
  const byPlace = new Map<string, number>();
  const members: number[][] = [];
  const of = new Int32Array(position.count).fill(-1);
  const point = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    if (!inside(point.fromBufferAttribute(position, i))) continue;
    const key = `${Math.round(point.x / SAME)},${Math.round(point.y / SAME)},${Math.round(point.z / SAME)}`;
    let at = byPlace.get(key);
    if (at === undefined) {
      at = members.length;
      byPlace.set(key, at);
      members.push([]);
    }
    of[i] = at;
    members[at]?.push(i);
  }
  const joined = members.map((): number[] => []);
  const join = (a: number, b: number): void => {
    const own = joined[a];
    if (own !== undefined && a !== b && !own.includes(b)) own.push(b);
  };
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [of[index.getX(i)], of[index.getX(i + 1)], of[index.getX(i + 2)]];
    if (a === undefined || b === undefined || c === undefined || a < 0 || b < 0 || c < 0) continue;
    join(a, b);
    join(a, c);
    join(b, a);
    join(b, c);
    join(c, a);
    join(c, b);
  }
  const starts = new Int32Array(members.length + 1);
  joined.forEach((own, at) => {
    starts[at + 1] = (starts[at] ?? 0) + own.length;
  });
  return { members, of, near: Int32Array.from(joined.flat()), starts };
}
