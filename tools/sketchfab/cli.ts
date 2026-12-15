/**
 * The Sketchfab library tool.
 *
 *   pnpm sketchfab search "<words>" [--licence cc0|by] [--count 24] [--max-faces N] [--sort likes]
 *                         [--in architecture|furniture-home|cars-vehicles|nature-plants] [--sheet out.jpg]
 *   pnpm sketchfab fetch <uid> --category <id> [--height m | --length m] [--slug name]
 *   pnpm sketchfab thumbs [<slug> ...]
 *   pnpm sketchfab doc
 *
 * `search` lists downloadable CC0 or CC BY models and marks each with the
 * gate's verdict on its listing. `fetch` reads the model's own record, refuses
 * anything the gate refuses, downloads the GLB archive into memory, refines it
 * (`optimise.ts`), writes `apps/client/public/assets/library/<category>/<slug>.glb`
 * (and `<slug>.lod1.glb` when heavy), photographs it into
 * `docs/screens/library/<category>/`, and logs it (`record.ts`). Nothing raw
 * is written to disk. `doc` rewrites `docs/LIBRARY.md` from the catalogue.
 *
 * Categories: towers, midrise, houses, street, trees, vehicles, furniture, fittings.
 */

import { copyFileSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { renderPreviews } from '../assets/preview.ts';
import { repoFile, today } from '../assets/register-file.ts';
import { downloadGlb, getModel, searchModels, type SearchOptions } from './api.ts';
import { CATEGORIES, isCategoryId, slugify, type CategoryId } from './categories.ts';
import { libraryMarkdown } from './library-doc.ts';
import { authorName, contentScreen, licenceGate, modelPage, type ModelRecord } from './licence.ts';
import { optimiseGlb } from './optimise.ts';
import {
  readCatalogue,
  upsertItem,
  writeAssetsRow,
  writeCatalogue,
  writeCredit,
  writeRegisterEntry,
  type LibraryItem,
} from './record.ts';

const LIBRARY_PUBLIC = '/assets/library';
const THUMBS_DIR = 'docs/screens/library';

function flag(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
}

function positional(args: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (arg.startsWith('--')) {
      i += 1;
      continue;
    }
    out.push(arg);
  }
  return out;
}

function numberFlag(args: readonly string[], name: string): number | undefined {
  const value = flag(args, name);
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`--${name} needs a positive number`);
  return parsed;
}

async function search(args: readonly string[]): Promise<void> {
  const query = positional(args).join(' ');
  if (query === '') throw new Error('search needs words to look for');
  const licence = flag(args, 'licence') ?? 'by';
  if (licence !== 'cc0' && licence !== 'by') throw new Error('--licence must be cc0 or by');
  const sort = (flag(args, 'sort') ?? 'likes') as SearchOptions['sort'];
  const maxFaces = numberFlag(args, 'max-faces');
  const within = flag(args, 'in');
  const results = await searchModels({
    query,
    licence,
    count: numberFlag(args, 'count') ?? 24,
    sort,
    ...(maxFaces === undefined ? {} : { maxFaces }),
    ...(within === undefined ? {} : { category: within }),
  });
  for (const model of results) {
    const screen = contentScreen(model);
    const faces = model.faceCount === null ? '?' : String(model.faceCount);
    console.log(
      `${model.uid}  ${faces.padStart(8)}  ${(model.license?.label ?? '?').slice(0, 14).padEnd(14)}  ${screen === null ? 'ok    ' : 'REFUSE'}  ${model.name}  (${authorName(model)})${screen === null ? '' : `  -- ${screen}`}`,
    );
  }
  console.log(`${String(results.length)} results`);
  const sheet = flag(args, 'sheet');
  if (sheet !== undefined)
    await contactSheet(
      results.filter((m) => contentScreen(m) === null),
      sheet,
    );
}

const TILE_W = 256;
const TILE_H = 170;

const escapeXml = (text: string): string =>
  text.replace(/[<>&"']/g, (c) => `&#${String(c.charCodeAt(0))};`);

/** The listing pictures in a grid, numbered, with uid and triangles: for choosing by eye. */
async function contactSheet(models: readonly ModelRecord[], out: string): Promise<void> {
  const columns = 5;
  const rows = Math.max(1, Math.ceil(models.length / columns));
  const tiles: OverlayOptions[] = [];
  for (const [index, model] of models.entries()) {
    const left = (index % columns) * TILE_W;
    const top = Math.floor(index / columns) * TILE_H;
    if (model.thumbnail !== null) {
      const response = await fetch(model.thumbnail);
      if (response.ok) {
        const picture = await sharp(Buffer.from(await response.arrayBuffer()))
          .resize(TILE_W, TILE_H - 30, { fit: 'cover' })
          .toBuffer();
        tiles.push({ input: picture, left, top });
      }
    }
    const label =
      `${String(index + 1)}. ${model.uid.slice(0, 8)} ${String(model.faceCount ?? '?')}t ${model.name}`.slice(
        0,
        44,
      );
    const svg = `<svg width="${String(TILE_W)}" height="30"><rect width="100%" height="100%" fill="#111"/><text x="4" y="20" font-family="sans-serif" font-size="12" fill="#eee">${escapeXml(label)}</text></svg>`;
    tiles.push({ input: Buffer.from(svg), left, top: top + TILE_H - 30 });
  }
  await sharp({
    create: { width: columns * TILE_W, height: rows * TILE_H, channels: 3, background: '#222' },
  })
    .composite(tiles)
    .jpeg({ quality: 80 })
    .toFile(out);
  console.log(`contact sheet: ${out}`);
}

/** Photographs a library file into the screens folder; returns the thumbnail path. */
async function photograph(file: string, category: CategoryId): Promise<string> {
  const booth = mkdtempSync(join(tmpdir(), 'roomate-library-'));
  try {
    const copy = join(booth, file.split('/').pop() ?? 'model.glb');
    copyFileSync(file, copy);
    const thumbs = repoFile(`${THUMBS_DIR}/${category}`);
    mkdirSync(thumbs, { recursive: true });
    const [result] = await renderPreviews([copy], 400, thumbs);
    const reviewDir = process.env['LIBRARY_REVIEW_DIR'];
    if (reviewDir !== undefined && reviewDir !== '' && result !== undefined) {
      mkdirSync(reviewDir, { recursive: true });
      for (const image of result.images) {
        if (image.endsWith('beside-raccoon.webp') || image.endsWith('front.webp')) {
          const name = `${category}-${(copy.split('/').pop() ?? '').replace('.glb', '')}-${image.split('/').pop() ?? ''}`;
          copyFileSync(image, join(reviewDir, name));
        }
      }
    }
    return `${THUMBS_DIR}/${category}/${(copy.split('/').pop() ?? '').replace(/\.glb$/, '.webp')}`;
  } finally {
    rmSync(booth, { recursive: true, force: true });
  }
}

async function fetchModel(args: readonly string[]): Promise<void> {
  const [uid] = positional(args);
  if (uid === undefined) throw new Error('fetch needs a uid');
  const categoryId = flag(args, 'category') ?? '';
  if (!isCategoryId(categoryId)) {
    throw new Error(`--category must be one of ${Object.keys(CATEGORIES).join(', ')}`);
  }
  const category = CATEGORIES[categoryId];
  const record = await getModel(uid);
  const verdict = licenceGate(record);
  if (!verdict.ok) {
    console.log(`REFUSED ${uid} "${record.name}": ${verdict.reason}`);
    process.exitCode = 2;
    return;
  }
  const slug = flag(args, 'slug') ?? slugify(record.name);
  console.log(`${uid} "${record.name}" by ${authorName(record)}: ${verdict.licence.name}`);

  const target = numberFlag(args, category.measure === 'height' ? 'height' : 'length');
  const raw = await downloadGlb(uid);
  const result = await optimiseGlb(raw, {
    category,
    ...(target === undefined ? {} : { targetSize: target }),
  });

  const folder = `${LIBRARY_PUBLIC}/${category.folder}`;
  mkdirSync(repoFile(`apps/client/public${folder}`), { recursive: true });
  const file = `${folder}/${slug}.glb`;
  writeFileSync(repoFile(`apps/client/public${file}`), result.glb);
  let lodFile: string | null = null;
  if (result.lod !== null) {
    lodFile = `${folder}/${slug}.lod1.glb`;
    writeFileSync(repoFile(`apps/client/public${lodFile}`), result.lod);
  }
  const { report } = result;
  console.log(
    `  ${String(report.sourceTriangles)} -> ${String(report.triangles)} triangles${report.lodTriangles === null ? '' : ` (LOD1 ${String(report.lodTriangles)})`}, ${(result.glb.byteLength / 1024).toFixed(0)} KB, ${report.sizeMetres.join(' x ')} m; ${report.scaleReason}`,
  );
  if (report.flatMaterials.length > 0) {
    console.log(`  flat-colour materials: ${report.flatMaterials.join(', ')}`);
  }

  const thumbnail = await photograph(repoFile(`apps/client/public${file}`), categoryId);
  const item: LibraryItem = {
    id: slug,
    uid,
    name: record.name.trim(),
    category: categoryId,
    file,
    lodFile,
    triangles: report.triangles,
    lodTriangles: report.lodTriangles,
    bytes: statSync(repoFile(`apps/client/public${file}`)).size,
    sizeMetres: report.sizeMetres,
    licence: verdict.licence.name,
    author: authorName(record),
    source: modelPage(uid),
    thumbnail,
    flatMaterials: report.flatMaterials,
    added: today(),
  };
  await writeCatalogue(upsertItem(readCatalogue(), item));
  writeAssetsRow(item, report);
  if (verdict.credit !== null) writeCredit(verdict.credit, uid);
  const id = await writeRegisterEntry(record, verdict.licence, verdict.credit, item, report);
  console.log(`  -> ${file}, register ${id}, thumbnail ${thumbnail}`);
}

async function thumbs(args: readonly string[]): Promise<void> {
  const wanted = new Set(positional(args));
  const catalogue = readCatalogue();
  const items = catalogue.items.filter((item) => wanted.size === 0 || wanted.has(item.id));
  let updated = catalogue;
  for (const item of items) {
    const thumbnail = await photograph(repoFile(`apps/client/public${item.file}`), item.category);
    updated = upsertItem(updated, { ...item, thumbnail });
    console.log(`${item.id}: ${thumbnail}`);
  }
  await writeCatalogue(updated);
}

function doc(): void {
  writeFileSync(repoFile('docs/LIBRARY.md'), libraryMarkdown(readCatalogue().items));
  console.log('docs/LIBRARY.md written');
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'search':
      return search(args);
    case 'fetch':
      return fetchModel(args);
    case 'thumbs':
      return thumbs(args);
    case 'doc':
      return doc();
    default:
      console.log('usage: pnpm sketchfab search|fetch|thumbs|doc (see tools/sketchfab/cli.ts)');
      process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
