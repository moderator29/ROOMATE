/**
 * Fetch the skies the render foundation lights from (`HDRIS` in
 * `packages/content/src/render/look.ts`): each a 1k Poly Haven HDRI,
 * approved in the gallery register, checked against the API's md5 and
 * logged in ASSETS.csv.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/fetch-hdri.ts          # every sky
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/fetch-hdri.ts wide-street
 *
 * 1k is the size on every device: the sky's image is prefiltered into a
 * PMREM for light and reflections, where 1k is already smooth, and each is
 * about 1.5 MB, streamed after first load. Every Poly Haven asset is CC0.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { HDRIS, hdriUrl, type HdriId } from '../../packages/content/src/render/look.ts';
import { repoFile } from '../assets/register-file.ts';
import { USER_AGENT, approvedEntry, logAsset, today } from './shared.ts';

interface HdriFiles {
  readonly hdri?: Readonly<Record<string, { readonly hdr?: { url: string; md5: string } }>>;
}

async function fetchSky(id: HdriId): Promise<void> {
  const { slug, gallery } = HDRIS[id];
  const entry = approvedEntry(gallery);
  const target = `apps/client/public${hdriUrl(id)}`;
  if (existsSync(repoFile(target))) {
    console.log(`${id}: already there`);
    return;
  }
  const listing = await fetch(`https://api.polyhaven.com/files/${slug}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!listing.ok) throw new Error(`files/${slug}: HTTP ${String(listing.status)}`);
  const hdr = ((await listing.json()) as HdriFiles).hdri?.['1k']?.hdr;
  if (hdr === undefined) throw new Error(`${slug}: no 1k HDR`);
  const response = await fetch(hdr.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${hdr.url}: HTTP ${String(response.status)}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const md5 = createHash('md5').update(bytes).digest('hex');
  if (md5 !== hdr.md5) throw new Error(`${slug}: md5 ${md5}, expected ${hdr.md5}`);
  mkdirSync(dirname(repoFile(target)), { recursive: true });
  writeFileSync(repoFile(target), bytes);
  logAsset({
    file: target,
    source: entry.url,
    author: entry.creator,
    tool: 'downloaded unchanged (1k HDR, md5 checked)',
    date: today(),
    notes: `Render foundation sky "${id}" (gallery ${gallery}), streamed after first load`,
  });
  console.log(`${id}: ${(bytes.length / 1_048_576).toFixed(2)} MB`);
}

const asked = process.argv.slice(2);
const ids = (Object.keys(HDRIS) as HdriId[]).filter(
  (id) => asked.length === 0 || asked.includes(id),
);
for (const id of ids) await fetchSky(id);
