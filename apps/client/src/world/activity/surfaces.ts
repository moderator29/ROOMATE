/**
 * The sports centre's surfaces, generated rather than downloaded: rubber
 * gym floor with its flecks, pool tile with grout, timber cladding, a
 * board-marked concrete, lawn and water.
 *
 * The same approach as `world/detailMap.ts`: a seeded lattice, no
 * `Math.random`, no bytes on the first load. Each map is made once and
 * shared. Colour is in the texture here (not multiplied into a flat
 * material), because these are the surfaces the camera sits closest to.
 */

import {
  DataTexture,
  LinearMipmapLinearFilter,
  LinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  NoColorSpace,
  type Texture,
  UnsignedByteType,
} from 'three';

const SIZE = 256;

function hash(x: number, y: number, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  h = Math.imul(h ^ (((x % SIZE) + SIZE) % SIZE), 16_777_619);
  h = Math.imul(h ^ (((y % SIZE) + SIZE) % SIZE), 16_777_619);
  h ^= h >>> 13;
  return ((h >>> 0) % 4096) / 4096;
}

/** Smooth value noise over a lattice of `cells`, tiling at the texture's edge. */
function noise(x: number, y: number, cells: number, salt: number): number {
  const fx = (x / SIZE) * cells;
  const fy = (y / SIZE) * cells;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const at = (a: number, b: number): number =>
    hash(((a % cells) + cells) % cells, ((b % cells) + cells) % cells, salt);
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
  return top + (bottom - top) * sy;
}

type Rgb = readonly [number, number, number];

function make(pixel: (x: number, y: number) => Rgb, colour: boolean): Texture {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const [r, g, b] = pixel(x, y);
      const i = (y * SIZE + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(r)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const cache = new Map<string, Texture>();

function once(key: string, build: () => Texture): Texture {
  const held = cache.get(key);
  if (held !== undefined) return held;
  const made = build();
  cache.set(key, made);
  return made;
}

/** Charcoal rubber tiles with grey and a few blue flecks, 1 m tiles at four to a texture. */
export function rubberFloor(): Texture {
  return once('rubber', () =>
    make((x, y) => {
      const base: Rgb = [46, 48, 52];
      const fleck = hash(x, y, 11);
      const seam = x % 64 === 0 || y % 64 === 0 ? 0.72 : 1;
      const tone = 0.92 + noise(x, y, 8, 3) * 0.12;
      let c: Rgb = [base[0] * tone, base[1] * tone, base[2] * tone];
      if (fleck > 0.96) c = mix(c, [120, 122, 126], 0.45);
      else if (fleck > 0.95) c = mix(c, [64, 96, 140], 0.5);
      return [c[0] * seam, c[1] * seam, c[2] * seam];
    }, true),
  );
}

/** Pale pool tile with grout: 16 tiles across the texture. */
export function poolTile(): Texture {
  return once('tile', () =>
    make((x, y) => {
      const grout = x % 16 < 1 || y % 16 < 1;
      const glaze = 0.94 + noise(x, y, 16, 7) * 0.06 + (hash(x >> 4, y >> 4, 5) - 0.5) * 0.05;
      const tile: Rgb = [222 * glaze, 238 * glaze, 240 * glaze];
      return grout ? [178, 190, 192] : tile;
    }, true),
  );
}

/** Deck tile for the pool surround: warm grey, larger, slightly rough. */
export function deckTile(): Texture {
  return once('deck', () =>
    make((x, y) => {
      const grout = x % 64 < 2 || y % 64 < 2;
      const tone = 0.9 + noise(x, y, 32, 9) * 0.1 + (hash(x >> 6, y >> 6, 4) - 0.5) * 0.06;
      return grout ? [128, 124, 118] : [172 * tone, 164 * tone, 152 * tone];
    }, true),
  );
}

/** Light timber cladding: vertical boards with grain and dark joints. */
export function timber(): Texture {
  return once('timber', () =>
    make((x, y) => {
      const board = Math.floor(x / 32);
      const joint = x % 32 < 2;
      const grain = noise(x * 6, y, 6, 20 + board) * 0.5 + noise(x * 2, y * 0.5, 24, 30) * 0.5;
      const shade = 0.86 + (hash(board, 0, 17) - 0.5) * 0.1 + grain * 0.14;
      return joint ? [92, 70, 50] : [204 * shade, 164 * shade, 118 * shade];
    }, true),
  );
}

/** Pale board-marked concrete for walls and the ceiling. */
export function concrete(): Texture {
  return once('concrete', () =>
    make((x, y) => {
      const tone = 0.88 + noise(x, y, 12, 41) * 0.08 + noise(x, y, 48, 43) * 0.04;
      const line = y % 64 < 1 ? 0.92 : 1;
      return [186 * tone * line, 182 * tone * line, 174 * tone * line];
    }, true),
  );
}

/** Short lawn, for the park outside the glazing. */
export function lawn(): Texture {
  return once('lawn', () =>
    make((x, y) => {
      const blade = hash(x, y, 61);
      const patch = noise(x, y, 6, 63);
      const c = mix([78, 118, 58], [112, 146, 70], patch);
      return blade > 0.8 ? mix(c, [140, 170, 90], 0.4) : c;
    }, true),
  );
}

/** A soft ripple map for the water's surface normals, greyscale. */
export function ripples(): Texture {
  return once('ripples', () =>
    make((x, y) => {
      const h = (a: number, b: number): number =>
        noise(a, b, 8, 71) * 0.6 + noise(a, b, 24, 73) * 0.4;
      const dx = h(x + 1, y) - h(x - 1, y);
      const dy = h(x, y + 1) - h(x, y - 1);
      return [128 - dx * 900, 128 - dy * 900, 255];
    }, false),
  );
}

/**
 * A tower facade for the skyline beyond the park: glass bands and floor
 * slabs, three storeys to a texture. At night some windows are lit, chosen
 * from the lattice, never at random.
 */
export function facade(night: boolean): Texture {
  return once(`facade-${night ? 'night' : 'day'}`, () =>
    make((x, y) => {
      const storey = Math.floor(y / 85);
      const slab = y % 85 < 14;
      const bay = Math.floor(x / 32);
      const mullion = x % 32 < 3;
      if (slab) return night ? [34, 38, 46] : [176, 180, 182];
      if (mullion) return night ? [20, 24, 30] : [70, 78, 86];
      const lit = hash(bay, storey, 81) > 0.55;
      if (night) return lit ? [250, 214, 150] : [26, 34, 48];
      const sky = 0.85 + noise(x, y, 4, 83) * 0.15;
      return [120 * sky, 150 * sky, 170 * sky];
    }, true),
  );
}

/**
 * Farmland and park seen from the sky: a patchwork of fields with hedgerow
 * lines between them, eight fields to a texture, no two the same shade.
 */
export function fields(): Texture {
  return once('fields', () =>
    make((x, y) => {
      /* Boundaries wobble, so the fields read as farmland and not a grid. */
      const wx = x + (noise(x, y, 6, 95) - 0.5) * 22;
      const wy = y + (noise(x + 97, y + 31, 6, 96) - 0.5) * 22;
      const fx = Math.floor(wx / 64);
      const fy = Math.floor(wy / 48);
      const edge = Math.min(((wx % 64) + 64) % 64, ((wy % 48) + 48) % 48);
      const pick = hash(fx, fy, 91);
      const base: Rgb =
        pick < 0.45
          ? [92, 136, 66]
          : pick < 0.7
            ? [122, 152, 78]
            : pick < 0.85
              ? [168, 158, 96]
              : [140, 114, 80];
      const tone = 0.88 + noise(x, y, 24, 93) * 0.12;
      const shade: Rgb = [base[0] * tone, base[1] * tone, base[2] * tone];
      return edge < 2.2 ? mix(shade, [50, 76, 42], 0.8) : shade;
    }, true),
  );
}
