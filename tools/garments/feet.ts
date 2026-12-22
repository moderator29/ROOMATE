/**
 * Measures feet: how long and wide each barefoot raccoon's paw is, and how
 * long and wide each shod raccoon's shoe is, in the mesh's own units (a
 * raccoon stands two units tall).
 *
 *   pnpm tsx tools/garments/feet.ts
 *
 * The method: the left foot is every triangle the left foot and toe joints
 * move; its length is how far it runs front to back and its width side to
 * side, at bind. For a shod raccoon only his shoe's triangles are measured
 * (`meshParts.ts`). A donor's paw over a wearer's shoe is the ratio that says
 * whether bare feet will read too big on him.
 */

import { resolve } from 'node:path';
import { CHARACTERS } from '../../packages/content/src/characters.ts';
import { meshPart } from '../../packages/content/src/meshParts.ts';
import { leadJoint } from './lib/segment.ts';
import { readBody } from './lib/skin.ts';

const CAST = resolve(import.meta.dirname, '../../apps/client/public/assets/raccoon');
const LEFT_FOOT = /^Left(Foot|ToeBase|Toe_End)$/;
const BAREFOOT = ['boss', 'shopkeeper', 'cook', 'server', 'caretaker'];

interface Foot {
  readonly length: number;
  readonly width: number;
}

async function footOf(name: string): Promise<Foot> {
  const body = await readBody(resolve(CAST, `${name}.glb`));
  const lead = leadJoint(body);
  const shoes = meshPart(name, 'shoes');
  const lo = [Infinity, Infinity];
  const hi = [-Infinity, -Infinity];
  for (let t = 0; t < lead.length; t += 1) {
    if (!LEFT_FOOT.test(body.joints[lead[t] ?? 0] ?? '')) continue;
    if (shoes !== undefined && shoes[t] !== 1) continue;
    for (let k = 0; k < 3; k += 1) {
      const v = (body.index[t * 3 + k] ?? 0) * 3;
      const x = body.position[v] ?? 0;
      const z = body.position[v + 2] ?? 0;
      lo[0] = Math.min(lo[0] ?? 0, x);
      hi[0] = Math.max(hi[0] ?? 0, x);
      lo[1] = Math.min(lo[1] ?? 0, z);
      hi[1] = Math.max(hi[1] ?? 0, z);
    }
  }
  return { width: (hi[0] ?? 0) - (lo[0] ?? 0), length: (hi[1] ?? 0) - (lo[1] ?? 0) };
}

async function main(): Promise<void> {
  const donors = new Map<string, Foot>();
  for (const name of BAREFOOT) donors.set(name, await footOf(name));
  for (const [name, foot] of donors)
    console.log(
      `paw  ${name.padEnd(12)} length ${foot.length.toFixed(3)} width ${foot.width.toFixed(3)}`,
    );
  const shod = CHARACTERS.map((character) => character.id).filter(
    (id) => meshPart(id, 'shoes') !== undefined,
  );
  for (const name of shod) {
    const shoe = await footOf(name);
    const ratios = [...donors]
      .map(
        ([donor, paw]) =>
          `${donor} ${(paw.length / shoe.length).toFixed(2)}x${(paw.width / shoe.width).toFixed(2)}`,
      )
      .join(', ');
    console.log(
      `shoe ${name.padEnd(12)} length ${shoe.length.toFixed(3)} width ${shoe.width.toFixed(3)}  paw over shoe, length x width: ${ratios}`,
    );
  }
}

void main();
