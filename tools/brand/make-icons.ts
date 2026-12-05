/**
 * Write every ROOMATE brand mark, then render the PNGs the app and the
 * stores need.
 *
 *   pnpm brand:icons
 *
 * Idempotent: it rewrites the same files from the same geometry every run,
 * so the output is reproducible and nothing is ever downloaded.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  bannerSvg,
  coinPlusSvg,
  coinStackSvg,
  coinSvg,
  crownSvg,
  iconSvg,
  loaderSvg,
  ogSvg,
  wordmarkMonoSvg,
  wordmarkSvg,
} from './brand.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = resolve(HERE, '../../apps/client/public');
const BRAND = join(PUBLIC, 'brand');

/** The `any` icon is full-bleed; the maskable one keeps a 20% safe margin. */
const ICON_ANY = iconSvg(0.1);
const ICON_MASKABLE = iconSvg(0.26);

const SVGS: ReadonlyArray<readonly [string, string]> = [
  ['wordmark.svg', wordmarkSvg()],
  ['wordmark-mono.svg', wordmarkMonoSvg()],
  ['crown.svg', crownSvg()],
  ['banner.svg', bannerSvg()],
  ['icon-master.svg', ICON_ANY],
  ['icon-maskable.svg', ICON_MASKABLE],
  ['loader.svg', loaderSvg()],
  ['coin.svg', coinSvg()],
  ['coin-stack.svg', coinStackSvg()],
  ['coin-plus.svg', coinPlusSvg()],
  ['og.svg', ogSvg()],
];

interface PngJob {
  readonly svg: string;
  readonly out: string;
  readonly width: number;
  readonly height?: number;
}

const PNGS: readonly PngJob[] = [
  { svg: ICON_ANY, out: join(PUBLIC, 'icon-192.png'), width: 192 },
  { svg: ICON_ANY, out: join(PUBLIC, 'icon-512.png'), width: 512 },
  { svg: ICON_MASKABLE, out: join(PUBLIC, 'icon-512-maskable.png'), width: 512 },
  { svg: ICON_ANY, out: join(PUBLIC, 'apple-touch-icon.png'), width: 180 },
  { svg: ICON_ANY, out: join(PUBLIC, 'favicon.png'), width: 32 },
  { svg: ogSvg(), out: join(PUBLIC, 'og.png'), width: 1200, height: 630 },
  { svg: coinSvg(), out: join(BRAND, 'coin-32.png'), width: 32 },
  { svg: coinSvg(), out: join(BRAND, 'coin-64.png'), width: 64 },
  { svg: coinStackSvg(), out: join(BRAND, 'coin-stack-32.png'), width: 32 },
  { svg: coinStackSvg(), out: join(BRAND, 'coin-stack-64.png'), width: 64 },
  { svg: coinPlusSvg(), out: join(BRAND, 'coin-plus-32.png'), width: 32 },
  { svg: coinPlusSvg(), out: join(BRAND, 'coin-plus-64.png'), width: 64 },
];

export async function renderPng(job: PngJob): Promise<void> {
  const image = sharp(Buffer.from(job.svg), { density: 384 }).resize({
    width: job.width,
    height: job.height,
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
  await image.png({ compressionLevel: 9 }).toFile(job.out);
}

async function main(): Promise<void> {
  mkdirSync(BRAND, { recursive: true });

  for (const [name, source] of SVGS) {
    writeFileSync(join(BRAND, name), source, 'utf8');
  }
  // The shell links /icon.svg directly; keep it the same mark as the PNGs.
  writeFileSync(join(PUBLIC, 'icon.svg'), ICON_ANY, 'utf8');

  for (const job of PNGS) {
    await renderPng(job);
  }

  console.warn(`brand: wrote ${String(SVGS.length + 1)} SVGs and ${String(PNGS.length)} PNGs`);
}

await main();
