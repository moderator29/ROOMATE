/**
 * Joins film 2's rendered shots into the picture, as the cut says
 * (`edit.ts`): each piece trimmed from its shot's segment, cuts as cuts,
 * dissolves, dips and slides with ffmpeg's `xfade`, encoded once.
 *
 *   nice npx tsx tools/film2/join.ts --segments <dir> --out picture.mp4 [--size 1280x720]
 *
 * A segment is `<dir>/<shot>.mp4`, from `render.ts`. H.264 High, CRF 18,
 * yuv420p, a constant 30 fps, faststart.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { placed } from './edit.ts';

const FFMPEG = '/usr/bin/ffmpeg';

function option(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  const dir = resolve(option(args, 'segments') ?? 'film2-segments');
  const out = resolve(option(args, 'out') ?? 'film2-picture.mp4');
  const [w = 1280, h = 720] = (option(args, 'size') ?? '1280x720').split('x').map(Number);
  const pieces = placed();
  const inputs: string[] = [];
  const graph: string[] = [];
  pieces.forEach((piece, i) => {
    const file = join(dir, `${piece.shot}.mp4`);
    if (!existsSync(file)) throw new Error(`no segment for ${piece.shot}: ${file}`);
    inputs.push('-i', file);
    const fit = `scale=${String(w)}:${String(h)}:flags=lanczos,setsar=1,format=yuv420p`;
    if (piece.photo === true) {
      /* One frame held, printed: a cream border, a slight tilt, on the club's own dark. */
      const hold = (piece.to - piece.from).toFixed(4);
      graph.push(
        `[${String(i)}:v]trim=start=${piece.from.toFixed(4)}:duration=0.034,setpts=PTS-STARTPTS,fps=30,` +
          `tpad=stop_mode=clone:stop_duration=${hold},trim=duration=${hold},${fit},split[f${String(i)}][g${String(i)}];` +
          `[g${String(i)}]boxblur=24:2,eq=brightness=-0.18[bg${String(i)}];` +
          `[f${String(i)}]scale=iw*0.78:ih*0.78,pad=iw+28:ih+76:14:14:color=0xf2f0eb,` +
          `rotate=-0.035:c=none:ow=rotw(-0.035):oh=roth(-0.035)[ph${String(i)}];` +
          `[bg${String(i)}][ph${String(i)}]overlay=(W-w)/2:(H-h)/2-6,format=yuv420p[p${String(i)}]`,
      );
      return;
    }
    graph.push(
      `[${String(i)}:v]trim=start=${piece.from.toFixed(4)}:end=${piece.to.toFixed(4)},` +
        `setpts=PTS-STARTPTS,fps=30,${fit}[p${String(i)}]`,
    );
  });
  let acc = 'p0';
  pieces.slice(1).forEach((piece, k) => {
    const i = k + 1;
    const next = `a${String(i)}`;
    if (piece.join === 'cut') {
      /* A cut keeps the frame clock, so a dissolve after it still lines up. */
      graph.push(`[${acc}][p${String(i)}]concat=n=2:v=1:a=0,settb=1/30[${next}]`);
    } else {
      const d = (pieces[i - 1]?.end ?? 0) - piece.at;
      graph.push(
        `[${acc}][p${String(i)}]xfade=transition=${piece.join}:duration=${d.toFixed(4)}:` +
          `offset=${piece.at.toFixed(4)}[${next}]`,
      );
    }
    acc = next;
  });
  execFileSync(
    FFMPEG,
    [
      ...['-v', 'error', '-y', ...inputs, '-filter_complex', graph.join(';'), '-map', `[${acc}]`],
      ...['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18'],
      ...['-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', out],
    ],
    { stdio: 'inherit' },
  );
  const last = pieces[pieces.length - 1];
  console.log(`wrote ${out}: ${(last?.end ?? 0).toFixed(2)} s`);
}

main();
