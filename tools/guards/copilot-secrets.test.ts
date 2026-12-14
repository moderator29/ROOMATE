/**
 * The model key and the model SDK never reach the browser.
 *
 * Nosy's model runs only on the server (`packages/copilot`, `api/copilot.ts`),
 * with `ANTHROPIC_API_KEY` read from the function's environment. The client
 * and every package bundled into it (shared, content, sim, world) must not
 * name the key, the SDK, the server engine or the usage secret, and neither
 * may any chunk of a client build that is on disk. Vite only exposes
 * variables that start with `VITE_`, so a `VITE_` copy of a server secret is
 * refused too.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));

/** Everything that can end up in the client bundle. */
const BUNDLED = [
  'apps/client/src',
  'apps/client/index.html',
  'apps/client/vite.config.ts',
  'apps/client/public',
  'packages/shared/src',
  'packages/content/src',
  'packages/sim/src',
  'packages/world/src',
];

const FORBIDDEN: readonly RegExp[] = [
  /ANTHROPIC_API_KEY/,
  /ANTHROPIC_AUTH_TOKEN/,
  /COPILOT_USAGE_SECRET/,
  /@anthropic-ai\//,
  /@roomate\/copilot/,
  /api\.anthropic\.com/,
  /sk-ant-/,
];

const SKIP_DIRS = new Set(['node_modules', 'dist']);
const TEXT = /\.(ts|tsx|js|mjs|cjs|json|html|css|webmanifest|txt|md)$/;

function files(path: string, out: string[] = []): string[] {
  if (!existsSync(path)) return out;
  if (!statSync(path).isDirectory()) {
    if (TEXT.test(path)) out.push(path);
    return out;
  }
  for (const entry of readdirSync(path)) {
    if (SKIP_DIRS.has(entry)) continue;
    files(join(path, entry), out);
  }
  return out;
}

function offences(paths: readonly string[]): string[] {
  const found: string[] = [];
  for (const file of paths) {
    const text = readFileSync(file, 'utf8');
    for (const pattern of FORBIDDEN) {
      if (pattern.test(text)) found.push(`${relative(REPO, file)}: ${pattern.source}`);
    }
  }
  return found;
}

describe('the copilot key stays on the server', () => {
  it('no client source, or package bundled into it, names the key, the SDK or the engine', () => {
    const scanned = BUNDLED.flatMap((path) => files(join(REPO, path)));
    expect(scanned.length).toBeGreaterThan(100);
    expect(offences(scanned)).toEqual([]);
  });

  it('the client does not depend on the SDK or the server engine', () => {
    const manifest = readFileSync(join(REPO, 'apps/client/package.json'), 'utf8');
    expect(manifest).not.toMatch(/@anthropic-ai\/|@roomate\/copilot/);
  });

  it('no built client chunk carries them, when a build is on disk', () => {
    const built = files(join(REPO, 'apps/client/dist'));
    expect(offences(built)).toEqual([]);
  });

  it('no VITE_ variable copies a server secret into the bundle', () => {
    const example = readFileSync(join(REPO, '.env.example'), 'utf8');
    expect(example).toMatch(/^ANTHROPIC_API_KEY=$/m);
    expect(example).not.toMatch(/^VITE_[A-Z_]*(ANTHROPIC|COPILOT)/m);
  });

  it('the server reads the key from its environment and nowhere else', () => {
    const vercel = readFileSync(join(REPO, 'packages/copilot/src/vercel.ts'), 'utf8');
    expect(vercel).toMatch(/env\('ANTHROPIC_API_KEY'\)/);
    const engine = files(join(REPO, 'packages/copilot/src')).filter((f) => !f.endsWith('.test.ts'));
    for (const file of engine) {
      expect(readFileSync(file, 'utf8'), relative(REPO, file)).not.toMatch(
        /sk-ant-|console\.(log|info|debug)/,
      );
    }
  });
});
