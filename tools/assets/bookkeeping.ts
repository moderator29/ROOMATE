/**
 * What gets written down after an approved asset has gone through the intake:
 * a row per file in `ASSETS.csv`, and a line in `CREDITS.md` when the licence
 * asks for one (and, as the file already does for sounds, when it does not:
 * the people who give work away are credited anyway).
 *
 * Pure text in, text out, so the rules can be tested without touching the
 * real ledgers. `intake.ts` does the reading and writing.
 */

import type { AssetEntry } from '../../packages/shared/src/assetRegister.ts';

export interface IntakeOutput {
  /** Repository-relative path of a file the intake wrote. */
  readonly file: string;
  /** What the optimiser did and what came out: triangles, bytes, LOD, texture format. */
  readonly notes: string;
}

/** One CSV field, quoted only when it has to be. */
export function csvField(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** The columns are: file, source, licence, author, tool, date, notes. */
export function assetsCsvRow(
  entry: AssetEntry,
  output: IntakeOutput,
  tool: string,
  date: string,
): string {
  const approval = `gallery id ${entry.id}; approved by ${String(entry.decision.approvedBy)} on ${String(entry.decision.approvedOn)}; licence read by ${String(entry.decision.licenceVerifiedBy)}`;
  return [
    output.file,
    entry.source.url,
    entry.licence.name,
    entry.source.creator,
    tool,
    date,
    `${output.notes}; ${approval}`,
  ]
    .map(csvField)
    .join(',');
}

/** Adds rows for files not yet in the ledger. A file is logged once. */
export function appendAssetsCsv(csv: string, rows: readonly string[]): string {
  const logged = new Set(csv.split('\n').map((line) => line.split(',')[0]));
  const fresh = rows.filter((row) => !logged.has(row.split(',')[0]));
  if (fresh.length === 0) return csv;
  return `${csv.replace(/\n*$/, '\n')}${fresh.join('\n')}\n`;
}

export const CREDITS_HEADING = '## Models and textures';

export function creditLine(entry: AssetEntry): string {
  const required = entry.licence.attribution !== null;
  const terms = required
    ? `${entry.licence.name}, **credit required**: ${String(entry.licence.attribution)}`
    : `${entry.licence.name}, no credit required`;
  return `- **${entry.name}** by ${entry.source.creator} (${entry.source.site}) — ${terms} — ${entry.source.url}`;
}

/** Adds the credit under its heading, creating the heading the first time. Idempotent. */
export function appendCredit(credits: string, entry: AssetEntry): string {
  if (credits.includes(entry.source.url)) return credits;
  const line = creditLine(entry);
  if (!credits.includes(CREDITS_HEADING)) {
    const intro =
      'Third-party models and textures, each approved in the Asset Gallery\n(`assets/gallery/register.json`) and logged in `ASSETS.csv`.';
    return `${credits.replace(/\n*$/, '\n')}\n${CREDITS_HEADING}\n\n${intro}\n\n${line}\n`;
  }
  const at = credits.indexOf(CREDITS_HEADING);
  const nextHeading = credits.indexOf('\n## ', at + CREDITS_HEADING.length);
  const end = nextHeading === -1 ? credits.length : nextHeading;
  const section = credits.slice(at, end).replace(/\n*$/, '\n');
  return `${credits.slice(0, at)}${section}${line}\n${nextHeading === -1 ? '' : credits.slice(end)}`;
}
