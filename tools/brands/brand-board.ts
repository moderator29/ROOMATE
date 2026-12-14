/**
 * The brand board: every brand's mark, sign and colours on one sheet.
 *
 * `pnpm brands:board`. A review tool for the lanes, not a game screen. It
 * draws each brand's mark with the same `markSvg` the game uses, mocks its
 * fascia by day and by night from its signage style, and lays out its five
 * colours, so a reviewer can see thirty-odd identities side by side and catch
 * two that look alike, a sign that cannot be read, or a mark that resembles
 * somebody else's.
 *
 * Writes PNGs at the four playing sizes into `docs/screens/commerce/`.
 * Nothing here samples a clock or a random number, so re-running it on
 * unchanged data rewrites the same picture.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { BRANDS, markSvg, type Brand, type Lettering } from '../../packages/content/src/brands/index.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../../docs/screens/commerce');

const SIZES = [
  { name: 'phone', width: 844, height: 390 },
  { name: 'phone-small', width: 780, height: 360 },
  { name: 'tablet', width: 1180, height: 820 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

/** A stand-in for each lettering style, using only generic families. */
const LETTERING: Readonly<Record<Lettering, string>> = {
  'rounded-heavy': 'font-family: ui-rounded, system-ui, sans-serif; font-weight: 800;',
  'condensed-caps': 'font-family: system-ui, sans-serif; font-weight: 700; font-stretch: condensed; letter-spacing: 0.04em;',
  'wide-geometric': 'font-family: system-ui, sans-serif; font-weight: 600; letter-spacing: 0.14em;',
  'high-contrast-serif': 'font-family: Georgia, serif; font-weight: 400; letter-spacing: 0.06em;',
  slab: 'font-family: Rockwell, Georgia, serif; font-weight: 700;',
  monoline: 'font-family: system-ui, sans-serif; font-weight: 300; letter-spacing: 0.08em;',
  stencil: 'font-family: ui-monospace, monospace; font-weight: 700; letter-spacing: 0.1em;',
  'hand-painted': 'font-family: cursive, serif; font-weight: 600;',
};

function signText(brand: Brand): string {
  if (brand.signage.letterCase === 'upper') return brand.name.toUpperCase();
  if (brand.signage.letterCase === 'lower') return brand.name.toLowerCase();
  return brand.name;
}

function clock(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
}

/**
 * The same sign after dark, by how it is lit: neon glows on black, a
 * lightbox glows through its face, halo letters stand dark against light
 * thrown on the wall behind them, a spot-lit board is lit from above, and an
 * unlit one fades with the street.
 */
function night(brand: Brand): string {
  const { palette, signage } = brand;
  const face = signage.letters === 'primary' ? palette.secondary : palette.primary;
  const letters = palette[signage.letters];
  switch (signage.light) {
    case 'neon':
      return `background:#0b0c10;color:${letters};text-shadow:0 0 6px ${letters},0 0 14px ${letters}aa;`;
    case 'backlit':
    case 'face-lit':
      return `background:${face};color:${letters};box-shadow:0 0 12px ${face}cc;`;
    case 'halo':
      return `background:color-mix(in srgb, ${face} 45%, #000);color:${letters};text-shadow:0 0 5px #fff4d6,0 0 12px #ffe2a8;`;
    case 'spot-lit':
      return `background:linear-gradient(${face}, color-mix(in srgb, ${face} 40%, #000));color:${letters};`;
    case 'unlit':
      return `background:color-mix(in srgb, ${face} 30%, #000);color:color-mix(in srgb, ${letters} 40%, #000);`;
  }
}

function card(brand: Brand): string {
  const { palette, signage } = brand;
  const face = signage.letters === 'primary' ? palette.secondary : palette.primary;
  const letters = palette[signage.letters];
  const hours =
    brand.hours.opens === brand.hours.closes
      ? 'Open all hours'
      : `${clock(brand.hours.opens)}–${clock(brand.hours.closes)}`;
  const swatches = (['primary', 'secondary', 'accent', 'ink', 'paper'] as const)
    .map((slot) => `<i style="background:${palette[slot]}"></i>`)
    .join('');
  return `<article>
    <div class="mark">${markSvg(brand, { background: true })}</div>
    <div class="body">
      <div class="sign" style="background:${face};color:${letters};${LETTERING[signage.lettering]}">${signText(brand)}</div>
      <div class="sign night" style="${night(brand)}${LETTERING[signage.lettering]}">${signText(brand)}</div>
      <p class="tag">${brand.tagline}</p>
      <p class="meta">${brand.category} · ${brand.district} · ${hours}</p>
      <div class="sw">${swatches}</div>
    </div>
  </article>`;
}

function page(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { background: #16171a; color: #eceae4; font: 14px/1.3 system-ui, sans-serif; padding: 12px; }
    h1 { font-size: 16px; font-weight: 600; margin-bottom: 10px; color: #b9b6ae; }
    main { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; }
    article { display: flex; gap: 8px; background: #22242a; border-radius: 8px; padding: 8px; }
    .mark svg { width: 64px; height: 64px; border-radius: 6px; display: block; }
    .body { min-width: 0; flex: 1; }
    .sign { font-size: 15px; padding: 3px 8px; border-radius: 3px; white-space: nowrap; overflow: hidden; }
    .night { background: #0b0c10; margin-top: 3px; }
    .tag { font-size: 14px; color: #d8d4cb; margin-top: 4px; }
    .meta { font-size: 14px; color: #8e8a82; }
    .sw { display: flex; gap: 3px; margin-top: 4px; }
    .sw i { width: 18px; height: 10px; border-radius: 2px; outline: 1px solid #0004; }
  </style></head><body><h1>ROOMATE brand bible — ${BRANDS.length} brands</h1><main>${BRANDS.map(card).join('')}</main></body></html>`;
}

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
      const view = await browser.newPage({ viewport: { width: size.width, height: size.height } });
      await view.setContent(html);
      await view.screenshot({ path: join(OUT, `brand-board-${size.name}.png`), fullPage: true });
      await view.close();
    }
  } finally {
    await browser.close();
  }
}

await main();
