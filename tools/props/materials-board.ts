/**
 * The materials board (MAT-009): every shared library material on a sphere
 * and a rounded block, photographed under one light, so drift is caught on
 * one sheet before it reaches a room.
 *
 *   pnpm props materials            both boards, noon and night
 *
 * Each material is built through the prop kit, the same way every kit prop
 * wears it, so the board shows what the kit really ships. Writes
 * `docs/screens/materials/board-<light>.jpg`; the models and their pictures
 * stay in `tools/props/.cache/materials/`.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import {
  MATERIAL_LIBRARY,
  type LibraryMaterialId,
} from '../../packages/content/src/materials/library.ts';
import { renderPreviews } from '../assets/preview.ts';
import { repoFile } from '../assets/register-file.ts';
import { buildGlb } from './build.ts';
import { lathe, place, slab, type Part } from './mesh.ts';
import { CACHE } from './surfaces.ts';

/** How the kit wears each library material: the material key its props use. */
export const KIT_KEY: Readonly<Record<LibraryMaterialId, string>> = {
  oak: 's:oak',
  walnut: 's:walnut',
  'painted-wood': 's:walnut:warm-white',
  linen: 's:linen',
  wool: 's:knit',
  boucle: 's:nubby',
  velvet: 's:velvet',
  leather: 's:leather',
  brass: 'p:brass',
  'brushed-steel': 's:brushed',
  'black-steel': 'p:powder-black',
  'taxi-paint': 'p:taxi-paint',
  'glass-clear': 'glass:clear',
  'glass-shop': 'glass:shop',
  'glass-frosted': 'glass:frosted',
  'glass-tinted': 'glass:tinted',
  marble: 's:marble-veined',
  terrazzo: 's:terrazzo',
  plaster: 's:plaster',
  concrete: 's:concrete',
};

const TILE = 300;
const LABEL = 44;
const COLUMNS = 5;

/** A 30 cm sphere beside a rounded 26 cm block; glass stands in front of a striped card. */
function specimen(id: LibraryMaterialId): Part[] {
  const key = KIT_KEY[id];
  const profile: [number, number][] = Array.from({ length: 25 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 24) * Math.PI;
    return [Math.max(0, Math.cos(a) * 0.15), 0.15 + Math.sin(a) * 0.15];
  });
  const parts: Part[] = [
    place(lathe(profile, 48, key), [-0.17, 0, 0]),
    place(slab([0.26, 0.26, 0.26], 0.03, key, 4), [0.17, 0.13, 0], [0, 25, 0]),
  ];
  if (MATERIAL_LIBRARY[id].family === 'glass') {
    for (let i = 0; i < 6; i += 1)
      parts.push(
        place(slab([0.12, 0.4, 0.01], 0.002, i % 2 ? 'p:warm-white' : 'p:charcoal', 1), [
          -0.3 + i * 0.12,
          0.2,
          -0.25,
        ]),
      );
  }
  return parts;
}

async function main(): Promise<void> {
  const light = process.argv[2] ?? 'noon';
  const dir = join(CACHE, 'materials', light);
  rmSync(dir, { recursive: true, force: true });
  const ids = Object.keys(MATERIAL_LIBRARY) as LibraryMaterialId[];
  const models: string[] = [];
  for (const id of ids) {
    const folder = join(dir, id);
    mkdirSync(folder, { recursive: true });
    const file = join(folder, `${id}.glb`);
    writeFileSync(file, (await buildGlb(id, specimen(id))).glb);
    models.push(file);
  }
  await renderPreviews(models, 400);

  const tiles: OverlayOptions[] = [];
  for (const [index, id] of ids.entries()) {
    const shot = join(dir, id, 'preview', 'three-quarter.webp');
    const left = (index % COLUMNS) * TILE;
    const top = Math.floor(index / COLUMNS) * (TILE + LABEL);
    tiles.push({ input: await sharp(readFileSync(shot)).resize(TILE, TILE).toBuffer(), left, top });
    const material = MATERIAL_LIBRARY[id];
    tiles.push({
      input: Buffer.from(
        `<svg width="${String(TILE)}" height="${String(LABEL)}"><rect width="100%" height="100%" fill="#2f2e2c"/><text x="8" y="18" font-size="14" fill="#f3efe7" font-family="Inter, sans-serif">${material.label}</text><text x="8" y="35" font-size="11" fill="#c6b297" font-family="Inter, sans-serif">${id} · rough ${String(material.roughness)} · ${material.model}</text></svg>`,
      ),
      left,
      top: top + TILE,
    });
  }
  const rows = Math.ceil(ids.length / COLUMNS);
  const out = repoFile(`docs/screens/materials/board-${light}.jpg`);
  mkdirSync(repoFile('docs/screens/materials'), { recursive: true });
  await sharp({
    create: {
      width: COLUMNS * TILE,
      height: rows * (TILE + LABEL),
      channels: 3,
      background: '#d9d6cf',
    },
  })
    .composite(tiles)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(out);
  console.log(`docs/screens/materials/board-${light}.jpg: ${String(ids.length)} materials`);
}

await main();
