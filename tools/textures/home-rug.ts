/**
 * The living room's rug, drawn: a thick tufted wool rug in one dusk colour,
 * with a few broad soft shapes carved into the pile and a single fine line
 * wandering through. Quiet on purpose: it is what the room stands on. Our
 * own drawing, from no country's craft, seeded so it bakes the same twice.
 */

/** Where each printed thing sits on the shared sheet, in pixels. */
export const RUG_SHEET = {
  width: 1408,
  height: 2048,
  rug: { left: 0, top: 0, width: 1408, height: 972 },
  portrait: { left: 0, top: 984, width: 384, height: 480 },
  mat: { left: 396, top: 984, width: 640, height: 640 },
  note: { left: 1048, top: 984, width: 352, height: 440 },
  runner: { left: 0, top: 1636, width: 1408, height: 408 },
} as const;

type Rgb = readonly [number, number, number];
const FIELD: Rgb = [70, 82, 86];
const RAISED: Rgb = [84, 97, 99];
const SUNK: Rgb = [57, 68, 73];
const EDGE: Rgb = [48, 57, 62];
const LINE: Rgb = [146, 118, 84];

const hash = (x: number, y: number, salt: number): number => {
  let h = Math.imul(x ^ 0x9e37, 374_761_393) + Math.imul(y ^ salt, 668_265_263);
  h = Math.imul(h ^ (h >>> 13), 1_274_126_177);
  return ((h ^ (h >>> 16)) >>> 0) / 4_294_967_296;
};

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function noise(x: number, y: number, salt: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, y - j);
  const top = hash(i, j, salt) * (1 - u) + hash(i + 1, j, salt) * u;
  const low = hash(i, j + 1, salt) * (1 - u) + hash(i + 1, j + 1, salt) * u;
  return top * (1 - v) + low * v;
}

/** The broad shapes: middle, half-axes, lean and whether they stand proud of the pile. */
const STONES: readonly (readonly [number, number, number, number, number, boolean])[] = [
  [0.2, 0.3, 0.2, 0.25, 0.4, true],
  [0.48, 0.72, 0.27, 0.2, -0.2, false],
  [0.74, 0.28, 0.2, 0.2, 0.7, false],
  [0.88, 0.78, 0.2, 0.26, 0.2, true],
  [0.05, 0.9, 0.17, 0.24, -0.5, true],
];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Something woven: its colour, and how high it stands at each point, 0 to 1. */
export interface Weave {
  readonly colour: Buffer;
  readonly height: Float32Array;
}

/** The rug, row by row. */
export function rugPixels(): Weave {
  const { width, height } = RUG_SHEET.rug;
  const out = Buffer.alloc(width * height * 3);
  const high = new Float32Array(width * height);
  const ratio = width / height;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const v = y / height;
      const wander = (noise(u * 5, v * 5, 11) - 0.5) * 0.09;
      let colour: Rgb = FIELD;
      let carve = 1;
      for (const [cx, cy, rx, ry, lean, proud] of STONES) {
        const dx = (u - cx) * ratio;
        const dy = v - cy;
        const a = dx * Math.cos(lean) + dy * Math.sin(lean);
        const b = -dx * Math.sin(lean) + dy * Math.cos(lean);
        const r = Math.hypot(a / (rx * ratio), b / ry) + wander;
        colour = mix(colour, proud ? RAISED : SUNK, 1 - smooth(0.965, 1.0, r));
        /* The tufter's shears leave a groove round each. */
        carve -= 0.2 * (1 - smooth(0, 0.028, Math.abs(r - 0.985)));
      }
      const thread = 0.5 + 0.16 * Math.sin(u * 5.2 + 0.6) + 0.07 * Math.sin(u * 12.1 + 2);
      colour = mix(colour, LINE, 0.75 * (1 - smooth(0.0035, 0.007, Math.abs(v - thread))));
      const rim = Math.min(x, y, width - 1 - x, height - 1 - y);
      colour = mix(EDGE, colour, smooth(16, 24, rim));
      /* Wool: tufts a few pixels across, dye that wanders, and pile brushed two ways. */
      const tuft = 0.86 + 0.2 * noise(x / 3.1, y / 3.1, 3) + 0.08 * hash(x, y, 5);
      const dye = 0.93 + 0.14 * noise(u * 9, v * 7, 7);
      const brushed = 0.95 + 0.1 * smooth(0.42, 0.58, noise(u * 3.4, v * 2.6, 19));
      const light = tuft * dye * brushed * carve;
      high[y * width + x] = (0.35 + 0.5 * tuft * brushed) * carve ** 2;
      const at = (y * width + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        out[at + c] = Math.max(0, Math.min(255, Math.round((colour[c] ?? 0) * light)));
      }
    }
  }
  return { colour: out, height: high };
}

const JUTE: Rgb = [184, 160, 118];
const JUTE_DARK: Rgb = [84, 98, 92];

/** A jute mat: a close herringbone in natural fibre, with two blue-grey bands inside its edge. */
export function matPixels(): Weave {
  const { width, height } = RUG_SHEET.mat;
  const out = Buffer.alloc(width * height * 3);
  const high = new Float32Array(width * height);
  const band = 20;
  const cord = 5;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const rim = Math.min(x, y, width - 1 - x, height - 1 - y);
      /* The cords lean one way in one band and back in the next. */
      const way = Math.floor(x / band) % 2 === 0 ? 1 : -1;
      const run = (y + way * (x % band) * 0.7) / cord;
      const over = Math.abs((((run % 1) + 1) % 1) - 0.5) * 2;
      const round = Math.sqrt(Math.max(0, 1 - over * over));
      const gap = Math.min(x % band, band - (x % band)) < 2 ? 0.9 : 1;
      const fibre = 0.84 + 0.3 * noise(x / 1.7, y / 1.7, 31) * hash(x, y >> 1, 33);
      const age = 0.9 + 0.2 * noise(x / 90, y / 70, 35);
      const base = mix(JUTE, JUTE_DARK, (rim > 26 && rim < 58) || (rim > 72 && rim < 80) ? 0.9 : 0);
      const light = (0.62 + 0.42 * round) * gap * fibre * age;
      high[y * width + x] = round * gap;
      const at = (y * width + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        out[at + c] = Math.max(0, Math.min(255, Math.round((base[c] ?? 0) * light)));
      }
    }
  }
  return { colour: out, height: high };
}

const BANDS: readonly (readonly [number, Rgb])[] = [
  [30, [205, 190, 158]],
  [12, [58, 82, 92]],
  [16, [205, 190, 158]],
  [34, [168, 82, 52]],
  [10, [205, 190, 158]],
  [8, [196, 146, 66]],
  [10, [205, 190, 158]],
  [34, [58, 82, 92]],
  [16, [205, 190, 158]],
  [12, [168, 82, 52]],
];

/** The kitchen's runner: a flat cotton weave striped across, washed until the stripes ran a little. */
export function runnerPixels(): Weave {
  const { width, height } = RUG_SHEET.runner;
  const out = Buffer.alloc(width * height * 3);
  const high = new Float32Array(width * height);
  const cycle = BANDS.reduce((sum, [wide]) => sum + wide, 0);
  const colourAt = (x: number): Rgb => {
    let left = ((x % cycle) + cycle) % cycle;
    for (const [wide, colour] of BANDS) {
      if (left < wide) return colour;
      left -= wide;
    }
    return [205, 190, 158];
  };
  for (let y = 0; y < height; y += 1) {
    /* No weaver keeps a stripe dead straight. */
    const bow = (noise(y / 60, 3, 81) - 0.5) * 7;
    for (let x = 0; x < width; x += 1) {
      const rib = Math.abs(((y / 6) % 1) - 0.5) * 2;
      const pick = Math.abs((((x + (Math.floor(y / 6) % 2) * 3) / 6) % 1) - 0.5) * 2;
      const round = Math.sqrt(Math.max(0, 1 - rib * rib)) * (0.7 + 0.3 * (1 - pick));
      const worn = 0.86 + 0.24 * noise(x / 110, y / 80, 83);
      const colour = mix(
        colourAt(x + bow),
        [205, 190, 158],
        0.1 + 0.22 * noise(x / 40, y / 40, 85),
      );
      const light = (0.68 + 0.38 * round) * worn * (0.95 + 0.1 * hash(x, y, 87));
      high[y * width + x] = round;
      const at = (y * width + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        out[at + c] = Math.max(0, Math.min(255, Math.round((colour[c] ?? 0) * light)));
      }
    }
  }
  return { colour: out, height: high };
}

/** How many creases a tile of hide has, and the shortest and longest, as shares of the tile. */
const CREASES = { count: 210, short: 0.05, long: 0.24, lean: 0.5 } as const;

/**
 * Creases in worn hide, as a height field that tiles. Each is a stroke that
 * starts from nothing, bends a little, deepens and runs out again; most lie
 * roughly one way, as folds do where a seat gives, and some fork off.
 */
export function creaseHeights(size: number): Float32Array {
  const high = new Float32Array(size * size).fill(1);
  for (let k = 0; k < CREASES.count; k += 1) {
    const pick = (salt: number): number => hash(k, salt, 71);
    /* Long ones are few. */
    const length = size * (CREASES.short + (CREASES.long - CREASES.short) * pick(1) ** 3);
    const deep = 0.25 + 0.6 * (length / (size * CREASES.long));
    const wide = 1.3 + 2.4 * pick(2) * (length / (size * CREASES.long)) + 0.4;
    let heading = (pick(3) - 0.5) * 2 * CREASES.lean + (pick(4) > 0.82 ? 1.1 : 0);
    let x = pick(5) * size;
    let y = pick(6) * size;
    const steps = Math.round(length);
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      heading += (noise(i / 23, k * 7.3, 73) - 0.5) * 0.07;
      x += Math.cos(heading);
      y += Math.sin(heading);
      const taper = Math.sin(t * Math.PI) ** 0.7;
      const reach = Math.ceil(wide * 2);
      for (let dy = -reach; dy <= reach; dy += 1) {
        for (let dx = -reach; dx <= reach; dx += 1) {
          const px = Math.floor(x) + dx;
          const py = Math.floor(y) + dy;
          const off = Math.hypot(px + 0.5 - x, py + 0.5 - y) / (wide * (0.5 + 0.5 * taper));
          if (off >= 1) continue;
          const at = (((py % size) + size) % size) * size + (((px % size) + size) % size);
          high[at] = Math.min(high[at] ?? 1, 1 - deep * taper * (1 - off * off) ** 1.5);
        }
      }
    }
  }
  return high;
}

/** An OpenGL normal map of a surface, from how high it stands. `wraps` where the tile meets itself. */
export function normalsOf(
  high: Float32Array,
  width: number,
  height: number,
  strength: number,
  wraps = false,
): Buffer {
  const out = Buffer.alloc(width * height * 3);
  const held = (n: number, most: number): number =>
    wraps ? (n + most) % most : Math.min(most - 1, Math.max(0, n));
  const at = (x: number, y: number): number => high[held(y, height) * width + held(x, width)] ?? 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const ny = (at(x, y + 1) - at(x, y - 1)) * strength;
      const long = Math.hypot(nx, ny, 1);
      const i = (y * width + x) * 3;
      out[i] = Math.round((nx / long) * 127 + 128);
      out[i + 1] = Math.round((ny / long) * 127 + 128);
      out[i + 2] = Math.round((1 / long) * 127 + 128);
    }
  }
  return out;
}

/** What Bill-Payer has pinned to the ladder. */
export function noteSvg(): string {
  const { width, height } = RUG_SHEET.note;
  const line = (y: number, text: string, size: number, fill = '#2b2f3a'): string =>
    `<text x="50%" y="${String(y)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="700" font-size="${String(size)}" fill="${fill}">${text}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}">
    <rect width="100%" height="100%" fill="#f3e7c4"/>
    <rect width="100%" height="46" fill="#c4532f"/>
    ${line(118, 'RUNG 4', 56)}
    ${line(176, 'IS ON ORDER', 38)}
    ${line(254, 'It costs 6 Coin.', 32)}
    ${line(298, 'We are splitting it.', 30)}
    ${line(372, 'DO NOT CLIMB', 38, '#a63a22')}
    ${line(414, 'Bill-Payer', 26)}
  </svg>`;
}
