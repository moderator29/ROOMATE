/**
 * The founder's asks ledger, kept honest (`docs/founder/ASKS-LEDGER.md`).
 *
 * The ledger is only worth reading if "done" means somebody can go and
 * look. So a row may not say done without saying where: a file, a commit
 * or a picture, written in backticks so it can be found. A row marked done
 * on the base must point at files that are really there, and the count
 * table under the rows must add up to the rows above it.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const LEDGER = join(ROOT, 'docs', 'founder', 'ASKS-LEDGER.md');

const STATUSES = [
  'done on base',
  'done on lane',
  'in progress',
  'not started',
  'needs founder',
  'unverified',
] as const;
type Status = (typeof STATUSES)[number];

interface Row {
  readonly id: string;
  readonly status: string;
  readonly evidence: string;
  readonly owner: string;
}

/** Cells of one table line. A pipe inside a cell is written `\|`. */
function cells(line: string): string[] {
  return line
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((cell) => cell.trim());
}

function readRows(text: string): Row[] {
  const rows: Row[] = [];
  for (const line of text.split('\n')) {
    if (!/^\|\s*A-\d{3}\s*\|/.test(line)) continue;
    const [id = '', , , status = '', evidence = '', owner = ''] = cells(line);
    rows.push({ id, status, evidence, owner });
  }
  return rows;
}

/** The count table: `| done on base | 28 |`. */
function readCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const line of text.split('\n')) {
    const [name, value, ...rest] = cells(line);
    if (name === undefined || value === undefined || rest.length > 0) continue;
    if (/^\d+$/.test(value)) counts.set(name, Number(value));
  }
  return counts;
}

const isStatus = (value: string): value is Status =>
  (STATUSES as readonly string[]).includes(value);

const isDone = (row: Row): boolean =>
  row.status === 'done on base' || row.status === 'done on lane';

/** Something a reader can go and find: a path or a commit, in backticks. */
const POINTERS = /`([^`]+)`/g;
const COMMIT = /^[0-9a-f]{7,40}$/;
/** A path written from the repository's root, to a file or a folder. */
const ROOTED = /^(?:apps|packages|docs|tools|tests|api|supabase)\/[\w./@-]+$/;

const pointersIn = (evidence: string): string[] =>
  [...evidence.matchAll(POINTERS)].map((match) => match[1] ?? '');

const text = readFileSync(LEDGER, 'utf8');
const rows = readRows(text);

describe('the asks ledger', () => {
  it('has rows to check', () => {
    expect(rows.length).toBeGreaterThan(100);
  });

  it('numbers every row once, in order', () => {
    const wrong = rows
      .map((row, index) => ({ row, want: `A-${String(index + 1).padStart(3, '0')}` }))
      .filter(({ row, want }) => row.id !== want)
      .map(({ row, want }) => `${row.id} should be ${want}`);
    expect(wrong).toEqual([]);
  });

  it('uses only the six statuses', () => {
    const wrong = rows
      .filter((row) => !isStatus(row.status))
      .map((row) => `${row.id}: "${row.status}"`);
    expect(wrong).toEqual([]);
  });

  it('never says done without evidence a reader can find', () => {
    const bare = rows
      .filter(isDone)
      .filter((row) => pointersIn(row.evidence).length === 0)
      .map((row) => row.id);
    expect(bare).toEqual([]);
  });

  it('says where the work is, for a row done on a lane', () => {
    const adrift = rows
      .filter((row) => row.status === 'done on lane')
      .filter(
        (row) =>
          !pointersIn(row.evidence).some((p) => COMMIT.test(p) || /^[a-z]\d{2}-[a-z-]+$/.test(p)),
      )
      .map((row) => row.id);
    expect(adrift).toEqual([]);
  });

  it('points at files that exist, for a row done on the base', () => {
    const missing: string[] = [];
    for (const row of rows.filter((entry) => entry.status === 'done on base')) {
      for (const pointer of pointersIn(row.evidence)) {
        if (ROOTED.test(pointer) && !existsSync(join(ROOT, pointer))) {
          missing.push(`${row.id}: ${pointer}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('gives every row that is not finished an owner', () => {
    const orphans = rows.filter((row) => !isDone(row) && row.owner === '').map((row) => row.id);
    expect(orphans).toEqual([]);
  });

  it('counts its own rows correctly', () => {
    const counts = readCounts(text);
    const tally = Object.fromEntries(
      STATUSES.map((status) => [status, rows.filter((row) => row.status === status).length]),
    );
    const written = Object.fromEntries(STATUSES.map((status) => [status, counts.get(status)]));
    expect(written).toEqual(tally);
    expect(counts.get('Total')).toBe(rows.length);
  });
});
