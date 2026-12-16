/**
 * Photograph a candidate from four sides and close up, and read its facts from the file.
 *
 *   pnpm assets:preview <file.glb | file.gltf | folder> [...more]
 *                       [--size 800] [--register] [--thumbs <folder>]
 *
 * For every model found it writes, beside the file,
 *
 *   preview/front.webp  side.webp  three-quarter.webp  top.webp  close.webp
 *           beside-raccoon.webp   the candidate at true size next to the game's raccoon
 *                       (800 px, 90 kB for the six: the preview policy)
 *   preview/facts.json  triangles, vertices, materials, textures and their
 *                       sizes, the bounding box in metres, animations
 *
 * and prints the facts. A folder is searched for .glb and .gltf files; when a
 * folder holds more than one model, each picture is prefixed with its file's
 * name. `--register` copies the measured facts and the preview paths onto the
 * register entry whose id is the candidate's folder name
 * (`assets/gallery/candidates/<id>/`); the status is never touched.
 *
 * `--thumbs <folder>` also writes game thumbnails for cards and showrooms:
 * `<folder>/<file stem>.webp` (three-quarter) and `<folder>/<file stem>-side.webp`,
 * 512 px square, transparent background with the ground shadow kept. The
 * suggested folder is `apps/client/public/assets/<area>/thumbs/`, for example
 * `apps/client/public/assets/vehicles/thumbs/`, and only for models that are
 * already in the game: a candidate's pictures stay in the gallery.
 *
 * One studio for every lane, so two candidates from two libraries can be
 * compared: neutral backdrop, one key light, a soft sky, a ground shadow.
 * It runs the Chromium this image already has, in software, and serves
 * three.js from the client's node_modules: no dev server, no port, no network.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, type Page, type Route } from '@playwright/test';
import sharp from 'sharp';
import { PREVIEW_POLICY_FULL } from '../../packages/shared/src/assetRegister.ts';
import { readFacts, type GlbFacts } from './glb-facts.ts';
import { encodeToBudget } from './picture-budget.ts';
import { CANDIDATES_DIR, REPO, readRegister, writeJson, writeRegister } from './register-file.ts';

const ORIGIN = 'http://booth.local';
const THREE_DIR = fileURLToPath(new URL('../../apps/client/node_modules/three/', import.meta.url));
const BOOTH_HTML = fileURLToPath(new URL('./preview-booth.html', import.meta.url));
const VIEWS = ['front', 'side', 'three-quarter', 'top', 'close', 'beside-raccoon'] as const;
/** The game's own raccoon, 1.1 m, for the scale view. */
const RACCOON_DIR = fileURLToPath(
  new URL('../../apps/client/public/assets/raccoon/', import.meta.url),
);
const RACCOON_FILE = 'boss.glb';
/** The game's skies; `PREVIEW_HDRI=<file>` lights the booth with one of them. */
const HDRI_DIR = fileURLToPath(
  new URL('../../apps/client/public/assets/sky/hdri/', import.meta.url),
);
const HDRI = process.env.PREVIEW_HDRI;
/** `PREVIEW_LIGHT=night` dims the booth to a warm lamp under a dark sky (the materials board). */
const LIGHT = process.env.PREVIEW_LIGHT;
/** Rendered at twice the size and scaled down: cleaner edges than MSAA in software. */
const SUPERSAMPLE = 2;

const CHROMIUM_ARGS = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
];

const MIME: Readonly<Record<string, string>> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ktx2': 'image/ktx2',
};

interface Booth {
  readonly assetBooth?: {
    load: (url: string) => Promise<unknown>;
    loadRaccoon: (url: string) => Promise<unknown>;
    shot: (view: string, pixels: number, transparent?: boolean) => string;
  };
}

function chromiumPath(): string | undefined {
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  if (named !== undefined && named !== '') return named;
  const bundled = '/opt/pw-browsers/chromium';
  return existsSync(bundled) ? bundled : undefined;
}

function isModel(path: string): boolean {
  const extension = extname(path).toLowerCase();
  return extension === '.glb' || extension === '.gltf';
}

/** Every model under a path. Preview folders and dot-folders are not searched. */
export function findModels(path: string): string[] {
  const full = resolve(path);
  if (!existsSync(full)) throw new Error(`${path} does not exist.`);
  if (statSync(full).isFile()) return isModel(full) ? [full] : [];
  return readdirSync(full)
    .filter((name) => name !== 'preview' && name !== 'node_modules' && !name.startsWith('.'))
    .sort()
    .flatMap((name) => findModels(join(full, name)));
}

/** Serves one folder under a URL prefix, and nothing outside it. */
async function serveFrom(route: Route, base: string, relativePath: string): Promise<void> {
  const target = resolve(base, decodeURIComponent(relativePath));
  if (!(target === base || target.startsWith(base.endsWith(sep) ? base : base + sep))) {
    await route.fulfill({ status: 403, body: 'outside the served folder' });
    return;
  }
  if (!existsSync(target) || !statSync(target).isFile()) {
    await route.fulfill({ status: 404, body: 'not found' });
    return;
  }
  await route.fulfill({
    status: 200,
    contentType: MIME[extname(target).toLowerCase()] ?? 'application/octet-stream',
    body: readFileSync(target),
  });
}

export interface PreviewResult {
  readonly model: string;
  readonly images: readonly string[];
  readonly thumbs: readonly string[];
  readonly factsFile: string;
  readonly facts: GlbFacts;
}

async function shoot(page: Page, model: string, size: number, prefix: string): Promise<string[]> {
  const outDir = join(dirname(model), 'preview');
  mkdirSync(outDir, { recursive: true });
  await page.evaluate(
    async (url) => {
      const booth = (globalThis as unknown as Booth).assetBooth;
      if (booth === undefined) throw new Error('The booth did not open.');
      await booth.load(url);
    },
    `${ORIGIN}/model/${encodeURIComponent(basename(model))}`,
  );

  const renders: Buffer[] = [];
  for (const view of VIEWS) {
    const dataUrl = await page.evaluate(
      ([name, pixels]) => {
        const booth = (globalThis as unknown as Booth).assetBooth;
        if (booth === undefined) throw new Error('The booth did not open.');
        return booth.shot(String(name), Number(pixels));
      },
      [view, size * SUPERSAMPLE] as const,
    );
    renders.push(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
  }
  // The five together stay inside the preview policy, so they can be committed as they are.
  const encoded = await encodeToBudget(
    renders,
    Math.min(size, PREVIEW_POLICY_FULL.maxSide),
    PREVIEW_POLICY_FULL.maxBytes,
  );
  const written: string[] = [];
  for (const [index, view] of VIEWS.entries()) {
    const picture = encoded[index];
    if (picture === undefined) continue;
    const out = join(outDir, `${prefix}${view}.webp`);
    await writeFile(out, picture);
    written.push(out);
  }
  return written;
}

const THUMB_SIZE = 512;
const THUMB_VIEWS = [
  { view: 'three-quarter', suffix: '' },
  { view: 'side', suffix: '-side' },
] as const;

/** Game thumbnails of the model the booth has loaded: transparent, shadow kept. */
async function shootThumbs(page: Page, model: string, folder: string): Promise<string[]> {
  mkdirSync(folder, { recursive: true });
  const written: string[] = [];
  for (const { view, suffix } of THUMB_VIEWS) {
    const dataUrl = await page.evaluate(
      ([name, pixels]) => {
        const booth = (globalThis as unknown as Booth).assetBooth;
        if (booth === undefined) throw new Error('The booth did not open.');
        return booth.shot(String(name), Number(pixels), true);
      },
      [view, THUMB_SIZE * SUPERSAMPLE] as const,
    );
    const png = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
    const out = join(folder, `${basename(model, extname(model))}${suffix}.webp`);
    await writeFile(
      out,
      await sharp(png)
        .resize({ width: THUMB_SIZE, height: THUMB_SIZE, kernel: 'lanczos3' })
        .webp({ quality: 86, alphaQuality: 90, effort: 6 })
        .toBuffer(),
    );
    written.push(out);
  }
  return written;
}

export async function renderPreviews(
  models: readonly string[],
  size: number,
  thumbsFolder?: string,
): Promise<PreviewResult[]> {
  const launchPath = chromiumPath();
  const browser = await chromium.launch({
    ...(launchPath === undefined ? {} : { executablePath: launchPath }),
    args: CHROMIUM_ARGS,
  });
  const results: PreviewResult[] = [];
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });

    let modelDir = '';
    await page.route(`${ORIGIN}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/booth.html') {
        await route.fulfill({ contentType: 'text/html', body: readFileSync(BOOTH_HTML) });
      } else if (path.startsWith('/three/')) {
        await serveFrom(route, resolve(THREE_DIR), path.slice('/three/'.length));
      } else if (path.startsWith('/hdri/')) {
        await serveFrom(route, resolve(HDRI_DIR), decodeURIComponent(path.slice('/hdri/'.length)));
      } else if (path.startsWith('/raccoon/')) {
        await serveFrom(route, resolve(RACCOON_DIR), path.slice('/raccoon/'.length));
      } else if (path.startsWith('/model/')) {
        await serveFrom(route, modelDir, path.slice('/model/'.length));
      } else {
        await route.fulfill({ status: 404, body: 'not found' });
      }
    });
    await page.goto(
      `${ORIGIN}/booth.html?${new URLSearchParams({
        ...(HDRI === undefined ? {} : { hdri: HDRI }),
        ...(LIGHT === undefined ? {} : { light: LIGHT }),
      }).toString()}`,
    );
    await page.waitForFunction(() => (globalThis as unknown as Booth).assetBooth !== undefined);
    await page.evaluate(async (url) => {
      const booth = (globalThis as unknown as Booth).assetBooth;
      if (booth === undefined) throw new Error('The booth did not open.');
      await booth.loadRaccoon(url);
    }, `${ORIGIN}/raccoon/${RACCOON_FILE}`);

    for (const model of models) {
      modelDir = dirname(model);
      const siblings = readdirSync(modelDir).filter(isModel).length;
      const prefix = siblings > 1 ? `${basename(model, extname(model))}-` : '';
      problems.length = 0;
      const facts = await readFacts(model);
      const images = await shoot(page, model, size, prefix);
      const thumbs =
        thumbsFolder === undefined ? [] : await shootThumbs(page, model, resolve(thumbsFolder));
      if (problems.length > 0) {
        throw new Error(`${model}: the booth logged errors:\n${problems.join('\n')}`);
      }
      const factsFile = join(modelDir, 'preview', `${prefix}facts.json`);
      await writeJson(relative(REPO, factsFile), facts).catch(async () => {
        // Outside the repository there is no prettier config to follow.
        await writeFile(factsFile, `${JSON.stringify(facts, null, 2)}\n`);
      });
      results.push({ model, images, thumbs, factsFile, facts });
    }
  } finally {
    await browser.close();
  }
  return results;
}

const kb = (bytes: number): string => `${(bytes / 1024).toFixed(0)} kB`;

function report(result: PreviewResult): void {
  const { facts } = result;
  console.log(`\n${relative(process.cwd(), result.model)}`);
  console.log(`  file        ${kb(facts.bytes)}`);
  console.log(
    `  geometry    ${String(facts.triangles)} triangles, ${String(facts.vertices)} vertices, ${String(facts.meshes)} meshes`,
  );
  console.log(`  size        ${facts.sizeMetres.join(' x ')} m (width x height x depth)`);
  console.log(`  base        min y ${String(facts.min[1])} m`);
  console.log(`  materials   ${String(facts.materials.length)}: ${facts.materials.join(', ')}`);
  for (const texture of facts.textures) {
    console.log(
      `  texture     ${texture.name} ${texture.mimeType} ${String(texture.width)}x${String(texture.height)} ${kb(texture.bytes)}`,
    );
  }
  console.log(
    `  animations  ${facts.animations.length === 0 ? 'none' : facts.animations.join(', ')}${facts.rigged ? ' (rigged)' : ''}`,
  );
  if (result.thumbs.length > 0) {
    console.log(
      `  thumbnails  ${result.thumbs.map((thumb) => relative(process.cwd(), thumb)).join('  ')}`,
    );
  }
  console.log(
    `  previews    ${result.images.map((image) => relative(process.cwd(), image)).join('  ')}`,
  );
}

/** Copies measured facts onto the register entry named after the candidate's folder. */
async function updateRegister(results: readonly PreviewResult[]): Promise<void> {
  const register = readRegister();
  const assets = [...register.assets];
  for (const result of results) {
    const path = relative(REPO, result.model).split(sep).join('/');
    if (!path.startsWith(`${CANDIDATES_DIR}/`)) continue;
    const id = path.slice(CANDIDATES_DIR.length + 1).split('/')[0];
    const index = assets.findIndex((asset) => asset.id === id);
    const entry = assets[index];
    if (entry === undefined) {
      console.log(`  (no register entry called "${String(id)}"; ingest it first)`);
      continue;
    }
    const { facts } = result;
    assets[index] = {
      ...entry,
      candidateFile: path,
      previews: [
        ...result.images
          .map((image) => relative(REPO, image).split(sep).join('/'))
          .sort(
            (a, b) => Number(b.includes('three-quarter')) - Number(a.includes('three-quarter')),
          ),
      ],
      technical: {
        ...entry.technical,
        triangles: facts.triangles,
        vertices: facts.vertices,
        materials: facts.materials.length,
        textureFiles: [...facts.textures],
        sizeMetres: [...facts.sizeMetres],
        rigged: facts.rigged,
        animated: facts.animations.length > 0,
        animations: [...facts.animations],
        downloadBytes: entry.technical.downloadBytes ?? facts.bytes,
      },
    };
    console.log(`  register: ${entry.id} updated with measured facts`);
  }
  await writeRegister(assets);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const sizeAt = args.indexOf('--size');
  const size = sizeAt === -1 ? 800 : Number(args[sizeAt + 1]);
  if (!Number.isInteger(size) || size < 64 || size > 2048) {
    throw new Error('--size is a whole number of pixels between 64 and 2048.');
  }
  const thumbsAt = args.indexOf('--thumbs');
  const thumbsFolder = thumbsAt === -1 ? undefined : args[thumbsAt + 1];
  if (thumbsAt !== -1 && (thumbsFolder === undefined || thumbsFolder.startsWith('--'))) {
    throw new Error('--thumbs needs a folder.');
  }
  const paths = args.filter(
    (arg, index) =>
      !arg.startsWith('--') &&
      (sizeAt === -1 || index !== sizeAt + 1) &&
      (thumbsAt === -1 || index !== thumbsAt + 1),
  );
  if (paths.length === 0) {
    console.error(
      'Usage: pnpm assets:preview <file.glb | file.gltf | folder> [--size 800] [--register] [--thumbs <folder>]',
    );
    process.exit(2);
  }
  const models = [...new Set(paths.flatMap(findModels))];
  if (models.length === 0) {
    console.error('No .glb or .gltf files found.');
    process.exit(1);
  }
  const results = await renderPreviews(models, size, thumbsFolder);
  results.forEach(report);
  if (args.includes('--register')) await updateRegister(results);
  console.log(
    `\n${String(results.length)} model(s), ${String(results.length * VIEWS.length)} pictures.`,
  );
}

// Run only as a command, so the library tool can import `renderPreviews`.
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
