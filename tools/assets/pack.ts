/**
 * Pack a .gltf and the files it points at into one .glb, unchanged.
 *
 *   pnpm tsx tools/assets/pack.ts <in.gltf> <out.glb>
 *
 * Several libraries hand out a .gltf with a .bin and a folder of textures.
 * A candidate is easier to keep, review and diff as one file. Nothing is
 * simplified or recompressed here: that is the intake's job, after approval.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { gltfIO } from './glb-facts.ts';

const [input, output] = process.argv.slice(2);
if (input === undefined || output === undefined) {
  console.error('Usage: pnpm tsx tools/assets/pack.ts <in.gltf> <out.glb>');
  process.exit(2);
}
const io = await gltfIO();
const bytes = await io.writeBinary(await io.read(input));
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, bytes);
console.log(`${output}  ${(bytes.byteLength / 1024).toFixed(0)} kB`);
