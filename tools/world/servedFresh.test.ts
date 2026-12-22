import { describe, expect, it } from 'vitest';
import { fileFor, sourceIn } from './servedFresh.ts';

const withMap = (map: object): string =>
  `const a = 1;\n//# sourceMappingURL=data:application/json;base64,${Buffer.from(JSON.stringify(map)).toString('base64')}`;

describe('what the dev server serves', () => {
  it('is traced back to our files, stamp or no stamp, and to nothing else', () => {
    const at = (path: string): string | null => fileFor(`http://127.0.0.1:5378${path}`, '/w');
    expect(at('/src/perf/worldLoad.ts?t=17')).toBe('/w/apps/client/src/perf/worldLoad.ts');
    expect(at('/@fs/w/packages/content/src/city/crowd.ts?t=9')).toBe(
      '/w/packages/content/src/city/crowd.ts',
    );
    expect(at('/@fs/elsewhere/packages/a.ts')).toBeNull();
    expect(at('/@fs/w/node_modules/three/a.ts')).toBeNull();
    expect(at('/models/cook.glb')).toBeNull();
  });

  it('is read out of its map, and an answer with no map says nothing', () => {
    expect(sourceIn(withMap({ sourcesContent: ['const a: number = 1;'] }))).toBe(
      'const a: number = 1;',
    );
    expect(sourceIn(withMap({ sources: ['a.ts'] }))).toBeNull();
    expect(sourceIn('const a = 1;')).toBeNull();
  });
});
