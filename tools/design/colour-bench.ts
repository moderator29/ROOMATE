/**
 * Where a raccoon's colour goes on its way to the screen: his own map with
 * no light, then the room's, each drawn in his bind pose so it can be laid
 * beside his approved sheet.
 *
 *     pnpm tsx tools/design/colour-bench.ts <baseUrl> <outDir> <ids> [stages]
 *
 * `stages` are those of `apps/client/src/dev/colourBench.ts`; `flat@0.15`
 * draws the room at that environment strength. The page is the dev server's.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from '../perf/browser.ts';

/** The bench as the dev server serves it: not a module this file can be checked against. */
const BENCH: string = '/src/dev/colourBench.ts';

const [base, out, ids, stages = 'texture,flat'] = process.argv.slice(2);
if (base === undefined || out === undefined || ids === undefined) {
  throw new Error('colour-bench.ts <baseUrl> <outDir> <ids> [stages]');
}

interface Bench {
  readonly draw: (id: string, stage: string, head: boolean, env?: number) => Promise<string>;
}

mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.goto(`${base}/portrait.html`, { waitUntil: 'domcontentloaded' });
  for (const id of ids.split(',')) {
    for (const asked of stages.split(',')) {
      const [stage = 'flat', env] = asked.split('@');
      const picture = await page.evaluate(
        async ([module, who, at, strength]) => {
          const bench = (await import(module)) as Bench;
          return bench.draw(who, at, false, strength === null ? undefined : Number(strength));
        },
        [BENCH, id, stage, env ?? null] as const,
      );
      writeFileSync(
        join(out, `${id}-${asked}.png`),
        Buffer.from(picture.split(',')[1] ?? '', 'base64'),
      );
      console.log(id, asked);
    }
  }
} finally {
  await browser.close();
}
