/**
 * From the chosen takes in `assets/library/voiceover/`, writes:
 *
 * - `tools/voiceover/lengths.json`: each take's spoken length in seconds,
 *   trimmed and cleaned as a film mixes it. A film sizes its bubbles to
 *   these, so the voice and the bubble match.
 * - `apps/client/public/assets/voiceover/lips.json`: each take's loudness
 *   sixty times a second, for the mouth to move to (`lipFlap.ts`). Fetched
 *   only by a film, never at first load.
 *
 *   pnpm voiceover:lips
 */

import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLEAN } from '../audio/voiceover.ts';
import { readMono } from '../audio/wav.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LIBRARY = join(ROOT, 'assets/library/voiceover');
const LENGTHS = join(ROOT, 'tools/voiceover/lengths.json');
const LIPS = join(ROOT, 'apps/client/public/assets/voiceover/lips.json');
const RATE = 16000;
/** Levels a second: `LIP_RATE` in the client. */
const LIP_RATE = 60;
/** Below this share of the loudest, the mouth is shut. Same gate as the client's. */
const GATE = 0.12;

/** One take's levels as bytes, 0 to 255, in base64. */
function levels(samples: Float32Array): string {
  const hop = RATE / LIP_RATE;
  const frames = Math.floor(samples.length / hop);
  const rms: number[] = [];
  for (let f = 0; f < frames; f += 1) {
    let sum = 0;
    for (let i = Math.floor(f * hop); i < Math.floor((f + 1) * hop); i += 1)
      sum += (samples[i] ?? 0) ** 2;
    rms.push(Math.sqrt(sum / hop));
  }
  const loudest = Math.max(...rms, 1e-9);
  const bytes = Buffer.from(
    rms.map((level) => {
      const share = level / loudest;
      return share < GATE ? 0 : Math.round(Math.min(1, (share - GATE) / (1 - GATE)) * 255);
    }),
  );
  return bytes.toString('base64');
}

function main(): void {
  const lengths: Record<string, number> = {};
  const lips: Record<string, string> = {};
  for (const file of readdirSync(LIBRARY)
    .filter((name) => name.endsWith('.mp3'))
    .sort()) {
    const id = file.slice(0, -4);
    const samples = readMono(join(LIBRARY, file), RATE, '/usr/bin/ffmpeg', CLEAN);
    lengths[id] = Math.round((samples.length / RATE) * 100) / 100;
    lips[id] = levels(samples);
  }
  writeFileSync(LENGTHS, `${JSON.stringify(lengths, null, 2)}\n`);
  mkdirSync(dirname(LIPS), { recursive: true });
  writeFileSync(LIPS, `${JSON.stringify({ rate: LIP_RATE, takes: lips })}\n`);
  console.log(`${String(Object.keys(lengths).length)} takes: ${LENGTHS}, ${LIPS}`);
}

main();
