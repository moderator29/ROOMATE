/**
 * The prop kit tool (Lane G).
 *
 *   pnpm props build [<id>...] [--group flat|street|shop]   candidates into assets/gallery/candidates/
 *   pnpm props preview [<id>...] [--group ...]              the gallery's studio pictures for each
 *   pnpm props sheet <group> [<family>...]                  docs/screens/prop-kit/<group>[-<families>].jpg
 *   pnpm props register [--group ...]                       an inbox batch, folded into the register
 *   pnpm props content                                      packages/content/src/props/kit.ts
 *   pnpm props materials                                    docs/screens/materials/board-{noon,night}.jpg
 *
 * Network steps (Poly Haven, Sketchfab) need NODE_USE_ENV_PROXY=1, which the
 * package script sets. Nothing here writes under apps/client/public: props
 * reach the game only through `pnpm assets:intake` after the main
 * coordinator approves them.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { renderPreviews } from '../assets/preview.ts';
import { CANDIDATES_DIR, repoFile } from '../assets/register-file.ts';
import { buildGlb, writeCandidate } from './build.ts';
import { KIT, kitById } from './kit/index.ts';
import { galleryId, type KitGroup, type KitProp } from './kit/types.ts';
import { prepareSourced } from './sourced.ts';
import { writeContentIndex } from './content.ts';
import { registerKit } from './register.ts';

const SHEETS = 'docs/screens/prop-kit';

function flag(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function selection(args: readonly string[]): KitProp[] {
  const group = flag(args, 'group');
  const ids = args.filter(
    (arg, i) => !arg.startsWith('--') && !(args[i - 1] ?? '').startsWith('--'),
  );
  if (ids.length > 0) return ids.map((id) => kitById(id));
  return KIT.filter((prop) => group === undefined || prop.group === group);
}

export const candidatePath = (id: string): string => `${CANDIDATES_DIR}/${id}/${id}.glb`;

async function build(props: readonly KitProp[]): Promise<void> {
  for (const prop of props) {
    try {
      if (prop.source === 'recipe') {
        const result = await buildGlb(galleryId(prop), prop.build());
        await writeCandidate(galleryId(prop), result);
        console.log(
          `${prop.id}: ${String(result.triangles)} tris, ${String(result.materials)} materials, ${result.size.join(' x ')} m, ${(result.glb.byteLength / 1024).toFixed(0)} kB`,
        );
      } else if (prop.source === 'sourced') {
        console.log(await prepareSourced(prop));
      }
    } catch (error) {
      console.error(`${prop.id}: FAILED ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  }
}

async function preview(props: readonly KitProp[]): Promise<void> {
  const files = props
    .map((prop) => repoFile(candidatePath(galleryId(prop))))
    .filter((file) => existsSync(file));
  // Small batches keep the shared machine's memory in check.
  for (let i = 0; i < files.length; i += 6) {
    try {
      await renderPreviews(files.slice(i, i + 6), 800);
      console.log(`previews ${String(Math.min(i + 6, files.length))}/${String(files.length)}`);
    } catch (error) {
      console.error(
        `previews ${String(i)}..: FAILED ${error instanceof Error ? error.message : String(error)}`,
      );
      process.exitCode = 1;
    }
  }
}

const TILE = 300;
const LABEL = 40;

/** The family of a kit id: `kit/<family>/<name>`. */
const family = (id: string): string => id.split('/')[1] ?? '';

async function sheet(group: KitGroup, families: readonly string[]): Promise<void> {
  // Props the kit only names (already in the gallery) are shown in their own gallery pages.
  const props = KIT.filter(
    (prop) =>
      prop.group === group &&
      prop.source !== 'existing' &&
      (families.length === 0 || families.includes(family(prop.id))),
  );
  const name = [group, ...families].join('-');
  const columns = 6;
  const tiles: OverlayOptions[] = [];
  let index = 0;
  for (const prop of props) {
    const dir = repoFile(`${CANDIDATES_DIR}/${galleryId(prop)}/preview`);
    const shot = ['three-quarter.webp', 'beside-raccoon.webp']
      .map((name) => join(dir, name))
      .find((file) => existsSync(file));
    if (shot === undefined) continue;
    const left = (index % columns) * TILE;
    const top = Math.floor(index / columns) * (TILE + LABEL);
    tiles.push({ input: await sharp(readFileSync(shot)).resize(TILE, TILE).toBuffer(), left, top });
    const label = prop.name.replace(/&/g, 'and').slice(0, 40);
    tiles.push({
      input: Buffer.from(
        `<svg width="${String(TILE)}" height="${String(LABEL)}"><rect width="100%" height="100%" fill="#2f2e2c"/><text x="8" y="17" font-size="13" fill="#f3efe7" font-family="Inter, sans-serif">${label}</text><text x="8" y="33" font-size="11" fill="#c6b297" font-family="Inter, sans-serif">${prop.id} · ${prop.source}</text></svg>`,
      ),
      left,
      top: top + TILE,
    });
    index += 1;
  }
  const rows = Math.max(1, Math.ceil(index / columns));
  mkdirSync(repoFile(SHEETS), { recursive: true });
  const out = repoFile(`${SHEETS}/${name}.jpg`);
  await sharp({
    create: {
      width: columns * TILE,
      height: rows * (TILE + LABEL),
      channels: 3,
      background: '#d9d6cf',
    },
  })
    .composite(tiles)
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(out);
  console.log(`${SHEETS}/${name}.jpg: ${String(index)} props`);
}

/** The materials board under the game's noon sky, then at night under a warm lamp. */
function materialBoards(): void {
  const lights = [
    { light: 'noon', hdri: 'wide_street_01_1k.hdr' },
    { light: 'night', hdri: 'rooftop_night_1k.hdr' },
  ];
  for (const { light, hdri } of lights) {
    const run = spawnSync('pnpm', ['exec', 'tsx', 'tools/props/materials-board.ts', light], {
      stdio: 'inherit',
      env: { ...process.env, PREVIEW_HDRI: hdri, PREVIEW_LIGHT: light },
    });
    if (run.status !== 0) throw new Error(`the ${light} board failed`);
  }
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'build':
      return build(selection(args));
    case 'preview':
      return preview(selection(args));
    case 'sheet':
      return sheet((args[0] ?? 'flat') as KitGroup, args.slice(1));
    case 'register':
      return registerKit(selection(args));
    case 'content':
      return writeContentIndex();
    case 'materials':
      return materialBoards();
    default:
      console.log(
        'usage: pnpm props build|preview|sheet|register|content|materials (see tools/props/cli.ts)',
      );
      process.exitCode = 1;
  }
}

await main();
