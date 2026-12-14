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
 * - a preview or candidate file that is not in the repository;
 * - production files on a candidate that is not approved.
 *
 * The inbox batches are checked for shape too, so a research lane finds out
 * here, and not when the coordinator runs the ingest.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  LANE_STATUSES,
  checkRegister,
  inboxBatchSchema,
} from '../../packages/shared/src/assetRegister.ts';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const inRepo = (path: string): boolean => existsSync(`${REPO}${path}`);
const readJson = (path: string): unknown => JSON.parse(readFileSync(`${REPO}${path}`, 'utf8'));

describe('assets/gallery/register.json', () => {
  it('matches the schema and keeps the approval rule', () => {
    expect(checkRegister(readJson('assets/gallery/register.json'), inRepo)).toEqual([]);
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
