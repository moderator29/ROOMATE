/**
 * The living room's rug, drawn: a thick tufted wool rug in one dusk colour,
 * with a few broad soft shapes carved into the pile and a single fine line
 * wandering through. Quiet on purpose: it is what the room stands on. Our
 * own drawing, from no country's craft, seeded so it bakes the same twice.
 */

/** Where the rug and the portrait sit on the shared sheet, in pixels. */
export const RUG_SHEET = {
  width: 1408,
  height: 1472,
  rug: { left: 0, top: 0, width: 1408, height: 972 },
  portrait: { left: 0, top: 984, width: 384, height: 480 },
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

/** The rug as raw RGB, row by row. */
export function rugPixels(): Buffer {
  const { width, height } = RUG_SHEET.rug;
  const out = Buffer.alloc(width * height * 3);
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
      const at = (y * width + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        out[at + c] = Math.max(0, Math.min(255, Math.round((colour[c] ?? 0) * light)));
      }
    }
  }
  return out;
}
