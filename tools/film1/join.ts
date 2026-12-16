/**
 * Joins the rendered segments of Film 1 into one picture track, in order,
 * without re-encoding (every segment comes out of `render.ts` with the same
 * size, rate and codec, so the concat demuxer can copy them end to end).
 *
 *   nice npx tsx tools/film1/join.ts --out film.mp4 seg-00.mp4 seg-01.mp4 ...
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
  if (out === undefined) throw new Error('Usage: join.ts --out film.mp4 seg-00.mp4 ...');
  const parts = args.filter((a, i) => a !== '--out' && i !== at + 1);
  if (parts.length === 0) throw new Error('No segments to join.');
  const dir = mkdtempSync(join(tmpdir(), 'film1-join-'));
  try {
    const list = join(dir, 'list.txt');
    writeFileSync(list, parts.map((p) => `file '${resolve(p).replace(/'/g, "'\\''")}'`).join('\n'));
    execFileSync(
      FFMPEG,
      ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out],
      {
        stdio: 'inherit',
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

main();
