/**
 * Copies the measured length of every take film 1 voices (F1 lines and the
 * 3am thief's A lines) from `tools/voiceover/lengths.json` into the film's
 * own table, `packages/content/src/film/meetTakes.ts`, so every caption is
 * on screen for exactly its voiced take. Run it after a re-take:
 *
 *   pnpm film1:takes
 *
 * `takes.test.ts` fails if the table and the measured lengths disagree.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MEET_LINES } from '../../packages/content/src/film/meetRoommates.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const LENGTHS_FILE = `${ROOT}tools/voiceover/lengths.json`;
export const TABLE_FILE = `${ROOT}packages/content/src/film/meetTakes.ts`;

export function meetLengths(): Record<string, number> {
  const all = JSON.parse(readFileSync(LENGTHS_FILE, 'utf8')) as Record<string, number>;
  const ids = [...new Set(MEET_LINES.map((line) => line.id))].sort();
  return Object.fromEntries(ids.map((id) => [id, all[id] ?? 0]));
}

export function meetTable(lengths: Record<string, number>): string {
  const rows = Object.entries(lengths)
    .map(
      ([id, seconds]) => `  ${/^[A-Za-z_$][\w$]*$/.test(id) ? id : `'${id}'`}: ${String(seconds)},`,
    )
    .join('\n');
  return `/**
 * How long each of film 1's voiced takes runs, seconds, trimmed as the film
 * mixes it. Written by \`pnpm film1:takes\` from \`tools/voiceover/lengths.json\`;
 * do not edit by hand.
 */
export const MEET_TAKES: Readonly<Partial<Record<string, number>>> = {
${rows}
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(TABLE_FILE, meetTable(meetLengths()));
  process.stdout.write(`Wrote ${TABLE_FILE}\n`);
}
