/**
 * The far levels of every raccoon are the same raccoon.
 *
 * Lane 23 runs every character model through the asset intake for two
 * cheaper levels (`apps/client/src/perf/characterLod.ts`). The full model,
 * the approved look, is never rewritten: LOD0 is the file that already
 * shipped. These shots put each model's approved reference sheet on the
 * left and the three levels on the right, in the bind pose under one light,
 * so identity can be checked by eye: the Boss at the four playing sizes,
 * every other model once at desktop size, and the Nurse at the two
 * distances where the game switches level, at the game's own lens.
 *
 * Runs on the dev server (`lod.html` is a developer harness, not a build
 * input): `E2E_BASE_URL=http://localhost:<port> pnpm exec playwright test
 * lane23-character-lods --workers=1`.
 */

import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/perf/character-lods';

/** Each model's reference sheet, from the Meshy job list that made it; the Boss's approved sheet. */
function references(): Map<string, string> {
  const text = readFileSync('tools/meshy/make-characters.ts', 'utf8');
  const out = new Map<string, string>();
  for (const match of text.matchAll(/id: '([^']+)',[\s\S]*?sourceImage: '([^']+)'/g)) {
    const [, id, image] = match;
    if (id !== undefined && image !== undefined && !out.has(id)) out.set(id, image);
  }
  out.set('boss', 'docs/refs/characters/boss.png');
  return out;
}

function models(): string[] {
  return ['apps/client/public/assets/raccoon', 'apps/client/public/assets/city'].flatMap((dir) =>
    readdirSync(dir)
      .filter((file) => file.endsWith('.glb'))
      .map((file) => file.replace(/\.glb$/, '')),
  );
}

async function shoot(page: Page, id: string, distance = 0): Promise<Buffer> {
  await page.goto(`/lod.html?id=${id}${distance > 0 ? `&d=${distance}` : ''}`);
  await page.waitForFunction(() => window.__lodReady === true, undefined, { timeout: 60_000 });
  return page.screenshot();
}

/** The reference sheet scaled to the shot's height, on the left of it. */
async function besideReference(shot: Buffer, reference: string, file: string): Promise<void> {
  const meta = await sharp(shot).metadata();
  const height = meta.height ?? 0;
  const width = meta.width ?? 0;
  const sheet = await sharp(reference).resize({ height, fit: 'inside' }).png().toBuffer();
  const sheetWidth = (await sharp(sheet).metadata()).width ?? 0;
  await sharp({
    create: { width: width + sheetWidth, height, channels: 3, background: '#c9d3d8' },
  })
    .composite([
      { input: sheet, left: 0, top: 0 },
      { input: shot, left: sheetWidth, top: 0 },
    ])
    .resize({ width: 1280, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(file);
}

/** A shot on its own, as the repository keeps them: JPEG, at most 1280 px wide. */
async function save(shot: Buffer, file: string): Promise<void> {
  await sharp(shot)
    .resize({ width: 1280, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(file);
}

declare global {
  interface Window {
    __lodReady?: boolean;
  }
}

test.describe.configure({ timeout: 600_000 });

test('the Boss: reference, full model, LOD1, LOD2', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  mkdirSync(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const size = `${page.viewportSize()?.width ?? 0}x${page.viewportSize()?.height ?? 0}`;
  const reference = references().get('boss');
  if (reference === undefined) throw new Error('No reference for the Boss.');
  await besideReference(await shoot(page, 'boss'), reference, `${OUT}/boss-${size}.jpg`);
  expect(errors).toEqual([]);
});

test('every other model, once, and the Nurse at the switching distances', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'One size is enough for the roster.');
  mkdirSync(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const sheets = references();
  for (const id of models()) {
    if (id === 'boss') continue;
    const reference = sheets.get(id);
    const shot = await shoot(page, id);
    if (reference === undefined) await save(shot, `${OUT}/${id}.jpg`);
    else await besideReference(shot, reference, `${OUT}/${id}.jpg`);
  }
  for (const metres of [9, 24]) {
    await save(await shoot(page, 'nurse', metres), `${OUT}/nurse-at-${metres}m.jpg`);
  }
  expect(errors).toEqual([]);
});
