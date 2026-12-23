/**
 * One oak for the flat's floor, the kit and the world: bakes the render
 * foundation's `oak-boards` PBR set from the same Poly Haven oak veneer the
 * prop kit's oak and the shared library's wood grain are made from, laid as
 * 20 cm by 1 m boards with staggered ends, a small tone change board to
 * board and a fine shadowed joint between them.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm textures:oak-boards [oak-boards|oak-wide]
 *
 * `oak-wide` is Loft 3B's own floor off the same veneer: boards 25 cm wide
 * and 2 m long, nearly one tone, with joints you find only if you look.
 *
 * Writes `color`, `normal` and `orm` at 1k and 2k as WebP, one 2 m tile,
 * like every other set in `PBR_SETS`. The veneer is CC0
 * (https://polyhaven.com/a/oak_veneer_01) and is logged in ASSETS.csv.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { PBR_SETS, pbrUrl, type TextureSize } from '../../packages/content/src/render/look.ts';
import { repoFile } from '../assets/register-file.ts';
import { CACHE } from '../props/surfaces.ts';

const SLUG = 'oak_veneer_01';
const USER_AGENT = 'roomate-asset-research/1.0';
/** Metres the veneer image covers (its page's real-world size), and the tile the boards fill. */
const VENEER_METRES = 1.83;
type Laid = 'oak-boards' | 'oak-wide';
const TILE_METRES = PBR_SETS['oak-boards'].tileMetres;
/** How each floor is laid: its boards, how far their tones wander, and how dark and deep a joint is. */
const LAID: Readonly<
  Record<
    Laid,
    {
      readonly width: number;
      readonly length: number;
      readonly tone: number;
      readonly jointShade: number;
      readonly groove: number;
      readonly seed: number;
    }
  >
> = {
  'oak-boards': { width: 0.2, length: 1, tone: 0.08, jointShade: 0.55, groove: 0.5, seed: 2468 },
  'oak-wide': { width: 0.25, length: 2, tone: 0.045, jointShade: 0.8, groove: 0.2, seed: 1357 },
};
/** As the kit's oak: a little less saturated, a little brighter, its scan roughness eased. */
const WARMTH = { saturation: 0.92, brightness: 1.06 };
const ROUGHNESS_SCALE = 0.85;

interface FileEntry {
  readonly url: string;
  readonly md5: string;
}

async function fetchVeneer(): Promise<string> {
  const dir = join(CACHE, 'surfaces', `${SLUG}_2k`);
  if (existsSync(join(dir, 'rough.jpg'))) return dir;
  mkdirSync(dir, { recursive: true });
  const response = await fetch(`https://api.polyhaven.com/files/${SLUG}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`files/${SLUG}: HTTP ${String(response.status)}`);
  const files = (await response.json()) as Record<
    string,
    Record<string, Record<string, FileEntry>>
  >;
  for (const [map, name] of [
    ['Diffuse', 'diff.jpg'],
    ['nor_gl', 'nor.jpg'],
    ['Rough', 'rough.jpg'],
  ] as const) {
    const entry = files[map]?.['2k']?.['jpg'];
    if (entry === undefined) throw new Error(`no 2k jpg ${map}`);
    const body = Buffer.from(
      await (await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } })).arrayBuffer(),
    );
    if (createHash('md5').update(body).digest('hex') !== entry.md5)
      throw new Error(`${map}: md5 mismatch`);
    writeFileSync(join(dir, name), body);
  }
  return dir;
}

interface Raw {
  readonly data: Buffer;
  readonly size: number;
}

/**
 * Roughness is blurred a little: its fine speckle is invisible at a floor's
 * distance but costs most of the packed map's weight on the first load.
 */
const ROUGHNESS_BLUR = 2;

async function raw(path: string, channels: 1 | 3, warm = false): Promise<Raw> {
  let image = sharp(readFileSync(path));
  if (warm) image = image.modulate(WARMTH);
  if (channels === 1) image = image.blur(ROUGHNESS_BLUR);
  if (channels === 1) image = image.greyscale();
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, size: info.width };
}

/** A seeded sequence, so every bake lays the same boards. */
function seeded(start: number): () => number {
  let seed = start;
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

async function bake(
  id: Laid,
  px: number,
  size: TextureSize,
  veneer: { colour: Raw; normal: Raw; rough: Raw },
): Promise<void> {
  const BOARD = LAID[id];
  const perMetre = px / TILE_METRES;
  const scale = veneer.colour.size / VENEER_METRES / perMetre;
  const columns = Math.round(TILE_METRES / BOARD.width);
  const rows = Math.round(TILE_METRES / BOARD.length);
  const random = seeded(BOARD.seed);
  // Each board: where its piece of veneer comes from, its tone, and the stagger of its column.
  const boards = Array.from({ length: columns * rows }, () => ({
    u: random() * veneer.colour.size,
    v: random() * veneer.colour.size,
    tone: 1 - BOARD.tone + random() * BOARD.tone * 2,
  }));
  const stagger = Array.from({ length: columns }, () => random());
  const colour = Buffer.alloc(px * px * 3);
  const normal = Buffer.alloc(px * px * 3);
  const orm = Buffer.alloc(px * px * 3);
  const boardPx = { w: px / columns, h: px / rows };
  const joint = Math.max(1, Math.round(perMetre * 0.0015));
  for (let y = 0; y < px; y += 1) {
    for (let x = 0; x < px; x += 1) {
      const column = Math.floor(x / boardPx.w);
      const shifted = (y + (stagger[column] ?? 0) * px) % px;
      const row = Math.floor(shifted / boardPx.h);
      const board = boards[row * columns + column] ?? { u: 0, v: 0, tone: 1 };
      const inX = x - column * boardPx.w;
      const inY = shifted - row * boardPx.h;
      const sx = Math.floor(board.u + inX * scale) % veneer.colour.size;
      const sy = Math.floor(board.v + inY * scale) % veneer.colour.size;
      const s = sy * veneer.colour.size + sx;
      // The joint: distance to the nearest board edge, in pixels.
      const edge = Math.min(inX, boardPx.w - 1 - inX, inY, boardPx.h - 1 - inY);
      const inJoint = edge < joint;
      const shade = inJoint ? BOARD.jointShade : 1;
      const o = (y * px + x) * 3;
      for (let c = 0; c < 3; c += 1) {
        colour[o + c] = Math.min(
          255,
          Math.round((veneer.colour.data[s * 3 + c] ?? 0) * board.tone * shade),
        );
      }
      if (inJoint) {
        // A groove: the normal leans away from the board's edge.
        const nx = inX < joint ? -BOARD.groove : boardPx.w - 1 - inX < joint ? BOARD.groove : 0;
        const ny = inY < joint ? BOARD.groove : boardPx.h - 1 - inY < joint ? -BOARD.groove : 0;
        const length = Math.hypot(nx, ny, 1);
        normal.set(
          [
            Math.round(128 + (nx / length) * 127),
            Math.round(128 + (ny / length) * 127),
            Math.round(128 + (1 / length) * 127),
          ],
          o,
        );
      } else {
        normal.set(veneer.normal.data.subarray(s * 3, s * 3 + 3), o);
      }
      orm.set(
        [inJoint ? 150 : 255, Math.round((veneer.rough.data[s] ?? 128) * ROUGHNESS_SCALE), 0],
        o,
      );
    }
  }
  const files = {
    color: sharp(colour, { raw: { width: px, height: px, channels: 3 } }).webp({
      quality: 72,
      effort: 6,
    }),
    normal: sharp(normal, { raw: { width: px, height: px, channels: 3 } }).webp({
      quality: 80,
      effort: 6,
    }),
    orm: sharp(orm, { raw: { width: px, height: px, channels: 3 } }).webp({
      quality: 70,
      effort: 6,
    }),
  };
  for (const map of ['color', 'normal', 'orm'] as const) {
    const target = repoFile(`apps/client/public${pbrUrl(id, size, map)}`);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, await files[map].toBuffer());
  }
  console.log(`${id}: ${size} baked`);
}

async function main(): Promise<void> {
  const dir = await fetchVeneer();
  const [colour, normal, rough] = await Promise.all([
    raw(join(dir, 'diff.jpg'), 3, true),
    raw(join(dir, 'nor.jpg'), 3),
    raw(join(dir, 'rough.jpg'), 1),
  ]);
  const asked = process.argv[2];
  for (const id of ['oak-boards', 'oak-wide'] as const) {
    if (asked !== undefined && asked !== id) continue;
    await bake(id, 1024, '1k', { colour, normal, rough });
    await bake(id, 2048, '2k', { colour, normal, rough });
  }
}

await main();
