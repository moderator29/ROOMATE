/**
 * Film 2's voice takes: picks one take of each line from a folder of
 * ElevenLabs takes (`eleven.ts takes <dir> F2-01 ...`), copies it into
 * `assets/library/voiceover/F2-xx.mp3` and records why in
 * `tools/voiceover/picks.json`; or, after `pnpm voiceover:lips`, copies the
 * measured lengths into the shot list's table,
 * `packages/content/src/film/pitch2Takes.ts`.
 *
 *   pnpm tsx tools/film2/takes.ts pick <takes-dir>
 *   pnpm voiceover:lips
 *   pnpm tsx tools/film2/takes.ts table
 *
 * A take is picked by length: the one nearest a natural reading of its
 * words (about a third of a second a word and a breath at each full stop),
 * as a take that runs long has usually grown a sigh or a laugh the line
 * does not want. Lines a listener sent back are pinned in `PINNED`.
 */

import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLEAN } from '../audio/voiceover.ts';
import { readMono } from '../audio/wav.ts';
import { FILM2_LINES } from '../voiceover/film2.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LIBRARY = join(ROOT, 'assets/library/voiceover');
const PICKS = join(ROOT, 'tools/voiceover/picks.json');
const LENGTHS = join(ROOT, 'tools/voiceover/lengths.json');
const TABLE = join(ROOT, 'packages/content/src/film/pitch2Takes.ts');
const RATE = 16000;

/** Takes chosen by ear over the length rule: line id to take number. */
const PINNED: Readonly<Record<string, number>> = {};

function natural(words: string): number {
  const count = words.split(/\s+/).filter((w) => w !== '').length;
  const stops = (words.match(/[.!?]/g) ?? []).length;
  return count * 0.33 + Math.max(0, stops - 1) * 0.3;
}

function pick(dir: string): void {
  const picks = JSON.parse(readFileSync(PICKS, 'utf8')) as Record<string, unknown>;
  for (const job of FILM2_LINES) {
    const want = natural(job.words);
    const heard = job.takes.map((_, i) => {
      const file = join(dir, `${job.id}-take${String(i + 1)}.mp3`);
      return { i, file, seconds: readMono(file, RATE, '/usr/bin/ffmpeg', CLEAN).length / RATE };
    });
    const pinned = PINNED[job.id];
    const best =
      (pinned === undefined ? undefined : heard[pinned - 1]) ??
      [...heard].sort((a, b) => Math.abs(a.seconds - want) - Math.abs(b.seconds - want))[0];
    if (best === undefined) throw new Error(`${job.id}: no takes in ${dir}`);
    copyFileSync(best.file, join(LIBRARY, `${job.id}.mp3`));
    picks[job.id] = {
      take: best.i + 1,
      why:
        pinned === undefined
          ? `Nearest a natural reading (${want.toFixed(1)} s): ${best.seconds.toFixed(2)} s.`
          : 'Chosen by ear.',
    };
    console.log(`${job.id}: take ${String(best.i + 1)}, ${best.seconds.toFixed(2)} s`);
  }
  writeFileSync(PICKS, `${JSON.stringify(picks, null, 2)}\n`);
}

function table(): void {
  const lengths = JSON.parse(readFileSync(LENGTHS, 'utf8')) as Record<string, number>;
  const rows = FILM2_LINES.map((job) => {
    const seconds = lengths[job.id];
    if (seconds === undefined) throw new Error(`${job.id}: no length; run pnpm voiceover:lips`);
    return `  '${job.id}': ${String(seconds)},`;
  }).join('\n');
  writeFileSync(
    TABLE,
    `/**
 * How long each of film 2's voiced takes runs, seconds, trimmed as the film
 * mixes it. Written by \`tools/film2/takes.ts table\` from
 * \`tools/voiceover/lengths.json\`; do not edit by hand.
 */
export const PITCH2_TAKES: Readonly<Partial<Record<string, number>>> = {
${rows}
};
`,
  );
  console.log(`wrote ${TABLE}`);
}

const [command, dir] = process.argv.slice(2);
if (command === 'pick' && dir !== undefined) pick(dir);
else if (command === 'table') table();
else throw new Error('usage: takes.ts pick <takes-dir> | table');
