/**
 * Bakes the airport's and the station's voices for the game: each chosen
 * take is cleaned, then put through a radio's narrow band with a key-up
 * click and a squelch tail (tower and pilot), or through the hall's
 * speakers and room (the announcer). Mono, small, fetched only in the
 * terminal: `apps/client/public/assets/audio/radio/<id>.mp3`. Also the
 * two-note chime the hall plays before an announcement.
 *
 *   pnpm voiceover:radio
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AIRPORT_RADIO, AIRPORT_RADIO_FEEL, STATION_PA } from '../../packages/content/src/index.ts';
import { CLEAN } from '../audio/voiceover.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const LIBRARY = join(ROOT, 'assets/library/voiceover');
const OUT = join(ROOT, 'apps/client/public/assets/audio/radio');
const FFMPEG = '/usr/bin/ffmpeg';
const RATE = 24000;
/** Mono at this rate is plenty for a radio and a hall speaker. */
const BITRATE = '40k';

const [LOW, HIGH] = AIRPORT_RADIO_FEEL.radioBand;

/** Through a handheld radio: narrow, a little driven, with a click either side. */
const RADIO = [
  `[0:a]${CLEAN},highpass=f=${String(LOW)},highpass=f=${String(LOW)},lowpass=f=${String(HIGH)},lowpass=f=${String(HIGH)}`,
  'acompressor=threshold=-22dB:ratio=6:attack=2:release=60:makeup=2',
  /* The drive adds harmonics above the band: the band again after it. */
  `asoftclip=type=tanh,lowpass=f=${String(HIGH)},lowpass=f=${String(HIGH)},highpass=f=${String(LOW)},volume=0.9[v]`,
  `anoisesrc=d=0.05:c=white:a=0.12:r=${String(RATE)},highpass=f=1200,lowpass=f=3600,afade=t=out:d=0.05[k]`,
  `anoisesrc=d=0.16:c=pink:a=0.2:r=${String(RATE)},highpass=f=600,lowpass=f=3000,afade=t=in:d=0.01,afade=t=out:st=0.05:d=0.11[s]`,
  '[k][v][s]concat=n=3:v=0:a=1,loudnorm=I=-18:TP=-2:LRA=7[out]',
].join(',');

/** Over the hall's speakers: a little thin, with the room behind it. */
const HALL = [
  `[0:a]${CLEAN},highpass=f=160,lowpass=f=7500`,
  'equalizer=f=2500:t=q:w=1:g=3',
  'aecho=0.85:0.5:70|160|290:0.28|0.18|0.1',
  'apad=pad_dur=0.4,loudnorm=I=-18:TP=-2:LRA=7[out]',
].join(',');

function bake(id: string, filter: string): void {
  const source = join(LIBRARY, `${id}.mp3`);
  if (!existsSync(source)) throw new Error(`${id}: no chosen take in the library`);
  execFileSync(FFMPEG, [
    '-v',
    'error',
    '-y',
    '-i',
    source,
    '-filter_complex',
    filter,
    '-map',
    '[out]',
    '-ac',
    '1',
    '-ar',
    String(RATE),
    '-b:a',
    BITRATE,
    join(OUT, `${id}.mp3`),
  ]);
}

/** Two soft notes, high then low, the way a public address clears its throat. */
function chime(): void {
  const note = (hz: number, start: number): string =>
    `sine=f=${String(hz)}:d=1.1:r=${String(RATE)},volume=0.35,afade=t=in:d=0.01,afade=t=out:st=0.05:d=1.05,adelay=${String(start)}`;
  execFileSync(FFMPEG, [
    '-v',
    'error',
    '-y',
    '-filter_complex',
    `${note(659, 0)}[a];${note(523, 420)}[b];[a][b]amix=inputs=2:normalize=0,aecho=0.8:0.4:90:0.2,loudnorm=I=-20:TP=-3[out]`,
    '-map',
    '[out]',
    '-ac',
    '1',
    '-ar',
    String(RATE),
    '-b:a',
    BITRATE,
    join(OUT, 'pa-chime.mp3'),
  ]);
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  for (const line of [...AIRPORT_RADIO, ...STATION_PA]) {
    bake(line.id, line.channel === 'radio' ? RADIO : HALL);
  }
  chime();
  console.log(`${String(AIRPORT_RADIO.length + STATION_PA.length + 1)} files in ${OUT}`);
}

main();
