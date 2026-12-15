import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { outDirFrom } from './files.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('outDirFrom', () => {
  it('writes to docs/perf when no --out is given', () => {
    expect(outDirFrom(['node', 'first-load.ts'], '/anywhere')).toBe(join(ROOT, 'docs/perf'));
  });

  it('uses an absolute --out as it is, not inside the repo', () => {
    expect(outDirFrom(['node', 'first-load.ts', '--out', '/tmp/perf-run'], ROOT)).toBe(
      '/tmp/perf-run',
    );
  });

  it('takes a relative --out from where the command ran', () => {
    expect(outDirFrom(['node', 'first-load.ts', '--out', 'perf-out'], '/work')).toBe(
      '/work/perf-out',
    );
  });

  it('ignores a --out with no dir after it', () => {
    expect(outDirFrom(['node', 'first-load.ts', '--out'], '/work')).toBe(join(ROOT, 'docs/perf'));
    expect(outDirFrom(['node', 'first-load.ts', '--out', '--quick'], '/work')).toBe(
      join(ROOT, 'docs/perf'),
    );
  });
});
