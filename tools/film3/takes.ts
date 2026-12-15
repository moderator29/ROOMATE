/**
 * Copies film 3's take lengths from `tools/voiceover/lengths.json` (Lane C's
 * measured takes, `pnpm voiceover:lips`) into the script's own table,
 * `packages/content/src/film/takeOffTakes.ts`, so every bubble is on screen
 * for exactly its voiced take. Never copied by hand: run it after a re-take.
 *
 *   pnpm film3:takes
 *
 * `takes.test.ts` fails if the table and the measured lengths disagree.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const LENGTHS_FILE = `${ROOT}tools/voiceover/lengths.json`;
export const TABLE_FILE = `${ROOT}packages/content/src/film/takeOffTakes.ts`;

/** Film 3's lines, F3-01 onwards, from the measured lengths. */
export function takeOffLengths(): Record<string, number> {
  const all = JSON.parse(readFileSync(LENGTHS_FILE, 'utf8')) as Record<string, number>;
  return Object.fromEntries(
    Object.entries(all)
      .filter(([id]) => /^F3-\d\d$/.test(id))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

export function takeOffTable(lengths: Record<string, number>): string {
  const rows = Object.entries(lengths)
    .map(([id, seconds]) => `  '${id}': ${String(seconds)},`)
    .join('\n');
  return `/**
 * How long each of film 3's voiced takes runs, seconds, trimmed as the film
 * mixes it. Written by \`pnpm film3:takes\` from \`tools/voiceover/lengths.json\`;
 * do not edit by hand.
 */
export const TAKE_OFF_TAKES: Readonly<Partial<Record<string, number>>> = {
${rows}
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(TABLE_FILE, takeOffTable(takeOffLengths()));
  process.stdout.write(`Wrote ${TABLE_FILE}\n`);
}
