/**
 * The duvet over somebody in bed, draped over the body they actually are.
 *
 * A box over a lying raccoon read as a block with paws through its lid. This
 * reads the lying body as points, keeps the highest point under each cell
 * of a grid, lifts that by the fabric's clearance and softens it the way a
 * heavy duvet falls: sagging between the parts of him that hold it up,
 * tucked into the mattress at the sides and the foot, and turned back at
 * the chest as a sheet with a rolled edge. Below that edge it follows a
 * lower copy of him (`squash`), and the rig stops drawing him there
 * (`bedClip.ts`), so a round raccoon lies under low hills, not a loaf.
 *
 * Frame: the rig's outer group. His feet are at the origin, he lies along
 * -Z, his front is +Y. Pure data in and out, so it is unit-tested without a
 * renderer; `readBody` is the one function that touches a scene.
 */

import { type BufferGeometry, Color, type Object3D, Mesh, Vector3 } from 'three';

export interface DrapeTuning {
  readonly clearance: number;
  /** How thick it lies where nothing is under it: over the made bed's own folds. */
  readonly thick: number;
  readonly sideMargin: number;
  readonly footMargin: number;
  readonly reachShare: number;
  readonly cell: number;
  readonly smoothing: number;
  readonly sag: number;
  readonly fall: number;
  readonly squash: number;
  readonly settle: number;
  readonly edgeBlend: number;
  readonly fold: { readonly depth: number; readonly roll: number; readonly slope: number };
  readonly edgeFall: number;
  readonly edgeSagM: number;
  readonly edgeBandM: number;
  /** Its own shading, so white cloth on a white sheet still has a form. */
  readonly shade: { readonly slope: number; readonly valley: number; readonly most: number };
  /** The part turned back towards the foot: how deep it lies, how many layers thick, how creased. */
  readonly turned: {
    readonly fromM: number;
    readonly depthM: number;
    readonly layers: number;
    readonly creaseM: number;
  };
  readonly colour: string;
  readonly sheetColour: string;
  readonly seam: number;
}

/** The highest body point under each cell, kept across several reads. */
export interface DrapeGrid {
  readonly half: number;
  readonly zFoot: number;
  readonly zTop: number;
  readonly nx: number;
  readonly nz: number;
  readonly mattressY: number;
  /** How far the skirt hangs below the mattress top at the sides and foot. */
  readonly hang: number;
  readonly raw: Float32Array;
}

export interface DrapeMesh {
  /** x, y above the mattress, z from the foot end; the mesh sits at `origin`. */
  readonly positions: Float32Array;
  readonly colours: Float32Array;
  readonly index: Uint32Array;
  readonly origin: { readonly y: number; readonly z: number };
}

/** How far into the mattress the sides and foot are tucked. */
const TUCK = 0.012;
/** Cells grown around each body point, so a big triangle's middle is covered too. */
const GROW = 2;
/** Within this many cells of a point the cloth keeps its full height over it. */
const HOLD = 1.5;
/** Cells over which the sides and foot fall into the tuck: a slope, not a cliff. */
const FALL = 4;

/**
 * Start a grid from the first read of the body. Its extent is fixed here;
 * later reads only raise it.
 */
/** The bed under him, where the rig knows it: its top, and its width across him. */
export interface DrapeBed {
  readonly mattressY: number;
  readonly across?: number | undefined;
  /** How far past his feet's own point the mattress runs: the cover goes to its foot. */
  readonly foot?: number | undefined;
}

/**
 * How far inside a bed's edge the blanket stops. It is his blanket, laid on
 * the made bed, so it stays on top of it: hung over the sides it read as a
 * second, wider bed.
 */
const INSIDE = 0.03;

export function startDrape(
  points: Float32Array,
  heightM: number,
  t: DrapeTuning,
  bed?: DrapeBed,
): DrapeGrid {
  const zFoot = bed?.foot === undefined ? t.footMargin : Math.max(t.footMargin, bed.foot - INSIDE);
  const zTop = -heightM * t.reachShare;
  let widest = 0;
  const lows: number[] = [];
  for (let p = 0; p < points.length; p += 3) {
    const z = points[p + 2] ?? 0;
    if (z > zFoot || z < zTop) continue;
    widest = Math.max(widest, Math.abs(points[p] ?? 0));
    lows.push(points[p + 1] ?? 0);
  }
  lows.sort((a, b) => a - b);
  /* His back on the mattress: low, but not the one stray vertex of a tail. */
  const mattressY =
    bed?.mattressY ?? (lows.length > 0 ? (lows[Math.floor(lows.length * 0.04)] ?? 0) : 0);
  /* Over his sides and down, but never off the bed into the air. */
  const onBed = bed?.across === undefined ? Infinity : bed.across / 2 - INSIDE;
  /* On a bed it is the bed's duvet, edge to edge; anywhere else it is as wide as he is and a margin. */
  const half = Number.isFinite(onBed) ? Math.max(onBed, widest + 0.02) : widest + t.sideMargin;
  const nx = Math.max(3, Math.ceil((half * 2) / t.cell) + 1);
  const nz = Math.max(3, Math.ceil((zFoot - zTop) / t.cell) + 1);
  const grid: DrapeGrid = {
    half,
    zFoot,
    zTop,
    nx,
    nz,
    mattressY,
    hang: TUCK,
    raw: new Float32Array(nx * nz).fill(Number.NEGATIVE_INFINITY),
  };
  fill(grid, points);
  return grid;
}

/** The highest point of him under each cell. */
function fill(grid: DrapeGrid, points: Float32Array): void {
  const dx = (grid.half * 2) / (grid.nx - 1);
  const dz = (grid.zFoot - grid.zTop) / (grid.nz - 1);
  for (let p = 0; p < points.length; p += 3) {
    const x = points[p] ?? 0;
    const y = points[p + 1] ?? 0;
    const z = points[p + 2] ?? 0;
    if (z > grid.zFoot || z < grid.zTop || Math.abs(x) > grid.half) continue;
    const i = Math.round((x + grid.half) / dx);
    const r = Math.round((grid.zFoot - z) / dz);
    const k = r * grid.nx + i;
    if (y > (grid.raw[k] ?? 0)) grid.raw[k] = y;
  }
}

/**
 * The share of his depth the cloth follows on row `r` (0 at the foot): all
 * of it under the turned-back edge, where his chest comes out from under,
 * easing down to `squash` below it.
 */
export function squashAt(grid: DrapeGrid, t: DrapeTuning, r: number): number {
  const dz = (grid.zFoot - grid.zTop) / (grid.nz - 1);
  const fromTop = (grid.nz - 1 - r) * dz;
  const e = Math.min(1, Math.max(0, (fromTop - t.fold.depth) / t.edgeBlend));
  const ease = e * e * (3 - 2 * e);
  return 1 - (1 - t.squash) * ease;
}

/**
 * Where he stops being drawn, as z in the rig's frame: half way into the
 * turned-back edge, where the cloth still clears all of him, so the cut is
 * always under it. Everything of him from here to his feet is hidden.
 */
export function clipLine(grid: DrapeGrid, t: DrapeTuning): number {
  return grid.zTop + t.fold.depth * 0.5;
}

/** The surface height at every grid vertex, above the mattress. */
export function drapeHeights(grid: DrapeGrid, t: DrapeTuning): Float32Array {
  const { nx, nz, raw, mattressY } = grid;
  const n = nx * nz;
  const lying = new Float32Array(n);
  for (let r = 0; r < nz; r++) {
    const share = squashAt(grid, t, r);
    for (let i = 0; i < nx; i++) {
      const k = r * nx + i;
      const y = raw[k] ?? Number.NEGATIVE_INFINITY;
      lying[k] = Number.isFinite(y) ? Math.max(0, y - mattressY) * share + t.clearance : 0;
    }
  }
  /* Grow every point by a few cells: the floor the cloth may not go under. */
  const need = new Float32Array(n);
  /* The same without the fabric's own floor: only where he actually is. */
  const him = new Float32Array(n);
  for (let r = 0; r < nz; r++) {
    /* At the turned edge, where he is drawn, it comes down beside him in a sag, not a wall. */
    const held = (squashAt(grid, t, r) - t.squash) / Math.max(1e-6, 1 - t.squash);
    const fall = t.fall + (t.edgeFall - t.fall) * held;
    for (let i = 0; i < nx; i++) {
      let top = 0;
      for (let a = -GROW; a <= GROW; a++) {
        for (let b = -GROW; b <= GROW; b++) {
          const rr = r + a;
          const ii = i + b;
          if (rr < 0 || rr >= nz || ii < 0 || ii >= nx) continue;
          const away = Math.max(0, Math.hypot(a, b) - HOLD) * t.cell * fall;
          top = Math.max(top, (lying[rr * nx + ii] ?? 0) - away);
        }
      }
      him[r * nx + i] = top;
      need[r * nx + i] = Math.max(top, t.thick);
    }
  }
  /*
   * Soften from above: each pass blurs and lets the cloth's weight pull it
   * down, then nothing sinks below the floor. Without the weight the blur is
   * a stretched membrane that fills every hollow; with it the cloth hangs
   * between the parts of him that hold it up.
   */
  let h = Float32Array.from(need);
  const next = new Float32Array(n);
  for (let pass = 0; pass < t.smoothing; pass++) {
    for (let r = 0; r < nz; r++) {
      for (let i = 0; i < nx; i++) {
        let sum = 0;
        let count = 0;
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            const rr = r + a;
            const ii = i + b;
            if (rr < 0 || rr >= nz || ii < 0 || ii >= nx) continue;
            sum += h[rr * nx + ii] ?? 0;
            count++;
          }
        }
        const k = r * nx + i;
        next[k] = Math.max(sum / count - t.sag, need[k] ?? 0);
      }
    }
    h = Float32Array.from(next);
  }
  /*
   * Then one form. Below the turned edge he is not drawn, so the cloth need
   * not clear every paw and knee of him there: it is smoothed freely into a
   * ridge along his line, and held to his real shape only at the edge.
   */
  for (let pass = 0; pass < t.settle; pass++) {
    for (let r = 0; r < nz; r++) {
      const held = (squashAt(grid, t, r) - t.squash) / Math.max(1e-6, 1 - t.squash);
      for (let i = 0; i < nx; i++) {
        let sum = 0;
        let count = 0;
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            const rr = r + a;
            const ii = i + b;
            if (rr < 0 || rr >= nz || ii < 0 || ii >= nx) continue;
            sum += h[rr * nx + ii] ?? 0;
            count++;
          }
        }
        const k = r * nx + i;
        const now = h[k] ?? 0;
        next[k] = Math.max(t.thick, now + (sum / count - now) * (1 - held));
      }
    }
    h = Float32Array.from(next);
  }
  /* The sides and the foot fall into the mattress and tuck under it. */
  for (let r = 0; r < nz; r++) {
    /* Under the turned edge he is drawn, so there it may not go through him. */
    const drawn = squashAt(grid, t, r) > 0.99;
    for (let i = 0; i < nx; i++) {
      const fromSide = Math.min(i, nx - 1 - i);
      const fromFoot = r;
      const edge = Math.min(fromSide, fromFoot);
      if (edge >= FALL) continue;
      const k = r * nx + i;
      const e = edge / FALL;
      const keep = e * e * (3 - 2 * e);
      /*
       * Under the turned edge, never down through him: where he is near the
       * edge it hangs from there. Below it he is not drawn, and where he is
       * not, nothing holds it up: it rounds over and tucks under the
       * mattress, never a wall of cloth standing at the bed's edge.
       */
      const under = drawn ? (him[k] ?? 0) : 0;
      const tucked = (h[k] ?? 0) * keep + t.thick * 0.35 * (1 - keep);
      h[k] = under > 0 ? Math.max(tucked, under) : tucked;
    }
  }
  return h;
}

/**
 * The mesh: the drape, one more row past the chest where the turned sheet
 * rolls over and down, and a skirt round the sides and foot that hangs over
 * the bed's edges. Rows run from the foot towards the head.
 */
export function drapeMesh(grid: DrapeGrid, t: DrapeTuning): DrapeMesh {
  const h = drapeHeights(grid, t);
  const { nx, nz } = grid;
  const dx = (grid.half * 2) / (nx - 1);
  const dz = (grid.zFoot - grid.zTop) / (nz - 1);
  /* Skirt row at the foot, the grid, the rolled edge; skirt columns each side. */
  const rows = nz + 2;
  const cols = nx + 2;
  const positions = new Float32Array(rows * cols * 3);
  const colours = new Float32Array(rows * cols * 3);
  const duvet = new Color(t.colour);
  const sheet = new Color(t.sheetColour);
  const out = 0.006;
  for (let r = 0; r < rows; r++) {
    const skirtRow = r === 0;
    const last = r === rows - 1;
    const row = skirtRow ? 0 : last ? nz - 1 : r - 1;
    /* Distance back from the top edge, for the turned sheet and its roll. */
    const fromTop = last ? 0 : (nz - 1 - row) * dz;
    const inFold = !skirtRow && fromTop <= t.fold.depth;
    const roll = inFold ? t.fold.roll * Math.max(0, 1 - fromTop / t.fold.depth) ** 2 : 0;
    const c = inFold || last ? sheet : duvet;
    /* The stitched line where the turned sheet meets the duvet. */
    const seam = !skirtRow && !inFold && fromTop <= t.fold.depth + dz * 1.01 ? t.seam : 1;
    for (let j = 0; j < cols; j++) {
      const skirtCol = j === 0 || j === cols - 1;
      const i = Math.min(nx - 1, Math.max(0, j - 1));
      const v = (r * cols + j) * 3;
      const top = h[row * nx + i] ?? 0;
      /* Darker where it turns away from the light above and down in its hollows. */
      const at = (rr: number, ii: number): number =>
        h[Math.min(nz - 1, Math.max(0, rr)) * nx + Math.min(nx - 1, Math.max(0, ii))] ?? 0;
      const steep = Math.hypot(
        (at(row, i + 1) - at(row, i - 1)) / (2 * dx),
        (at(row + 1, i) - at(row - 1, i)) / (2 * dz),
      );
      const around = (at(row, i + 2) + at(row, i - 2) + at(row + 2, i) + at(row - 2, i)) / 4;
      const lit =
        1 -
        Math.min(
          t.shade.most,
          t.shade.slope * Math.min(1, steep) + t.shade.valley * Math.max(0, around - top),
        );
      const side = j === 0 ? -1 : 1;
      positions[v] = skirtCol ? side * (grid.half + out) : -grid.half + i * dx;
      /* The rolled edge turns over and down, showing the duvet's thickness. */
      /*
       * The turned edge comes down to the bed in a slope as long as it is
       * high. Where he is, that is inside his shoulders and unseen; beside
       * him it is the end of a blanket, not a wall of cloth.
       */
      positions[v + 1] =
        skirtRow || skirtCol ? -grid.hang : last ? Math.min(top, t.fold.roll) : top + roll;
      /* The top edge hangs back towards the foot where nothing holds it up: a curve, not a ruler. */
      const nearTop = Math.max(0, 1 - fromTop / t.edgeBandM);
      const hang = t.edgeSagM * nearTop * nearTop * (1 - Math.min(1, top / 0.12));
      positions[v + 2] = skirtRow
        ? out
        : -(row * dz) + hang - (last ? t.fold.roll * 1.5 + top * t.fold.slope : 0);
      colours[v] = c.r * lit * seam;
      colours[v + 1] = c.g * lit * seam;
      colours[v + 2] = c.b * lit * seam;
    }
  }
  const index = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let o = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = r * cols + j;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      index.set([a, b, c, b, d, c], o);
      o += 6;
    }
  }
  return { positions, colours, index, origin: { y: grid.mattressY, z: grid.zFoot } };
}

/**
 * Several reads as one: an arm that moves in its sleep is under the duvet
 * wherever it went.
 */
export function joinReads(reads: readonly Float32Array[]): Float32Array {
  const out = new Float32Array(reads.reduce((sum, read) => sum + read.length, 0));
  let at = 0;
  for (const read of reads) {
    out.set(read, at);
    at += read.length;
  }
  return out;
}

/**
 * How many vertices he is drawn with. It changes when the model arrives in
 * place of the stand-in capsule, and a duvet read off the capsule is too
 * narrow for the raccoon: the paws were out of both sides of it.
 */
export function bodyVertexCount(root: Object3D): number {
  let count = 0;
  root.traverseVisible((o) => {
    if (o instanceof Mesh) {
      const geometry = o.geometry as BufferGeometry;
      count += geometry.getAttribute('position')?.count ?? 0;
    }
  });
  return count;
}

const at = new Vector3();

/**
 * Every visible vertex under `root`, skinned as it is drawn right now, in
 * `frame`'s space. World matrices must be current.
 */
export function readBody(root: Object3D, frame: Object3D): Float32Array {
  const out: number[] = [];
  root.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return;
    const geometry = o.geometry as BufferGeometry;
    const position = geometry.getAttribute('position');
    if (!position) return;
    for (let i = 0; i < position.count; i++) {
      o.getVertexPosition(i, at);
      at.applyMatrix4(o.matrixWorld);
      frame.worldToLocal(at);
      out.push(at.x, at.y, at.z);
    }
  });
  return Float32Array.from(out);
}

/** Rows of cloth along the turned-back fold. */
const FOLD_ROWS = 8;

/** The duvet's turned-back part: a doubled layer lying on the cover at its edge. */
export interface FoldStrip {
  readonly positions: Float32Array;
  readonly index: Uint32Array;
  readonly cols: number;
  readonly rows: number;
}

/** The strip for one drape, laid nowhere yet (`layFold`). */
export function startFold(grid: DrapeGrid): FoldStrip {
  const cols = grid.nx + 2;
  const rows = FOLD_ROWS + 4;
  const index = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let o = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = r * cols + j;
      const c = a + cols;
      index.set([a, c, a + 1, a + 1, c, c + 1], o);
      o += 6;
    }
  }
  return { positions: new Float32Array(rows * cols * 3), index, cols, rows };
}

/**
 * Lay the fold on the cover where its edge now is. `edge` is the cover's
 * mesh row the edge is at and `turnedM` how much cloth is turned back: the
 * more of it, the deeper and thicker the fold, and none at all once the
 * cover is up at his chest. Written into the strip's own positions, in the
 * cover's frame. False when there is nothing to draw.
 */
export function layFold(
  strip: FoldStrip,
  shaped: DrapeMesh,
  grid: DrapeGrid,
  t: DrapeTuning,
  edge: number,
  turnedM: number,
): boolean {
  const lay = t.turned;
  if (turnedM < lay.fromM) return false;
  const { nx, nz } = grid;
  const meshCols = nx + 2;
  const dz = (grid.zFoot - grid.zTop) / (nz - 1);
  const depth = Math.min(lay.depthM, turnedM);
  const pile = t.thick * lay.layers * Math.min(1, turnedM / lay.depthM);
  const at = Math.min(nz, Math.max(1, edge));
  const edgeZ = -((at - 1) * dz);
  const top = (row: number, i: number): number =>
    shaped.positions[(Math.min(nz, Math.max(1, row)) * meshCols + i + 1) * 3 + 1] ?? 0;
  for (let s = 0; s < strip.rows; s++) {
    /* Round the turn at the edge (two rows), over the top, and down again at the far end. */
    const turn = s < 2;
    const lip = s === strip.rows - 1;
    const along = turn ? 0 : Math.min(1, (s - 2) / (FOLD_ROWS - 1));
    const back = along * depth;
    const row = Math.round(at - back / dz);
    /* Fullest a little in from the turn, thinning to the far end: a roll of cloth, not a slab. */
    const full = pile * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, along * 0.8 + 0.2)));
    for (let j = 0; j < strip.cols; j++) {
      const closing = j === 0 || j === strip.cols - 1;
      const i = Math.min(nx - 1, Math.max(0, j - 1));
      const v = (s * strip.cols + j) * 3;
      /* Soft cloth: it does not lie dead level, and its turn wanders across the bed. */
      const crease = lay.creaseM * Math.sin(i * 0.9 + s * 1.7) * Math.sin(i * 0.23 + 1);
      const wander = lay.creaseM * 2 * Math.sin(i * 0.31 + 0.7);
      const under = top(row, i);
      strip.positions[v] = -grid.half + i * ((grid.half * 2) / (nx - 1));
      strip.positions[v + 1] =
        closing || lip || s === 0
          ? under + 0.003
          : s === 1
            ? under + full * 0.55
            : under + full + crease;
      strip.positions[v + 2] =
        wander +
        (s === 0
          ? edgeZ - pile * 0.3
          : s === 1
            ? edgeZ - pile * 0.5
            : lip
              ? edgeZ + back + pile * 0.35
              : edgeZ + back - (s === 2 ? pile * 0.25 : 0));
    }
  }
  return true;
}

/**
 * The same read without what is further to one side than `x`: `side` is +1
 * to drop what is beyond it towards +x, -1 towards -x. His tail, which is
 * behind his back and no part of the form a cover lies over.
 */
export function dropBeyond(points: Float32Array, x: number, side: number): Float32Array {
  const kept: number[] = [];
  for (let p = 0; p < points.length; p += 3) {
    const px = points[p] ?? 0;
    if ((px - x) * side > 0) continue;
    kept.push(px, points[p + 1] ?? 0, points[p + 2] ?? 0);
  }
  return Float32Array.from(kept);
}
