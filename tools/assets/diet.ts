/**
 * Keep the gallery's pictures small enough for git.
 *
 *   pnpm assets:diet            convert and rewrite
 *   pnpm assets:diet --check    report what would change, exit 1 if anything would
 *
 * The gallery folder has to stay under 15 MB in git (main coordinator, 14
 * December). Preview pictures are most of it, so every `.jpg` and `.png`
 * under `assets/gallery/candidates/` becomes a `.webp` no wider or taller
 * than 800 px, and every path that named the old file (the register, the
 * inbox batches, Lane 30's shortlist) is rewritten to the new one.
 * Licence notes, facts and the cache of models are not touched.
 */

import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { CANDIDATES_DIR, INBOX_DIR, REGISTER_PATH, repoFile, writeJson } from './register-file.ts';

const MAX_SIDE = 800;
const PICTURE = /\.(jpe?g|png)$/i;
const REFERENCES = [REGISTER_PATH, 'docs/design/vehicle-shortlist.json'];

function pictures(dir: string): string[] {
  return readdirSync(repoFile(dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(repoFile(path)).isDirectory()) return pictures(path);
    return PICTURE.test(name) ? [path] : [];
  });
}

async function main(): Promise<void> {
  const check = process.argv.includes('--check');
  const found = pictures(CANDIDATES_DIR);
  if (found.length === 0) {
    console.log('Every preview is already a .webp.');
    return;
  }
  if (check) {
    console.error(`${String(found.length)} pictures are not .webp. Run pnpm assets:diet.`);
    process.exit(1);
  }
  // Convert everything first: a picture that will not decode stops the run before
  // any file is replaced, so the folder is never left half converted.
  const converted: { from: string; to: string; before: number; webp: Buffer }[] = [];
  for (const path of found) {
    const target = path.replace(PICTURE, '.webp');
    if (existsSync(repoFile(target))) {
      throw new Error(`${target} already exists beside ${path}; rename one of them.`);
    }
    const original = readFileSync(repoFile(path));
    try {
      const webp = await sharp(original)
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 78, effort: 6 })
        .toBuffer();
      converted.push({ from: path, to: target, before: original.byteLength, webp });
    } catch (error) {
      throw new Error(
        `${path} is not a picture sharp can read (${error instanceof Error ? error.message : 'unknown'}). Nothing was changed.`,
      );
    }
  }
  const renamed = new Map<string, string>();
  let before = 0;
  let after = 0;
  for (const picture of converted) {
    writeFileSync(repoFile(picture.to), picture.webp);
    rmSync(repoFile(picture.from));
    renamed.set(picture.from, picture.to);
    before += picture.before;
    after += picture.webp.byteLength;
  }

  const files = [
    ...REFERENCES,
    ...readdirSync(repoFile(INBOX_DIR))
      .filter((name) => name.endsWith('.json'))
      .map((name) => join(INBOX_DIR, name)),
  ].filter((path) => existsSync(repoFile(path)));
  for (const file of files) {
    let text = readFileSync(repoFile(file), 'utf8');
    let changed = false;
    for (const [from, to] of renamed) {
      if (text.includes(`"${from}"`)) {
        text = text.split(`"${from}"`).join(`"${to}"`);
        changed = true;
      }
    }
    if (changed) await writeJson(file, JSON.parse(text) as unknown);
  }
  console.log(
    `${String(found.length)} pictures: ${(before / 1_048_576).toFixed(1)} MB -> ${(after / 1_048_576).toFixed(1)} MB.`,
  );
}

await main();
