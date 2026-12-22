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

import type { SkinnedMesh } from 'three';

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

/** `height` is his, in the mesh's own space. */
export function easeArmpits(mesh: SkinnedMesh, height: number): void {
  const { geometry, skeleton } = mesh;
  const index = geometry.getIndex();
  if (index === null) return;
  const position = geometry.getAttribute('position');
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  const isArm = skeleton.bones.map((bone) => ARM_BONE.test(bone.name.replace(/:/g, '')));

  const isKept = skeleton.bones.map((bone) => KEPT_BONE.test(bone.name.replace(/:/g, '')));

  /* Points split at a seam are one, or the seam would open. */
  const byPlace = new Map<string, number>();
  const one = new Int32Array(position.count);
  const members: number[][] = [];
  for (let i = 0; i < position.count; i += 1) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((v) => Math.round(v / SAME))
      .join();
    let at = byPlace.get(key);
    if (at === undefined) {
      at = members.length;
      byPlace.set(key, at);
      members.push([]);
    }
    one[i] = at;
    members[at]?.push(i);
  }
  const near = members.map(() => new Set<number>());
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => one[index.getX(i + k)] ?? 0) as [number, number, number];
    near[a]?.add(b).add(c);
    near[b]?.add(a).add(c);
    near[c]?.add(a).add(b);
  }

  /* Each point's joints, and how much of it is arm. */
  let shares = members.map((all) => {
    const own = new Map<number, number>();
    const first = all[0] ?? 0;
    for (let s = 0; s < 4; s += 1) {
      const weight = weights.getComponent(first, s);
      const joint = joints.getComponent(first, s);
      if (weight > 0) own.set(joint, (own.get(joint) ?? 0) + weight);
    }
    return own;
  });
  const arm = shares.map((own) => {
    let sum = 0;
    for (const [joint, weight] of own) if (isArm[joint] === true) sum += weight;
    return sum;
  });

  const kept = shares.map((own) => {
    let sum = 0;
    for (const [joint, weight] of own) if (isKept[joint] === true) sum += weight;
    return sum > KEPT_SHARE;
  });

  let edge = new Set<number>();
  let long = 0;
  let count = 0;
  near.forEach((others, i) => {
    for (const j of others) {
      if (Math.abs((arm[i] ?? 0) - (arm[j] ?? 0)) <= STEEP) continue;
      if (kept[i] === true || kept[j] === true) continue;
      edge.add(i).add(j);
      const [p, q] = [members[i]?.[0] ?? 0, members[j]?.[0] ?? 0];
      long += Math.hypot(
        position.getX(p) - position.getX(q),
        position.getY(p) - position.getY(q),
        position.getZ(p) - position.getZ(q),
      );
      count += 1;
    }
  });
  if (count === 0) return;
  /* In rows of this mesh's own cloth: a far level has few and long ones. */
  const rows = (SPREAD * height) / (long / count);
  const rounds = Math.min(MOST_ROUNDS, Math.ceil(4 * rows * rows));
  const eased = new Set(edge);
  for (let row = 0; row < 2 * rows; row += 1) {
    const next = new Set<number>();
    for (const i of edge)
      for (const j of near[i] ?? [])
        if (!eased.has(j) && kept[j] !== true) {
          eased.add(j);
          next.add(j);
        }
    edge = next;
  }

  for (let round = 0; round < rounds; round += 1) {
    const after = shares.slice();
    for (const i of eased) {
      const mean = new Map<number, number>();
      const others = near[i] ?? new Set<number>();
      const add = (own: Map<number, number> | undefined, share: number): void => {
        for (const [joint, weight] of own ?? [])
          mean.set(joint, (mean.get(joint) ?? 0) + weight * share);
      };
      add(shares[i], 0.5);
      for (const j of others) add(shares[j], 0.5 / others.size);
      after[i] = mean;
    }
    shares = after;
  }

  for (const i of eased) {
    const most = [...(shares[i] ?? [])].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = most.reduce((all, [, weight]) => all + weight, 0);
    if (sum <= 0) continue;
    for (const vertex of members[i] ?? []) {
      for (let s = 0; s < 4; s += 1) {
        const [joint, weight] = most[s] ?? [0, 0];
        joints.setComponent(vertex, s, joint);
        weights.setComponent(vertex, s, weight / sum);
      }
    }
  }
}
