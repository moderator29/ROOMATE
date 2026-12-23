import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { gameCode, PRESSED_PLAY, type BuiltChunk } from './gameCode.ts';

const chunk = (fileName: string, more: Partial<BuiltChunk> = {}): BuiltChunk => ({
  fileName,
  facadeModuleId: null,
  moduleIds: [],
  imports: [],
  css: [],
  ...more,
});

describe('the list of what Play downloads', () => {
  it('takes everything the flat needs to run, once, and nothing it only might want', () => {
    const files = gameCode(
      [
        chunk('assets/flat.js', {
          facadeModuleId: '/repo/src/screens/FlatScreen.tsx',
          imports: ['assets/three.js', 'assets/rules.js'],
          css: ['assets/flat.css'],
        }),
        chunk('assets/rules.js', { imports: ['assets/three.js'] }),
        chunk('assets/three.js'),
        chunk('assets/menus.js', { moduleIds: ['/repo/src/screens/menus.ts'] }),
      ],
      ['/src/screens/FlatScreen.tsx'],
    );
    expect(files.sort()).toEqual([
      '/assets/flat.css',
      '/assets/flat.js',
      '/assets/rules.js',
      '/assets/three.js',
    ]);
  });

  it('fails the build when a file it starts from is gone', () => {
    expect(() => gameCode([], ['/src/screens/FlatScreen.tsx'])).toThrow(/FlatScreen/);
  });

  it('starts from the very files the loader asks for', () => {
    const loader = readFileSync(
      fileURLToPath(new URL('./gameLoader.tsx', import.meta.url)),
      'utf8',
    );
    const asked = [...loader.matchAll(/import\('\.\.(\/[^']+)'\)/g)].map(
      ([, to]) => `/src${to ?? ''}`,
    );
    expect(asked.sort()).toEqual([...PRESSED_PLAY].sort());
  });
});
