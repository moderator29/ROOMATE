/**
 * The ROOMATE sound set, synthesised.
 *
 * No usable CC0 file could be fetched in this environment (kenney.nl serves
 * its packs behind a session-signed link), so every sound here is generated
 * from first principles and belongs to ROOMATE: short, matte, and in keeping
 * with a cartoon flat. Run with `pnpm audio:sounds`; ffmpeg encodes the WAVs
 * to mono MP3, which plays everywhere including Safari on iPhone.
 *
 * Deterministic: the noise uses a seeded generator, so a rerun produces the
 * same files and the repository does not churn.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLUB_RECIPES } from './club-stems.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../../apps/client/public/assets/audio');
const TEMP = join(HERE, '.wav');
const RATE = 22_050;

/** A tiny deterministic noise source, so a rerun is byte-identical. */
function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

type Shape = (t: number, random: () => number) => number;

function render(seconds: number, shape: Shape, seed: number): Float32Array {
  const random = makeRandom(seed);
  const samples = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = shape(i / RATE, random);
  }
  return samples;
}

/** Fade the first and last few milliseconds, so nothing clicks. */
function deClick(samples: Float32Array, ms = 4): Float32Array {
  const n = Math.min(Math.round((ms / 1000) * RATE), Math.floor(samples.length / 2));
  for (let i = 0; i < n; i += 1) {
    const k = i / n;
    samples[i] = (samples[i] ?? 0) * k;
    samples[samples.length - 1 - i] = (samples[samples.length - 1 - i] ?? 0) * k;
  }
  return samples;
}

/**
 * Make a loop join itself. The shape is rendered a little long, then the
 * overhang is cross-faded back over the opening, so the last sample runs
 * into the first with nothing to hear at the seam.
 */
function loopFold(samples: Float32Array, seconds: number): Float32Array {
  const length = Math.round(seconds * RATE);
  const overlap = samples.length - length;
  const out = samples.slice(0, length);
  for (let i = 0; i < overlap; i += 1) {
    const k = i / overlap;
    out[i] = (out[i] ?? 0) * k + (samples[length + i] ?? 0) * (1 - k);
  }
  return out;
}

function normalise(samples: Float32Array, peak = 0.82): Float32Array {
  let max = 0;
  for (const value of samples) max = Math.max(max, Math.abs(value));
  if (max === 0) return samples;
  const gain = peak / max;
  for (let i = 0; i < samples.length; i += 1) samples[i] = (samples[i] ?? 0) * gain;
  return samples;
}

function toWav(samples: Float32Array): Buffer {
  const body = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i] ?? 0));
    body.writeInt16LE(Math.round(clamped * 32_767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + body.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(body.length, 40);
  return Buffer.concat([header, body]);
}

const decay = (t: number, rate: number): number => Math.exp(-t * rate);
const sine = (t: number, hz: number): number => Math.sin(2 * Math.PI * hz * t);

/**
 * A one-pole filter, as a closure. `render` walks a sound in time order, so
 * state carried between calls stays deterministic. `lowPass` keeps the body
 * of a noise and throws the fizz away; subtracting it leaves the fizz.
 */
function lowPass(hz: number): (value: number) => number {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
  let held = 0;
  return (value) => {
    held += k * (value - held);
    return held;
  };
}

interface Recipe {
  readonly id: string;
  readonly seconds: number;
  readonly seed: number;
  readonly bitrate: string;
  readonly shape: Shape;
  /**
   * A bed that plays on a loop. The ends are not faded, because a fade is a
   * dip you hear once a second; instead the shape is written so that every
   * partial divides into the length and the noise is cross-faded end to end.
   */
  readonly seamless?: boolean;
  /**
   * A music stem whose notes already wrap round the loop. Rendered twice and
   * the second pass kept, so every filter is warm at the seam; no fades.
   */
  readonly musicLoop?: true;
}

const RECIPES: readonly Recipe[] = [
  {
    /*
     * A split AC unit: a steady low hum with its harmonic and a broad wash of
     * air through the flap. Every partial divides into 4 s.
     */
    id: 'ac-hum',
    seconds: 4,
    seed: 302,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const air = lowPass(900);
      return (t: number, random: () => number) =>
        sine(t, 120) * 0.18 + sine(t, 240) * 0.07 + air(random() * 2 - 1) * 0.6;
    })(),
  },
  {
    /* The AC answering its remote: one short, high, polite beep from the unit. */
    id: 'ac-beep',
    seconds: 0.16,
    seed: 303,
    bitrate: '56k',
    shape: (t) => sine(t, 2350) * (t < 0.11 ? 1 : decay(t - 0.11, 90)) * 0.6,
  },
  {
    id: 'tap',
    seconds: 0.09,
    seed: 11,
    bitrate: '64k',
    shape: (t, random) =>
      (sine(t, 1180) * 0.7 + (random() * 2 - 1) * 0.3) * decay(t, 55) * (t < 0.002 ? t / 0.002 : 1),
  },
  {
    /*
     * The interface confirm: a clean two-note lift, shorter and drier than
     * `success`, which is the room's own "you are connected" chime. This one
     * answers a button, so it has to be out of the way inside 300ms.
     */
    id: 'confirm',
    seconds: 0.28,
    seed: 101,
    bitrate: '64k',
    shape: (t) => {
      const first = sine(t, 740) * decay(t, 16);
      const second = t > 0.07 ? sine(t - 0.07, 1108) * decay(t - 0.07, 13) : 0;
      return (first + second) * 0.5;
    },
  },
  {
    /* Backing out: the confirm's two notes, the other way up. */
    id: 'cancel',
    seconds: 0.2,
    seed: 102,
    bitrate: '56k',
    shape: (t) => {
      const first = sine(t, 620) * decay(t, 22);
      const second = t > 0.05 ? sine(t - 0.05, 440) * decay(t - 0.05, 18) : 0;
      return (first + second) * 0.5;
    },
  },
  {
    /* Coins. Two bright partials a hair apart, so it chinks rather than beeps. */
    id: 'coin',
    seconds: 0.26,
    seed: 103,
    bitrate: '64k',
    shape: (t) => {
      const strike = (sine(t, 1760) + sine(t, 2637) * 0.6) * decay(t, 26);
      const tail = t > 0.04 ? sine(t - 0.04, 2093) * decay(t - 0.04, 9) * 0.45 : 0;
      return (strike + tail) * 0.45;
    },
  },
  {
    /* A goal landing: a three-note arpeggio with a little shimmer on top. */
    id: 'goal',
    seconds: 0.78,
    seed: 104,
    bitrate: '80k',
    shape: (t) => {
      const note = (start: number, hz: number): number =>
        t > start ? sine(t - start, hz) * decay(t - start, 5.5) : 0;
      const chord = note(0, 523.25) + note(0.1, 659.25) + note(0.2, 783.99);
      const shimmer = t > 0.2 ? sine(t - 0.2, 1567.98) * decay(t - 0.2, 4) * 0.18 : 0;
      return (chord * 0.33 + shimmer) * 0.9;
    },
  },
  {
    /* A sheet coming up: a soft swept whoosh, no pitch to it. */
    id: 'sheet-open',
    seconds: 0.3,
    seed: 105,
    bitrate: '56k',
    shape: (t, random) => {
      const swell = Math.min(1, t * 9) * decay(t, 7);
      // A one-pole low pass that opens as the panel arrives.
      return (random() * 2 - 1) * swell * 0.5 + sine(t, 180 + t * 420) * swell * 0.25;
    },
  },
  {
    /* And going down again: the same breath, falling. */
    id: 'sheet-close',
    seconds: 0.26,
    seed: 106,
    bitrate: '56k',
    shape: (t, random) => {
      const swell = decay(t, 9) * Math.min(1, t * 24);
      return (random() * 2 - 1) * swell * 0.45 + sine(t, 420 - t * 700) * swell * 0.25;
    },
  },
  {
    /*
     * The hour turning. Two notes a fifth apart on a soft bell, long enough
     * to be noticed and quiet enough to live under the room. The HUD plays
     * it at four pitches, one per phase, so the morning rings higher than
     * the night.
     */
    id: 'hour',
    seconds: 1.1,
    seed: 118,
    bitrate: '80k',
    shape: (t) => {
      const bell = (start: number, hz: number, gain: number): number =>
        t > start
          ? (sine(t - start, hz) + sine(t - start, hz * 2.01) * 0.3) * decay(t - start, 3.2) * gain
          : 0;
      return (bell(0, 587.33, 0.5) + bell(0.16, 880, 0.38)) * 0.75;
    },
  },
  {
    /* A toast arriving. The quietest thing in the set: a wooden tick. */
    id: 'toast',
    seconds: 0.11,
    seed: 107,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 880) * decay(t, 42) * 0.6;
      const click = (random() * 2 - 1) * decay(t, 90) * 0.25;
      return body + click;
    },
  },
  {
    id: 'success',
    seconds: 0.5,
    seed: 22,
    bitrate: '72k',
    shape: (t) => {
      const first = sine(t, 660) * decay(t, 7) * (t < 0.26 ? 1 : 0);
      const second = t > 0.12 ? sine(t - 0.12, 990) * decay(t - 0.12, 6) : 0;
      return (first + second) * 0.5;
    },
  },
  {
    id: 'error',
    seconds: 0.32,
    seed: 33,
    bitrate: '64k',
    shape: (t, random) => {
      const pitch = 165 - t * 190;
      return (sine(t, Math.max(60, pitch)) * 0.8 + (random() * 2 - 1) * 0.12) * decay(t, 11);
    },
  },
  {
    id: 'emote',
    seconds: 0.22,
    seed: 44,
    bitrate: '64k',
    shape: (t) => {
      // A rising blip: the "!" above the head, in sound.
      const pitch = 520 + t * 3400;
      return sine(t, pitch) * decay(t, 16) * 0.9;
    },
  },
  {
    id: 'fridge-open',
    seconds: 0.62,
    seed: 55,
    bitrate: '72k',
    shape: (t, random) => {
      const clunk = sine(t, 96) * decay(t, 22) * 0.8;
      // The seal letting go: filtered noise that opens up, then settles.
      const air = (random() * 2 - 1) * Math.min(1, t * 6) * decay(t, 4.2) * 0.22;
      const hum = sine(t, 118) * 0.06 * Math.min(1, t * 2);
      return clunk + air + hum;
    },
  },
  {
    id: 'fridge-close',
    seconds: 0.45,
    seed: 66,
    bitrate: '72k',
    shape: (t, random) => {
      const thud = sine(t, Math.max(52, 150 - t * 260)) * decay(t, 14) * 0.9;
      const rattle = t > 0.08 ? (random() * 2 - 1) * decay(t - 0.08, 26) * 0.16 : 0;
      return thud + rattle;
    },
  },
  {
    id: 'step-walk',
    seconds: 0.13,
    seed: 77,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 150) * decay(t, 34) * 0.5;
      const scuff = (random() * 2 - 1) * decay(t, 48) * 0.5;
      return body + scuff;
    },
  },
  {
    id: 'step-run',
    seconds: 0.15,
    seed: 88,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 128) * decay(t, 26) * 0.7;
      const scuff = (random() * 2 - 1) * decay(t, 38) * 0.6;
      return body + scuff;
    },
  },
  {
    /*
     * A rug. The same scuff with the top taken off it and a softer body: a
     * step on wool is mostly the thud you feel and barely a click.
     */
    id: 'step-rug',
    seconds: 0.14,
    seed: 111,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 112) * decay(t, 30) * 0.6;
      const fibre = (random() * 2 - 1) * decay(t, 70) * 0.18;
      return body + fibre;
    },
  },
  {
    id: 'step-rug-run',
    seconds: 0.16,
    seed: 112,
    bitrate: '56k',
    shape: (t, random) => {
      const body = sine(t, 98) * decay(t, 22) * 0.75;
      const fibre = (random() * 2 - 1) * decay(t, 54) * 0.22;
      return body + fibre;
    },
  },
  {
    /* Tile. Hard, bright and a little ring to it. */
    id: 'step-tile',
    seconds: 0.12,
    seed: 113,
    bitrate: '56k',
    shape: (t, random) => {
      const tap = (random() * 2 - 1) * decay(t, 90) * 0.55;
      const ring = sine(t, 2100) * decay(t, 38) * 0.22 + sine(t, 320) * decay(t, 26) * 0.3;
      return tap + ring;
    },
  },
  {
    id: 'step-tile-run',
    seconds: 0.14,
    seed: 114,
    bitrate: '56k',
    shape: (t, random) => {
      const tap = (random() * 2 - 1) * decay(t, 70) * 0.65;
      const ring = sine(t, 1860) * decay(t, 30) * 0.26 + sine(t, 290) * decay(t, 20) * 0.34;
      return tap + ring;
    },
  },
  {
    id: 'room-tone',
    seconds: 8,
    seed: 99,
    bitrate: '48k',
    shape: (t, random) => {
      // A soft daytime bed: two slow detuned pads, a breath of air, and a
      // gentle sway. Every frequency divides into 8 s, so the loop is seamless.
      const sway = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 8);
      const padA = sine(t, 55) * 0.36;
      const padB = sine(t, 82.5) * 0.22 * sway;
      const padC = sine(t, 110) * 0.12 * (1 - sway);
      const air = (random() * 2 - 1) * 0.02;
      return (padA + padB + padC + air) * 0.5;
    },
  },
  {
    /*
     * The day landing well. Three notes up, rounded and unhurried: this is
     * the last sound before a tester decides whether the demo was good.
     */
    id: 'day-good',
    seconds: 0.95,
    seed: 220,
    bitrate: '64k',
    shape: (t) => {
      const note = (at: number, hz: number, level: number): number =>
        t > at
          ? (sine(t - at, hz) * 0.8 + sine(t - at, hz * 2) * 0.2) * decay(t - at, 4.4) * level
          : 0;
      return (note(0, 392, 0.5) + note(0.12, 523.25, 0.5) + note(0.26, 659.25, 0.55)) * 0.62;
    },
  },
  {
    /*
     * The day landing badly. The same shape, walked down instead of up, and
     * softer: the flat is still standing, so this is a shrug, not a buzzer.
     * A cheerful flourish over a failed day reads as mockery.
     */
    id: 'day-soft',
    seconds: 0.95,
    seed: 221,
    bitrate: '64k',
    shape: (t) => {
      const note = (at: number, hz: number, level: number): number =>
        t > at
          ? (sine(t - at, hz) * 0.85 + sine(t - at, hz * 2) * 0.1) * decay(t - at, 3.6) * level
          : 0;
      return (note(0, 349.23, 0.46) + note(0.15, 293.66, 0.44) + note(0.32, 261.63, 0.4)) * 0.6;
    },
  },
  {
    /*
     * A need slipping into trouble. Two notes falling a tone, soft-edged and
     * short: a nudge, not an alarm. It plays once as the bar crosses, never
     * on a loop, and the critical crossing plays the same figure lower.
     */
    id: 'need-low',
    seconds: 0.5,
    seed: 207,
    bitrate: '64k',
    shape: (t) => {
      const first = (sine(t, 392) * 0.6 + sine(t, 784) * 0.12) * decay(t, 9);
      const second = t > 0.13 ? sine(t - 0.13, 330) * 0.55 * decay(t - 0.13, 7) : 0;
      return (first + second) * 0.5;
    },
  },
  {
    /*
     * The flat's own quiet. Rooms with boards under them: a low hum off the
     * building, a breath of air, and a sway so it is never quite still. Every
     * partial divides into 8 s. This sits under the music bed, not beside it.
     */
    id: 'tone-room',
    seconds: 8,
    seed: 210,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const body = lowPass(420);
      return (t: number, random: () => number): number => {
        const sway = 0.5 + 0.5 * sine(t, 0.125);
        const hum = sine(t, 48) * 0.3 + sine(t, 96) * 0.06;
        const air = body(random() * 2 - 1) * 0.5;
        return (hum * (0.7 + 0.3 * sway) + air) * 0.5;
      };
    })(),
  },
  {
    /*
     * The kitchen. A fridge, mostly: a mains hum and its second harmonic,
     * with a slow cycle on top so the compressor seems to breathe, and a
     * thin hiss off the tiles.
     */
    id: 'tone-kitchen',
    seconds: 8,
    seed: 211,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const body = lowPass(900);
      const fizz = lowPass(4200);
      return (t: number, random: () => number): number => {
        const cycle = 0.6 + 0.4 * sine(t, 0.25);
        const noise = random() * 2 - 1;
        const hum = (sine(t, 100) * 0.34 + sine(t, 200) * 0.16 + sine(t, 300) * 0.05) * cycle;
        const hiss = (fizz(noise) - body(noise)) * 0.25;
        return (hum + hiss) * 0.5;
      };
    })(),
  },
  {
    /*
     * The bathroom. Hard tile and nothing soft in the room, so the air is
     * bright and hollow rather than warm, and a tap drips twice a loop. The
     * drips are deliberately dry here: the room's reverb send is what makes
     * them ring, so they ring only when the raccoon is actually in there.
     */
    id: 'tone-bathroom',
    seconds: 8,
    seed: 212,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const hollow = lowPass(1800);
      const floor = lowPass(260);
      const drip = (t: number, at: number): number =>
        t > at && t < at + 0.3 ? sine(t - at, 1460 - (t - at) * 900) * decay(t - at, 26) * 0.5 : 0;
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const air = (hollow(noise) - floor(noise)) * 0.5;
        const pipe = sine(t, 62.5) * 0.08;
        return (air + pipe + drip(t, 1.7) + drip(t, 5.75)) * 0.55;
      };
    })(),
  },
  {
    /*
     * The balcony. The only place in the flat that is outdoors: wider air, a
     * breeze that swells and falls, and a city rumble too low to name.
     */
    id: 'tone-balcony',
    seconds: 8,
    seed: 213,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const breeze = lowPass(2600);
      const rumble = lowPass(120);
      return (t: number, random: () => number): number => {
        const swell = 0.45 + 0.55 * (0.5 + 0.5 * sine(t, 0.125));
        const noise = random() * 2 - 1;
        const wind = breeze(noise) * 0.45 * swell;
        const city = rumble(noise) * 1.6 + sine(t, 37.5) * 0.08;
        return (wind + city) * 0.5;
      };
    })(),
  },
  {
    /*
     * The street itself, which had no sound at all: `Footsteps` and
     * `RoomTone` are mounted inside the flat, so walking out of the front
     * door took the player from a room with air in it to silence.
     *
     * Not a crowd and not traffic — both of those are events, and a bed that
     * contains an event is a bed you notice. This is the floor under them:
     * far-off tyres on tarmac as a slow swell of low noise, the hum a city
     * makes at a distance, and a thin band of air above it. It is played at
     * a gain that follows the hour's own crowd share, so the same eight
     * seconds are four in the morning and one in the afternoon.
     *
     * Eight seconds, seamless, and 40k mono like the other beds: about
     * forty kilobytes.
     */
    id: 'tone-street',
    seconds: 8,
    seed: 214,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const tyres = lowPass(220);
      const air = lowPass(3000);
      const body = lowPass(700);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        /* Two swells that do not divide into each other: nothing pulses. */
        const near = 0.55 + 0.45 * (0.5 + 0.5 * sine(t, 0.125));
        const far = 0.7 + 0.3 * (0.5 + 0.5 * sine(t, 0.375));
        const road = tyres(noise) * 1.7 * near;
        const hum = (sine(t, 50) * 0.1 + sine(t, 75) * 0.05) * far;
        const sheen = (air(noise) - body(noise)) * 0.1;
        return (road + hum + sheen) * 0.5;
      };
    })(),
  },
  {
    /*
     * Rain on a street, for the weather the simulation has been running
     * end to end for days and that nothing has ever made a sound.
     *
     * Rain is not one noise: it is a hiss of drops too small and too many
     * to count, a lower rush where it is running off something, and the
     * odd fatter drop landing on an awning. So: a bright band for the
     * hiss, a dark band for the gutter, and a sparse click that falls at
     * a rate that does not divide into the loop, which is what stops the
     * ear finding the seam.
     */
    id: 'tone-rain',
    seconds: 8,
    seed: 331,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const hiss = lowPass(5200);
      const dull = lowPass(1400);
      const gutter = lowPass(260);
      const drop = lowPass(2600);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        /* Two swells that do not divide into each other: nothing pulses. */
        const squall = 0.78 + 0.22 * (0.5 + 0.5 * sine(t, 0.125));
        const sheet = (hiss(noise) - dull(noise)) * 2.6 * squall;
        const rush = gutter(noise) * 1.1;
        /* A fatter drop now and then, on an awning rather than the road. */
        const hit = random() < 0.0016 ? 1 : 0;
        const splash = drop(hit * (random() * 2 - 1)) * 2.2;
        return (sheet + rush + splash) * 0.5;
      };
    })(),
  },
  {
    /*
     * The hush of falling snow, for sleet (the founder, 16 December: rain
     * and snow falling together). Snow is the sound of a city with a
     * blanket over it: the high end gone, a soft low breath of air that
     * swells and settles, and now and then the faint tick of a wet flake
     * on cloth. It sits under `tone-rain`, never over it, so sleet reads
     * as rain softened rather than as a second weather.
     */
    id: 'tone-snow-hush',
    seconds: 10,
    seed: 517,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const breath = lowPass(380);
      const under = lowPass(90);
      const air = lowPass(1600);
      const body = lowPass(700);
      const tick = lowPass(1800);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        /* Two slow swells that do not divide into each other or the loop. */
        const swell = 0.62 + 0.38 * (0.5 + 0.5 * sine(t, 0.1));
        const drift = 0.8 + 0.2 * (0.5 + 0.5 * sine(t, 0.3));
        const hush = (breath(noise) - under(noise)) * 2.4 * swell;
        const sheen = (air(noise) - body(noise)) * 0.35 * drift;
        const flake = random() < 0.0009 ? 1 : 0;
        const settle = tick(flake * (random() * 2 - 1)) * 0.9;
        return (hush + sheen + settle) * 0.5;
      };
    })(),
  },

  /*
   * --- Story mode's three accents. `docs/design/STORY-SOUND.md` layer 5.
   *
   * Only three, and that is the design rather than a first pass. Story mode
   * does not mute the city: these sit on top of a bed that keeps playing,
   * so each one has to cut through without being loud, and the whole story
   * has to still read with the sound off. They are the second telling.
   *
   * The skip tap is deliberately silent and has no recipe here. It is a
   * control, and controls make no sound - the founder's standing rule of
   * 9 December, which is also why the interface section above is so short.
   */
  {
    /*
     * A beat finishing: the chip's ring completes and it turns.
     *
     * The player hears this more than any other sound in the game on a
     * journey, four or five times a trip and many trips a day, so it is the
     * one that must be smallest. Dry and wooden rather than a bell: a tone
     * that rings is a tone you notice the fourth time. Two close partials
     * and a very fast decay give it an edge without a pitch you could hum.
     */
    id: 'story-beat',
    seconds: 0.13,
    seed: 301,
    bitrate: '56k',
    shape: (t) => {
      const body = sine(t, 392) * decay(t, 44);
      const edge = sine(t, 1174) * decay(t, 90) * 0.3;
      return (body + edge) * 0.62;
    },
  },
  {
    /*
     * The next beat sliding in. Softer than the tick it follows, and lower,
     * so a pair reads as question and answer rather than two of the same
     * thing. It opens slightly instead of striking, which is what makes it
     * sound like something arriving rather than something landing.
     */
    id: 'story-next',
    seconds: 0.18,
    seed: 302,
    bitrate: '56k',
    shape: (t) => {
      const open = 1 - Math.exp(-t * 90);
      return sine(t, 294) * open * decay(t, 20) * 0.44;
    },
  },
  {
    /*
     * Arrival: the last beat lands and control comes back.
     *
     * Used once per journey, so it is allowed to be the biggest thing in
     * the mix - and it is the one the particle on the landing is matched
     * to, so the eye and the ear agree. A root and a fifth, with the fifth
     * a breath late so it blooms rather than hits, and a soft octave over
     * the top that is gone before the rest of it. Warm, not a fanfare: the
     * raccoon has walked to the shops, not won anything.
     */
    id: 'story-arrive',
    seconds: 0.85,
    seed: 303,
    bitrate: '80k',
    shape: (t) => {
      const note = (start: number, hz: number, rate: number): number =>
        t > start ? sine(t - start, hz) * decay(t - start, rate) : 0;
      const root = note(0, 261.63, 3.4);
      const fifth = note(0.06, 392.0, 3.1);
      const over = note(0.03, 783.99, 7.5) * 0.22;
      return (root * 0.5 + fifth * 0.42 + over) * 0.78;
    },
  },
  {
    /*
     * The ward's room tone: the air handling a hospital never turns off, a
     * low mains hum under it, and the hush of a big tiled room. Every
     * partial divides into eight seconds, so the loop has no seam.
     */
    id: 'tone-ward',
    seconds: 8,
    seed: 401,
    bitrate: '64k',
    seamless: true,
    shape: (() => {
      const air = lowPass(420);
      const hiss = lowPass(2600);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const body = air(noise) * 1.6;
        const top = (hiss(noise) - air(noise)) * 0.18;
        const hum = sine(t, 60) * 0.05 + sine(t, 120) * 0.035;
        const swell = 0.85 + 0.15 * sine(t, 0.25);
        return (body * swell + top + hum) * 0.5;
      };
    })(),
  },
  {
    /* A bedside monitor: one soft, round bip, nothing alarming about it. */
    id: 'monitor-beep',
    seconds: 0.16,
    seed: 402,
    bitrate: '56k',
    shape: (t) => {
      const open = 1 - Math.exp(-t * 400);
      return (sine(t, 988) + sine(t, 1976) * 0.12) * open * decay(t, 24) * 0.5;
    },
  },
  {
    /*
     * The waiting room's call: two bell notes falling a third, the board
     * moving on to the next number. Bell partials, so it reads as a chime
     * and not as an interface sound.
     */
    id: 'call-chime',
    seconds: 1.3,
    seed: 403,
    bitrate: '64k',
    shape: (t) => {
      const bell = (start: number, hz: number): number => {
        if (t < start) return 0;
        const u = t - start;
        return (sine(u, hz) + sine(u, hz * 2.76) * 0.22 + sine(u, hz * 5.4) * 0.06) * decay(u, 3.2);
      };
      return (bell(0, 659.25) * 0.5 + bell(0.42, 523.25) * 0.5) * 0.7;
    },
  },
  {
    /*
     * A lift arriving at the floor: one soft struck note with a long, warm
     * tail, the cabin's own and not a notification's. A single tone, so it
     * never reads as the call chime's falling pair.
     */
    id: 'lift-ding',
    seconds: 1.6,
    seed: 404,
    bitrate: '64k',
    shape: (t) => {
      const strike = 1 - Math.exp(-t * 600);
      const hz = 880;
      return (
        (sine(t, hz) + sine(t, hz * 2.01) * 0.18 + sine(t, hz * 3.98) * 0.05) *
        strike *
        decay(t, 2.4) *
        0.6
      );
    },
  },
];

/** The night's own layers (SOUND.md §5): not the day bed turned down. */
const NIGHT_RECIPES: readonly Recipe[] = [
  {
    /*
     * The city after dark, a long way off: a deep wash of tyres on a ring
     * road nobody can see, a slow swell where one car is heard for a while,
     * and none of the day bed's mains hum or bright air. Sixteen seconds,
     * so its swell is not the day bed's eight-second one.
     */
    id: 'tone-night-city',
    seconds: 16,
    seed: 220,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const wash = lowPass(140);
      const road = lowPass(520);
      const under = lowPass(260);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const deep = wash(noise) * 2.2 * (0.7 + 0.3 * sine(t, 0.0625));
        // One far car, swelling in and away across the loop.
        const pass = Math.max(0, sine(t, 0.0625)) ** 3;
        const tyres = (road(noise) - under(noise)) * 1.4 * pass;
        return (deep + tyres) * 0.5;
      };
    })(),
  },
  {
    /*
     * The street lamps: a faint electrical buzz, a hundred cycles and its
     * overtones, with a little grit. Heard under everything late at night,
     * when nothing else is loud enough to cover it.
     */
    id: 'lamp-hum',
    seconds: 4,
    seed: 221,
    bitrate: '32k',
    seamless: true,
    shape: (() => {
      const grit = lowPass(900);
      return (t: number, random: () => number): number => {
        const buzz =
          sine(t, 100) * 0.5 + sine(t, 200) * 0.3 + sine(t, 300) * 0.15 + sine(t, 500) * 0.05;
        return (buzz * (0.9 + 0.1 * sine(t, 0.5)) + grit(random() * 2 - 1) * 0.2) * 0.4;
      };
    })(),
  },
  {
    /*
     * A siren several streets away: two tones taking turns, low-passed by
     * the buildings in between, rising out of the city and sinking back.
     * Generic on purpose: no country's pattern.
     */
    id: 'siren-far',
    seconds: 7,
    seed: 222,
    bitrate: '40k',
    shape: (() => {
      const far = lowPass(1_100);
      let phase = 0;
      return (t: number): number => {
        const tone = Math.floor(t / 0.65) % 2 === 0 ? 660 : 520;
        phase += (2 * Math.PI * tone) / RATE;
        const wave = Math.sin(phase) + Math.sin(phase * 3) * 0.2;
        const swell = Math.sin((Math.PI * t) / 7) ** 2;
        return far(wave) * swell * 0.8;
      };
    })(),
  },
];

/**
 * Buildings that go up (LANES.md "Every building works"): the lift's own
 * ride, the escalators and the big shared space of a mall or a tower lobby.
 */
const BUILDING_RECIPES: readonly Recipe[] = [
  {
    /*
     * A lift in its shaft: the motor spinning up, a steady hum and the
     * cables, then slowing for the floor. Played under a lift crossing.
     */
    id: 'lift-ride',
    seconds: 4,
    seed: 230,
    bitrate: '40k',
    shape: (() => {
      const air = lowPass(400);
      return (t: number, random: () => number): number => {
        const rise = Math.min(1, t / 0.6) * Math.min(1, (4 - t) / 0.8);
        const motor = sine(t, 62 + 6 * rise) * 0.5 + sine(t, 124 + 12 * rise) * 0.2;
        const cable = air(random() * 2 - 1) * 1.2;
        return (motor + cable) * rise * 0.7;
      };
    })(),
  },
  {
    /*
     * An escalator: the motor's low hum and the soft knock of each step
     * passing the comb, twice a second. Played at the escalator itself.
     */
    id: 'escalator-hum',
    seconds: 4,
    seed: 231,
    bitrate: '32k',
    seamless: true,
    shape: (() => {
      const body = lowPass(600);
      return (t: number, random: () => number): number => {
        const hum = sine(t, 50) * 0.35 + sine(t, 100) * 0.25 + sine(t, 150) * 0.08;
        const step = (t * 2) % 1;
        const knock = step < 0.05 ? sine(step, 180) * Math.exp(-step * 70) : 0;
        return (hum + knock * 0.6 + body(random() * 2 - 1) * 0.15) * 0.6;
      };
    })(),
  },
  {
    /*
     * A tall shared space: a mall's atrium or a tower's lobby. Air handling
     * high above, a wide wash of many people a long way off, and a long
     * bloom on everything. Nobody's words.
     */
    id: 'tone-atrium',
    seconds: 16,
    seed: 232,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const crowd = lowPass(900);
      const under = lowPass(180);
      const vent = lowPass(2_200);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const people = (crowd(noise) - under(noise)) * 1.6 * (0.75 + 0.25 * sine(t, 0.125));
        const hall = under(noise) * 1.2 * (0.8 + 0.2 * sine(t, 0.0625));
        const air = (vent(noise) - crowd(noise)) * 0.25;
        return (people + hall + air) * 0.5;
      };
    })(),
  },
];

/**
 * Vehicles (SOUND.md §14, Lane 30): one engine loop per kind of power,
 * played at a rate that follows speed and throttle. Every partial divides
 * into the two-second loop, so the seam is clean at any playback rate.
 */
const VEHICLE_RECIPES: readonly Recipe[] = [
  {
    /* A small two-stroke: a scooter or a light motorcycle. Buzzy, nasal. */
    id: 'engine-small',
    seconds: 2,
    seed: 240,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const rasp = lowPass(2_500);
      return (t: number, random: () => number): number => {
        let tone = 0;
        for (let k = 1; k <= 9; k += 1) tone += sine(t, 45 * k) / (k * 0.8);
        const grit = rasp(random() * 2 - 1) * 0.3;
        return (tone * 0.22 + grit) * (0.9 + 0.1 * sine(t, 3));
      };
    })(),
  },
  {
    /* A four-cylinder car: a round, even firing note and a little intake air. */
    id: 'engine-car',
    seconds: 2,
    seed: 241,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const intake = lowPass(800);
      return (t: number, random: () => number): number => {
        const firing =
          sine(t, 30) * 0.55 + sine(t, 60) * 0.35 + sine(t, 90) * 0.15 + sine(t, 120) * 0.1;
        const air = intake(random() * 2 - 1) * 0.5;
        return (firing + air) * 0.6 * (0.94 + 0.06 * sine(t, 2));
      };
    })(),
  },
  {
    /* A diesel: a van, a delivery truck, the coach. Low, with a clatter on top. */
    id: 'engine-diesel',
    seconds: 2,
    seed: 242,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const knock = lowPass(1_400);
      return (t: number, random: () => number): number => {
        const body = sine(t, 22) * 0.6 + sine(t, 44) * 0.4 + sine(t, 66) * 0.2;
        const beat = (t * 22) % 1;
        const clatter = beat < 0.12 ? knock(random() * 2 - 1) * (1 - beat / 0.12) : knock(0) * 0.2;
        return (body + clatter * 0.7) * 0.6;
      };
    })(),
  },
  {
    /* A bicycle rolling: the freewheel's ticks and tyres on tarmac. */
    id: 'bike-freewheel',
    seconds: 2,
    seed: 243,
    bitrate: '32k',
    seamless: true,
    shape: (() => {
      const tyre = lowPass(1_200);
      const under = lowPass(250);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const tick = (t * 14) % 1;
        const click = tick < 0.02 ? sine(tick, 3_000) * Math.exp(-tick * 300) : 0;
        return (click * 0.6 + (tyre(noise) - under(noise)) * 0.8) * 0.7;
      };
    })(),
  },
  {
    /*
     * A world notice: one warm glass-like note with a soft fifth over it,
     * short. Not the call chime's falling pair, not the lift's single strike,
     * and not anything a phone maker owns.
     */
    id: 'notice-chime',
    seconds: 1.1,
    seed: 245,
    bitrate: '56k',
    shape: (t) => {
      const strike = 1 - Math.exp(-t * 500);
      const note = sine(t, 740) + sine(t, 1_110) * 0.35 + sine(t, 2_220) * 0.05;
      return note * strike * decay(t, 4) * 0.6;
    },
  },
  /*
   * The raccoons' own feet (barefoot by default, CLAUDE.md §0) and house
   * slippers. Shoes keep the recorded steps.
   */
  {
    /* A bare paw on the floor, take 1: a soft padded thud and a little skin. */
    id: 'step-bare-1',
    seconds: 0.16,
    seed: 250,
    bitrate: '48k',
    shape: (() => {
      const pad = lowPass(260);
      const skin = lowPass(2_400);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const thud = pad(noise) * 3 * Math.exp(-t * 38) * Math.min(1, t / 0.004);
        const slap = (skin(noise) - pad(noise)) * 0.25 * Math.exp(-t * 90);
        return (thud + slap) * 0.8;
      };
    })(),
  },
  {
    /* A bare paw on the floor, take 2: a soft padded thud and a little skin. */
    id: 'step-bare-2',
    seconds: 0.16,
    seed: 251,
    bitrate: '48k',
    shape: (() => {
      const pad = lowPass(240);
      const skin = lowPass(2_400);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const thud = pad(noise) * 3 * Math.exp(-t * 38) * Math.min(1, t / 0.004);
        const slap = (skin(noise) - pad(noise)) * 0.3 * Math.exp(-t * 90);
        return (thud + slap) * 0.8;
      };
    })(),
  },
  {
    /* A bare paw on the floor, take 3: a soft padded thud and a little skin. */
    id: 'step-bare-3',
    seconds: 0.16,
    seed: 252,
    bitrate: '48k',
    shape: (() => {
      const pad = lowPass(280);
      const skin = lowPass(2_400);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const thud = pad(noise) * 3 * Math.exp(-t * 38) * Math.min(1, t / 0.004);
        const slap = (skin(noise) - pad(noise)) * 0.2 * Math.exp(-t * 90);
        return (thud + slap) * 0.8;
      };
    })(),
  },
  {
    /* A slipper, take 1: a soft sole scuffing the floor as it lands. */
    id: 'step-slipper-1',
    seconds: 0.22,
    seed: 255,
    bitrate: '48k',
    shape: (() => {
      const sole = lowPass(1600);
      const under = lowPass(300);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const land = under(noise) * 2 * Math.exp(-t * 30);
        const scuff =
          (sole(noise) - under(noise)) * 0.7 * Math.exp(-t * 14) * Math.min(1, t / 0.02);
        return (land + scuff) * 0.8;
      };
    })(),
  },
  {
    /* A slipper, take 2: a soft sole scuffing the floor as it lands. */
    id: 'step-slipper-2',
    seconds: 0.22,
    seed: 256,
    bitrate: '48k',
    shape: (() => {
      const sole = lowPass(1400);
      const under = lowPass(300);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const land = under(noise) * 2 * Math.exp(-t * 30);
        const scuff =
          (sole(noise) - under(noise)) * 0.7 * Math.exp(-t * 14) * Math.min(1, t / 0.02);
        return (land + scuff) * 0.8;
      };
    })(),
  },
  {
    /* A slipper, take 3: a soft sole scuffing the floor as it lands. */
    id: 'step-slipper-3',
    seconds: 0.22,
    seed: 257,
    bitrate: '48k',
    shape: (() => {
      const sole = lowPass(1800);
      const under = lowPass(300);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const land = under(noise) * 2 * Math.exp(-t * 30);
        const scuff =
          (sole(noise) - under(noise)) * 0.7 * Math.exp(-t * 14) * Math.min(1, t / 0.02);
        return (land + scuff) * 0.8;
      };
    })(),
  },
  {
    /* A horn: two notes together, short. Nobody's brand. */
    id: 'horn-car',
    seconds: 0.45,
    seed: 244,
    bitrate: '48k',
    shape: (t) => {
      const square = (hz: number): number => Math.tanh(sine(t, hz) * 4);
      const body = square(410) * 0.5 + square(515) * 0.5;
      return body * Math.min(1, t / 0.01) * Math.min(1, (0.45 - t) / 0.03) * 0.6;
    },
  },
];

/**
 * The Tailway (TRAIN.md §9, Lane 14): the train, its doors, the cabin, the
 * Glide, the station's board, machines and gates, the bus and the ferry.
 */
const RAIL_RECIPES: readonly Recipe[] = [
  {
    /* Wheels on rail: a steady roll and the joints, two clacks a bar. Rate follows speed. */
    id: 'train-run',
    seconds: 2,
    seed: 260,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const roll = lowPass(400);
      const under = lowPass(60);
      const clack = lowPass(1_800);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const body = (roll(noise) - under(noise)) * 1.8 + sine(t, 40) * 0.15;
        const beat = t % 1;
        const joint = beat < 0.04 || (beat > 0.16 && beat < 0.2) ? clack(noise) * 1.5 : 0;
        return (body + joint) * 0.6;
      };
    })(),
  },
  {
    /* A train pulling in: the whine dropping and the brakes squealing to a hiss. */
    id: 'train-brakes',
    seconds: 4,
    seed: 261,
    bitrate: '48k',
    shape: (() => {
      const hiss = lowPass(5_000);
      const body = lowPass(1_000);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const whine = sine(t, 900 - 160 * t) * 0.18 * Math.max(0, 1 - t / 3.2);
        const squeal =
          sine(t, 2_400 + 40 * sine(t, 7)) * 0.08 * Math.max(0, Math.sin((Math.PI * t) / 3.2));
        const air = t > 3.2 ? (hiss(noise) - body(noise)) * 0.6 * Math.exp(-(t - 3.2) * 4) : 0;
        return (whine + squeal + air) * Math.min(1, t / 0.3);
      };
    })(),
  },
  {
    /* The door chime: three soft rising notes. Played before the doors move. */
    id: 'train-door-chime',
    seconds: 1.1,
    seed: 262,
    bitrate: '56k',
    shape: (t) => {
      const note = (start: number, hz: number): number =>
        t < start
          ? 0
          : sine(t - start, hz) * Math.exp(-(t - start) * 6) * Math.min(1, (t - start) / 0.005);
      return (note(0, 587) + note(0.22, 698) + note(0.44, 880)) * 0.45;
    },
  },
  {
    /* The doors are closing: a short repeated beep, nobody's country's. */
    id: 'train-warning',
    seconds: 1.4,
    seed: 263,
    bitrate: '48k',
    shape: (t) => {
      const on = (t * 5) % 1 < 0.5 ? 1 : 0;
      return sine(t, 1_320) * on * 0.35;
    },
  },
  {
    /* Inside the carriage: the motor's hum, the air system, the floor. */
    id: 'train-cabin',
    seconds: 8,
    seed: 264,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const air = lowPass(1_400);
      const floor = lowPass(120);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const hum = sine(t, 100) * 0.12 + sine(t, 300) * 0.04;
        return (hum + (air(noise) - floor(noise)) * 0.5 + floor(noise) * 1.5) * 0.6;
      };
    })(),
  },
  {
    /* The Glide: an electric whirr, no wheels. Rate follows speed. */
    id: 'glide-whirr',
    seconds: 2,
    seed: 265,
    bitrate: '40k',
    seamless: true,
    shape: (() => {
      const air = lowPass(900);
      return (t: number, random: () => number): number =>
        (sine(t, 220) * 0.3 +
          sine(t, 440) * 0.15 +
          sine(t, 660) * 0.05 +
          air(random() * 2 - 1) * 0.6) *
        0.6;
    })(),
  },
  {
    /* The departure board: a row of flaps falling, fast then settling. */
    id: 'board-flap',
    seconds: 0.9,
    seed: 266,
    bitrate: '48k',
    shape: (() => {
      const tick = lowPass(3_000);
      return (t: number, random: () => number): number => {
        const rate = 28 - 20 * (t / 0.9);
        const phase = (t * rate) % 1;
        return phase < 0.15 ? tick(random() * 2 - 1) * Math.exp(-phase * 30) * (1 - t / 0.9) : 0;
      };
    })(),
  },
  {
    /* A ticket printing: the head buzzing across, then the cut. */
    id: 'ticket-print',
    seconds: 1,
    seed: 267,
    bitrate: '48k',
    shape: (t, random) => {
      const buzz = t < 0.7 ? Math.tanh(sine(t, 180) * 3) * 0.2 + (random() * 2 - 1) * 0.05 : 0;
      const cut = t > 0.78 && t < 0.83 ? (random() * 2 - 1) * 0.6 : 0;
      return buzz + cut;
    },
  },
  {
    /* The ticket gate's paddles swinging open and back. */
    id: 'gate-paddle',
    seconds: 0.5,
    seed: 268,
    bitrate: '48k',
    shape: (() => {
      const thud = lowPass(500);
      return (t: number, random: () => number): number => {
        const motor = t < 0.35 ? sine(t, 140 + 60 * t) * 0.15 : 0;
        const stop =
          t > 0.33 && t < 0.4 ? thud(random() * 2 - 1) * 1.5 * Math.exp(-(t - 0.33) * 50) : 0;
        return motor + stop;
      };
    })(),
  },
  {
    /* A bus kneeling at the kerb: the air let out. */
    id: 'bus-kneel',
    seconds: 1.4,
    seed: 269,
    bitrate: '48k',
    shape: (() => {
      const hiss = lowPass(6_000);
      const body = lowPass(900);
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        return (hiss(noise) - body(noise)) * Math.min(1, t / 0.05) * Math.exp(-t * 2.2) * 0.9;
      };
    })(),
  },
  {
    /* The stop bell: one bright ding. */
    id: 'bus-bell',
    seconds: 0.8,
    seed: 270,
    bitrate: '48k',
    shape: (t) =>
      (sine(t, 1_568) + sine(t, 3_920) * 0.25) * Math.exp(-t * 7) * Math.min(1, t / 0.003) * 0.5,
  },
  {
    /* The ferry's horn: one long low note, heard across the bay. */
    id: 'ferry-horn',
    seconds: 3,
    seed: 271,
    bitrate: '48k',
    shape: (t) => {
      const env = Math.min(1, t / 0.15) * Math.min(1, (3 - t) / 0.4);
      return (
        (sine(t, 110) * 0.5 + sine(t, 220) * 0.3 + sine(t, 330) * 0.15 + sine(t, 165) * 0.2) *
        env *
        0.6
      );
    },
  },
  {
    /*
     * The marina (sea lead, 16 December): water slapping softly under the
     * hulls, and now and then a mooring line taking the strain and a hull
     * groaning against its fender. A stick-slip creak is a train of tiny
     * clicks, each ringing the hull's wood for a moment; the clicks speed up
     * as the strain builds and stop as it lets go.
     */
    id: 'hull-creak',
    seconds: 9,
    seed: 272,
    bitrate: '48k',
    seamless: true,
    shape: (() => {
      const slap = lowPass(380);
      const under = lowPass(90);
      const events = [
        { at: 1.1, length: 0.9, hz: 330 },
        { at: 4.3, length: 0.6, hz: 470 },
        { at: 6.6, length: 1.1, hz: 260 },
      ];
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        /* The water: a low wash that swells and slaps every couple of seconds. */
        const swell = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 2.25);
        const water = slap(noise) * (0.25 + swell * swell * 0.6) + under(noise) * 0.5;
        let creak = 0;
        for (const e of events) {
          const local = t - e.at;
          if (local < 0 || local > e.length) continue;
          const k = local / e.length;
          const env = Math.sin(Math.PI * k);
          /* Clicks from 18 to 60 a second, each a short ring at the hull's pitch. */
          const rate = 18 + 42 * k;
          const phase = (local * rate) % 1;
          const ring = Math.exp(-phase * 14) * sine(local, e.hz * (1 + 0.04 * Math.sin(local * 9)));
          creak += ring * env * 0.55;
        }
        return water * 0.9 + creak;
      };
    })(),
  },
  {
    /* A halyard ticking on an aluminium mast in the breeze: one bright, short tink. */
    id: 'halyard-tick',
    seconds: 0.7,
    seed: 273,
    bitrate: '48k',
    shape: (t) =>
      (sine(t, 1_870) * 0.6 + sine(t, 2_930) * 0.35 + sine(t, 5_120) * 0.15) *
      Math.exp(-t * 11) *
      Math.min(1, t / 0.002) *
      0.55,
  },
  {
    /*
     * A river running under a bridge: a broad, clean rush with gurgles in
     * it, the founder's lit-river reference (16 December). Filtered noise for
     * the flow and short pitched bubbles riding on it.
     */
    id: 'tone-river',
    seconds: 8,
    seed: 274,
    bitrate: '56k',
    seamless: true,
    shape: (() => {
      const rush = lowPass(1_800);
      const body = lowPass(240);
      let bubble = 0;
      let bubbleHz = 400;
      let bubbleT = 0;
      return (t: number, random: () => number): number => {
        const noise = random() * 2 - 1;
        const flow =
          (rush(noise) - body(noise) * 0.4) * (0.75 + 0.25 * Math.sin((2 * Math.PI * t) / 4));
        if (random() < 0.0009) {
          bubble = 0.5 + random() * 0.5;
          bubbleHz = 280 + random() * 520;
          bubbleT = 0;
        }
        bubbleT += 1 / RATE;
        const glug =
          bubble *
          Math.exp(-bubbleT * 38) *
          Math.sin(2 * Math.PI * bubbleHz * bubbleT * (1 + bubbleT * 6));
        return flow * 0.8 + glug * 0.35;
      };
    })(),
  },
];

/** Names given on the command line render only those sounds; none renders all of them. */
const ONLY = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));

function main(): void {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(TEMP, { recursive: true });

  const report: string[] = [];
  const all: readonly Recipe[] = [
    ...RECIPES,
    ...NIGHT_RECIPES,
    ...BUILDING_RECIPES,
    ...VEHICLE_RECIPES,
    ...RAIL_RECIPES,
    ...CLUB_RECIPES,
  ];
  for (const recipe of all.filter((r) => ONLY.length === 0 || ONLY.includes(r.id))) {
    const overlap = 0.6;
    const length = Math.round(recipe.seconds * RATE);
    const samples =
      recipe.musicLoop === true
        ? normalise(render(recipe.seconds * 2, recipe.shape, recipe.seed).slice(length, length * 2))
        : recipe.seamless === true
          ? normalise(
              loopFold(render(recipe.seconds + overlap, recipe.shape, recipe.seed), recipe.seconds),
              0.7,
            )
          : normalise(deClick(render(recipe.seconds, recipe.shape, recipe.seed)));
    const wav = join(TEMP, `${recipe.id}.wav`);
    const mp3 = join(OUT, `${recipe.id}.mp3`);
    writeFileSync(wav, toWav(samples));
    execFileSync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      wav,
      '-codec:a',
      'libmp3lame',
      '-b:a',
      recipe.bitrate,
      '-ac',
      '1',
      mp3,
    ]);
    report.push(`${recipe.id}.mp3`);
  }

  rmSync(TEMP, { recursive: true, force: true });
  console.warn(`Wrote ${report.length} sounds to ${OUT}`);
}

main();
