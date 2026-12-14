/**
 * The far levels of every character model, through the asset intake.
 *
 *   pnpm asset:character-lods            # every model
 *   pnpm asset:character-lods nurse boss # some
 *
 * Each model in `apps/client/public/assets/raccoon/` and the townsfolk in
 * `apps/client/public/assets/city/` gets `lod/<id>.lod1.glb` and
 * `lod/<id>.lod2.glb` beside it: simplified, KTX2, meshopt, no clips (the
 * game binds them to the full model's bones, `apps/client/src/perf/
 * characterLod.ts`). The full model, the approved look, is never rewritten.
 * Provenance comes from the Meshy job list that made each model
 * (`tools/meshy/make-characters.ts`): ROOMATE-owned, from its source image.
 *
 * Run it again whenever a character model is added or replaced; the unit
 * test `characterLods.test.ts` fails while one is missing its levels.
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');

export const CHARACTER_MODEL_DIRS = [
  'apps/client/public/assets/raccoon',
  'apps/client/public/assets/city',
] as const;

/** Every character model file, as repository paths: the `.glb` files directly in the two folders. */
export function characterModels(root: string = ROOT): string[] {
  return CHARACTER_MODEL_DIRS.flatMap((dir) =>
    readdirSync(join(root, dir))
      .filter((file) => file.endsWith('.glb'))
      .map((file) => `${dir}/${file}`),
  );
}

/** Each model id's source image, read off the Meshy job list. */
function sourceImages(): Map<string, string> {
  const text = readFileSync(join(ROOT, 'tools/meshy/make-characters.ts'), 'utf8');
  const out = new Map<string, string>();
  for (const match of text.matchAll(/id: '([^']+)',[\s\S]*?sourceImage: '([^']+)'/g)) {
    const [, id, image] = match;
    if (id !== undefined && image !== undefined && !out.has(id)) out.set(id, image);
  }
  return out;
}

function main(): void {
  const wanted = new Set(process.argv.slice(2));
  const images = sourceImages();
  const tsx = join(ROOT, 'node_modules/.bin/tsx');
  for (const model of characterModels()) {
    const id = model.slice(model.lastIndexOf('/') + 1).replace(/\.glb$/, '');
    if (wanted.size > 0 && !wanted.has(id)) continue;
    const image = images.get(id);
    if (image === undefined) {
      console.error(`${id}: no source image in tools/meshy/make-characters.ts; skipped.`);
      process.exitCode = 1;
      continue;
    }
    execFileSync(
      tsx,
      [
        join(ROOT, 'tools/perf/intake/intake.ts'),
        join(ROOT, model),
        '--kind',
        'character',
        '--name',
        id,
        '--out',
        join(ROOT, dirname(model), 'lod'),
        '--licence',
        'ROOMATE-owned',
        '--source-url',
        image,
        '--author',
        'EBEN STUDIO for ROOMATE',
        '--levels',
        'lod1,lod2',
        '--no-clips',
      ],
      { stdio: 'inherit', cwd: ROOT },
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
