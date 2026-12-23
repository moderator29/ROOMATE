/**
 * The ploughed snow banked against the kerbs, as one continuous skin per
 * kerb (`KERB_SNOW.bank`), and the wet slush on the road in front of it.
 * Pure, so the shape is tested without a renderer (`kerbSnow.test.ts`).
 *
 * The founder rejected a smooth ridge ("Is that snow?", 16 December) and
 * then a row of squashed balls stretched along the kerb, which read as the
 * same pipe. His references have snow that is thick, soft and uneven: heaps
 * a shovel left, dips where it was trodden through, knobbly tops, grey at
 * the foot where the tyres threw it, and a dark wet band on the road beside
 * it. So the bank's height and reach wander along the kerb at two scales,
 * the surface is knobbled, it climbs a little over the kerb top, and it
 * tapers to nothing at every dropped kerb, so crossings stay clear.
 */

import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KERB, KERB_SNOW } from '@roomate/content';
import { add, cumulative, p2, sampleAt, scale, type P2 } from '../road/geometry2d.ts';
import { kerbHeightAt, type KerbRun, type RoadLayout } from '../road/layout.ts';
import { gapOpens, type KerbGap } from './kerbGaps.ts';
import { snowNoise } from './snowNoise.ts';

/** One stretch of bank: a kerb run between two dropped kerbs. */
export interface BankStretch {
  readonly runId: string;
  /** Metres along the run. */
  readonly from: number;
  readonly to: number;
  /** How far each end takes to come down, where it is not the plough's own. */
  readonly taper: readonly [number, number];
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

const taperAt = (dug: boolean): number => (dug ? KERB_SNOW.gap.taperM : KERB_SNOW.bank.taperM);

/** Where the kerb stands full height: the stretches the plough banked snow against. */
export function bankStretches(
  layout: RoadLayout,
  within: (x: number, z: number) => boolean,
  gaps: readonly KerbGap[] = [],
): readonly BankStretch[] {
  const out: BankStretch[] = [];
  const step = KERB_SNOW.bank.stepM;
  for (const run of layout.kerbs) {
    /* Straight kerbs only: a corner's arc is where the crossings and the
       turning wheels are, and a bank swept round it fans into ribs. */
    if (run.island || run.centre !== null) continue;
    const length = run.s[run.s.length - 1] ?? 0;
    const cum = cumulative(run.points);
    const dug = (s: number): boolean => {
      const { at, dir } = sampleAt(run.points, cum, s);
      const outward = outwardAt(run, cum, s);
      return gaps.some((gap) => gapOpens(gap, at, dir, outward));
    };
    let start: number | null = null;
    for (let s = 0; s <= length + 1e-6; s += step) {
      const { at } = sampleAt(run.points, cum, s);
      const banked = kerbHeightAt(run, s) >= KERB.height * 0.95 && within(at.x, at.z) && !dug(s);
      if (banked && start === null) start = s;
      if ((!banked || s + step > length) && start !== null) {
        const end = banked ? s : s - step;
        const taper = [taperAt(dug(start - step)), taperAt(dug(end + step))] as const;
        if (end - start >= Math.max(...taper))
          out.push({ runId: run.id, from: start, to: end, taper });
        start = null;
      }
    }
  }
  return out;
}

/** The last of a bank draws in to a round end over this much, metres. Cut square, it lay on the pavement like a cloth. */
const ROUND_M = 0.7;

/** How far past the bank's edge its last ring goes under the road. */
const FOOT_M = 0.05;

/** The most of the road a bank may take, metres: what lies between a parked car and the kerb, or all it wants. */
export function bankRoom(run: KerbRun): number {
  return (run.parking ?? 0) > 0 ? KERB_SNOW.bay.carOffKerbM - FOOT_M : Infinity;
}

/** The bank's crest height and reach at `s` metres along a run (metres), before the taper. */
export function bankProfile(runSalt: number, s: number): { height: number; width: number } {
  const b = KERB_SNOW.bank;
  const heap = snowNoise(s / b.heapM, runSalt, 0.5, 11) - 0.5;
  const lump = snowNoise(s / b.lumpM, runSalt, 2.5, 23) - 0.5;
  const share = Math.max(b.floor, 1 + heap * 2 * b.heapAmount + lump * 2 * b.lumpAmount);
  const reach = snowNoise(s / (b.heapM * 0.8), runSalt, 4.5, 37);
  return { height: b.heightM * share, width: b.widthM * (0.55 + 0.75 * reach) * Math.sqrt(share) };
}

function saltOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 1000;
  return h / 37;
}

interface Builder {
  position: number[];
  colour: number[];
  index: number[];
}

/**
 * The bank's skin and the slush strip, as two geometries. Each stretch is
 * a grid: along the kerb every `stepM`, across from over the kerb top, down
 * its face and out to a ragged foot on the road.
 */
export function kerbBankGeometry(
  layout: RoadLayout,
  stretches: readonly BankStretch[],
  /** Seen from a street away: a third of the rows, half the rings, and no thrown clods. */
  plain = false,
): {
  readonly bank: BufferGeometry;
  readonly slush: BufferGeometry;
  /** How many of the bank's vertices are its skin; the rest are clods, round on every side. */
  readonly skin: number;
} {
  const b = KERB_SNOW.bank;
  const runs = new Map<string, KerbRun>(layout.kerbs.map((run) => [run.id, run]));
  const bank: Builder = { position: [], colour: [], index: [] };
  const slush: Builder = { position: [], colour: [], index: [] };
  const clean = new Color(KERB_SNOW.colour);
  const dirty = new Color(KERB_SNOW.dirty);
  const tone = new Color();
  const shade = new Color(KERB_SNOW.hollow);
  const wet = new Color(KERB_SNOW.slush.colour);
  /* Across the bank: two rings on the kerb top, then the face, then out to the foot. */
  const across = plain ? Math.max(2, Math.round(b.rings / 2)) : b.rings;
  for (const stretch of stretches) {
    const run = runs.get(stretch.runId);
    if (run === undefined) continue;
    const salt = saltOf(run.id);
    const cum = cumulative(run.points);
    const count = Math.max(2, Math.ceil((stretch.to - stretch.from) / (b.stepM * (plain ? 3 : 1))));
    /*
     * Two rings over the kerb top, `across + 1` down the face, one under the
     * road. This said one fewer until 22 December, so every row of triangles
     * was laced a point further round than the last: the bank was a pleat of
     * slivers from its own foot to the next row's top, and where it tapered
     * one of them stood up on the pavement as the founder's dark "shard".
     */
    const ringWidth = across + 4;
    const bankStart = bank.position.length / 3;
    /* The road is on one hand of a run or the other: wind the skin so it faces the sky either way. */
    const first = sampleAt(run.points, cum, stretch.from).at;
    const next = sampleAt(run.points, cum, stretch.from + b.stepM).at;
    const out0 = outwardAt(run, cum, stretch.from);
    const flip = (next.z - first.z) * -out0.x - (next.x - first.x) * -out0.z < 0;
    const face = (into: number[], p: number, q: number, r: number): void => {
      if (flip) into.push(p, r, q);
      else into.push(p, q, r);
    };
    const slushStart = slush.position.length / 3;
    for (let k = 0; k <= count; k += 1) {
      const s = stretch.from + ((stretch.to - stretch.from) * k) / count;
      const { at } = sampleAt(run.points, cum, s);
      const outward = outwardAt(run, cum, s);
      const intoRoad = scale(outward, -1);
      const taper = Math.min(
        smooth((s - stretch.from) / stretch.taper[0]),
        smooth((stretch.to - s) / stretch.taper[1]),
      );
      const last = Math.min(1, Math.min(s - stretch.from, stretch.to - s) / ROUND_M);
      const round = Math.sqrt(Math.max(0, 1 - (1 - last) ** 2));
      const profile = bankProfile(salt, s);
      /* Never a dip below the kerb: the stone cut through it in long straight slabs. */
      const cover = (KERB.height + 0.012) * Math.min(1, taper * 3);
      const crest = Math.max(0.02, profile.height * taper, cover);
      const reach =
        Math.min(bankRoom(run), Math.max(0.12, profile.width * (0.35 + 0.65 * taper))) * round;
      const kerbTop = KERB.height;
      /* Over the kerb top: from the footway side to the kerb's road edge. */
      const over = b.overKerbM * (0.4 + 0.6 * taper) * round;
      const ring: { a: number; y: number }[] = [
        { a: -over, y: kerbTop + 0.005 },
        { a: -over * 0.45, y: kerbTop + Math.max(0.01, (crest - kerbTop) * 0.55) },
      ];
      for (let j = 0; j <= across; j += 1) {
        const t = j / across;
        /* The crest sits near the kerb; the outer slope falls to the road. */
        const shape = Math.pow(Math.max(0, 1 - t * t), 0.75);
        ring.push({ a: t * reach, y: Math.max(kerbTop * (1 - t) * 0.6, crest * shape) });
      }
      ring.push({ a: reach + FOOT_M, y: -0.01 });
      for (const [j, point] of ring.entries()) {
        const knob =
          ((snowNoise(s * b.knobScale, point.a * b.knobScale, salt, 41) - 0.5) * 2 * b.knobM +
            (snowNoise(s * b.crumbScale, point.a * b.crumbScale, salt, 43) - 0.5) * 2 * b.crumbM) *
          Math.min(1, point.y / 0.1) *
          (0.3 + 0.7 * taper);
        const least = point.a <= 0 ? cover : -0.01;
        const y = Math.max(least, point.y + (j > 0 && j < ring.length - 1 ? knob : 0));
        const where = add(at, scale(intoRoad, point.a));
        bank.position.push(where.x, y, where.z);
        /* Grey at the foot and on the road side, white on top, flecked. */
        const up = smooth((y - KERB_SNOW.dirtyToM * 0.3) / KERB_SNOW.dirtyToM);
        const roadSide = smooth((point.a / Math.max(reach, 1e-3) - 0.6) / 0.4);
        const fleck = snowNoise(s * 9, point.a * 9, salt, 5) > 0.8 ? 0.3 : 0;
        tone.copy(dirty).lerp(clean, Math.max(0, up * (1 - roadSide * 0.7) - fleck));
        /* Blue-grey in the hollows between the knobbles, where the sky lights it. */
        const hollow = smooth(-knob / b.knobM);
        tone.lerp(shade, hollow * 0.28 * up);
        bank.colour.push(tone.r, tone.g, tone.b);
      }
      /* The slush: from under the foot out to a ragged wet edge. */
      const wetReach =
        KERB_SNOW.slush.widthM * (0.5 + snowNoise(s / 1.3, salt, 7.5, 53)) * (0.4 + 0.6 * taper);
      const inner = add(at, scale(intoRoad, reach * 0.7));
      const outer = add(at, scale(intoRoad, reach + wetReach));
      slush.position.push(inner.x, 0.006, inner.z, outer.x, 0.006, outer.z);
      /* Patchy: thinner where the tyres have pushed it aside. */
      const patch = 0.55 + 0.45 * snowNoise(s / 0.9, salt, 9.5, 61);
      slush.colour.push(
        wet.r,
        wet.g,
        wet.b,
        KERB_SNOW.slush.opacity * patch,
        wet.r,
        wet.g,
        wet.b,
        0,
      );
    }
    for (let k = 0; k < count; k += 1) {
      for (let j = 0; j < ringWidth - 1; j += 1) {
        const a = bankStart + k * ringWidth + j;
        const c = a + ringWidth;
        face(bank.index, a, c, a + 1);
        face(bank.index, a + 1, c, c + 1);
      }
      const a = slushStart + k * 2;
      face(slush.index, a, a + 2, a + 1);
      face(slush.index, a + 1, a + 2, a + 3);
    }
  }
  const skin = bank.position.length / 3;
  for (const stretch of plain ? [] : stretches) {
    const run = runs.get(stretch.runId);
    if (run !== undefined) clods(bank, run, cumulative(run.points), stretch, saltOf(run.id));
  }
  return { bank: build(bank, 3), slush: build(slush, 4), skin };
}

const CLOD = mergeVertices(
  new IcosahedronGeometry(0.5, 0).deleteAttribute('uv').deleteAttribute('normal'),
);

/**
 * Lumps of packed snow lying at the bank's foot and on its shoulders, where
 * the plough's blade threw them: what makes it snow that was moved, not a
 * mound that was modelled.
 */
function clods(
  into: Builder,
  run: KerbRun,
  cum: readonly number[],
  stretch: BankStretch,
  salt: number,
): void {
  const b = KERB_SNOW.bank;
  const [small, big] = b.clodM;
  const shape = CLOD.getAttribute('position');
  const index = CLOD.getIndex();
  const clean = new Color(KERB_SNOW.colour);
  const dirty = new Color(KERB_SNOW.dirty);
  const tone = new Color();
  const count = Math.round((stretch.to - stretch.from) * b.clodsPerM);
  for (let k = 0; k < count; k += 1) {
    const roll = (n: number): number => snowNoise(k * 7.31 + n * 3.7, salt * 1.9, n * 11.3, 71);
    const s = stretch.from + ((k + roll(1)) / count) * (stretch.to - stretch.from);
    const { at } = sampleAt(run.points, cum, s);
    const out = outwardAt(run, cum, s);
    const size = small + (big - small) * roll(2) ** 2;
    const profile = bankProfile(salt, s);
    /* Most lie on the road just past the foot; some rolled back onto the footway. */
    const back = roll(3) > 0.74;
    /* The widest a clod is drawn, half of it: beside a bay none lies where a car stands. */
    const half = size * 0.65;
    /* Where a bay holds the bank in, they lie in it as well as along its foot, not in a row like beads. */
    const thrown = profile.width * (0.86 + roll(4) * 0.5);
    const room = bankRoom(run) + FOOT_M - half;
    const a = back
      ? -b.overKerbM - roll(4) * 0.3
      : thrown <= room
        ? thrown
        : room * (1 - 0.55 * roll(6));
    const ground = back ? KERB.height : 0;
    const where = add(at, scale(out, -a));
    const base = into.position.length / 3;
    for (let i = 0; i < shape.count; i += 1) {
      const y = shape.getY(i) * size * 0.8 + size * 0.24;
      into.position.push(
        where.x + shape.getX(i) * size * (0.8 + 0.5 * roll(i + 5)),
        ground + Math.max(-0.005, y),
        where.z + shape.getZ(i) * size * (0.8 + 0.5 * roll(i + 9)),
      );
      tone.copy(dirty).lerp(clean, smooth(y / size + (back ? 0.7 : 0.35)));
      into.colour.push(tone.r, tone.g, tone.b);
    }
    for (let i = 0; i < (index?.count ?? 0); i += 1) into.index.push(base + (index?.getX(i) ?? 0));
  }
}

/** The run's outward normal at `s`, interpolated between its sampled points. */
function outwardAt(run: KerbRun, cum: readonly number[], s: number): P2 {
  let i = 1;
  while (i < run.points.length - 1 && (cum[i] ?? 0) < s) i += 1;
  const a = run.outward[i - 1] ?? p2(0, 1);
  const c = run.outward[i] ?? a;
  const s0 = cum[i - 1] ?? 0;
  const s1 = cum[i] ?? s0;
  const f = s1 > s0 ? Math.min(1, Math.max(0, (s - s0) / (s1 - s0))) : 0;
  const x = a.x + (c.x - a.x) * f;
  const z = a.z + (c.z - a.z) * f;
  const n = Math.hypot(x, z) || 1;
  return p2(x / n, z / n);
}

function build(builder: Builder, colourSize: number): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(builder.position), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(builder.colour), colourSize));
  geometry.setIndex(builder.index);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
