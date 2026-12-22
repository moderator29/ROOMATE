/**
 * Opens every script file of the production build on its own and fails if
 * any of them breaks as it runs.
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

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { flag, launch, serve, type Served } from './browser.ts';
import { DIST } from './files.ts';

const named = flag('base-url');
const files = readdirSync(join(DIST, 'assets')).filter((name) => name.endsWith('.js'));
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
