/**
 * The tail hangs off the hips, not off a leg.
 *
 * The models were rigged by a tool that knows people, and a person has no
 * tail: it gave the tail's fur to whichever thigh was nearest. Standing it
 * does not show. Sat down, the thigh swings forward through a right angle
 * and takes the tail with it, so every seated raccoon had half a metre of
 * tail hanging down through the cushion and out under the floor, which from
 * the front reads as legs going through the sofa (found 21 December). On a
 * walk the tail kicked with one leg.
 *
 * So once per geometry the limbs' share of the tail is handed to the hips:
 * of whatever hangs in one piece with it (`tailPieces`), and round its root,
 * where it is one skin with the seat of him, of what is well behind the
 * legs, blended in over a band so he still creases. The mesh's own space
 * faces +z with +y up, as `furLife.ts` reads it. Shared geometry is changed
 * once however many raccoons wear it.
 *
 * The head has the same trouble one joint up. The tool gave the skin of a
 * big raccoon head to the neck and the shoulders as well, up past the eyes,
 * so a turn or a step sheared the face by up to 14 cm at the muzzle, and
 * glasses that are part of the art slid off it (22 December). From the head
 * joint up it is all head, blended in over the jaw. The ruff hangs below the
 * joint, and the tool had given its hem to the arms, so it is let go of them:
 * held at the top by the head and at the hem by a hanging arm it was
 * pulled out into spikes (`freeRuff`).
 *
 * The armpits are `armpitWeights.ts`.
 *
 * Cloth lifted off a raccoon has the same faults the other way about: the
 * collar carries some of the head and nods with it. A collar sits on the
 * shoulders, so cloth hands the head's and the neck's share to the chest.
 */

import { closeHoles } from './closeHoles.ts';
import {
  BufferAttribute,
  Matrix4,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Object3D,
  type TypedArray,
} from 'three';
import { easeArmpits } from './armpitWeights.ts';
import { slimBody } from './slimBody.ts';

/** Behind the leg bones by these shares of his height the fur is leg, and tail. */
const TAIL_FROM = 0.085;
const TAIL_FULL = 0.125;
/** Over the ankle by this share of his height before any of it is tail: a heel never is. */
const HEEL_CLEAR = 0.05;
/** Further behind than this no heel reaches: a tail that lies on the floor. */
const PAST_HEEL = 0.17;

const LEG_BONE = /(UpLeg|Leg|Foot|ToeBase|Toe_End)$/;
/** Some tails were given to the arm that hung nearest, too. */
const ARM_BONE = /(Shoulder|Arm|Hand\w*)$/;
/**
 * Where he is cut across to see what hangs under, as shares of the way from
 * the knee up to the hips. At one or other of them every tail is free.
 */
const TAIL_CUTS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
/** Under the highest cut that finds one, by this share of his height, the pieces have the whole say. */
const CUT_BLEND = 0.16;
/** A piece that goes back this share of the way to the last of him is his tail. */
const TAIL_REACH = 0.6;
/** And one that comes this far round in front of his hips, by his height, is an apron or a leg. */
const ROUND_FRONT = 0.04;
/** Points of a mesh this close are one point split for its texture, in the mesh's own units. */
const SAME = 1e-4;
/** Over the hips by this share of his height it is his back, not a tail. */
const BACK_FROM = 0.1;

/** All head by this share of his height over the head joint. */
const HEAD_FULL = 0.045;
/** A raised paw is never head. */
const PAW_BONE = /(Arm|Hand\w*)$/;

/**
 * Skin the head holds this much of, against what an arm does, is ruff and
 * lets go of the arm. Less, and the change of hands is squeezed into one row
 * of a coarse ruff and pulls there instead.
 */
const RUFF_FULL = 0.4;

/** What is left to do to each skin that has been started on. */
const mending = new WeakMap<BufferGeometry, (() => void)[]>();

/** How sure it is that each point is tail, by where it hangs: `tailPieces`. */
const tails = new WeakMap<BufferGeometry, Float32Array>();

/** How surely a point of a mended mesh hangs with the tail, 0 to 1; nought where it is not known. */
export function hangsWithTail(geometry: BufferGeometry, point: number): number {
  return tails.get(geometry)?.[point] ?? 0;
}

function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * Where a bone stood at bind time, in the mesh's own space. Through the bind
 * matrix itself: `bindMatrixInverse` follows the mesh about the world, and
 * the files lie on their backs until their node turns them, so read through
 * that the hips came out in the chest and no tail was ever found.
 */
export function bindPlace(mesh: SkinnedMesh, name: RegExp): Vector3 | null {
  const index = mesh.skeleton.bones.findIndex((bone) => name.test(bone.name.replace(/:/g, '')));
  const inverse = mesh.skeleton.boneInverses[index];
  if (index < 0 || inverse === undefined) return null;
  const world = new Matrix4().copy(inverse).invert();
  return new Vector3()
    .setFromMatrixPosition(world)
    .applyMatrix4(new Matrix4().copy(mesh.bindMatrix).invert());
}

/**
 * Gives the head what an arm was given of the ruff.
 *
 * The bodies were modelled with their arms out, the ruff lying along the
 * shoulder, and its hem was shared between the head and the upper arm. With
 * the top of the same fur given to the head outright (`steadyHead`), an arm
 * at his side drew the hem down after it: spikes under both cheeks, 7.5% of
 * the Shopkeeper's height too long as he walked (found 22 December).
 */
function freeRuff({ geometry, skeleton }: SkinnedMesh): void {
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const headIndex = names.findIndex((name) => /Head$/.test(name));
  if (headIndex < 0) return;
  const isArm = names.map((name) => PAW_BONE.test(name));
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  for (let i = 0; i < weights.count; i += 1) {
    let own = -1;
    let arm = 0;
    for (let s = 0; s < 4; s += 1) {
      const joint = joints.getComponent(i, s);
      const weight = weights.getComponent(i, s);
      if (isArm[joint] === true) arm += weight;
      if (joint === headIndex && weight > 0) own = s;
    }
    if (own < 0 || arm <= 0) continue;
    const head = weights.getComponent(i, own);
    const share = smooth(0, RUFF_FULL, head / (head + arm));
    for (let s = 0; s < 4; s += 1) {
      if (isArm[joints.getComponent(i, s)] === true)
        weights.setComponent(i, s, weights.getComponent(i, s) * (1 - share));
    }
    weights.setComponent(i, own, head + arm * share);
  }
}

/** Gives the head joint everything above it, whoever the rigger gave it to. */
function steadyHead(mesh: SkinnedMesh, tall: number): void {
  const { geometry, skeleton } = mesh;
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const headIndex = names.findIndex((name) => /Head$/.test(name));
  const head = bindPlace(mesh, /Head$/);
  if (headIndex < 0 || head === null) return;
  const full = HEAD_FULL * tall;
  const position = geometry.getAttribute('position');
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  for (let i = 0; i < position.count; i += 1) {
    const share = smooth(head.y, head.y + full, position.getY(i));
    if (share <= 0) continue;
    let paw = 0;
    let slot = 0;
    for (let s = 0; s < 4; s += 1) {
      const name = names[joints.getComponent(i, s)] ?? '';
      if (PAW_BONE.test(name)) paw += weights.getComponent(i, s);
      if (weights.getComponent(i, s) < weights.getComponent(i, slot)) slot = s;
    }
    if (paw > 0.5) continue;
    for (let s = 0; s < 4; s += 1) if (joints.getComponent(i, s) === headIndex) slot = s;
    /* A slot taken from another joint brings no weight of its own to the head. */
    const own = joints.getComponent(i, slot) === headIndex ? weights.getComponent(i, slot) : 0;
    let others = 0;
    for (let s = 0; s < 4; s += 1) if (s !== slot) others += weights.getComponent(i, s);
    if (others + own <= 0) continue;
    const keep = (1 - share) / (others + own);
    for (let s = 0; s < 4; s += 1) {
      if (s !== slot) weights.setComponent(i, s, weights.getComponent(i, s) * keep);
    }
    joints.setComponent(i, slot, headIndex);
    weights.setComponent(i, slot, own * keep + share);
  }
}

/** Gives the chest whatever of a collar was given to the head and the neck. */
function settleCollar({ geometry, skeleton }: SkinnedMesh): void {
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const chest = names.findIndex((name) => /Spine2$/.test(name));
  if (chest < 0) return;
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  for (let i = 0; i < weights.count; i += 1) {
    for (let s = 0; s < 4; s += 1) {
      /* Two slots on one joint add up in the shader, so the weight can stay where it is. */
      if (/(Neck|Head|HeadTop_End|headfront)$/.test(names[joints.getComponent(i, s)] ?? ''))
        joints.setComponent(i, s, chest);
    }
  }
}

const FOOT_BONE = /(Leg|Foot|ToeBase|Toe_End)$/;

/**
 * Cuts the web between his feet. Two of the models (the Boss, the Boss Lady)
 * were scanned with their ankles touching and came out as one piece there,
 * so a strip of skin stretched from foot to foot on every step. Where faces
 * join one lower leg to the other each is drawn back to its own foot and
 * closes the hole there, and a point pulled by both feet is given to the one
 * it stands on.
 */
function partFeet({ geometry, skeleton }: SkinnedMesh): void {
  const index = geometry.index;
  if (index === null) return;
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const sides = names.map((name) =>
    FOOT_BONE.test(name) && !/UpLeg$/.test(name) ? (/Left/.test(name) ? 1 : 2) : 0,
  );
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  const share = (vertex: number, side: number): number => {
    let sum = 0;
    for (let s = 0; s < 4; s += 1) {
      if (sides[joints.getComponent(vertex, s)] === side) sum += weights.getComponent(vertex, s);
    }
    return sum;
  };
  const web: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (corners.some((v) => share(v, 1) > 0.5) && corners.some((v) => share(v, 2) > 0.5)) {
      web.push(i);
    }
  }
  if (web.length === 0) return;
  for (let v = 0; v < weights.count; v += 1) {
    const left = share(v, 1);
    const right = share(v, 2);
    const lost = Math.min(left, right);
    if (lost <= 0) continue;
    const gone = left < right ? 1 : 2;
    const keep = (left + right) / Math.max(left, right);
    for (let s = 0; s < 4; s += 1) {
      const side = sides[joints.getComponent(v, s)];
      if (side === gone) weights.setComponent(v, s, 0);
      else if (side !== 0) weights.setComponent(v, s, weights.getComponent(v, s) * keep);
    }
  }
  const patches: Patch[] = [];
  /** The first corner met on each foot: where that foot's patch is drawn together. */
  const middles: (number | undefined)[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const left = corners.map((v) => share(v, 1) > 0.25);
    if (!left.some(Boolean) || !corners.some((v) => share(v, 2) > 0.25)) continue;
    /* Two corners on one foot and one on the other: the one is the odd one out. */
    const mostly = left.filter(Boolean).length >= 2;
    const odd = left.indexOf(!mostly);
    const beside = corners[(odd + 1) % 3] ?? 0;
    const middle = (middles[mostly ? 1 : 2] ??= beside);
    patches.push({ corner: i + odd, beside, middle });
  }
  patchSkin(geometry, index, patches);
}

/** One corner of a face let go of the other foot, and what it becomes. */
interface Patch {
  /** Its place in the index. */
  readonly corner: number;
  /** The vertex it takes its colour from. */
  readonly beside: number;
  /** The vertex it sits on and moves with. */
  readonly middle: number;
}

/** What says where a vertex is and which bones move it; the rest is how it looks. */
const PLACE = /^(position|skinIndex|skinWeight)$/;

/**
 * Closes the hole each foot is left with. Every face that ran between them
 * keeps its edge on its own foot and has its third corner drawn in to one
 * middle, on a vertex of its own so the colour beside it carries on across.
 */
function patchSkin(
  geometry: BufferGeometry,
  index: BufferAttribute,
  patches: readonly Patch[],
): void {
  const count = geometry.getAttribute('position').count;
  for (const [name, from] of Object.entries(geometry.attributes)) {
    const size = from.itemSize;
    const Values = from.array.constructor as new (length: number) => TypedArray;
    const grown = new BufferAttribute(
      new Values((count + patches.length) * size),
      size,
      from.normalized,
    );
    const copy = (to: number, vertex: number): void => {
      for (let c = 0; c < size; c += 1) grown.setComponent(to, c, from.getComponent(vertex, c));
    };
    for (let v = 0; v < count; v += 1) copy(v, v);
    patches.forEach((patch, i) => {
      copy(count + i, PLACE.test(name) ? patch.middle : patch.beside);
    });
    geometry.setAttribute(name, grown);
  }
  patches.forEach((patch, i) => {
    index.setX(patch.corner, count + i);
  });
  index.needsUpdate = true;
}

/** How far back anything of him under `top` goes. */
function lastOf(position: ReturnType<BufferGeometry['getAttribute']>, top: number): number {
  let last = Infinity;
  for (let i = 0; i < position.count; i += 1)
    if (position.getY(i) <= top) last = Math.min(last, position.getZ(i));
  return last;
}

/**
 * Which points hang in one piece with the tail, and the highest cut that
 * found it (none: minus infinity, and nothing is known).
 *
 * How far back a point is does not say: the near side of a tail lies as close
 * to the leg as the calf does, and left with the leg it was drawn out of the
 * Nurse's tail in spikes at every step (found 22 December). But under its
 * root a tail is a skin of its own. So he is cut across at a few heights, and
 * a piece that hangs under the cut, goes about as far back as he does and
 * never comes round to his front is tail, all of it, and so is any loose tuft
 * wholly behind his legs.
 */
function tailPieces(
  { geometry }: SkinnedMesh,
  height: number,
  hips: Vector3,
  knee: Vector3,
): { readonly isTail: Uint8Array; readonly top: number } {
  const position = geometry.getAttribute('position');
  const count = position.count;
  let highest = -Infinity;
  const isTail = new Uint8Array(count);
  const { index } = geometry;
  if (index === null) return { isTail, top: highest };
  /* Points split at a texture's seam are one, or the seam would cut him too. */
  const first = new Map<string, number>();
  const same = Int32Array.from({ length: count }, (_, i) => {
    if (position.getY(i) > hips.y) return i;
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((v) => Math.round(v / SAME))
      .join();
    const at = first.get(key) ?? i;
    first.set(key, at);
    return at;
  });
  const back = Math.min(hips.z, knee.z);
  const past = back - PAST_HEEL * height;
  /* A tail goes about as far back as anything on him does; the back of an apron does not. */
  const far = Math.min(past, back - TAIL_REACH * (back - lastOf(position, hips.y)));
  const above = Int32Array.from({ length: count }, (_, i) => i);
  const rootOf = (point: number): number => {
    let at = point;
    while (above[at] !== at) {
      above[at] = above[above[at] ?? at] ?? at;
      at = above[at] ?? at;
    }
    return at;
  };
  /* From the lowest cut up, so each face is joined on once, at the first it hangs under. */
  const tops = TAIL_CUTS.map((cut) => knee.y + cut * (hips.y - knee.y));
  const faces = tops.map((): number[] => []);
  for (let i = 0; i < index.count; i += 3) {
    const highestOf = Math.max(
      position.getY(index.getX(i)),
      position.getY(index.getX(i + 1)),
      position.getY(index.getX(i + 2)),
    );
    faces[tops.findIndex((top) => highestOf <= top)]?.push(i);
  }
  const below = Array.from({ length: count }, (_, i) => i).filter(
    (i) => position.getY(i) <= hips.y,
  );
  tops.forEach((top, level) => {
    for (const i of faces[level] ?? []) {
      const a = same[index.getX(i)] ?? 0;
      const b = same[index.getX(i + 1)] ?? 0;
      const c = same[index.getX(i + 2)] ?? 0;
      above[rootOf(a)] = rootOf(b);
      above[rootOf(b)] = rootOf(c);
    }
    /* How far each piece comes forward, and how far back it goes. */
    const front = new Float32Array(count).fill(-Infinity);
    const end = new Float32Array(count).fill(Infinity);
    const under = below.filter((i) => position.getY(i) <= top);
    for (const i of under) {
      const root = rootOf(same[i] ?? i);
      front[root] = Math.max(front[root] ?? 0, position.getZ(i));
      end[root] = Math.min(end[root] ?? 0, position.getZ(i));
    }
    for (const i of under) {
      const root = rootOf(same[i] ?? i);
      const to = end[root] ?? 0;
      const from = front[root] ?? 0;
      const tuft = to < past && from < back - TAIL_FROM * height;
      const whole = to < far && from < hips.z + ROUND_FRONT * height;
      if (!tuft && !whole) continue;
      isTail[i] = 1;
      highest = top;
    }
  });
  return { isTail, top: highest };
}

function hangTail(mesh: SkinnedMesh, height: number): void {
  const { geometry, skeleton } = mesh;
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const hipsIndex = names.findIndex((name) => /Hips$/.test(name));
  const hips = bindPlace(mesh, /Hips$/);
  const knee = bindPlace(mesh, /LeftLeg$/);
  const ankle = bindPlace(mesh, /LeftFoot$/);
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  if (hipsIndex < 0 || hips === null || knee === null || ankle === null) return;
  const position = geometry.getAttribute('position');
  const limbs = new Set(
    names.flatMap((name, i) => (LEG_BONE.test(name) || ARM_BONE.test(name) ? [i] : [])),
  );
  const back = Math.min(hips.z, knee.z);
  const { isTail, top } = tailPieces(mesh, height, hips, knee);
  const sure = new Float32Array(position.count);
  tails.set(geometry, sure);
  for (let i = 0; i < position.count; i += 1) {
    const behind = back - position.getZ(i);
    const byDepth =
      smooth(TAIL_FROM * height, TAIL_FULL * height, behind) *
      Math.max(
        smooth(ankle.y, ankle.y + HEEL_CLEAR * height, position.getY(i)),
        smooth(PAST_HEEL * height, (PAST_HEEL + HEEL_CLEAR) * height, behind),
      ) *
      (1 - smooth(hips.y + BACK_FROM * height, hips.y + 2 * BACK_FROM * height, position.getY(i)));
    /* Under a cut it is known which skin is tail; over it, only how far back it is. */
    const known = smooth(0, CUT_BLEND * height, top - position.getY(i));
    const hangs = isTail[i] ?? 0;
    sure[i] = hangs * known;
    const share = byDepth + (hangs - byDepth) * known;
    if (share <= 0) continue;
    let given = 0;
    let slot = 0;
    let least = Infinity;
    let own = -1;
    for (let s = 0; s < 4; s += 1) {
      const joint = joints.getComponent(i, s);
      const weight = weights.getComponent(i, s);
      if (joint === hipsIndex && weight > 0) own = s;
      if (limbs.has(joint) && weight > 0) {
        given += weight * share;
        weights.setComponent(i, s, weight * (1 - share));
      }
      const left = weights.getComponent(i, s);
      if (left < least) {
        least = left;
        slot = s;
      }
    }
    if (given <= 0) continue;
    if (own >= 0) weights.setComponent(i, own, weights.getComponent(i, own) + given);
    else {
      /* The hips take the emptiest of the four slots, and the little that was in it. */
      joints.setComponent(i, slot, hipsIndex);
      weights.setComponent(i, slot, given + least);
    }
  }
}

/**
 * Puts one skinned mesh's weights on the right joints, once per geometry.
 *
 * Needs only the rig's joint names, so it serves a worn mesh as well as a
 * body. `tall` is the height of the body it is on, in the mesh's own space:
 * a body measures itself, and cloth has to be told, since a jacket is not as
 * tall as whoever is in it. `caps` are the points of the sheets that close its
 * neck, cuffs and hems: they lie inside the cloth and must not be drawn out
 * of it with a lifted arm.
 */
export function mendSkin(mesh: SkinnedMesh, of: 'body'): void;
export function mendSkin(
  mesh: SkinnedMesh,
  of: 'cloth',
  tall: number,
  caps?: Iterable<number>,
): void;
export function mendSkin(
  mesh: SkinnedMesh,
  of: 'body' | 'cloth',
  tall?: number,
  caps?: Iterable<number>,
): void {
  const jobs = mendingOf(mesh, of, tall, caps);
  while (jobs.length > 0) jobs.shift()?.();
}

/**
 * One job of a body's mending, for whoever has a frame to keep (`bodyReady.ts`):
 * false when there was none left. Anybody who needs the skin before the last
 * of them calls `mendSkin`, which does the rest there and then.
 */
export function mendSome(mesh: SkinnedMesh): boolean {
  const job = mendingOf(mesh, 'body').shift();
  job?.();
  return job !== undefined;
}

/** What is left to do to this mesh's skin, in order. A geometry has it done once, whoever wears it. */
function mendingOf(
  mesh: SkinnedMesh,
  of: 'body' | 'cloth',
  tall?: number,
  caps?: Iterable<number>,
): (() => void)[] {
  const { geometry } = mesh;
  const known = mending.get(geometry);
  if (known !== undefined) return known;
  const jobs: (() => void)[] = [];
  mending.set(geometry, jobs);
  if (!geometry.hasAttribute('skinWeight') || !geometry.hasAttribute('skinIndex')) return jobs;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const height = tall ?? (box === null ? 0 : box.max.y - box.min.y);
  if (!(height > 0)) return jobs;
  jobs.push(
    () => {
      if (of === 'body') steadyHead(mesh, height);
      else settleCollar(mesh);
    },
    () => {
      hangTail(mesh, height);
    },
  );
  if (of === 'body')
    jobs.push(() => {
      partFeet(mesh);
    });
  /* After the feet: closing them gives the mesh new vertices. */
  jobs.push(() => {
    easeArmpits(mesh, height, caps);
  });
  /* After the armpits, which are eased as they would be without it. */
  jobs.push(() => {
    if (of === 'body') freeRuff(mesh);
    if (of === 'body') closeHoles(geometry);
    geometry.getAttribute('skinWeight').needsUpdate = true;
    geometry.getAttribute('skinIndex').needsUpdate = true;
  });
  /* Last, with every point on the bone it belongs to. Cloth is cut to him as it is fitted. */
  if (of === 'body')
    jobs.push(() => {
      slimBody(mesh, height);
    });
  return jobs;
}

/** Hangs every skinned mesh's tail off its hips and its head off its head joint. Safe to call again. */
export function mendWeights(root: Object3D): void {
  root.traverse((node) => {
    if (node instanceof SkinnedMesh) mendSkin(node as SkinnedMesh, 'body');
  });
}
