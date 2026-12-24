import { expect, it } from 'vitest';
import { layersOf, type Graph } from './chunks.ts';

const src = '/repo/apps/client/src';
const library = '/repo/node_modules/zustand/index.mjs';
const tables = '/repo/packages/content/src/index.ts';

/** What each file of a small game imports outright. */
const IMPORTS: Readonly<Record<string, readonly string[]>> = {
  [`${src}/main.tsx`]: [`${src}/ui/Button.tsx`],
  [`${src}/site/sections/Below.tsx`]: [`${src}/ui/Button.tsx`],
  [`${src}/site/pages/DocPage.tsx`]: [`${src}/ui/Sheet.tsx`],
  [`${src}/site/account/AccountEntry.tsx`]: [],
  [`${src}/admin/main.tsx`]: [`${src}/admin/Table.tsx`],
  [`${src}/app/App.tsx`]: [`${src}/ui/Button.tsx`, tables],
  [`${src}/screens/FlatScreen.tsx`]: [
    `${src}/ui/Sheet.tsx`,
    `${src}/scene/Sofa.tsx`,
    `${src}/game/places.tsx`,
    library,
  ],
  [`${src}/scene/Sofa.tsx`]: [`${src}/scene/wood.ts`],
  [`${src}/world/Coast.tsx`]: [`${src}/scene/Sofa.tsx`],
  [tables]: [`${src}/world/Coast.tsx`],
  [`${src}/ui/Button.tsx`]: [],
  [`${src}/ui/Sheet.tsx`]: [],
  [`${src}/admin/Table.tsx`]: [],
  [`${src}/game/places.tsx`]: [],
  [`${src}/scene/wood.ts`]: [],
  [library]: [],
};
/** The one file that loads another place later. */
const LATER: Readonly<Record<string, readonly string[]>> = {
  [`${src}/game/places.tsx`]: [`${src}/world/Coast.tsx`],
};
const files = Object.keys(IMPORTS);
const graph: Graph = {
  getModuleInfo: (id) => ({
    importedIds: IMPORTS[id] ?? [],
    dynamicallyImportedIds: LATER[id] ?? [],
  }),
};
const layerOf = layersOf(files, graph);

it('puts a file with the first page that needs it', () => {
  expect(layerOf(`${src}/ui/Button.tsx`)).toBe('first-own');
  expect(layerOf(`${src}/ui/Sheet.tsx`)).toBe('guide-own');
  expect(layerOf(`${src}/admin/Table.tsx`)).toBe('account-own');
});

it('keeps apart what loads other places, which every change reaches', () => {
  expect(layerOf(`${src}/game/places.tsx`)).toBe('play-top');
  expect(layerOf(`${src}/screens/FlatScreen.tsx`)).toBe('play-top');
  expect(layerOf(library)).toBe('play-kit');
});

it('never puts a file below one that it imports', () => {
  for (const [id, imported] of Object.entries(IMPORTS)) {
    const band = /^play-own-(\d)$/.exec(layerOf(id) ?? '')?.[1];
    for (const used of imported) {
      const below = /^play-own-(\d)$/.exec(layerOf(used) ?? '')?.[1];
      if (band !== undefined && below !== undefined) {
        expect(Number(below)).toBeLessThanOrEqual(Number(band));
      }
    }
  }
  expect(layerOf(`${src}/scene/wood.ts`)).toMatch(/^play-own-/);
});

it('leaves what the flat does not open with, and the tables, to be cut elsewhere', () => {
  expect(layerOf(`${src}/world/Coast.tsx`)).toBeNull();
  expect(layerOf(tables)).toBeNull();
});

it('stops the build when a screen it starts from has moved', () => {
  expect(() => layersOf([`${src}/main.tsx`], graph)).toThrow('say where it went');
});
