/**
 * A trouser hem over the wearer's own shoe or paw.
 *
 * The trousers were cut to the shoes of the raccoon they came off. On
 * another's they cut through a high top, or left its heel standing out
 * behind. Near the ankle the cloth is brought out to clear his foot by a
 * little, and where the foot runs on forward it rides up over the instep and
 * breaks there, as a trouser does.
 */

import { weld } from './clothGrid.ts';
import { jointAt, type ClothSurface, type SkinnedSurface } from './liftedReach.ts';

/** How far over the ankle joint a hem is let out from, and under it a foot is measured to. */
const OVER = 0.22;
const UNDER = 0.13;
/** The most a hem is brought out; where the foot is wider still it rides up instead. */
const LET_OUT = 0.05;
/** Behind, over a heel, it may stand out further: nothing there lets it ride up. */
const LET_OUT_BEHIND = 0.12;
const RIDE_UP = 0.13;
/** Clear of the shoe by this. */
const CLEAR = 0.014;
const SIDES = 24;
const STEP = 0.02;
const ROWS = Math.ceil((OVER + UNDER + RIDE_UP) / STEP);

export function drapeHems(
  position: Float32Array,
  cloth: Omit<ClothSurface, 'position'>,
  body: SkinnedSurface,
  clothes: ArrayLike<number> | undefined,
): void {
  for (const side of ['Left', 'Right']) {
    const ankle = jointAt(body, `${side}Foot`);
    if (ankle === null) continue;
    const low = ankle[1] - UNDER;
    const moves = (names: readonly string[], skin: SkinLike, v: number): boolean => {
      let share = 0;
      for (let k = 0; k < 4; k += 1) {
        const name = names[skin.skinIndex[v * 4 + k] ?? 0] ?? '';
        if (name.startsWith(side) && /Leg|Foot|Toe/.test(name))
          share += skin.skinWeight[v * 4 + k] ?? 0;
      }
      return share > 0.5;
    };
    const hem = [...new Set(Array.from(cloth.index))].filter(
      (v) => (position[v * 3 + 1] ?? 0) < ankle[1] + OVER && moves(cloth.joints, cloth, v),
    );
    if (hem.length === 0) continue;
    const top = ankle[1] + OVER;
    centre(position, hem, body, side, ankle, top);
    const middle = [0, 2].map(
      (axis) => hem.reduce((sum, v) => sum + (position[v * 3 + axis] ?? 0), 0) / hem.length,
    );
    const bin = (x: number, z: number): number =>
      Math.floor(
        ((Math.atan2(z - (middle[1] ?? 0), x - (middle[0] ?? 0)) / (2 * Math.PI) + 1) % 1) * SIDES,
      ) % SIDES;

    /* How far his foot reaches each way round, height by height. */
    const reach = new Float32Array(SIDES * ROWS);
    const note = (x: number, y: number, z: number): void => {
      const row = Math.floor((y - low) / STEP);
      if (row < 0 || row >= ROWS) return;
      const at = bin(x, z) * ROWS + row;
      const far = Math.hypot(x - (middle[0] ?? 0), z - (middle[1] ?? 0));
      reach[at] = Math.max(reach[at] ?? 0, far);
    };
    for (let t = 0; t < body.index.length / 3; t += 1) {
      if (clothes?.[t] === 1) continue;
      const c = [0, 1, 2].map((k) => body.index[t * 3 + k] ?? 0);
      if (!c.every((v) => footOf(body, v, side))) continue;
      const p = (k: number, axis: number): number => body.position[(c[k] ?? 0) * 3 + axis] ?? 0;
      for (const [a, b, d] of SPREAD)
        note(
          p(0, 0) * a + p(1, 0) * b + p(2, 0) * d,
          p(0, 1) * a + p(1, 1) * b + p(2, 1) * d,
          p(0, 2) * a + p(1, 2) * b + p(2, 2) * d,
        );
    }
    const footAt = (s: number, y: number): number => {
      const row = Math.max(0, Math.floor((y - low) / STEP));
      let most = 0;
      for (let ds = -1; ds <= 1; ds += 1)
        for (let dr = 0; dr <= 1; dr += 1)
          most = Math.max(most, reach[((s + ds + SIDES) % SIDES) * ROWS + row + dr] ?? 0);
      return most;
    };

    /* The hem as it was cut: how low it hangs and how wide it stands, each way round. */
    const hangs = new Float32Array(SIDES).fill(Infinity);
    const wide = new Float32Array(SIDES);
    for (const v of hem) {
      const x = position[v * 3] ?? 0;
      const y = position[v * 3 + 1] ?? 0;
      const z = position[v * 3 + 2] ?? 0;
      const s = bin(x, z);
      if (y >= (hangs[s] ?? Infinity)) continue;
      hangs[s] = y;
      wide[s] = Math.hypot(x - (middle[0] ?? 0), z - (middle[1] ?? 0));
    }
    if (hangs.every((y) => y === Infinity)) continue;
    /* A side with no corner of the hem on it takes its neighbour's. */
    for (let pass = 0; pass < SIDES; pass += 1)
      for (let s = 0; s < SIDES; s += 1) {
        const before = (s + SIDES - 1) % SIDES;
        if (hangs[s] !== Infinity || hangs[before] === Infinity) continue;
        hangs[s] = hangs[before] ?? 0;
        wide[s] = wide[before] ?? 0;
      }

    /* How far up and out it must go to clear him, as one smooth line round the ankle. */
    const up = new Float32Array(SIDES);
    const out = new Float32Array(SIDES);
    for (let s = 0; s < SIDES; s += 1) {
      const y = hangs[s] ?? 0;
      const far = wide[s] ?? 0;
      const behind = Math.sin(((s + 0.5) / SIDES) * 2 * Math.PI) < -0.5;
      const most = behind ? LET_OUT_BEHIND : LET_OUT;
      let lift = 0;
      while (lift < RIDE_UP && footAt(s, y + lift) + CLEAR > far + most) lift += STEP;
      up[s] = lift;
      out[s] = Math.min(most, Math.max(0, footAt(s, y + lift) + CLEAR - far));
    }
    const rise = eased(up, 1);
    const letOut = eased(out, 2);

    const welded = weld(position);
    const moved = new Map<number, readonly [number, number, number]>();
    for (const v of new Set(hem.map((one) => welded[one] ?? one))) {
      const x = (position[v * 3] ?? 0) - (middle[0] ?? 0);
      const y = position[v * 3 + 1] ?? 0;
      const z = (position[v * 3 + 2] ?? 0) - (middle[1] ?? 0);
      const far = Math.hypot(x, z) || 1e-6;
      const turn = ((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * SIDES - 0.5;
      const down = Math.min(1, Math.max(0, (top - y) / (top - between(hangs, turn) || 1)));
      const share = down * down * (3 - 2 * down);
      const wider = 1 + (between(letOut, turn) * share) / far;
      moved.set(v, [
        (middle[0] ?? 0) + x * wider,
        y + between(rise, turn) * share,
        (middle[1] ?? 0) + z * wider,
      ]);
    }
    /* Everything at the same place goes with it: a seam's other side, and the rim of the hem's dark end. */
    welded.forEach((w, v) => {
      const to = moved.get(w);
      if (to !== undefined) position.set(to, v * 3);
    });
  }
}

/** The most a hem is moved to sit over his ankle. */
const SHIFT = 0.04;
/** His ankle is measured from this far under its joint to this far over it. */
const SHAFT = [-0.02, 0.08] as const;
/** The rig stands an ankle well forward in some shoes: his heel is this far from it, his tail further. */
const SHAFT_WIDE = 0.32;

/**
 * Moves the end of a trouser leg to stand round his own ankle: the raccoon
 * it came off may stand further forward on his feet, and a hem hung there
 * left the wearer's heel outside it.
 */
function centre(
  position: Float32Array,
  hem: readonly number[],
  body: SkinnedSurface,
  side: string,
  ankle: readonly number[],
  top: number,
): void {
  const box = (
    points: Iterable<number>,
    from: ArrayLike<number>,
  ): readonly [number, number] | null => {
    const low = [Infinity, Infinity];
    const high = [-Infinity, -Infinity];
    for (const v of points)
      [0, 2].forEach((axis, i) => {
        low[i] = Math.min(low[i] ?? 0, from[v * 3 + axis] ?? 0);
        high[i] = Math.max(high[i] ?? 0, from[v * 3 + axis] ?? 0);
      });
    if (low[0] === Infinity) return null;
    return [((low[0] ?? 0) + (high[0] ?? 0)) / 2, ((low[1] ?? 0) + (high[1] ?? 0)) / 2];
  };
  const level = (y: number): boolean =>
    y > (ankle[1] ?? 0) - SHAFT[0] && y < (ankle[1] ?? 0) + SHAFT[1];
  const shaft: number[] = [];
  for (let v = 0; v < body.position.length / 3; v += 1) {
    if (!level(body.position[v * 3 + 1] ?? 0) || !footOf(body, v, side, /tLeg$|Foot|Toe/)) continue;
    /* A tail hangs to the ankle too, and the rigging gave some of it to the shin. */
    const off = Math.hypot(
      (body.position[v * 3] ?? 0) - (ankle[0] ?? 0),
      (body.position[v * 3 + 2] ?? 0) - (ankle[2] ?? 0),
    );
    if (off < SHAFT_WIDE) shaft.push(v);
  }
  const his = box(shaft, body.position);
  const cut = box(
    hem.filter((v) => level(position[v * 3 + 1] ?? 0)),
    position,
  );
  if (his === null || cut === null) return;
  const by = [his[0] - cut[0], his[1] - cut[1]].map((d) => Math.min(SHIFT, Math.max(-SHIFT, d)));
  const welded = weld(position);
  const drawn = new Set(hem.map((v) => welded[v] ?? v));
  const y = Float32Array.from({ length: welded.length }, (_, v) => position[v * 3 + 1] ?? 0);
  welded.forEach((w, v) => {
    if (!drawn.has(w)) return;
    const down = Math.min(1, Math.max(0, (top - (y[v] ?? 0)) / (top - (ankle[1] ?? 0))));
    const share = down * down * (3 - 2 * down);
    position[v * 3] = (position[v * 3] ?? 0) + (by[0] ?? 0) * share;
    position[v * 3 + 2] = (position[v * 3 + 2] ?? 0) + (by[1] ?? 0) * share;
  });
}

/**
 * One smooth line from what was asked side by side. Over `reach` sides of two
 * or more it is never less than was asked; a rise takes one, since a hem
 * that rides too high shows the dark inside it.
 */
function eased(asked: Float32Array, reach: number): Float32Array {
  const at = (from: Float32Array, s: number): number => from[(s + SIDES) % SIDES] ?? 0;
  const most = asked.map((_, s) => {
    let top = 0;
    for (let d = -reach; d <= reach; d += 1) top = Math.max(top, at(asked, s + d));
    return top;
  });
  return most.map((_, s) => {
    let sum = 0;
    for (let d = -2; d <= 2; d += 1) sum += at(most, s + d);
    return sum / 5;
  });
}

/** A value read between two sides. */
function between(from: Float32Array, turn: number): number {
  const a = Math.floor(turn);
  const share = turn - a;
  return (
    (from[(a + SIDES) % SIDES] ?? 0) * (1 - share) + (from[(a + 1 + SIDES) % SIDES] ?? 0) * share
  );
}

type SkinLike = Pick<ClothSurface, 'skinIndex' | 'skinWeight'>;

/** Places over a triangle to measure it at. */
const SPREAD: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0.5, 0.5, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [1 / 3, 1 / 3, 1 / 3],
];

/** Whether joints of this side, the foot's unless others are named, move most of a vertex. */
function footOf(body: SkinnedSurface, v: number, side: string, which = /Foot|Toe/): boolean {
  let share = 0;
  for (let k = 0; k < 4; k += 1) {
    const name = body.joints[body.skinIndex[v * 4 + k] ?? 0] ?? '';
    if (name.startsWith(side) && which.test(name)) share += body.skinWeight[v * 4 + k] ?? 0;
  }
  return share > 0.5;
}
