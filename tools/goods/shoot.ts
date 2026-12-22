/**
 * Photographs the goods stage: `tsx tools/goods/shoot.ts <base> <out-dir> <name>=<query>@<w>x<h>[x<density>] ...`
 *
 * Opens `/goods.html` once for each size, waits until the page says it is
 * ready (never a fixed time), then shows and saves one view after another on
 * that same page as JPEGs. It prints what each frame cost: draw calls,
 * triangles, shader programs and textures.
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from '../perf/browser.ts';

const [base, out, ...shots] = process.argv.slice(2);
if (base === undefined || out === undefined || shots.length === 0) {
  throw new Error('usage: shoot.ts <base-url> <out-dir> <name>=<query>@<w>x<h> ...');
}
mkdirSync(out, { recursive: true });

interface Shot {
  readonly name: string;
  readonly query: string;
}

/** The shots by the size they are taken at, each size being one page. */
const bySize = new Map<string, Shot[]>();
for (const shot of shots) {
  const cut = shot.indexOf('=');
  const [query = '', size = '390x844'] = shot
    .slice(cut + 1)
    .replaceAll('+', '&')
    .split('@');
  const row = bySize.get(size) ?? [];
  row.push({ name: shot.slice(0, cut), query });
  bySize.set(size, row);
}

const browser = await launch();
try {
  for (const [size, row] of bySize) {
    const [width = 390, height = 844, density = 2] = size.split('x').map(Number);
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: density });
    const faults: string[] = [];
    page.on('console', (message) => {
      /* The software card complains about being read back for the picture itself. */
      if (message.text().includes('ReadPixels') || message.text().includes('favicon')) return;
      if (message.type() === 'error' || message.type() === 'warning') faults.push(message.text());
    });
    page.on('pageerror', (error) => faults.push(error.message));
    await page.goto(`${base}/goods.html?${row[0]?.query ?? ''}`);
    await page
      .waitForFunction(() => window.roomateGoods?.ready === true, undefined, { timeout: 170_000 })
      .catch((error: unknown) => {
        throw new Error(`${size} never became ready: ${faults.join(' | ')}`, { cause: error });
      });
    for (const { name, query } of row) {
      const tally = await page.evaluate((asked) => {
        window.roomateGoods?.show(asked);
        return window.roomateGoods?.tally();
      }, query);
      await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86 });
      console.log(name, JSON.stringify(tally), faults.length === 0 ? 'console clean' : faults);
    }
    await page.close();
  }
} finally {
  await browser.close();
}

declare global {
  interface Window {
    roomateGoods?: {
      ready: boolean;
      show: (query: string) => void;
      tally: () => { calls: number; triangles: number; programs: number; textures: number };
    };
  }
}
