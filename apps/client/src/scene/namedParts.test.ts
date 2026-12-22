/**
 * Every part the game asks a model for by name is in the shipped file, under
 * the name three gives it.
 *
 * The loader cleans node names (`PropertyBinding.sanitizeNodeName`): dots,
 * brackets, colons and slashes go, and spaces become underscores. A part
 * asked for by its written name is then simply not found, and nothing says so:
 * the street downloaded seven modelled cars and never drew one. So these read
 * the real files.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PropertyBinding } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HERO_DOORS, VEHICLE_MODELS, furnitureModelUrl } from '@roomate/content';
import { loadStreetCars } from '../world/vehicle/modelLayer.ts';
import { loadHeroCar } from '../world/vehicles/hero/heroCar.ts';
import { loadFile } from './clips/posedBody.testkit.ts';

const CLIENT = resolve(import.meta.dirname, '../..');
const PUBLIC = join(CLIENT, 'public');
const SOURCES = [join(CLIENT, 'src'), resolve(CLIENT, '../../packages/content/src')];

interface GltfNodes {
  readonly nodes?: readonly { readonly name?: string }[];
  readonly skins?: readonly { readonly joints: readonly number[] }[];
}

/** The nodes of a shipped file: the first chunk of a glb is its JSON. */
function readNodes(url: string): GltfNodes {
  const bytes = readFileSync(join(PUBLIC, url));
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12))) as GltfNodes;
}

const cleaned = (names: readonly (string | undefined)[]): Set<string> =>
  new Set(names.map((name) => PropertyBinding.sanitizeNodeName(name ?? '')));

const nodesIn = (url: string): Set<string> =>
  cleaned((readNodes(url).nodes ?? []).map((node) => node.name));

/** The bones a file's skins hang on, as the loader names them. */
function bonesIn(url: string): Set<string> {
  const file = readNodes(url);
  const joints = (file.skins ?? []).flatMap((skin) => skin.joints);
  return cleaned(joints.map((joint) => file.nodes?.[joint]?.name));
}

/** Every `asset` and `part` written side by side in the source, as the code asks for them. */
function askedParts(): { readonly asset: string; readonly part: string }[] {
  const asked = new Map<string, { asset: string; part: string }>();
  for (const root of SOURCES) {
    for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(file) || /\.(test|testkit)\./.test(file)) continue;
      const text = readFileSync(join(root, file), 'utf8');
      const named = (word: string): string =>
        word.startsWith("'")
          ? word.slice(1, -1)
          : (new RegExp(`const ${word} = '([^']+)'`).exec(text)?.[1] ?? word);
      const pairs = [
        ...text.matchAll(/asset: ('[^']+'|\w+),\s*part: '([^']+)'/g),
        ...text.matchAll(/model\(\s*('[^']+'),\s*'(?:box|height)',\s*[^,)]+,\s*'([^']+)'/g),
      ];
      for (const [, asset = '', part = ''] of pairs) {
        asked.set(`${asset} ${part}`, { asset: named(asset), part });
      }
    }
  }
  return [...asked.values()];
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the parts asked for by name are in the shipped files', () => {
  it('finds every modelled street car, near and far', async () => {
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation((url) => loadFile(url));
    const { cars } = await loadStreetCars();
    for (const id of new Set(Object.values(VEHICLE_MODELS))) {
      const car = cars.get(id);
      const near = ['paint', 'glass', 'lamp', 'lamp-off', 'under', 'cabin', 'tyre'];
      const far = ['paint', 'glass', 'lamp', 'under', 'tyre'];
      expect([...(car?.near.keys() ?? [])], id).toEqual(expect.arrayContaining(near));
      expect([...(car?.far.keys() ?? [])], `${id} far`).toEqual(expect.arrayContaining(far));
    }
  });

  it("finds every part of the player's car", async () => {
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation((url) => loadFile(url));
    const { parts } = await loadHeroCar();
    const doors = HERO_DOORS.flatMap((door) =>
      ['paint', 'glass', 'trim'].map((slot) => `door.${door}.${slot}`),
    );
    const shell = ['paint', 'glass', 'trim', 'lamp-head', 'lamp-tail'].map(
      (slot) => `body.${slot}`,
    );
    expect([...parts.keys()]).toEqual(expect.arrayContaining([...doors, ...shell, 'wheel.tyre']));
  });

  it('finds every piece of furniture lifted out of a larger model, at every level', () => {
    const asked = askedParts();
    expect(asked.length).toBeGreaterThanOrEqual(12);
    const lost = asked.flatMap(({ asset, part }) =>
      ([0, 1, 2] as const)
        .map((level) => furnitureModelUrl(asset, level))
        .filter((url) => !nodesIn(url).has(part))
        .map((url) => `${part} in ${url}`),
    );
    expect(lost).toEqual([]);
  });

  it('finds every bone of a lighter body in the full one it hangs on', () => {
    for (const folder of ['assets/raccoon', 'assets/city']) {
      const lighter = readdirSync(join(PUBLIC, folder, 'lod')).filter((f) => f.endsWith('.glb'));
      expect(lighter.length).toBeGreaterThan(0);
      for (const file of lighter) {
        const full = bonesIn(`${folder}/${file.replace(/\.lod\d/, '')}`);
        const bones = [...bonesIn(`${folder}/lod/${file}`)];
        expect(bones.length, file).toBeGreaterThan(0);
        expect(
          bones.filter((bone) => !full.has(bone)),
          file,
        ).toEqual([]);
        expect(full, file).toContain('mixamorigHead');
      }
    }
  });
});
