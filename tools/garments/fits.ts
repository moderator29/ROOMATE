/**
 * Works out which models each lifted garment fits, and writes the list.
 *
 *   pnpm tsx tools/garments/fits.ts
 *
 * Every garment in `LIFT_SPECS` that has a file is fitted to every modelled
 * raccoon with the game's own arithmetic, and how far his body stands out
 * through it is measured (`standsOut`). A model no more than a tenth over the
 * raccoon the garment came off is on the list unless the garment's spec rules him out by eye (`notFor`).
 * The numbers are written beside the list in
 * `packages/content/src/liftedFits.ts`, so a changed threshold can be judged.
 */

import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { format, resolveConfig } from 'prettier';
import {
  carry,
  fitted,
  openEdges,
  standsOut,
  withoutCaps,
} from '../../apps/client/src/scene/liftedFit.ts';
import { CHARACTERS } from '../../packages/content/src/characters.ts';
import { MESH_PARTS } from '../../packages/content/src/meshParts.ts';
import { skeletonOf } from './lib/skeleton.ts';
import { readBody } from './lib/skin.ts';
import { LIFT_SPECS } from './specs.ts';

const CAST = resolve(import.meta.dirname, '../../apps/client/public/assets/raccoon');
const GARMENTS = resolve(import.meta.dirname, '../../apps/client/public/assets/garments');
const OUT = resolve(import.meta.dirname, '../../packages/content/src/liftedFits.ts');

/**
 * How much more than the raccoon the garment came off a model may stand out
 * through it and still be offered it: his own number, this much over, and a
 * little. On him the number is what the garment shows by design (nothing
 * under a closed suit; his own shirt in the open front of a jacket).
 *
 * On the suit (his number 0) the cast falls into two groups with nothing
 * between: fifteen at 0.2 or under, then the Shopkeeper 1.2, the Server 2.2
 * and the Boss 3.4. On the denim jacket (his number 61.4) twelve are at 65.0
 * or under and the next is the Caretaker at 71.0. The eye rules out every
 * one the measure does.
 */
const OVER_SOURCE = 1.1;
const AND_A_LITTLE = 0.5;

/** Bare feet go on whoever has a list of his own shoes to leave out. */
const BARE_FEET = 'bare-feet';

async function main(): Promise<void> {
  const modelled = CHARACTERS.filter((character) => character.model !== null).map((c) => c.id);
  const rows: string[] = [];
  for (const [item, spec] of Object.entries(LIFT_SPECS)) {
    const file = resolve(GARMENTS, `${item}.glb`);
    if (!existsSync(file)) continue;
    if (item === BARE_FEET) {
      const shod = Object.entries(MESH_PARTS)
        .filter(([name, parts]) => parts.shoes !== undefined && spec.notFor?.[name] === undefined)
        .map(([name]) => name);
      rows.push(
        `  /* Whoever has a list of his own shoes' triangles to leave out (\`MESH_PARTS\`). */\n` +
          `  '${item}': [${shod.map((name) => `'${name}'`).join(', ')}],`,
      );
      continue;
    }
    const cloth = await readBody(file);
    const solid = withoutCaps(cloth.index, cloth.uv);
    const lines: string[] = [];
    const fits: string[] = [];
    const measured = new Map<string, number>();
    for (const name of modelled) {
      const wearer = await readBody(resolve(CAST, `${name}.glb`));
      const fit = fitted(
        {
          position: cloth.position,
          normal: cloth.normal,
          skinIndex: cloth.joint,
          skinWeight: cloth.weight,
        },
        carry(skeletonOf(cloth), skeletonOf(wearer)),
      );
      const out = standsOut(
        { ...wearer, ...skeletonOf(wearer), skinIndex: wearer.joint, skinWeight: wearer.weight },
        {
          position: fit.position,
          index: solid,
          skinIndex: cloth.joint,
          skinWeight: cloth.weight,
          joints: cloth.joints,
        },
        openEdges(fit.position, solid),
      );
      measured.set(name, out);
    }
    const most = (measured.get(spec.source) ?? 0) * OVER_SOURCE + AND_A_LITTLE;
    for (const [name, out] of measured) {
      const ruledOut = spec.notFor?.[name];
      const picked = spec.onlyFor?.includes(name);
      const passes = out <= most && ruledOut === undefined && picked !== false;
      if (passes) fits.push(name);
      const why =
        ruledOut !== undefined
          ? `no, by eye: ${ruledOut}`
          : passes
            ? 'fits'
            : picked === false
              ? 'no, not yet seen clean'
              : 'no, stands out';
      lines.push(`   * ${name.padEnd(12)} ${out.toFixed(1).padStart(6)}  ${why}`);
      console.log(`${item} ${name}: ${out.toFixed(1)} ${why}`);
    }
    rows.push(
      `  /*\n   * Stands out, by model (at most ${most.toFixed(1)} fits: the ${spec.source} it came off, and a tenth over):\n${lines.join('\n')}\n   */\n` +
        `  '${item}': [\n${fits.map((name) => `    '${name}',`).join('\n')}\n  ],`,
    );
  }
  /* Written as the formatter would leave it, so a fresh run is never a formatting change. */
  const source = `/**
 * The models each lifted garment fits.
 *
 * GENERATED by \`pnpm tsx tools/garments/fits.ts\`. Do not edit by hand: change
 * the threshold there, or a garment's \`notFor\` in \`tools/garments/specs.ts\`.
 *
 * Not a range of girth: every raccoon is drawn as modelled, and what breaks
 * a fit is the model itself (the Boss's long fur, the Server's wide apron).
 * Cloth is never made wider and a body is never rescaled, so a garment is
 * not shown, sold or worn on a model it is not listed for. Each list is
 * everyone whose body stands out through the fitted cloth by no more than
 * the threshold, less anyone the eye ruled out. In \`WORN_MODELS\` this is
 * \`fits: { models }\`.
 */

import type { CharacterId } from './characters.js';

export const LIFTED_FITS: Readonly<Record<string, readonly CharacterId[]>> = {
${rows.join('\n')}
};
`;
  writeFileSync(OUT, await format(source, { ...(await resolveConfig(OUT)), filepath: OUT }));
  console.log(`wrote ${OUT}`);
}

void main();
