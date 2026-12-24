/**
 * Every leaf, needle, frond, blade and petal in the world, painted once.
 *
 * One texture, eight cells, generated at start-up rather than downloaded:
 * it costs no bytes on the 8 MB first load, and because it is one map every
 * plant of every species can share one material and so one draw call (see
 * `Planting.tsx`). The cells are painted in near-white greys; the leaf
 * colour comes from the species (vertex colour) and the plant's own tint
 * (instance colour), so one cell serves a lime-green birch and a dark laurel.
 *
 * A small software painter, like `detailMap.ts`: no canvas, so the painting
 * is the same on every device and can be tested without a browser. Each
 * cell's motif is painted from a seeded hash, never `Math.random`.
 */

import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';

/** What each cell of the atlas holds. Branch-like cells grow bottom to top. */
export type FoliageCell =
  'broadleaf' | 'needles' | 'frond' | 'fan' | 'grass' | 'blossom' | 'paddle' | 'bark';

const ORDER: readonly FoliageCell[] = [
  'broadleaf',
  'needles',
  'frond',
  'fan',
  'grass',
  'blossom',
  'paddle',
  'bark',
];

export const ATLAS = { columns: 4, rows: 2, cell: 256 } as const;
const WIDTH = ATLAS.columns * ATLAS.cell;
const HEIGHT = ATLAS.rows * ATLAS.cell;

/** A cell's place in UV space: offset and size. V runs up, as GL samples it. */
export interface CellUv {
  readonly u: number;
  readonly v: number;
  readonly du: number;
  readonly dv: number;
}

export function cellUv(cell: FoliageCell): CellUv {
  const index = ORDER.indexOf(cell);
  const column = index % ATLAS.columns;
  const row = Math.floor(index / ATLAS.columns);
  /* Half a texel in from each edge, so a mip never borrows the next cell. */
  const inset = 2 / ATLAS.cell;
  return {
    u: (column + inset) / ATLAS.columns,
    v: (row + inset) / ATLAS.rows,
    du: (1 - 2 * inset) / ATLAS.columns,
    dv: (1 - 2 * inset) / ATLAS.rows,
  };
}

const mixed = (h: number, code: number): number => Math.imul(h ^ code, 16_777_619);

/* Where each salt leaves the hash: bark asks for one of them for every texel. */
const salted = new Map<string, number>();

/** A stable number in [0, 1) for a cell, a motif and an index: the text `salt:index`, hashed without writing it out. */
function hash(salt: string, index: number): number {
  let h = salted.get(salt);
  if (h === undefined) {
    h = 2_166_136_261;
    for (const letter of `${salt}:`) h = mixed(h, letter.charCodeAt(0));
    salted.set(salt, h);
  }
  if (Number.isInteger(index) && index >= 0) {
    let place = 1;
    while (place * 10 <= index) place *= 10;
    for (; place >= 1; place /= 10) h = mixed(h, 48 + (Math.floor(index / place) % 10));
  } else for (const letter of String(index)) h = mixed(h, letter.charCodeAt(0));
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4_294_967_296;
}

/** One cell of the atlas as RGBA in 0..1, row 0 at the bottom of the image. */
class Painter {
  readonly data = new Float32Array(ATLAS.cell * ATLAS.cell * 4);

  /** Lay one pixel over what is there, in cell coordinates (0..256, y up). */
  plot(x: number, y: number, grey: number, alpha: number, warm = 0): void {
    if (alpha <= 0) return;
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 3 || py < 3 || px >= ATLAS.cell - 3 || py >= ATLAS.cell - 3) return;
    const i = (py * ATLAS.cell + px) * 4;
    const a = Math.min(1, alpha);
    const keep = 1 - a;
    const r = grey * (1 + warm * 0.12);
    const g = grey;
    const b = grey * (1 - warm * 0.2);
    this.data[i] = (this.data[i] ?? 0) * keep + r * a;
    this.data[i + 1] = (this.data[i + 1] ?? 0) * keep + g * a;
    this.data[i + 2] = (this.data[i + 2] ?? 0) * keep + b * a;
    this.data[i + 3] = Math.max(this.data[i + 3] ?? 0, a);
  }

  /** Cut a tear through what is painted: two texels clear. */
  erase(x: number, y: number): void {
    for (const dy of [0, 1]) {
      const px = Math.floor(x);
      const py = Math.floor(y) + dy;
      if (px < 0 || py < 0 || px >= ATLAS.cell || py >= ATLAS.cell) continue;
      this.data[(py * ATLAS.cell + px) * 4 + 3] = 0;
    }
  }

  /**
   * A leaf: a pointed oval from `(x, y)` along `angle` (radians, 0 = up),
   * `length` long and `width` across at its widest, with a darker midrib
   * and a lighter edge where the light catches it.
   */
  leaf(
    x: number,
    y: number,
    length: number,
    width: number,
    angle: number,
    shade: number,
    options: { readonly rib?: boolean; readonly fullness?: number; readonly warm?: number } = {},
  ): void {
    const ux = Math.sin(angle);
    const uy = Math.cos(angle);
    const reach = length + width;
    const fullness = options.fullness ?? 0.8;
    for (let py = Math.floor(y - reach); py <= y + reach; py += 1) {
      const dy = py + 0.5 - y;
      /* Where this row can meet the leaf at all, a texel to spare: a thin blade is a sliver of its square. */
      let from = -reach;
      let to = reach;
      const within = (slope: number, low: number, high: number): void => {
        if (Math.abs(slope) < 1e-6) return;
        const [a, b] = [low / slope, high / slope];
        from = Math.max(from, Math.min(a, b) - 1.5);
        to = Math.min(to, Math.max(a, b) + 1.5);
      };
      within(ux, -dy * uy, length - dy * uy);
      within(-uy, -width / 2 - 0.5 - dy * ux, width / 2 + 0.5 - dy * ux);
      for (let px = Math.floor(x + from); px <= x + to; px += 1) {
        const dx = px + 0.5 - x;
        const along = dx * ux + dy * uy;
        if (along < 0 || along > length) continue;
        const across = -dx * uy + dy * ux;
        const t = along / length;
        const half = (width / 2) * Math.pow(Math.sin(Math.PI * t), fullness);
        const edge = half - Math.abs(across);
        if (edge <= -0.5) continue;
        /* A texel and a half of feather: soft leaf edges under alpha to coverage. */
        const coverage = Math.min(1, (edge + 0.5) / 1.5);
        const side = half > 0 ? Math.abs(across) / half : 1;
        let grey = shade * (0.8 + 0.2 * side);
        if (options.rib === true && Math.abs(across) < 0.7) grey *= 0.78;
        this.plot(px, py, grey, coverage, options.warm ?? 0);
      }
    }
  }

  disc(x: number, y: number, radius: number, shade: number, warm = 0): void {
    for (let py = Math.floor(y - radius - 1); py <= y + radius + 1; py += 1) {
      for (let px = Math.floor(x - radius - 1); px <= x + radius + 1; px += 1) {
        const d = Math.hypot(px + 0.5 - x, py + 0.5 - y);
        const coverage = Math.min(1, radius - d + 0.5);
        if (coverage <= 0) continue;
        this.plot(px, py, shade * (0.85 + 0.15 * (1 - d / radius)), coverage, warm);
      }
    }
  }

  /** A stem or a rib: a run of discs. */
  stroke(x0: number, y0: number, x1: number, y1: number, width: number, shade: number): void {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / Math.max(1, steps);
      this.disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, width / 2, shade, 0.3);
    }
  }
}

const C = ATLAS.cell;

/** A cluster of broad leaves on hidden twigs, rounded, darker underneath. */
function paintBroadleaf(p: Painter): void {
  /* Leaves on a few hidden twigs: each twig a fan of leaves, so the cluster
     has the clumped, gappy edge a real crown has rather than a disc. */
  for (let twig = 0; twig < 26; twig += 1) {
    const a = hash('bl-a', twig) * Math.PI * 2;
    const r = Math.sqrt(hash('bl-r', twig)) * C * 0.3;
    const tx = C / 2 + Math.cos(a) * r;
    const ty = C / 2 + Math.sin(a) * r * 0.92;
    const leaves = 13 + Math.floor(hash('bl-n', twig) * 6);
    for (let i = 0; i < leaves; i += 1) {
      const k = twig * 31 + i;
      const spread = hash('bl-t', k) * Math.PI * 2;
      const reach = 4 + hash('bl-d', k) * 18;
      const x = tx + Math.cos(spread) * reach;
      const y = ty + Math.sin(spread) * reach;
      const length = 12 + hash('bl-l', k) * 8;
      const lift = 0.66 + 0.34 * (y / C);
      p.leaf(
        x,
        y,
        length,
        length * 0.55,
        spread - Math.PI / 2 + (hash('bl-w', k) - 0.5) * 0.9,
        lift * (0.78 + 0.22 * hash('bl-s', k)),
        {
          rib: true,
        },
      );
    }
  }
}

/** A conifer spray: a twig with needles either side, tapering to the tip. */
function paintNeedles(p: Painter): void {
  const twig = (x: number, y: number, length: number, angle: number, salt: number): void => {
    const ux = Math.sin(angle);
    const uy = Math.cos(angle);
    p.stroke(x, y, x + ux * length, y + uy * length, 2.4, 0.45);
    const count = Math.floor(length / 2.2);
    for (let i = 0; i < count; i += 1) {
      const t = i / count;
      const at = { x: x + ux * length * t, y: y + uy * length * t };
      const needle = (24 - 14 * t) * (0.8 + 0.4 * hash(`nd${salt}`, i));
      for (const side of [-1, 1]) {
        p.leaf(
          at.x,
          at.y,
          needle,
          2.2,
          angle + side * (0.85 + 0.3 * hash(`na${salt}`, i)),
          0.62 + 0.38 * hash(`ns${salt}`, i * 2 + side),
        );
      }
    }
  };
  twig(C / 2, 12, C * 0.84, 0, 0);
  for (let i = 0; i < 7; i += 1) {
    const t = 0.12 + i * 0.1;
    const side = i % 2 === 0 ? 1 : -1;
    twig(C / 2, 12 + C * 0.84 * t, C * (0.34 - t * 0.22), side * 0.75, i + 1);
  }
}

/** A feather-leaved palm frond: a rib up the middle, leaflets swept forward. */
function paintFrond(p: Painter): void {
  const length = C * 0.92;
  p.stroke(C / 2, 6, C / 2, 6 + length, 3, 0.5);
  for (let i = 0; i < 46; i += 1) {
    const t = i / 46;
    const y = 10 + length * t;
    const leaflet = (88 - 70 * t) * (0.85 + 0.3 * hash('fr-l', i));
    for (const side of [-1, 1]) {
      p.leaf(
        C / 2,
        y,
        leaflet,
        5.5,
        side * (0.95 - 0.35 * t) + (hash('fr-a', i * 2 + side) - 0.5) * 0.2,
        0.66 + 0.34 * hash('fr-s', i * 2 + side),
        {
          fullness: 0.6,
        },
      );
    }
  }
}

/** A fan palm leaf: stiff segments spread from one point, split at the tips. */
function paintFan(p: Painter): void {
  const x = C / 2;
  const y = 14;
  for (let i = 0; i < 34; i += 1) {
    const a = -1.45 + (2.9 * i) / 33 + (hash('fan-a', i) - 0.5) * 0.06;
    const length = C * (0.7 + 0.18 * Math.cos(a * 0.9)) * (0.92 + 0.12 * hash('fan-l', i));
    p.leaf(x, y, length, 11, a, 0.7 + 0.3 * hash('fan-s', i), { rib: true, fullness: 0.35 });
  }
}

/** A grass tuft: blades from the base, dark at the root and pale at the tip. */
function paintGrass(p: Painter): void {
  for (let i = 0; i < 70; i += 1) {
    const x = C / 2 + (hash('gr-x', i) - 0.5) * C * 0.22;
    const a = (hash('gr-a', i) - 0.5) * 1.1;
    const length = C * (0.55 + 0.38 * hash('gr-l', i));
    const segments = 6;
    for (let s = 0; s < segments; s += 1) {
      const t0 = s / segments;
      const bend = a * (1 + t0 * 0.8);
      const sx = x + Math.sin(a) * length * t0 + Math.sin(bend) * length * t0 * t0 * 0.3;
      const sy = 6 + Math.cos(a) * length * t0;
      p.leaf(sx, sy, length / segments + 3, 5 - 3.2 * t0, bend, 0.5 + 0.5 * t0, {
        fullness: 0.15,
        warm: t0,
      });
    }
  }
}

/** Blossom: small five-petalled flowers in loose heads. */
function paintBlossom(p: Painter): void {
  for (let i = 0; i < 150; i += 1) {
    const a = hash('bs-a', i) * Math.PI * 2;
    const r = Math.sqrt(hash('bs-r', i)) * C * 0.4;
    const x = C / 2 + Math.cos(a) * r;
    const y = C / 2 + Math.sin(a) * r;
    const size = 5 + hash('bs-z', i) * 4;
    const turn = hash('bs-t', i) * Math.PI;
    for (let k = 0; k < 5; k += 1) {
      p.leaf(
        x,
        y,
        size * 1.6,
        size * 1.2,
        turn + (k * Math.PI * 2) / 5,
        0.86 + 0.14 * hash('bs-s', i),
        {
          fullness: 0.5,
        },
      );
    }
    p.disc(x, y, size * 0.35, 0.62, 1);
  }
}

/** A paddle leaf: one broad blade on its stalk, torn here and there. */
function paintPaddle(p: Painter): void {
  p.stroke(C / 2, 4, C / 2, 60, 6, 0.55);
  p.leaf(C / 2, 54, C * 0.76, C * 0.4, 0, 0.92, { rib: true, fullness: 0.65 });
  for (let i = 0; i < 5; i += 1) {
    const y = 90 + i * 26 + hash('pd-y', i) * 10;
    const side = i % 2 === 0 ? 1 : -1;
    for (let k = 0; k < 44; k += 1) p.erase(C / 2 + side * (5 + k), y + k * 0.45);
  }
}

/** Bark: opaque, streaked along the stem, rough in the grey between. */
function paintBark(p: Painter): void {
  for (let y = 0; y < C; y += 1) {
    for (let x = 0; x < C; x += 1) {
      const streak =
        hash('bk-x', Math.floor(x / 3)) * 0.5 +
        hash('bk-y', Math.floor(x / 7) * 97 + Math.floor(y / 19)) * 0.5;
      const grain = hash('bk-g', x * 263 + y);
      p.plot(x, y, 0.55 + streak * 0.3 + grain * 0.12, 1, 0.4);
    }
  }
}

const PAINT: Readonly<Record<FoliageCell, (p: Painter) => void>> = {
  broadleaf: paintBroadleaf,
  needles: paintNeedles,
  frond: paintFrond,
  fan: paintFan,
  grass: paintGrass,
  blossom: paintBlossom,
  paddle: paintPaddle,
  bark: paintBark,
};

/** Paints one kind of leaf into its own cell of the atlas. */
function paintCell(out: Uint8Array, cell: FoliageCell, index: number): void {
  const x0 = (index % ATLAS.columns) * C;
  const y0 = Math.floor(index / ATLAS.columns) * C;
  const painter = new Painter();
  PAINT[cell](painter);
  const source = painter.data;
  for (let y = y0; y < y0 + C; y += 1) {
    for (let x = x0; x < x0 + C; x += 1) {
      const i = (y * WIDTH + x) * 4;
      const j = ((y - y0) * C + x - x0) * 4;
      const alpha = source[j + 3] ?? 0;
      if (alpha <= 0) continue;
      /* Straight alpha: the colour stays the leaf's even where the edge
         fades, so a mip never darkens the silhouette into a halo. */
      for (let k = 0; k < 3; k += 1) {
        out[i + k] = Math.round(Math.min(1, source[j + k] ?? 0) * 255);
      }
      out[i + 3] = Math.round(Math.min(1, alpha) * 255);
    }
  }
  /* Fill the transparent texels with their cell's mean leaf colour, so the
     filtered edge of a leaf blends towards leaf rather than black. */
  let sum = 0;
  let count = 0;
  for (let y = y0; y < y0 + C; y += 1) {
    for (let x = x0; x < x0 + C; x += 1) {
      const i = (y * WIDTH + x) * 4;
      if ((out[i + 3] ?? 0) > 128) {
        sum += out[i + 1] ?? 0;
        count += 1;
      }
    }
  }
  const mean = count === 0 ? 180 : Math.round(sum / count);
  for (let y = y0; y < y0 + C; y += 1) {
    for (let x = x0; x < x0 + C; x += 1) {
      const i = (y * WIDTH + x) * 4;
      if ((out[i + 3] ?? 0) === 0) {
        out[i] = mean;
        out[i + 1] = mean;
        out[i + 2] = mean;
      }
    }
  }
}

/** The painted atlas as bytes: RGBA, row 0 at the bottom. Pure. */
export function paintFoliageAtlas(): Uint8Array {
  const out = new Uint8Array(WIDTH * HEIGHT * 4);
  ORDER.forEach((cell, index) => {
    paintCell(out, cell, index);
  });
  return out;
}

/* What is painted of the shared atlas so far, a cell at a time. */
let ahead: Uint8Array | null = null;
let painted = 0;

function paintNext(): Uint8Array {
  ahead ??= new Uint8Array(WIDTH * HEIGHT * 4);
  const cell = ORDER[painted];
  if (cell !== undefined) paintCell(ahead, cell, painted);
  painted += 1;
  return ahead;
}

/** The shared atlas in pieces, for a quiet moment before it is needed. */
export const FOLIAGE_STEPS: readonly (() => void)[] = ORDER.map(() => () => {
  if (shared === null) paintNext();
});

let shared: DataTexture | null = null;

/** The one foliage texture, painted on first use and shared after. */
export function foliageAtlas(): DataTexture {
  if (shared !== null) return shared;
  let bytes = paintNext();
  while (painted < ORDER.length) bytes = paintNext();
  ahead = null;
  const texture = new DataTexture(bytes, WIDTH, HEIGHT, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  shared = texture;
  return texture;
}
