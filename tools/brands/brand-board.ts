/**
 * The brand board: every brand's mark, sign and colours on one sheet.
 *
 * `pnpm brands:board`. A review tool for the lanes, not a game screen. Every
 * picture on it comes out of the mark pipeline the game uses
 * (`packages/content/src/brands/pipeline.ts`, `DECISIONS.md` R-33): the full
 * colour mark, the sign face by day and by night, and the three flat marks
 * (interface, receipt, uniform). A reviewer sees forty-odd identities side
 * by side and catches two that look alike, a sign that cannot be read, a
 * flat mark that lost its figure, or a mark that resembles somebody else's.
 *
 * Writes PNGs at the four playing sizes into `docs/screens/commerce/`, plus
 * the day and night sign atlases as the client will paint them. Nothing here
 * samples a clock or a random number, so re-running it on unchanged data
 * rewrites the same pictures.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import {
  BRANDS,
  SIGN_FACE,
  flatMarkSvg,
  markSvg,
  signAtlas,
  signSvg,
  type Brand,
  type SignTime,
} from '../../packages/content/src/brands/index.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../../docs/screens/commerce');

const SIZES = [
  { name: 'phone', width: 844, height: 390 },
  { name: 'phone-small', width: 780, height: 360 },
  { name: 'tablet', width: 1180, height: 820 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

function clock(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

function card(brand: Brand): string {
  const hours =
    brand.hours.opens === brand.hours.closes
      ? 'Open all hours'
      : `${clock(brand.hours.opens)}–${clock(brand.hours.closes)}`;
  const swatches = (['primary', 'secondary', 'accent', 'ink', 'paper'] as const)
    .map((slot) => `<i style="background:${brand.palette[slot]}"></i>`)
    .join('');
  return `<article>
    <div class="top">
      <div class="mark">${markSvg(brand, { background: true })}</div>
      <div class="signs">
        <div class="sign">${signSvg(brand, 'day')}</div>
        <div class="sign">${signSvg(brand, 'night')}</div>
      </div>
    </div>
    <div class="flat">
      <span class="ui">${flatMarkSvg(brand, 'interface')}</span>
      <span>${flatMarkSvg(brand, 'receipt')}</span>
      <span>${flatMarkSvg(brand, 'uniform')}</span>
      <div class="sw">${swatches}</div>
    </div>
    <p class="tag">${brand.tagline}</p>
    <p class="meta">${brand.category} · ${brand.district} · ${hours}</p>
  </article>`;
}

function page(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { background: #16171a; color: #eceae4; font: 14px/1.3 system-ui, sans-serif; padding: 12px; }
    h1 { font-size: 16px; font-weight: 600; margin-bottom: 10px; color: #b9b6ae; }
    main { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; }
    article { background: #22242a; border-radius: 8px; padding: 8px; }
    .top { display: flex; gap: 8px; }
    .mark svg { width: 60px; height: 60px; border-radius: 6px; display: block; }
    .signs { flex: 1; min-width: 0; display: grid; gap: 3px; }
    .sign svg { width: 100%; height: auto; display: block; border-radius: 3px; }
    .flat { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
    .flat svg { width: 26px; height: 26px; display: block; border-radius: 3px; }
    .flat .ui { color: #eceae4; }
    .tag { font-size: 14px; color: #d8d4cb; margin-top: 4px; }
    .meta { font-size: 14px; color: #8e8a82; }
    .sw { display: flex; gap: 3px; margin-left: auto; }
    .sw i { width: 16px; height: 10px; border-radius: 2px; outline: 1px solid #0004; }
  </style></head><body><h1>ROOMATE brand bible — ${BRANDS.length} brands</h1><main>${BRANDS.map(card).join('')}</main></body></html>`;
}

/** One atlas, laid out exactly as `signAtlas` says, for the time of day. */
function atlasPage(time: SignTime): string {
  const atlas = signAtlas(BRANDS);
  const cells = atlas.cells
    .map((cell) => {
      const brand = BRANDS.find((entry) => entry.id === cell.brandId);
      if (brand === undefined) return '';
      return `<div style="position:absolute;left:${cell.x}px;top:${cell.y}px;width:${SIGN_FACE.width}px;height:${SIGN_FACE.height}px">${signSvg(brand, time)}</div>`;
    })
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>* { margin: 0; } body { width: ${atlas.width}px; height: ${atlas.height}px; position: relative; background: #000; }</style></head><body>${cells}</body></html>`;
}

/** Shots are JPEG, at most this wide, so checkouts stay small (coordinator, 14 December). */
const MAX_SHOT_WIDTH = 1280;
const JPEG_QUALITY = 84;

/** The image's own Chromium where there is one, as `playwright.config.ts` does. */
function chromiumPath(): string | undefined {
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  if (named !== undefined && named !== '') return named;
  const bundled = '/opt/pw-browsers/chromium';
  return existsSync(bundled) ? bundled : undefined;
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const found = chromiumPath();
  const browser = await chromium.launch(found === undefined ? {} : { executablePath: found });
  try {
    const html = page();
    for (const size of SIZES) {
      const view = await browser.newPage({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: Math.min(1, MAX_SHOT_WIDTH / size.width),
      });
      await view.setContent(html);
      await view.screenshot({
        path: join(OUT, `brand-board-${size.name}.jpg`),
        fullPage: true,
        quality: JPEG_QUALITY,
      });
      await view.close();
    }
    const atlas = signAtlas(BRANDS);
    for (const time of ['day', 'night'] as const) {
      const view = await browser.newPage({
        viewport: { width: atlas.width, height: atlas.height },
        deviceScaleFactor: Math.min(1, MAX_SHOT_WIDTH / atlas.width),
      });
      await view.setContent(atlasPage(time));
      await view.screenshot({ path: join(OUT, `sign-atlas-${time}.jpg`), quality: JPEG_QUALITY });
      await view.close();
    }
  } finally {
    await browser.close();
  }
}

await main();
