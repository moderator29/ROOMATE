/**
 * Writing and reading plain PCM audio for the sound tools: a float WAV
 * out, and any file the game ships read back in through ffmpeg.
 */

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

/** Interleaved 32-bit float WAV, one or two channels. */
export function writeWav(path: string, rate: number, channels: readonly Float32Array[]): void {
  const frames = channels[0]?.length ?? 0;
  const count = channels.length;
  const data = Buffer.alloc(frames * count * 4);
  for (let i = 0; i < frames; i += 1) {
    for (let c = 0; c < count; c += 1) {
      data.writeFloatLE(channels[c]?.[i] ?? 0, (i * count + c) * 4);
    }
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVE', 8);
  head.write('fmt ', 12);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(3, 20);
  head.writeUInt16LE(count, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * count * 4, 28);
  head.writeUInt16LE(count * 4, 32);
  head.writeUInt16LE(32, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([head, data]));
}

/** A file decoded to mono float samples at `rate`, by ffmpeg, through `filter` if one is given. */
export function readMono(
  path: string,
  rate: number,
  ffmpeg = '/usr/bin/ffmpeg',
  filter?: string,
): Float32Array {
  const raw = execFileSync(
    ffmpeg,
    [
      '-v',
      'error',
      '-i',
      path,
      ...(filter === undefined ? [] : ['-af', filter]),
      '-ac',
      '1',
      '-ar',
      String(rate),
      '-f',
      'f32le',
      '-',
    ],
    { maxBuffer: 1 << 30 },
  );
  const out = new Float32Array(raw.length / 4);
  for (let i = 0; i < out.length; i += 1) out[i] = raw.readFloatLE(i * 4);
  return out;
}
