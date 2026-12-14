/**
 * The clubs' music, written here and owned by ROOMATE.
 *
 * SOUND.md §10: a club's music is four short loops (drums, bass, chords and
 * a top line), eight bars each, and the engine brings them in and out on
 * the bar so a 16 s loop plays as a set that changes for minutes. Every
 * venue has its own tempo, key and style, so two clubs side by side never
 * play in time with each other:
 *
 * - **The Deep End**: house, 124 BPM, A minor (Am, F, C, G).
 * - **Thin Air** (the rooftop): downtempo, 96 BPM, D minor (Dm, Bb, F, C).
 *
 * Nothing here is sampled, and nothing imitates a real track or artist: the
 * parts are plain chord progressions and patterns rendered from sine and
 * noise. Each stem is cyclic by construction (every note's tail wraps round
 * the loop), and `make-sounds.ts` renders it twice and keeps the second
 * pass so the filters are warm at the seam: the loop joins with no click.
 */

const RATE = 22_050;

export type MusicShape = (t: number, random: () => number) => number;

export interface MusicRecipe {
  readonly id: string;
  readonly seconds: number;
  readonly seed: number;
  readonly bitrate: string;
  readonly shape: MusicShape;
  readonly musicLoop: true;
}

const TAU = 2 * Math.PI;
const sine = (t: number, hz: number): number => Math.sin(TAU * hz * t);
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

function lowPass(cutoff: number): (value: number) => number {
  const k = 1 - Math.exp((-TAU * cutoff) / RATE);
  let held = 0;
  return (value) => {
    held += k * (value - held);
    return held;
  };
}

/** A note at a time in the loop, with a voice that renders it from its own start. */
interface Note {
  readonly at: number;
  readonly tail: number;
  readonly voice: (u: number) => number;
}

/** Sum every note sounding at `t`, wrapping tails round the loop. */
function play(notes: readonly Note[], loop: number, t: number): number {
  let sum = 0;
  for (const note of notes) {
    const u = (((t - note.at) % loop) + loop) % loop;
    if (u < note.tail) sum += note.voice(u);
  }
  return sum;
}

/** A soft saw: the first few harmonics, so it is warm rather than buzzy. */
function saw(u: number, f: number, partials = 6): number {
  let value = 0;
  for (let k = 1; k <= partials; k += 1) value += sine(u, f * k) / k;
  return value;
}

const attack = (u: number, seconds: number): number => Math.min(1, u / seconds);

/* ---------------------------------------------------------- The Deep End */

const DEEP_BPM = 124;
const DEEP_BEAT = 60 / DEEP_BPM;
const DEEP_LOOP = DEEP_BEAT * 32;
/** Two bars each: Am, F, C, G. */
const DEEP_ROOTS = [33, 29, 36, 31] as const;
const DEEP_CHORDS = [
  [57, 60, 64],
  [53, 57, 60],
  [55, 60, 64],
  [55, 59, 62],
] as const;
const chordOfBar = (bar: number): number => Math.floor(bar / 2) % 4;

function deepDrums(): MusicShape {
  const notes: Note[] = [];
  const hiss = lowPass(5_000);
  const body = lowPass(1_800);
  for (let beat = 0; beat < 32; beat += 1) {
    const at = beat * DEEP_BEAT;
    notes.push({
      at,
      tail: 0.4,
      voice: (u) =>
        Math.sin(TAU * (45 * u + (105 / 30) * (1 - Math.exp(-30 * u)))) * Math.exp(-u * 7) * 1.1,
    });
  }
  const hats: number[] = [];
  const claps: number[] = [];
  for (let beat = 0; beat < 32; beat += 1) {
    hats.push(beat * DEEP_BEAT + DEEP_BEAT / 2);
    if (beat % 2 === 1) claps.push(beat * DEEP_BEAT);
  }
  return (t, random) => {
    const noise = random() * 2 - 1;
    const high = noise - hiss(noise);
    const mid = body(noise) - hiss(noise) * 0.5;
    const tt = t % DEEP_LOOP;
    let hat = 0;
    for (const at of hats) {
      const u = (((tt - at) % DEEP_LOOP) + DEEP_LOOP) % DEEP_LOOP;
      if (u < 0.12) hat += Math.exp(-u * 55);
    }
    let clap = 0;
    for (const at of claps) {
      const u = (((tt - at) % DEEP_LOOP) + DEEP_LOOP) % DEEP_LOOP;
      if (u < 0.25) {
        // Three quick hands, then the room.
        const flam = u < 0.02 ? 0.7 : 1;
        clap += flam * Math.exp(-u * 22);
      }
    }
    return play(notes, DEEP_LOOP, tt) + high * hat * 0.32 + mid * clap * 0.55;
  };
}

function deepBass(): MusicShape {
  const notes: Note[] = [];
  for (let bar = 0; bar < 8; bar += 1) {
    const root = hz(DEEP_ROOTS[chordOfBar(bar)] ?? 33);
    for (let beat = 0; beat < 4; beat += 1) {
      const octave = beat === 3 ? 2 : 1;
      notes.push({
        at: (bar * 4 + beat) * DEEP_BEAT + DEEP_BEAT / 2,
        tail: 0.26,
        voice: (u) => saw(u, root * octave, 5) * attack(u, 0.006) * Math.exp(-u * 9),
      });
    }
  }
  const tone = lowPass(520);
  return (t) => tone(play(notes, DEEP_LOOP, t % DEEP_LOOP)) * 1.6;
}

function deepChords(): MusicShape {
  const notes: Note[] = [];
  for (let bar = 0; bar < 8; bar += 1) {
    const chord = DEEP_CHORDS[chordOfBar(bar)] ?? DEEP_CHORDS[0];
    for (const beat of [1.5, 3.5]) {
      for (const midi of chord) {
        const f = hz(midi);
        notes.push({
          at: (bar * 4 + beat) * DEEP_BEAT,
          tail: 0.6,
          voice: (u) =>
            (saw(u, f, 4) + saw(u, f * 1.006, 4)) * attack(u, 0.005) * Math.exp(-u * 6) * 0.3,
        });
      }
    }
  }
  const tone = lowPass(2_400);
  return (t) => tone(play(notes, DEEP_LOOP, t % DEEP_LOOP));
}

function deepTop(): MusicShape {
  const notes: Note[] = [];
  const steps = [0, 3, 6, 8, 11, 14];
  for (let bar = 0; bar < 8; bar += 1) {
    const chord = DEEP_CHORDS[chordOfBar(bar)] ?? DEEP_CHORDS[0];
    steps.forEach((step, index) => {
      const midi = (chord[index % chord.length] ?? 57) + 12;
      const f = hz(midi);
      notes.push({
        at: (bar * 4 + step / 4) * DEEP_BEAT,
        tail: 0.35,
        voice: (u) =>
          (sine(u, f) + sine(u, f * 2) * 0.3 + sine(u, f * 3) * 0.1) *
          attack(u, 0.003) *
          Math.exp(-u * 13) *
          0.5,
      });
    });
  }
  return (t) => play(notes, DEEP_LOOP, t % DEEP_LOOP);
}

/* --------------------------------------------------------------- Thin Air */

const AIR_BPM = 96;
const AIR_BEAT = 60 / AIR_BPM;
const AIR_LOOP = AIR_BEAT * 32;
/** Two bars each: Dm, Bb, F, C. */
const AIR_ROOTS = [38, 34, 41, 36] as const;
const AIR_CHORDS = [
  [57, 62, 65],
  [58, 62, 65],
  [57, 60, 65],
  [55, 60, 64],
] as const;
/** Half a bar each, over the eight bars: a slow line in D minor. */
const AIR_LINE = [69, 72, 74, 72, 69, 67, 65, 67, 69, 74, 76, 74, 72, 69, 67, 65] as const;

function airDrums(): MusicShape {
  const notes: Note[] = [];
  for (let bar = 0; bar < 8; bar += 1) {
    for (const beat of [0, 2.5]) {
      notes.push({
        at: (bar * 4 + beat) * AIR_BEAT,
        tail: 0.5,
        voice: (u) =>
          Math.sin(TAU * (48 * u + (70 / 22) * (1 - Math.exp(-22 * u)))) * Math.exp(-u * 6),
      });
    }
    for (const beat of [1, 3]) {
      notes.push({
        at: (bar * 4 + beat) * AIR_BEAT,
        tail: 0.08,
        voice: (u) => sine(u, 1_700) * Math.exp(-u * 70) * 0.35,
      });
    }
  }
  const hiss = lowPass(4_500);
  const shakers: number[] = [];
  for (let eighth = 0; eighth < 64; eighth += 1) {
    // Swung: every second eighth leans late.
    shakers.push(eighth * (AIR_BEAT / 2) + (eighth % 2 === 1 ? 0.07 : 0));
  }
  return (t, random) => {
    const noise = random() * 2 - 1;
    const high = noise - hiss(noise);
    const tt = t % AIR_LOOP;
    let shaker = 0;
    for (const at of shakers) {
      const u = (((tt - at) % AIR_LOOP) + AIR_LOOP) % AIR_LOOP;
      if (u < 0.1) shaker += Math.exp(-u * 35) * attack(u, 0.01);
    }
    return play(notes, AIR_LOOP, tt) + high * shaker * 0.18;
  };
}

function airBass(): MusicShape {
  const notes: Note[] = [];
  for (let bar = 0; bar < 8; bar += 1) {
    const f = hz(AIR_ROOTS[Math.floor(bar / 2) % 4] ?? 38);
    notes.push({
      at: bar * 4 * AIR_BEAT,
      tail: 4 * AIR_BEAT,
      voice: (u) =>
        (sine(u, f) + sine(u, f * 2) * 0.25) *
        attack(u, 0.02) *
        Math.exp(-u * 0.7) *
        Math.min(1, (4 * AIR_BEAT - u) / 0.05),
    });
  }
  return (t) => play(notes, AIR_LOOP, t % AIR_LOOP);
}

function airChords(): MusicShape {
  const notes: Note[] = [];
  for (let bar = 0; bar < 8; bar += 1) {
    const chord = AIR_CHORDS[Math.floor(bar / 2) % 4] ?? AIR_CHORDS[0];
    for (const beat of [0, 2.5]) {
      for (const midi of chord) {
        const f = hz(midi);
        notes.push({
          at: (bar * 4 + beat) * AIR_BEAT,
          tail: 2.2,
          voice: (u) =>
            (sine(u, f) + sine(u, f * 2) * 0.18 + sine(u, f * 4) * 0.04) *
            (0.85 + 0.15 * sine(u, 4)) *
            attack(u, 0.01) *
            Math.exp(-u * 1.3) *
            0.35,
        });
      }
    }
  }
  return (t) => play(notes, AIR_LOOP, t % AIR_LOOP);
}

function airTop(): MusicShape {
  const notes: Note[] = AIR_LINE.map((midi, index) => {
    const f = hz(midi);
    return {
      at: index * 2 * AIR_BEAT,
      tail: 1.6,
      voice: (u: number) => {
        const vibrato = 1 + 0.004 * sine(u, 5) * Math.min(1, u / 0.4);
        return (
          (sine(u, f * vibrato) + sine(u, f * 3 * vibrato) * 0.08) *
          attack(u, 0.04) *
          Math.exp(-u * 1.8) *
          0.6
        );
      },
    };
  });
  return (t) => play(notes, AIR_LOOP, t % AIR_LOOP);
}

const stem = (id: string, seconds: number, seed: number, shape: MusicShape): MusicRecipe => ({
  id,
  seconds,
  seed,
  bitrate: '56k',
  shape,
  musicLoop: true,
});

export const CLUB_RECIPES: readonly MusicRecipe[] = [
  stem('club-deep-drums', DEEP_LOOP, 501, deepDrums()),
  stem('club-deep-bass', DEEP_LOOP, 502, deepBass()),
  stem('club-deep-chords', DEEP_LOOP, 503, deepChords()),
  stem('club-deep-top', DEEP_LOOP, 504, deepTop()),
  stem('club-air-drums', AIR_LOOP, 511, airDrums()),
  stem('club-air-bass', AIR_LOOP, 512, airBass()),
  stem('club-air-chords', AIR_LOOP, 513, airChords()),
  stem('club-air-top', AIR_LOOP, 514, airTop()),
];
