/**
 * Writes the cue sheet of each slot take the second unit has staged
 * (`MEET_SLOT_TAKES`) as the `<slot>.json` the cut and the mix read
 * (`tools/film1/takes-in.ts`), so the lines and sounds in the picture and in
 * the mix come from one place:
 *
 *   npx tsx tools/film1/slot-json.ts
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MEET_SLOT_TAKES, MEET_TAKE_SLOTS } from '../../packages/content/src/index.ts';
import { TAKES_DIR } from './takes-in.ts';

const round = (n: number): number => Math.round(n * 100) / 100;

mkdirSync(TAKES_DIR, { recursive: true });
for (const slot of MEET_TAKE_SLOTS) {
  const take = MEET_SLOT_TAKES[slot];
  if (take === undefined) continue;
  const sheet = {
    slot,
    seconds: take.scene.seconds,
    lines: take.voices.map((voice) => ({ id: voice.id, at: round(voice.at) })),
    cues: take.sounds.map((cue) => ({
      at: round(cue.at),
      sound: cue.sound,
      ...(cue.gain === undefined ? {} : { gain: cue.gain }),
    })),
    ...(take.title === undefined ? {} : { title: take.title }),
  };
  const path = join(TAKES_DIR, `${slot}.json`);
  writeFileSync(path, `${JSON.stringify(sheet, null, 2)}\n`);
  console.log(`wrote ${path}`);
}
