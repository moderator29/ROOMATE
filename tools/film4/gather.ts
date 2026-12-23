/**
 * Every shot of The World in one folder, for a film that is not all drawn:
 * the finished take, else its draft made large, else its stills one after
 * another. Then `tools/film/join.ts --takes <folder>` cuts the lot.
 *
 *   npx tsx tools/film4/gather.ts <work>/world <stills folder> <out folder>
 */

import { execFileSync } from 'node:child_process';
import { existsSync, linkSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { FPS } from '../film/shot.ts';
import { shares, stillsOf } from '../film/rough.ts';
import { FFMPEG } from '../film/verdict.ts';
import { SHOTS } from './shots/index.ts';

const [work = '', stills = '', out = ''] = process.argv.slice(2);
if (out === '') throw new Error('Usage: gather.ts <work>/world <stills> <out>');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const LARGE = 'scale=1920:1080:flags=lanczos,setsar=1,format=yuv420p';
const QUICK = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-r', String(FPS)];
const told: Record<'take' | 'draft' | 'stills' | 'nothing', string[]> = {
  take: [],
  draft: [],
  stills: [],
  nothing: [],
};

for (const { id, seconds } of SHOTS) {
  const to = join(out, `${id}.mp4`);
  const take = join(work, 'takes', `${id}.mp4`);
  const draft = join(work, 'draft', `${id}.mp4`);
  if (existsSync(take)) {
    linkSync(take, to);
    told.take.push(id);
  } else if (existsSync(draft)) {
    execFileSync(FFMPEG, ['-v', 'error', '-y', '-i', draft, '-vf', LARGE, ...QUICK, to]);
    told.draft.push(id);
  } else {
    const parts = shares(stillsOf(id, [stills], false), 0, Math.round(seconds * FPS));
    if (parts.length === 0) {
      told.nothing.push(id);
      continue;
    }
    const inputs = parts.flatMap(({ still, frames }) => [
      ...['-loop', '1', '-framerate', String(FPS), '-t', (frames / FPS).toFixed(4)],
      ...['-i', still.file],
    ]);
    const graph = `${parts.map((_, i) => `[${String(i)}:v]${LARGE}[v${String(i)}];`).join('')}${parts.map((_, i) => `[v${String(i)}]`).join('')}concat=n=${String(parts.length)}:v=1:a=0[v]`;
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[v]', ...QUICK, to],
    ]);
    told.stills.push(id);
  }
}
for (const [how, ids] of Object.entries(told))
  console.log(`${how} ${String(ids.length)}: ${ids.join(' ')}`);
