/**
 * What the render foundation's asset tools share: the approval check against
 * the gallery register and the line each shipped file gets in `ASSETS.csv`.
 *
 * Nothing is fetched into the game unless the main coordinator approved it in
 * the register (`assets/gallery/README.md`).
 */

import { appendFileSync, readFileSync } from 'node:fs';
import { isApprovedStatus } from '../../packages/shared/src/assetRegister.ts';
import { readRegister, repoFile } from '../assets/register-file.ts';

export const USER_AGENT = 'roomate-asset-research/1.0';

/** The register entry for a gallery id, or a thrown error if it is not approved. */
export function approvedEntry(galleryId: string): {
  readonly url: string;
  readonly creator: string;
} {
  const entry = readRegister().assets.find((a) => a.id === galleryId);
  if (entry === undefined) throw new Error(`${galleryId} is not in the gallery register`);
  if (!isApprovedStatus(entry.status)) {
    throw new Error(`${galleryId} is "${entry.status}": only approved assets go into the game`);
  }
  return { url: entry.source.url, creator: entry.source.creator };
}

/** One line in ASSETS.csv for a shipped file, unless the file is already logged. */
export function logAsset(line: {
  readonly file: string;
  readonly source: string;
  readonly author: string;
  readonly tool: string;
  readonly date: string;
  readonly notes: string;
}): void {
  const csv = readFileSync(repoFile('ASSETS.csv'), 'utf8');
  if (csv.split('\n').some((row) => row.startsWith(`${line.file},`))) return;
  const cell = (text: string): string =>
    /[",]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  const row = [line.file, line.source, 'CC0-1.0', line.author, line.tool, line.date, line.notes];
  appendFileSync(repoFile('ASSETS.csv'), `${row.map(cell).join(',')}\n`);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
