/**
 * Photographs the goods stage: `tsx tools/goods/shoot.ts <base> <out-dir> <name>=<query>@<w>x<h>[x<density>] ...`
 *
 * Each shot opens `/goods.html?<query>` at its size, waits until the page
 * says it is ready (never a fixed time), and saves a JPEG. It prints what the
 * frame cost: draw calls, triangles, shader programs and textures.
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from '../perf/browser.ts';

const [base, out, ...shots] = process.argv.slice(2);
if (base === undefined || out === undefined || shots.length === 0) {
  throw new Error('usage: shoot.ts <base-url> <out-dir> <name>=<query>@<w>x<h> ...');
}
mkdirSync(out, { recursive: true });

const browser = await launch();
try {
  for (const shot of shots) {
    const cut = shot.indexOf('=');
    const [name, rest] = [shot.slice(0, cut), shot.slice(cut + 1)];
    const [query = '', size = '390x844'] = rest.replaceAll('+', '&').split('@');
    const [width = 390, height = 844, density = 2] = size.split('x').map(Number);
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: density });
    const faults: string[] = [];
    page.on('console', (message) => {
      /* The software card complains about being read back for the picture itself. */
      if (message.text().includes('ReadPixels') || message.text().includes('favicon')) return;
      if (message.type() === 'error' || message.type() === 'warning') faults.push(message.text());
    });
    page.on('pageerror', (error) => faults.push(error.message));
    await page.goto(`${base}/goods.html?${query}`);
    await page
      .waitForFunction(() => window.roomateGoods?.ready === true, undefined, { timeout: 170_000 })
      .catch((error: unknown) => {
        throw new Error(`${name} never became ready: ${faults.join(' | ')}`, { cause: error });
      });
    const tally = await page.evaluate(() => window.roomateGoods?.tally());
    await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 86 });
    console.log(name, JSON.stringify(tally), faults.length === 0 ? 'console clean' : faults);
    await page.close();
  }
} finally {
  await browser.close();
}

declare global {
  interface Window {
    roomateGoods?: {
      ready: boolean;
      tally: () => { calls: number; triangles: number; programs: number; textures: number };
    };
  }
}
