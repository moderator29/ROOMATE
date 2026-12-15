/**
 * Find CC0 material sets on ambientCG and put them in the Asset Gallery as
 * candidates, each with a preview, a licence note and its facts.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/fetch-ambientcg.ts \
 *     --q "wood floor" --limit 8 \
 *     --category "Residential architecture" --subcategory "Interiors" \
 *     --use "Living-room floors in Flat 3B and every home"
 *
 * Reads the public API (https://ambientcg.com/api/v2/full_json). No account,
 * no key: every ambientCG asset is CC0 (https://docs.ambientcg.com/license/).
 * Candidates arrive as `discovered`; only the main coordinator approves, and
 * an approved set reaches the game through `tools/render/bake-pbr.ts`.
 *
 * Writes `assets/gallery/candidates/acg-<id>/` (the preview, LICENCE.md and
 * facts.json) and one inbox batch, then folds it into the register with
 * `pnpm assets:ingest`. A set already in the register is skipped.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { CANDIDATES_DIR, INBOX_DIR, readRegister, repoFile } from './register-file.ts';

const USER_AGENT = 'roomate-asset-research/1.0';
const API = 'https://ambientcg.com/api/v2/full_json';
const LICENCE_URL = 'https://docs.ambientcg.com/license/';

interface Download {
  readonly fileName: string;
  readonly size: number;
  readonly attribute: string;
}

interface FoundAsset {
  readonly assetId: string;
  readonly displayName: string;
  readonly displayCategory: string;
  readonly shortLink: string;
  readonly tags: readonly string[];
  readonly maps?: readonly string[];
  readonly dimensionX?: number;
  readonly previewImage?: Readonly<Record<string, string>>;
  readonly downloadFolders?: {
    readonly default?: {
      readonly downloadFiletypeCategories?: {
        readonly zip?: { readonly downloads?: readonly Download[] };
      };
    };
  };
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function search(query: string, limit: number): Promise<readonly FoundAsset[]> {
  const url = new URL(API);
  url.searchParams.set('type', 'Material');
  url.searchParams.set('q', query);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('sort', 'Popular');
  url.searchParams.set('include', 'downloadData,previewData,tagData,displayData,dimensionsData');
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`ambientCG search: HTTP ${String(response.status)}`);
  const body = (await response.json()) as { readonly foundAssets?: readonly FoundAsset[] };
  return body.foundAssets ?? [];
}

/** The largest square preview the API offers, as a 480 px WebP (the preview policy for a discovered candidate) in the candidate folder. */
async function preview(asset: FoundAsset, folder: string): Promise<string> {
  const images = asset.previewImage ?? {};
  const url = images['1024-PNG'] ?? images['512-PNG'] ?? images['256-PNG'];
  if (url === undefined) throw new Error(`${asset.assetId}: no preview image`);
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${asset.assetId} preview: HTTP ${String(response.status)}`);
  const path = `${folder}/preview/three-quarter.webp`;
  mkdirSync(repoFile(`${folder}/preview`), { recursive: true });
  await sharp(Buffer.from(await response.arrayBuffer()))
    .resize(480, 480)
    .webp({ quality: 60 })
    .toFile(repoFile(path));
  return path;
}

function oneK(asset: FoundAsset): Download | undefined {
  const downloads = asset.downloadFolders?.default?.downloadFiletypeCategories?.zip?.downloads;
  return downloads?.find((d) => d.attribute === '1K-JPG');
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      q: { type: 'string' },
      limit: { type: 'string', default: '6' },
      category: { type: 'string', default: 'Interiors' },
      subcategory: { type: 'string', default: 'Living rooms' },
      use: { type: 'string' },
      lane: { type: 'string', default: 'systems' },
    },
  });
  if (values.q === undefined || values.use === undefined) {
    console.error(
      'Usage: tsx tools/assets/fetch-ambientcg.ts --q "<search>" --use "<intended use>" [--limit 6] [--category …] [--subcategory …]',
    );
    process.exit(1);
  }
  const known = new Set(readRegister().assets.map((a) => a.id));
  const found = await search(values.q, Number(values.limit));
  const assets = [];
  for (const asset of found) {
    const id = `acg-${asset.assetId.toLowerCase()}`;
    if (known.has(id)) {
      console.log(`${id}: already in the register`);
      continue;
    }
    const folder = `${CANDIDATES_DIR}/${id}`;
    const shot = await preview(asset, folder);
    const zip = oneK(asset);
    const maps = asset.maps ?? [];
    const tile =
      asset.dimensionX !== undefined && asset.dimensionX > 0 ? asset.dimensionX / 100 : null;
    writeFileSync(
      repoFile(`${folder}/LICENCE.md`),
      [
        `# Licence note: ${id}`,
        '',
        '- **Licence:** CC0 1.0',
        '- **Licence text:** https://creativecommons.org/publicdomain/zero/1.0/',
        `- **Where it is stated:** ${LICENCE_URL} ("All ambientCG assets are provided under the Creative Commons CC0 1.0 Universal License")`,
        `- **Asset page:** ${asset.shortLink}`,
        `- **Read on:** ${today()}, by ${values.lane}`,
        '- **Status:** candidate for review only. Not approved, not in the game.',
        '',
      ].join('\n'),
    );
    writeFileSync(
      repoFile(`${folder}/facts.json`),
      `${JSON.stringify(
        {
          id,
          kind: 'material',
          source: asset.assetId,
          maps,
          tileMetres: tile,
          sourceDownloads:
            zip === undefined ? [] : [`https://ambientcg.com/get?file=${zip.fileName}`],
          bake: `NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/bake-pbr.ts <scratch> <set-id>, once approved and added to PBR_SETS`,
        },
        null,
        2,
      )}\n`,
    );
    assets.push({
      id,
      name: `${asset.displayName} (surface material)`,
      category: values.category,
      subcategory: values.subcategory,
      source: {
        site: 'ambientCG',
        url: asset.shortLink,
        creator: 'Lennart Demes (ambientCG)',
        needsAccount: false,
        paid: false,
        price: null,
      },
      licence: {
        name: 'CC0 1.0',
        url: LICENCE_URL,
        commercialUse: true,
        modification: true,
        redistribution: true,
        attribution: null,
      },
      technical: {
        formats: ['jpg', 'png', 'zip'],
        triangles: null,
        vertices: null,
        materials: 1,
        textures: `tiling PBR set (${maps.join(', ')}); 1K and 2K baked to WebP on approval, up to 8K at the source`,
        textureFiles: [],
        scale:
          tile === null ? 'not stated by the source' : `one tile covers about ${String(tile)} m`,
        sizeMetres: null,
        rigged: false,
        animated: false,
        animations: [],
        downloadBytes: zip?.size ?? null,
      },
      intendedUse: values.use,
      replaces: null,
      qualityNotes: `${asset.displayCategory}; tags: ${asset.tags.slice(0, 8).join(', ')}. Found by search "${values.q}". Judge the full set on the source page.`,
      previews: [shot],
      candidateFile: null,
      status: 'discovered',
      note: `Found through the ambientCG API by ${values.lane} for the high-gen upgrade.`,
    });
    console.log(`${id}: ${asset.displayName}`);
  }
  if (assets.length === 0) return;
  const batch = `${INBOX_DIR}/${values.lane}-acg-${slug(values.q)}-${today()}.json`;
  writeFileSync(repoFile(batch), `${JSON.stringify({ lane: values.lane, assets }, null, 2)}\n`);
  execFileSync('pnpm', ['-s', 'tsx', 'tools/assets/ingest.ts'], {
    cwd: repoFile(''),
    stdio: 'inherit',
  });
}

await main();
