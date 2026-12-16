/**
 * Joins the segments `render.ts` wrote into one picture track, without
 * re-encoding (each segment opens on a key frame with the same settings):
 *
 *   npx tsx tools/film3/join.ts --out film3-picture.mp4 seg-00.mp4 seg-01.mp4 ...
 *
 * The segments are joined in the order given.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const FFMPEG = '/usr/bin/ffmpeg';

function main(): void {
  const args = process.argv.slice(2);
  const at = args.indexOf('--out');
  const out = at >= 0 ? args[at + 1] : undefined;
  const parts = args.filter((_, i) => i !== at && i !== at + 1);
  if (out === undefined || parts.length === 0) {
    throw new Error('Usage: join.ts --out <file.mp4> <segment.mp4>...');
  }
  const dir = mkdtempSync(join(tmpdir(), 'roomate-film3-join-'));
  try {
    const list = join(dir, 'list.txt');
    writeFileSync(list, parts.map((p) => `file '${resolve(p).replace(/'/g, "'\\''")}'`).join('\n'));
    execFileSync(FFMPEG, [
      '-v',
      'error',
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      list,
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      resolve(out),
    ]);
    console.log(`wrote ${out} from ${String(parts.length)} segments`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

main();
