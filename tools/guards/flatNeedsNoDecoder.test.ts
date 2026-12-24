/**
 * Nothing standing in Flat 3B may come in KTX2 (`KHR_texture_basisu`).
 *
 * The flat is what a new player waits for, and one 11 kB jar of reeds in that
 * format brought a 263 kB decoder with it and the first load over its 8 MB
 * (24 December). Take a piece in with `--no-ktx2`, or run
 * `tools/props/webp-levels.ts` on it.
 */

import { closeSync, openSync, readSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FLAT_3B, furnitureModelFor, furnitureModelUrl } from '../../packages/content/src/index.ts';

const PUBLIC = fileURLToPath(new URL('../../apps/client/public', import.meta.url));

/** What a binary glTF says it needs, read from its first chunk alone. */
function extensionsOf(file: string): readonly string[] {
  const handle = openSync(file, 'r');
  try {
    const head = Buffer.alloc(20);
    readSync(handle, head, 0, 20, 0);
    const text = Buffer.alloc(head.readUInt32LE(12));
    readSync(handle, text, 0, text.length, 20);
    const said = JSON.parse(text.toString('utf8')) as { extensionsUsed?: string[] };
    return said.extensionsUsed ?? [];
  } finally {
    closeSync(handle);
  }
}

describe('the models in Flat 3B', () => {
  const assets = [
    ...new Set(FLAT_3B.objects.flatMap((object) => furnitureModelFor(object)?.asset ?? [])),
  ];

  it('are drawn without the texture decoder, at every level', () => {
    expect(assets.length).toBeGreaterThan(40);
    const needing = assets.flatMap((asset) =>
      ([0, 1, 2] as const)
        .map((level) => furnitureModelUrl(asset, level))
        .filter((url) => extensionsOf(`${PUBLIC}${url}`).includes('KHR_texture_basisu')),
    );
    expect(needing).toEqual([]);
  });
});
