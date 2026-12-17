/**
 * Film 2's soundtrack, laid on the cut (`edit.ts`) and muxed into the
 * picture:
 *
 * - the five raccoons' voices (`assets/library/voiceover/F2-xx.mp3`), each
 *   on the frame its line starts in its shot (`film/lines.ts`), cleaned
 *   and levelled as film 3's are;
 * - each place's ambience from the game's own library, crossfading with
 *   the picture's joins;
 * - foley on the actions: the door, the coin, the ticket, the gate, the
 *   train's chime and doors, the glass, the flash;
 * - the station's announcer, between the lines;
 * - music built in code (`audio/synth/music.ts`): the music box over the
 *   snow, the club's own stems as the one lift, the night piano home;
 * - the music and the beds ducked under every voice, then the whole
 *   brought to -14 LUFS with the peaks under -1 dBTP.
 *
 *   nice npx tsx tools/film2/sound.ts --picture picture.mp4 --out film.mp4
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pitch2Shot } from '../../packages/content/src/index.ts';
import { shotLines } from '../../apps/client/src/film/lines.ts';
import { renderMusic, type MusicKind } from '../../apps/client/src/audio/synth/music.ts';
import { CLEAN } from '../audio/voiceover.ts';
import { writeWav } from '../audio/wav.ts';
import { placed, type Placed } from './edit.ts';
import { titleOf } from './titles.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SFX = join(ROOT, 'apps/client/public/assets/audio');
const VOICES = join(ROOT, 'assets/library/voiceover');
const FFMPEG = '/usr/bin/ffmpeg';
const RATE = 48_000;

/** A looping bed under a shot: a file from the game's library and its level. */
interface Bed {
  readonly file: string;
  readonly gain: number;
  /** A low-pass, hertz: the club heard through its walls. */
  readonly muffle?: number;
}

const BEDS: Readonly<Record<string, readonly Bed[]>> = {
  snowball: [
    { file: 'tone-row-night', gain: 0.55 },
    { file: 'wind-light', gain: 0.35 },
  ],
  'card-open': [],
  'city-aerial': [
    { file: 'wind-light', gain: 0.5 },
    { file: 'tone-night-city', gain: 0.35 },
  ],
  'hero-corner': [
    { file: 'tone-row-night', gain: 0.55 },
    { file: 'walla-out-sparse', gain: 0.3 },
  ],
  'market-row': [
    { file: 'tone-market', gain: 0.6 },
    { file: 'walla-out-busy', gain: 0.4 },
  ],
  'noodle-bar': [
    { file: 'tone-cafe', gain: 0.55 },
    { file: 'walla-in-busy', gain: 0.45 },
  ],
  'pizza-room': [
    { file: 'tone-cafe', gain: 0.55 },
    { file: 'walla-in-busy', gain: 0.4 },
  ],
  'dusk-aerial': [
    { file: 'wind-light', gain: 0.45 },
    { file: 'tone-night-city', gain: 0.4 },
  ],
  square: [
    { file: 'tone-square-night', gain: 0.6 },
    { file: 'walla-out-busy', gain: 0.3 },
  ],
  'station-aerial': [
    { file: 'tone-night-city', gain: 0.4 },
    { file: 'walla-in-sparse', gain: 0.3 },
  ],
  'station-hall': [{ file: 'walla-in-busy', gain: 0.55 }],
  'train-door': [{ file: 'walla-in-busy', gain: 0.45 }],
  'train-seat': [{ file: 'train-cabin', gain: 0.7 }],
  'play-train': [
    { file: 'train-cabin', gain: 0.45 },
    { file: 'walla-in-sparse', gain: 0.3 },
  ],
  'club-aerial': [
    { file: 'wind-light', gain: 0.4 },
    { file: 'tone-night-city', gain: 0.35 },
  ],
  'club-street': [
    { file: 'walla-out-packed', gain: 0.45 },
    { file: 'club-deep-drums', gain: 0.5, muffle: 380 },
    { file: 'club-deep-bass', gain: 0.6, muffle: 260 },
  ],
  'club-inside': [
    { file: 'walla-in-packed', gain: 0.4 },
    { file: 'club-deep-drums', gain: 0.55 },
    { file: 'club-deep-bass', gain: 0.6 },
    { file: 'club-deep-chords', gain: 0.45 },
    { file: 'club-deep-top', gain: 0.35 },
  ],
  'late-aerial': [{ file: 'wind-light', gain: 0.55 }],
  'play-street': [
    { file: 'tone-row-night', gain: 0.5 },
    { file: 'wind-light', gain: 0.3 },
  ],
  'walk-home': [
    { file: 'tone-row-night', gain: 0.5 },
    { file: 'wind-light', gain: 0.35 },
  ],
  'lift-ride': [{ file: 'tone-room', gain: 0.35 }],
  'card-close': [],
};

/** One sound on an action: shot, seconds into its render, file, level. */
interface Hit {
  readonly shot: string;
  readonly s: number;
  readonly file: string;
  readonly gain: number;
  /** Voices are in their own folder; everything else is the game's library. */
  readonly voice?: boolean;
  /** Heard through the station's speakers. */
  readonly pa?: boolean;
}

const HITS: readonly Hit[] = [
  /* Off the gallery, over the noodle bar's door: the free-sample gag, one more time. */
  { shot: 'noodle-bar', s: 1.1, file: 'F2-40', gain: 0.9, voice: true },
  { shot: 'noodle-bar', s: 3.9, file: 'F2-41', gain: 0.9, voice: true },
  { shot: 'snowball', s: 1.45, file: 'cloth', gain: 0.9 },
  { shot: 'snowball', s: 1.75, file: 'boss-laugh', gain: 0.8, voice: true },
  { shot: 'walk-home', s: 17.1, file: 'billpayer-sigh', gain: 0.8, voice: true },
  { shot: 'walk-home', s: 17.9, file: 'keys', gain: 0.7 },
  { shot: 'walk-home', s: 18.4, file: 'door-unlock', gain: 0.7 },
  /* Number 14's lift, on the machine's own times (`_lifttimes` printed them). */
  { shot: 'lift-ride', s: 0.2, file: 'lift-door-open', gain: 0.7 },
  { shot: 'lift-ride', s: 4.45, file: 'switch', gain: 0.5 },
  { shot: 'lift-ride', s: 4.78, file: 'lift-door-close', gain: 0.6 },
  { shot: 'lift-ride', s: 5.37, file: 'knock', gain: 0.55 },
  { shot: 'lift-ride', s: 5.4, file: 'lift-door-open', gain: 0.6 },
  { shot: 'lift-ride', s: 7.1, file: 'switch', gain: 0.5 },
  { shot: 'lift-ride', s: 7.1, file: 'lift-door-close', gain: 0.65 },
  /* The hum, the length of the ride (one take is four seconds). */
  { shot: 'lift-ride', s: 8.47, file: 'lift-ride', gain: 0.5 },
  { shot: 'lift-ride', s: 11.0, file: 'lift-ride', gain: 0.42 },
  { shot: 'lift-ride', s: 13.2, file: 'lift-ding', gain: 0.85 },
  { shot: 'lift-ride', s: 14.45, file: 'lift-door-open', gain: 0.7 },
  { shot: 'lift-ride', s: 16.5, file: 'switch', gain: 0.45 },
  { shot: 'lift-ride', s: 16.65, file: 'switch', gain: 0.45 },
  { shot: 'lift-ride', s: 16.8, file: 'switch', gain: 0.45 },
  { shot: 'lift-ride', s: 16.95, file: 'switch', gain: 0.45 },
  { shot: 'lift-ride', s: 17.1, file: 'switch', gain: 0.45 },
  { shot: 'lift-ride', s: 19.07, file: 'lift-door-close', gain: 0.6 },
  { shot: 'lift-ride', s: 20.3, file: 'phone-buzz', gain: 0.85 },
  { shot: 'hero-corner', s: 5.2, file: 'front-door-knob', gain: 0.7 },
  { shot: 'hero-corner', s: 5.5, file: 'door-open', gain: 0.6 },
  { shot: 'market-row', s: 0.4, file: 'stall-call-1', gain: 0.45 },
  { shot: 'market-row', s: 3.0, file: 'espresso-machine', gain: 0.35 },
  { shot: 'market-row', s: 10.6, file: 'coin', gain: 0.8 },
  { shot: 'market-row', s: 11.0, file: 'till', gain: 0.55 },
  { shot: 'square', s: 7.0, file: 'step-run-1', gain: 0.5 },
  { shot: 'square', s: 7.3, file: 'step-run-2', gain: 0.5 },
  { shot: 'square', s: 7.6, file: 'step-run-3', gain: 0.5 },
  { shot: 'square', s: 7.9, file: 'step-run-1', gain: 0.45 },
  { shot: 'station-aerial', s: 0.8, file: 'STN-01', gain: 0.55, voice: true, pa: true },
  { shot: 'station-hall', s: 1.6, file: 'ticket-print', gain: 0.7 },
  { shot: 'station-hall', s: 5.6, file: 'gate-paddle', gain: 0.8 },
  { shot: 'train-door', s: 0.2, file: 'train-brakes', gain: 0.6 },
  { shot: 'train-door', s: 0.1, file: 'STN-05', gain: 0.5, voice: true, pa: true },
  { shot: 'train-door', s: 3.6, file: 'train-door-chime', gain: 0.6 },
  { shot: 'train-door', s: 7.0, file: 'train-warning', gain: 0.5 },
  { shot: 'train-door', s: 11.2, file: 'slide-close', gain: 0.55 },
  { shot: 'train-seat', s: 0.2, file: 'train-run', gain: 0.5 },
  /*
   * The played ride, on its own clock (`trainRideBeats`), which starts as
   * the airport row is tapped (2.85 s into the shot). The taps themselves
   * are silent: the game's controls make no sound.
   */
  { shot: 'play-train', s: 9.65, file: 'train-brakes', gain: 0.6 },
  { shot: 'play-train', s: 11.45, file: 'train-door-chime', gain: 0.6 },
  { shot: 'play-train', s: 11.5, file: 'slide-open', gain: 0.55 },
  { shot: 'play-train', s: 20.5, file: 'train-warning', gain: 0.5 },
  { shot: 'play-train', s: 20.6, file: 'slide-close', gain: 0.55 },
  { shot: 'play-train', s: 22.3, file: 'train-run', gain: 0.5 },
  { shot: 'play-train', s: 50.15, file: 'train-brakes', gain: 0.55 },
  { shot: 'play-train', s: 62.05, file: 'train-door-chime', gain: 0.6 },
  { shot: 'play-train', s: 62.1, file: 'slide-open', gain: 0.55 },
  { shot: 'club-inside', s: 9.6, file: 'glass', gain: 0.8 },
  { shot: 'club-inside', s: 16.75, file: 'confetti', gain: 0.55 },
];

/** Which music plays under which pieces: the music box, then the club, then the piano. */
function musicOf(shot: string): MusicKind | 'club' | null {
  if (shot === 'club-street' || shot === 'club-inside') return 'club';
  if (shot === 'late-aerial' || shot === 'walk-home' || shot === 'lift-ride') return 'night';
  if (shot === 'card-close') return 'night';
  return 'winter';
}

/** Where the music cuts out on a gag, seconds into the shot. */
const MUSIC_STOPS: Readonly<Record<string, number>> = { 'lift-ride': 20.3 };

const VOICE_GAIN = 1.0;
const MUSIC_GAIN = 0.55;

function option(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
}

/** How long a piece is heard at full: from the end of its join in to the start of the next's. */
function heard(
  p: Placed,
  next: Placed | undefined,
): { from: number; to: number; inS: number; outS: number } {
  const outS = next === undefined ? 0.6 : Math.max(0.05, p.end - next.at);
  const inS = Math.max(0.05, p.join === 'cut' ? 0.05 : p.joinS);
  return { from: p.at, to: p.end, inS, outS };
}

function main(): void {
  const args = process.argv.slice(2);
  const picture = resolve(option(args, 'picture') ?? 'film2-picture.mp4');
  const out = resolve(option(args, 'out') ?? 'film2.mp4');
  const pieces = placed();
  const total = pieces[pieces.length - 1]?.end ?? 0;
  const work = mkdtempSync(join(tmpdir(), 'roomate-film2-sound-'));
  try {
    const inputs: string[] = [];
    const graph: string[] = [];
    const voices: string[] = [];
    const beds: string[] = [];
    let n = 0;
    const input = (file: string, loop = false): number => {
      inputs.push(...(loop ? ['-stream_loop', '-1'] : []), '-i', file);
      n += 1;
      return n - 1;
    };

    /* Music: each kind rendered for the whole film, then cut in where it plays. */
    for (const kind of ['winter', 'night'] as const) {
      const made = renderMusic(kind, total + 2, RATE);
      const file = join(work, `${kind}.wav`);
      writeWav(file, RATE, [made.left, made.right]);
      const i = input(file);
      const spans = pieces
        .map((p, k) => ({ p, next: pieces[k + 1] }))
        .filter(({ p }) => musicOf(p.shot) === kind)
        .map(({ p, next }) => {
          const span = heard(p, next);
          const stop = MUSIC_STOPS[p.shot];
          /* The music stops dead the moment they are caught. */
          return stop === undefined ? span : { ...span, to: p.at + stop - p.from, outS: 0.04 };
        });
      const gate = spans
        .map(
          (s) =>
            `min(1,max(0,(t-${s.from.toFixed(3)})/${s.inS.toFixed(3)}))*` +
            `min(1,max(0,(${s.to.toFixed(3)}-t)/${s.outS.toFixed(3)}))`,
        )
        .join('+');
      graph.push(
        `[${String(i)}:a]aformat=sample_rates=${String(RATE)}:channel_layouts=stereo,` +
          `volume='${String(MUSIC_GAIN)}*min(1,${gate || '0'})':eval=frame[m${kind}]`,
      );
      beds.push(`m${kind}`);
    }

    /* Beds: each looped, cut to its piece, faded with the picture's joins. */
    pieces.forEach((p, k) => {
      const span = heard(p, pieces[k + 1]);
      const length = span.to - span.from;
      (BEDS[p.shot] ?? []).forEach((bed, b) => {
        const i = input(join(SFX, `${bed.file}.mp3`), true);
        const label = `b${String(k)}_${String(b)}`;
        /* The stems start on the bar wherever the piece starts in the shot. */
        graph.push(
          `[${String(i)}:a]aformat=sample_rates=${String(RATE)}:channel_layouts=stereo,` +
            `atrim=start=${(p.from % 15.5).toFixed(3)}:duration=${length.toFixed(3)},asetpts=PTS-STARTPTS,` +
            (bed.muffle === undefined && p.photo !== true
              ? ''
              : `lowpass=f=${String(bed.muffle ?? 420)},lowpass=f=${String(bed.muffle ?? 420)},`) +
            `volume=${String(bed.gain)},afade=t=in:d=${span.inS.toFixed(3)},` +
            `afade=t=out:st=${(length - span.outS).toFixed(3)}:d=${span.outS.toFixed(3)},` +
            `adelay=${String(Math.round(span.from * 1000))}:all=1[${label}]`,
        );
        beds.push(label);
      });
    });

    /* Voices and foley, on their frames in every piece that shows them. */
    const place = (shot: string, s: number): number[] =>
      placed()
        .filter((p) => p.photo !== true && p.shot === shot && s >= p.from && s < p.to)
        .map((p) => p.at + (s - p.from));
    let v = 0;
    for (const p of pieces) {
      const shot = pitch2Shot(p.shot);
      if (shot === undefined || p.photo === true) continue;
      for (const line of shotLines(shot)) {
        if (line.fromS < p.from || line.fromS >= p.to) continue;
        const at = p.at + (line.fromS - p.from);
        const i = input(join(VOICES, `${line.id}.mp3`));
        const label = `v${String(v)}`;
        v += 1;
        graph.push(
          `[${String(i)}:a]${String(CLEAN)},loudnorm=I=-17:TP=-2:LRA=7,` +
            `aformat=sample_rates=${String(RATE)}:channel_layouts=stereo,volume=${String(VOICE_GAIN)},` +
            `atrim=duration=${(p.to - line.fromS + 0.3).toFixed(3)},` +
            `adelay=${String(Math.round(at * 1000))}:all=1[${label}]`,
        );
        voices.push(label);
      }
    }
    HITS.forEach((hit, h) => {
      if (hit.gain <= 0) return;
      for (const at of place(hit.shot, hit.s)) {
        const file =
          hit.voice === true ? join(VOICES, `${hit.file}.mp3`) : join(SFX, `${hit.file}.mp3`);
        const i = input(file);
        const label = `h${String(h)}_${String(Math.round(at * 10))}`;
        graph.push(
          `[${String(i)}:a]${hit.pa === true ? 'highpass=f=300,lowpass=f=4200,aecho=0.8:0.5:60:0.25,' : ''}` +
            `aformat=sample_rates=${String(RATE)}:channel_layouts=stereo,volume=${String(hit.gain)},` +
            `adelay=${String(Math.round(at * 1000))}:all=1[${label}]`,
        );
        beds.push(label);
      }
    });

    /* The key-turn click on every title: the sound of coming home, in all three films. */
    pieces.forEach((p, k) => {
      const title = titleOf(p.shot);
      if (title === null || p.photo === true || p.from > title.at) return;
      const i = input(join(SFX, 'door-unlock.mp3'));
      graph.push(
        `[${String(i)}:a]aformat=sample_rates=${String(RATE)}:channel_layouts=stereo,volume=0.5,` +
          `adelay=${String(Math.round((p.at + title.at - p.from) * 1000))}:all=1[click${String(k)}]`,
      );
      beds.push(`click${String(k)}`);
    });

    /* The voices duck everything else, then the whole is levelled. */
    graph.push(
      `${voices.map((l) => `[${l}]`).join('')}amix=inputs=${String(voices.length)}:normalize=0,` +
        `apad=whole_dur=${total.toFixed(3)},asplit=2[vox][key]`,
    );
    graph.push(
      `${beds.map((l) => `[${l}]`).join('')}amix=inputs=${String(beds.length)}:normalize=0,` +
        `apad=whole_dur=${total.toFixed(3)}[bus]`,
    );
    graph.push(
      `[bus][key]sidechaincompress=threshold=0.04:ratio=5:attack=40:release=420:makeup=1[ducked]`,
    );
    graph.push(
      `[ducked][vox]amix=inputs=2:normalize=0,atrim=duration=${total.toFixed(3)},` +
        `loudnorm=I=-14:TP=-1.5:LRA=11,aresample=${String(RATE)}[mix]`,
    );
    execFileSync(
      FFMPEG,
      [
        ...['-v', 'error', '-y', '-i', picture, ...inputs.map((x) => x)],
        ...[
          '-filter_complex',
          graph
            .join(';')
            .replaceAll(/\[(\d+):a\]/g, (_m, d: string) => `[${String(Number(d) + 1)}:a]`),
        ],
        ...['-map', '0:v', '-map', '[mix]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k'],
        ...['-ar', String(RATE), '-movflags', '+faststart', '-shortest', out],
      ],
      { stdio: 'inherit', maxBuffer: 1 << 26 },
    );
    console.log(`wrote ${out}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
