/**
 * The Asset Gallery never ships. This is the guard.
 *
 * The gallery is a developer tool: a page of third-party candidates, most of
 * them not approved, with licence notes and source links. None of it may
 * reach a player. It is kept out of the build by construction, and each part
 * of that construction is checked here, without running a build:
 *
 * - `apps/client/assets.html` is not one of Vite's inputs;
 * - the plugin that serves `assets/gallery/` runs under the dev server only;
 * - nothing in the game imports the gallery's page, its register schema or
 *   its lists, and the shared package's index does not export them;
 * - nothing under `apps/client/public/` (which is copied whole into a build)
 *   is the register or a candidate;
 * - and when a build is on disk (`apps/client/dist`), it holds neither the
 *   page nor a string that only the gallery contains.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(REPO, 'apps/client');
const GALLERY_SOURCE = 'apps/client/src/dev/assets/';
const PRIVATE_MODULES = /assetRegister|assetLists|dev\/assets\//;
/** Text that exists only in the gallery's page and data. */
const MARKERS = ['Asset Gallery', 'Awaiting inspection', '__gallery', 'conditional-approve'];

function walk(dir: string, keep: (path: string) => boolean, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, keep, out);
    else if (keep(path)) out.push(path);
  }
  return out;
}

describe('the Asset Gallery stays out of the game', () => {
  const config = readFileSync(join(CLIENT, 'vite.config.ts'), 'utf8');

  it('is not a build input', () => {
    const inputs = config.slice(
      config.indexOf('const input = {'),
      config.indexOf('};', config.indexOf('const input = {')),
    );
    expect(inputs).not.toContain('assets.html');
    expect(inputs).toContain('index.html');
  });

  it('serves its data under the dev server only', () => {
    const plugin = config.slice(config.indexOf("name: 'roomate-asset-gallery-data'"));
    expect(plugin.slice(0, 200)).toContain("apply: 'serve'");
  });

  it('is imported by nothing in the game', () => {
    const sources = walk(join(CLIENT, 'src'), (path) => /\.(ts|tsx)$/.test(path));
    const importers = sources
      .map((path) => relative(REPO, path))
      .filter((path) => !path.startsWith(GALLERY_SOURCE))
      .filter((path) =>
        readFileSync(join(REPO, path), 'utf8')
          .split('\n')
          .some((line) => /\bfrom\s+['"]|\bimport\(/.test(line) && PRIVATE_MODULES.test(line)),
      );
    expect(importers).toEqual([]);
  });

  it('is not exported from the shared package index', () => {
    const index = readFileSync(join(REPO, 'packages/shared/src/index.ts'), 'utf8');
    expect(index).not.toMatch(/assetRegister|assetLists/);
  });

  it('has no data in the public folder', () => {
    const copied = walk(join(CLIENT, 'public'), (path) =>
      /register\.json$|\/gallery\/candidates\//.test(path),
    );
    expect(copied.map((path) => relative(REPO, path))).toEqual([]);
  });

  it('is not in a build, when one is on disk', () => {
    const dist = join(CLIENT, 'dist');
    if (!existsSync(dist)) return;
    expect(existsSync(join(dist, 'assets.html'))).toBe(false);
    const text = walk(dist, (path) => /\.(js|html|css|json)$/.test(path));
    const leaks = text
      .filter((path) => {
        const body = readFileSync(path, 'utf8');
        return MARKERS.some((marker) => body.includes(marker));
      })
      .map((path) => relative(REPO, path));
    expect(leaks).toEqual([]);
  });
});
