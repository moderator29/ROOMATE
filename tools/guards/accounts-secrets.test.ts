/**
 * The account routes' keys never reach the browser.
 *
 * The service-role key, the Resend key and the code pepper are read only by
 * `packages/accounts` (`api/auth/[action].ts`) on the server. The client and
 * every package bundled into it must not name them, the server engine or
 * the mail API, and no chunk of a client build on disk may carry them.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));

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
  /SUPABASE_SERVICE_ROLE_KEY/,
  /RESEND_API_KEY/,
  /AUTH_CODE_PEPPER/,
  /@roomate\/accounts/,
  /api\.resend\.com/,
  /\bre_[A-Za-z0-9]{20,}/,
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

describe('the account keys stay on the server', () => {
  it('no client source, or package bundled into it, names them or the engine', () => {
    const scanned = BUNDLED.flatMap((path) => files(join(REPO, path)));
    expect(scanned.length).toBeGreaterThan(100);
    expect(offences(scanned)).toEqual([]);
  });

  it('the client does not depend on the server engine', () => {
    const manifest = readFileSync(join(REPO, 'apps/client/package.json'), 'utf8');
    expect(manifest).not.toMatch(/@roomate\/accounts/);
  });

  it('no built client chunk carries them, when a build is on disk', () => {
    expect(offences(files(join(REPO, 'apps/client/dist')))).toEqual([]);
  });

  it('the example environment lists them empty, and never as VITE_ variables', () => {
    const example = readFileSync(join(REPO, '.env.example'), 'utf8');
    for (const name of ['SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'AUTH_CODE_PEPPER']) {
      expect(example).toMatch(new RegExp(`^${name}=$`, 'm'));
    }
    expect(example).not.toMatch(/^VITE_[A-Z_]*(SERVICE_ROLE|RESEND|PEPPER)/m);
  });

  it('the engine reads them from its environment, and never logs', () => {
    const wiring = readFileSync(join(REPO, 'packages/accounts/src/vercel.ts'), 'utf8');
    for (const name of ['SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'AUTH_CODE_PEPPER']) {
      expect(wiring).toContain(`env('${name}')`);
    }
    const engine = files(join(REPO, 'packages/accounts/src')).filter(
      (f) => !f.endsWith('.test.ts'),
    );
    for (const file of engine) {
      expect(readFileSync(file, 'utf8'), relative(REPO, file)).not.toMatch(/console\./);
    }
  });
});
