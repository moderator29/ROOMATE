/**
 * Where the perf tools read and write, and the one place `BUDGETS.md` is
 * written from.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderBudgets, type FirstLoadFile, type ScenesFile } from './report.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');

export const DIST = join(ROOT, 'apps/client/dist');

/**
 * `--out <dir>` sends everything somewhere else, which is what CI does. A
 * relative dir is taken from where the command ran; an absolute one is used
 * as it is (joining it on would write it inside the repo).
 */
export function outDirFrom(argv: readonly string[], cwd: string): string {
  const at = argv.indexOf('--out');
  const named = at === -1 ? undefined : argv[at + 1];
  return named === undefined || named.startsWith('--')
    ? join(ROOT, 'docs/perf')
    : resolve(cwd, named);
}

const outDir = (): string => outDirFrom(process.argv, process.cwd());

function readJson<T>(path: string): T | null {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text.endsWith('\n') ? text : `${text}\n`);
}

const scenesPath = (): string => join(outDir(), 'scenes.json');
const firstLoadPath = (): string => join(outDir(), 'first-load.json');

export function readScenes(): ScenesFile | null {
  return readJson<ScenesFile>(scenesPath());
}

export function refresh(): void {
  write(
    join(outDir(), 'BUDGETS.md'),
    renderBudgets(readScenes(), readJson<FirstLoadFile>(firstLoadPath())),
  );
}

export function writeScenes(scenes: ScenesFile): void {
  write(scenesPath(), JSON.stringify(scenes, null, 2));
  refresh();
}

export function writeFirstLoad(load: FirstLoadFile): void {
  write(firstLoadPath(), JSON.stringify(load, null, 2));
  refresh();
}
