/**
 * Whether the dev server is serving the code that is on the disk.
 *
 * A server that has been up through a merge can miss a change and go on
 * serving an old copy of one file beside the new copies of the rest. On
 * 22 December one served last hour's `city/crowd.ts` to this hour's
 * `motionLife.ts`: a number that was not there yet turned every walker's
 * head by NaN, and a day's pictures were of a game nobody has.
 *
 * Every module comes with the source it was made from in its map, so each
 * one the page loaded is held against its file.
 */

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';

const ROOT = resolve(import.meta.dirname, '../..');
const MAP = '//# sourceMappingURL=data:application/json;base64,';
const AT_ONCE = 24;

/** The file a dev server's address stands for, or null for anything not ours. */
export function fileFor(address: string, root = ROOT): string | null {
  const path = decodeURIComponent(new URL(address).pathname);
  if (!/\.tsx?$/.test(path) || path.includes('/node_modules/')) return null;
  if (path.startsWith('/@fs/')) {
    const file = path.slice('/@fs'.length);
    return file.startsWith(`${root}/`) ? file : null;
  }
  return path.startsWith('/src/') ? `${root}/apps/client${path}` : null;
}

/** The source a served module was made from, or null when it does not say. */
export function sourceIn(served: string): string | null {
  const at = served.lastIndexOf(MAP);
  if (at === -1) return null;
  const encoded = served.slice(at + MAP.length).split('\n')[0] ?? '';
  const map = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')) as {
    sourcesContent?: (string | null)[];
  };
  return map.sourcesContent?.[0] ?? null;
}

/** Throws, naming the files, when the page is running anything but what is on the disk. */
export async function mustBeFresh(page: Page): Promise<void> {
  const loaded = await page.evaluate<string[]>(
    "[...new Set(performance.getEntriesByType('resource').map((entry) => entry.name))]",
  );
  const ours = loaded.flatMap((address) => {
    const file = fileFor(address);
    return file === null ? [] : [{ address, file }];
  });
  const old: string[] = [];
  let read = 0;
  for (let from = 0; from < ours.length; from += AT_ONCE) {
    await Promise.all(
      ours.slice(from, from + AT_ONCE).map(async ({ address, file }) => {
        const [served, disk] = await Promise.all([
          fetch(address).then((answer) => answer.text()),
          readFile(file, 'utf8').catch(() => null),
        ]);
        const source = sourceIn(served);
        if (source === null) return;
        read += 1;
        if (source !== disk) old.push(file.slice(ROOT.length + 1));
      }),
    );
  }
  if (old.length > 0)
    throw new Error(
      `The dev server is serving old copies of ${String(old.length)} files; restart it: ${old.slice(0, 8).join(', ')}`,
    );
  /* Read nothing, proved nothing: a page of this game loads hundreds. */
  if (read < 100) throw new Error(`Only ${String(read)} modules could be held against the disk.`);
  console.log(`  served code is the code on the disk (${String(read)} modules)`);
}
