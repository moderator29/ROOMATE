/**
 * Opens every script file of the production build on its own and fails if
 * any of them breaks as it runs, or if a step of opening the game needs more
 * script than its budget (`SCRIPT_BUDGETS`, `docs/perf/LOADING-RULES.md`).
 *
 *   tools/dev/heavy.sh pnpm build:client
 *   pnpm perf:chunks                       # or --base-url <url>
 *
 * How the bundler cuts the script decides what order it runs in, and a cut
 * that runs a file before the data it reads is invisible to the type check
 * and to every unit test: on 22 December the game would not open at all with
 * all of them green. Each file gets a blank page, so nothing another file
 * did can hide it. No 3D is drawn, so it needs no render lock.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { SCRIPT_BUDGETS } from '../../packages/content/src/perf/budgets.ts';
import { flag, launch, serve, type Served } from './browser.ts';
import { DIST } from './files.ts';

const named = flag('base-url');
const files = readdirSync(join(DIST, 'assets')).filter((name) => name.endsWith('.js'));

const sourceOf = (file: string): string => readFileSync(join(DIST, 'assets', file), 'utf8');

/** A file and everything it imports outright: what must arrive before it can run. */
function closure(file: string, into = new Set<string>()): Set<string> {
  if (into.has(file)) return into;
  into.add(file);
  const imports = /(?:^|[;}\n])import\s*(?:[\w*{}\s,$]+?from)?\s*["']\.\/([^"']+\.js)["']/g;
  for (const [, next] of sourceOf(file).matchAll(imports)) {
    if (next !== undefined) closure(next, into);
  }
  return into;
}

const servedSize = (file: string): number =>
  brotliCompressSync(sourceOf(file), { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }).length;

let over = false;
for (const [step, budget] of Object.entries(SCRIPT_BUDGETS)) {
  const entry = files.find((name) => name.startsWith(`${step}-`));
  if (entry === undefined) {
    console.error(`No file for ${step}: is it still an entry of its own?`);
    over = true;
    continue;
  }
  const bytes = [...closure(entry)].reduce((sum, file) => sum + servedSize(file), 0);
  const kb = (n: number): string => `${Math.round(n / 1000)} KB`;
  console.log(`${step.padEnd(12)} ${kb(bytes)} of ${kb(budget)}${bytes > budget ? '  OVER' : ''}`);
  if (bytes > budget) over = true;
}

const served: Served =
  named === undefined
    ? await serve('preview', Number(flag('port') ?? 5298))
    : { baseUrl: named, stop: () => undefined };
const browser = await launch();
const broken: string[] = [];
try {
  const page = await browser.newPage();
  await page.route('**/blank', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<div id="root"></div>' }),
  );
  for (const file of files) {
    await page.goto(`${served.baseUrl}/blank`);
    const said = await page.evaluate<string>(
      `import('/assets/${file}').then(() => '', (error) => String(error))`,
    );
    if (said !== '') broken.push(`${file}: ${said}`);
  }
} finally {
  await browser.close();
  served.stop();
}

if (broken.length > 0) {
  console.error(`${broken.length} of ${files.length} files break as they run:`);
  for (const line of broken) console.error(`  ${line}`);
  process.exitCode = 1;
} else {
  console.log(`All ${files.length} script files open.`);
}
if (over) process.exitCode = 1;
