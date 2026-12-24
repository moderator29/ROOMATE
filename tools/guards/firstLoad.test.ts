/**
 * What a new player downloads before they can move stays under 8 MB.
 *
 * `pnpm perf:first-load` measures it in a browser on a build, and wrote what
 * it saw to `docs/perf/first-load.json`. That is too slow for every push by
 * hand, and between two runs one 11 KB reed diffuser took the load over: its
 * two small pictures were in a format that needs a 263 KB decoder. So this
 * weighs the same list again, with every picture and model as heavy as it is
 * on disk today, and adds what the list cannot know yet: a model stood in the
 * flat since, and the decoder if anything now needs it. Script is as heavy
 * as when it was last measured: only a build can say.
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { FIRST_LOAD_BUDGET } from '../../packages/content/src/perf/budgets.ts';
import { flatModels } from '../perf/flatModels.ts';
import { compressible, type FirstLoadFile } from '../perf/report.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PUBLIC = join(ROOT, 'apps/client/public');
const DECODER = ['/basis/basis_transcoder.js', '/basis/basis_transcoder.wasm'];

const measured = JSON.parse(
  readFileSync(join(ROOT, 'docs/perf/first-load.json'), 'utf8'),
) as FirstLoadFile;

const pathOf = (url: string): string => new URL(url).pathname;
const onDisk = (path: string): string => join(PUBLIC, path);
const weigh = (path: string): number => statSync(onDisk(path)).size;

/** The glTF header is plain text in the file, so the format's name can be read as it lies. */
const needsDecoder = (path: string): boolean =>
  path.endsWith('.ktx2') ||
  (path.endsWith('.glb') && readFileSync(onDisk(path)).includes('KHR_texture_basisu'));

it('weighs under 8 MB with every file as it is today', () => {
  const first = measured.steps.flatMap((step) => step.files);
  const known = new Set(first.map((file) => pathOf(file.url)));
  const stoodThen = new Set(measured.flatModels);
  const unmeasured = flatModels().filter((path) => !stoodThen.has(path));

  /* A file asked for by two steps is sent once. One that has gone is no longer asked for. */
  const media = first.filter(({ url, kind }) => !compressible(url, kind)).map((f) => pathOf(f.url));
  const early = [...new Set([...media, ...unmeasured])].filter((path) => existsSync(onDisk(path)));
  const script = first.filter(({ url, kind }) => compressible(url, kind));

  const decoder = early.some(needsDecoder) && !DECODER.some((path) => known.has(path));
  const total =
    script.reduce((sum, file) => sum + file.servedBytes, 0) +
    [...early, ...(decoder ? DECODER : [])].reduce((sum, path) => sum + weigh(path), 0);

  expect(early.length).toBeGreaterThan(40);
  expect(
    total,
    `First load is about ${(total / 1_000_000).toFixed(2)} MB. Not measured yet: ${unmeasured.join(', ') || 'nothing'}. ` +
      `The texture decoder is ${decoder ? 'needed now, and was not' : 'not a new cost'}. ` +
      'Run `pnpm build:client`, then `pnpm perf:first-load`, to see where it goes.',
  ).toBeLessThan(FIRST_LOAD_BUDGET.totalBytes);
});
