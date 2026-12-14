/**
 * The Asset Gallery's register keeps its rules. This is the guard.
 *
 * `assets/gallery/register.json` is a file in git that five lanes feed, and
 * the approval rule in `docs/LANES.md` is only worth something if it cannot
 * be skipped by editing the JSON: **only the main coordinator moves an asset
 * to Approved.** So every test run reads the register and fails on
 *
 * - an entry that does not match the schema, or is missing a required field;
 * - an id or a source page used twice;
 * - a status of Approved, Assigned, Integrated or Tested and verified whose
 *   decision record does not name the main coordinator as approver;
 * - a preview picture, or a candidate's LICENCE.md or facts.json, that is not in the repository;
 * - production files on a candidate that is not approved;
 * - a founder's list that no longer matches the register;
 * - a model, archive or HDR file committed under assets/gallery/, or that folder over 15 MB;
 * - a candidate with more or heavier pictures than the preview policy allows.
 *
 * The inbox batches are checked for shape too, so a research lane finds out
 * here, and not when the coordinator runs the ingest.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  LANE_STATUSES,
  checkRegister,
  previewPolicy,
  type AssetStatus,
  inboxBatchSchema,
} from '../../packages/shared/src/assetRegister.ts';
import { FOUNDER_LIST_PATH, founderListFile } from '../assets/founder-list.ts';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const inRepo = (path: string): boolean => existsSync(`${REPO}${path}`);
const readJson = (path: string): unknown => JSON.parse(readFileSync(`${REPO}${path}`, 'utf8'));

describe('assets/gallery/register.json', () => {
  it('matches the schema and keeps the approval rule', () => {
    expect(checkRegister(readJson('assets/gallery/register.json'), inRepo)).toEqual([]);
  });
});

describe('docs/design/ASSET-FOUNDER-LIST.md', () => {
  it('says what the register says', async () => {
    const wanted = await founderListFile();
    const current = inRepo(FOUNDER_LIST_PATH)
      ? readFileSync(`${REPO}${FOUNDER_LIST_PATH}`, 'utf8')
      : '';
    expect(current === wanted, 'out of date: run pnpm assets:founder-list').toBe(true);
  });
});

/**
 * The repository keeps each candidate's record and pictures, never its model:
 * candidate files are a gitignored cache refilled by `pnpm assets:fetch`.
 * The main coordinator's ruling of 14 December: the gallery folder stays
 * under 15 MB in git.
 */
const MAX_TRACKED_BYTES = 15 * 1024 * 1024;
const CACHE_ONLY = /\.(glb|gltf|bin|hdr|exr|zip|fbx|blend)$/i;

function trackedGalleryFiles(): string[] {
  return execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'assets/gallery'],
    {
      cwd: REPO,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  )
    .split('\0')
    .filter((path) => path !== '' && existsSync(`${REPO}${path}`));
}

describe('assets/gallery in git', () => {
  const files = trackedGalleryFiles();

  it('holds no model, archive or HDR file: those are a local cache', () => {
    expect(files.filter((path) => CACHE_ONLY.test(path))).toEqual([]);
  });

  it('keeps every candidate picture as a .webp (pnpm assets:diet converts them)', () => {
    expect(
      files.filter((path) => /^assets\/gallery\/candidates\/.*\.(jpe?g|png)$/i.test(path)),
    ).toEqual([]);
  });

  it('keeps every candidate inside the preview policy (pnpm assets:diet)', () => {
    const register = readJson('assets/gallery/register.json') as {
      assets: { id: string; status: AssetStatus; previews: string[] }[];
    };
    const over: string[] = [];
    const listed = new Set<string>();
    for (const asset of register.assets) {
      const policy = previewPolicy(asset.status);
      const bytes = asset.previews.reduce(
        (sum, path) => sum + (inRepo(path) ? statSync(`${REPO}${path}`).size : 0),
        0,
      );
      asset.previews.forEach((path) => listed.add(path));
      if (asset.previews.length > policy.maxPictures) {
        over.push(
          `${asset.id}: ${String(asset.previews.length)} pictures, at most ${String(policy.maxPictures)}`,
        );
      }
      if (bytes > policy.maxBytes) {
        over.push(
          `${asset.id}: ${String(Math.round(bytes / 1000))} kB of pictures, at most ${String(policy.maxBytes / 1000)}`,
        );
      }
    }
    const strays = files.filter(
      (path) => /^assets\/gallery\/candidates\/.*\.webp$/i.test(path) && !listed.has(path),
    );
    expect([...over, ...strays.map((path) => `${path}: not listed by any candidate`)]).toEqual([]);
  });

  it('stays under 15 MB', () => {
    const total = files.reduce((sum, path) => sum + statSync(`${REPO}${path}`).size, 0);
    expect(total, `${(total / 1_048_576).toFixed(1)} MB`).toBeLessThan(MAX_TRACKED_BYTES);
  });
});

describe('assets/gallery/inbox', () => {
  const inbox = 'assets/gallery/inbox';
  const batches = inRepo(inbox)
    ? readdirSync(`${REPO}${inbox}`).filter((name) => name.endsWith('.json'))
    : [];

  it.each(batches)('%s matches the inbox shape', (name) => {
    const parsed = inboxBatchSchema.safeParse(readJson(`${inbox}/${name}`));
    const issues = parsed.success
      ? []
      : parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    expect(issues).toEqual([]);
  });

  it.each(batches)('%s asks only for statuses a lane may set', (name) => {
    const parsed = inboxBatchSchema.safeParse(readJson(`${inbox}/${name}`));
    const beyond = parsed.success
      ? parsed.data.assets
          .filter((asset) => asset.status !== undefined && !LANE_STATUSES.includes(asset.status))
          .map((asset) => `${asset.id}: ${String(asset.status)}`)
      : [];
    expect(beyond).toEqual([]);
  });

  it('has a guard even when the inbox is empty', () => {
    expect(Array.isArray(batches)).toBe(true);
  });
});
