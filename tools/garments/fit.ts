/**
 * A lifted garment on any of the cast, drawn and counted without a browser.
 *
 *   pnpm tsx tools/garments/fit.ts <item id> <out.jpg> <raccoon> [raccoon ...]
 *
 * The same arithmetic the game runs (`apps/client/src/scene/liftedFit.ts`) on
 * the bind pose: where the cloth lands on each wearer, what of his body it
 * hides, and what a dressed raccoon costs in triangles. Each wearer is drawn
 * from the front, three-quarter, back and side. It shows a fit standing; how
 * it moves is judged in the game (`/?garments=`).
 */

import { resolve } from 'node:path';
import {
  carry,
  covered,
  fitted,
  openEdges,
  withoutCaps,
  type FitSkeleton,
} from '../../apps/client/src/scene/liftedFit.ts';
import { invertAffine, slice16 } from './lib/mat4.ts';
import { preview, type PreviewMesh } from './lib/preview.ts';
import { readBody, type Body } from './lib/skin.ts';

const CAST = resolve(import.meta.dirname, '../../apps/client/public/assets/raccoon');
const GARMENTS = resolve(import.meta.dirname, '../../apps/client/public/assets/garments');

function skeletonOf(body: Body): FitSkeleton {
  const jointPosition = new Float32Array(body.joints.length * 3);
  body.joints.forEach((_, joint) => {
    const bind = invertAffine(slice16(body.inverseBind, joint));
    jointPosition.set([bind[12] ?? 0, bind[13] ?? 0, bind[14] ?? 0], joint * 3);
  });
  return { joints: body.joints, jointPosition };
}

async function main(): Promise<void> {
  const [item, out, ...wearers] = process.argv.slice(2);
  if (item === undefined || out === undefined || wearers.length === 0)
    throw new Error('usage: fit <item id> <out.jpg> <raccoon> [raccoon ...]');
  const cloth = await readBody(resolve(GARMENTS, `${item}.glb`));
  const figures: PreviewMesh[][] = [];
  for (const name of wearers) {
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
    const surface = {
      ...wearer,
      ...skeletonOf(wearer),
      skinIndex: wearer.joint,
      skinWeight: wearer.weight,
    };
    const solid = withoutCaps(cloth.index, cloth.uv);
    const hides = covered(
      surface,
      { position: fit.position, index: solid },
      openEdges(fit.position, solid),
    );
    const shown = wearer.index.filter((_, at) => hides[Math.floor(at / 3)] !== 1);
    const bare = wearer.index.length / 3;
    const dressed = (shown.length + cloth.index.length) / 3;
    console.log(
      `${name}: ${String(bare)} triangles bare, ${String(bare - shown.length / 3)} hidden, ` +
        `${String(cloth.index.length / 3)} of cloth, ${String(dressed)} dressed (${dressed <= 12000 ? 'within' : 'OVER'} 12,000)`,
    );
    figures.push([
      { ...wearer, index: shown },
      { position: fit.position, uv: cloth.uv, index: cloth.index, picture: cloth.picture },
    ]);
  }
  await preview(figures, [0, 40, 180, 90], out, 300);
}

void main();
