/**
 * Where the perf tools read and write, and the one place `BUDGETS.md` is
 * written from.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderBudgets, type FirstLoadFile, type ScenesFile } from './report.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');

export const DIST = join(ROOT, 'apps/client/dist');

/** `--out <dir>` sends everything somewhere else, which is what CI does. */
function outDir(): string {
  const at = process.argv.indexOf('--out');
  const named = at === -1 ? undefined : process.argv[at + 1];
  return named === undefined ? join(ROOT, 'docs/perf') : join(process.cwd(), named);
}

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
