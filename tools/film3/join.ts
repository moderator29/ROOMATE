/**
 * Joins the segments `render.ts` wrote into one picture track:
 *
 *   npx tsx tools/film3/join.ts --out film3-picture.mp4 seg-00.mp4 seg-01.mp4 ...
 *
 * The segments are joined in the order given. Segments all at one rate are
 * joined without re-encoding (each opens on a key frame with the same
 * settings); a cut that mixes the 15 fps preview with 30 fps segments is
 * re-encoded once at 30 fps, CRF 18, each preview frame held for two.
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const FFMPEG = '/usr/bin/ffmpeg';
const FFPROBE = '/usr/bin/ffprobe';

/** A segment's frame rate, as ffprobe reports it ("30/1"). */
function rateOf(path: string): string {
  return execFileSync(FFPROBE, [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=r_frame_rate',
    '-of',
    'csv=p=0',
    path,
  ])
    .toString()
    .trim();
}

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
    const rates = new Set(parts.map(rateOf));
    const encode =
      rates.size === 1
        ? ['-c', 'copy']
        : [
            '-vf',
            'fps=30',
            '-c:v',
            'libx264',
            '-preset',
            'slow',
            '-crf',
            '18',
            '-pix_fmt',
            'yuv420p',
          ];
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
      ...encode,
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
