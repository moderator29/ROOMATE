/**
 * Turns the photographer's PNGs into what the site serves:
 *
 *   npx tsx tools/stills/encode.ts <raw dir> [--only a,b]
 *
 * `tools/stills/album.json` names each picture, its raw PNG, and the widths
 * it is served at. Each comes out as AVIF and WebP under
 * `apps/client/public/media/stills/`, and `src/site/media/album.json` is
 * rewritten with sizes and a tiny placeholder each. Pictures not in the raw
 * directory keep their last entry.
 */

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { flag } from '../perf/browser.ts';

interface AlbumEntry {
  readonly raw: string;
  readonly widths: readonly number[];
  /** Cut out on transparent: no placeholder, or a ghost of it would show. */
  readonly cutout?: boolean;
  readonly avif?: number;
  readonly webp?: number;
}
interface Still {
  readonly width: number;
  readonly height: number;
  readonly widths: readonly number[];
  readonly blur: string;
}

const OUT = resolve('apps/client/public/media/stills');
const CARD = resolve('apps/client/src/site/media/album.json');

async function main(): Promise<void> {
  const rawDir = resolve(process.argv[2] ?? '.');
  const only = flag('only')?.split(',');
  const album = JSON.parse(readFileSync(resolve('tools/stills/album.json'), 'utf8')) as Record<
    string,
    AlbumEntry
  >;
  const card = (existsSync(CARD) ? JSON.parse(readFileSync(CARD, 'utf8')) : {}) as Record<
    string,
    Still
  >;
  mkdirSync(OUT, { recursive: true });
  for (const [id, entry] of Object.entries(album)) {
    const raw = join(rawDir, `${entry.raw}.png`);
    if ((only !== undefined && !only.includes(id)) || !existsSync(raw)) continue;
    const source = await sharp(raw).toBuffer({ resolveWithObject: true });
    const { width, height } = source.info;
    const widths = entry.widths.filter((w) => w <= width);
    const sizes: string[] = [];
    for (const w of widths) {
      const scaled = sharp(source.data).resize({ width: w, kernel: 'lanczos3' });
      const base = join(OUT, `${id}-${String(w)}`);
      await scaled
        .clone()
        .avif({ quality: entry.avif ?? 58, effort: 6, chromaSubsampling: '4:4:4' })
        .toFile(`${base}.avif`);
      await scaled
        .clone()
        .webp({ quality: entry.webp ?? 80, effort: 6, smartSubsample: true })
        .toFile(`${base}.webp`);
      sizes.push(
        `${String(w)}: ${(statSync(`${base}.avif`).size / 1024).toFixed(0)}/${(statSync(`${base}.webp`).size / 1024).toFixed(0)} KB`,
      );
    }
    const blur =
      entry.cutout === true
        ? ''
        : `data:image/webp;base64,${(
            await sharp(source.data).resize({ width: 24 }).webp({ quality: 40 }).toBuffer()
          ).toString('base64')}`;
    card[id] = { width, height, widths, blur };
    console.log(id, `${String(width)}x${String(height)}`, sizes.join('  '));
  }
  const sorted = Object.fromEntries(Object.entries(card).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(CARD, `${JSON.stringify(sorted, null, 2)}\n`);
}

await main();
