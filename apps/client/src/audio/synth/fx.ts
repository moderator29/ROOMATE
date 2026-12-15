/**
 * The comedy's own sounds, built in code because the game's library has no
 * recording of them: a body landing, a clap, a slap, a whoosh, snow, a
 * tiptoe, munching, a clink, cardboard, the four stings and a thinking hum.
 *
 * `renderSynth(id, rate, take)` gives the same samples every time for the
 * same arguments; a different `take` is the same sound done again, so a run
 * of footsteps never machine-guns.
 */

import type { SynthSound } from '@roomate/content';
import { Biquad, decay, edges, filter, normalise, saw, seedOf, seeded, swell } from './dsp.ts';

type Make = (rate: number, rand: () => number) => Float32Array;

function buffer(rate: number, seconds: number): Float32Array {
  return new Float32Array(Math.max(1, Math.round(rate * seconds)));
}

/** A thud: a body meeting the ground. A falling low sine and a dull knock. */
const thud: Make = (rate, rand) => {
  const out = buffer(rate, 0.55);
  const knock = new Biquad('lowpass', rate, 380, 0.9);
  let phase = 0;
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    const hz = 42 + 70 * decay(t, 0.12);
    phase += hz / rate;
    const body = Math.sin(2 * Math.PI * phase) * decay(t, 0.32);
    const noise = knock.step(rand() * 2 - 1) * decay(t, 0.06) * 1.6;
    out[i] = body * 0.9 + noise;
  }
  return edges(normalise(out, 0.95), rate, 1);
};

/** One clap: three skin hits a few milliseconds apart, and the hands' ring. */
const clap: Make = (rate, rand) => {
  const out = buffer(rate, 0.22);
  const band = new Biquad('bandpass', rate, 1300 + rand() * 300, 1.1);
  const high = new Biquad('highpass', rate, 500);
  const hits = [0, 0.009 + rand() * 0.003, 0.019 + rand() * 0.004];
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    let env = 0;
    for (const h of hits) if (t >= h) env = Math.max(env, decay(t - h, 0.012));
    env = Math.max(env, decay(t - (hits[2] ?? 0), 0.11) * 0.35 * (t > (hits[2] ?? 0) ? 1 : 0));
    out[i] = high.step(band.step(rand() * 2 - 1)) * env;
  }
  return edges(normalise(out, 0.9), rate, 1);
};

/** A paw meeting a face: a sharp smack with a soft middle. */
const slap: Make = (rate, rand) => {
  const out = buffer(rate, 0.2);
  const band = new Biquad('bandpass', rate, 1700, 0.9);
  let phase = 0;
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    phase += 190 / rate;
    const skin = band.step(rand() * 2 - 1) * decay(t, 0.05);
    const flesh = Math.sin(2 * Math.PI * phase) * decay(t, 0.04) * 0.5;
    out[i] = skin + flesh;
  }
  return edges(normalise(out, 0.9), rate, 1);
};

/** A whoosh: air through a band that sweeps up and back down. */
const whoosh: Make = (rate, rand) => {
  const seconds = 0.5;
  const out = buffer(rate, seconds);
  const band = new Biquad('bandpass', rate, 500, 1.4);
  for (let i = 0; i < out.length; i += 1) {
    const u = i / out.length;
    if (i % 32 === 0) band.tune(450 + 2200 * Math.sin(Math.PI * u) ** 2, 1.4);
    const env = Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2;
    out[i] = band.step(rand() * 2 - 1) * env;
  }
  return edges(normalise(out, 0.85), rate);
};

/** Snow thrown up: a soft hiss that darkens as it settles. */
const snowPuff: Make = (rate, rand) => {
  const out = buffer(rate, 0.7);
  const low = new Biquad('lowpass', rate, 2000, 0.7);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    if (i % 32 === 0) low.tune(300 + 1900 * decay(t, 0.4));
    out[i] = low.step(rand() * 2 - 1) * swell(t, 0.025, 0.5);
  }
  return edges(normalise(out, 0.8), rate);
};

/** Grains of a crackle: many tiny noise ticks inside a short window. */
function crackle(
  out: Float32Array,
  rate: number,
  rand: () => number,
  grains: number,
  windowS: number,
  hz: number,
): void {
  const band = new Biquad('bandpass', rate, hz, 0.9);
  const ticks: { at: number; size: number; length: number }[] = [];
  for (let g = 0; g < grains; g += 1) {
    const u = rand();
    ticks.push({
      at: Math.floor(windowS * u * u * rate),
      size: 0.3 + rand() * 0.7,
      length: Math.floor((0.002 + rand() * 0.004) * rate),
    });
  }
  const raw = new Float32Array(out.length);
  for (const tick of ticks) {
    for (let k = 0; k < tick.length && tick.at + k < raw.length; k += 1) {
      const j = tick.at + k;
      raw[j] = (raw[j] ?? 0) + (rand() * 2 - 1) * tick.size * decay(k / rate, tick.length / rate);
    }
  }
  for (let i = 0; i < out.length; i += 1) out[i] = (out[i] ?? 0) + band.step(raw[i] ?? 0);
}

/** A foot in snow: a squeaky crunch over a soft compression. */
const snowCrunch: Make = (rate, rand) => {
  const out = buffer(rate, 0.24);
  crackle(out, rate, rand, 70, 0.16, 2600 + rand() * 900);
  const low = new Biquad('lowpass', rate, 260);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    out[i] = (out[i] ?? 0) + low.step(rand() * 2 - 1) * swell(t, 0.015, 0.08) * 1.4;
  }
  return edges(normalise(out, 0.85), rate);
};

/** A pad set down as quietly as it will go. */
const tiptoe: Make = (rate, rand) => {
  const out = buffer(rate, 0.12);
  const low = new Biquad('lowpass', rate, 700 + rand() * 200);
  const tick = new Biquad('bandpass', rate, 2400, 2);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    out[i] =
      low.step(rand() * 2 - 1) * swell(t, 0.008, 0.045) +
      tick.step(rand() * 2 - 1) * decay(t, 0.008) * 0.4;
  }
  return edges(normalise(out, 0.8), rate);
};

/** A mouthful: a wet crunch and the jaw closing on it. */
const munch: Make = (rate, rand) => {
  const out = buffer(rate, 0.22);
  crackle(out, rate, rand, 35, 0.13, 1200 + rand() * 600);
  const low = new Biquad('lowpass', rate, 400);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    out[i] = (out[i] ?? 0) * 0.8 + low.step(rand() * 2 - 1) * swell(t, 0.01, 0.06);
  }
  return edges(normalise(out, 0.8), rate);
};

/** Glass on glass in the door shelves: a few bright partials ringing off. */
const clink: Make = (rate, rand) => {
  const out = buffer(rate, 0.4);
  const base = 2100 + rand() * 700;
  const partials = [1, 1.62, 2.53, 3.9];
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    let v = 0;
    partials.forEach((p, k) => {
      v += (Math.sin(2 * Math.PI * base * p * t) * decay(t, 0.28 / (k + 1))) / (k + 1);
    });
    out[i] = v;
  }
  return edges(normalise(out, 0.7), rate, 1);
};

/** Cardboard: a dry scrape and the lid's flap. */
const cardboard: Make = (rate, rand) => {
  const out = buffer(rate, 0.32);
  const band = new Biquad('bandpass', rate, 900, 0.8);
  const low = new Biquad('lowpass', rate, 300);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    const scrape =
      band.step(rand() * 2 - 1) * swell(t, 0.04, 0.16) * (0.6 + 0.4 * Math.sin(t * 90));
    const flap = t > 0.2 ? low.step(rand() * 2 - 1) * decay(t - 0.2, 0.05) * 2 : 0;
    out[i] = scrape + flap;
  }
  return edges(normalise(out, 0.8), rate);
};

const C4 = 261.63;
const semis = (n: number): number => C4 * 2 ** (n / 12);

/** A brassy note: a saw through a filter that opens with the attack. */
function brass(
  out: Float32Array,
  rate: number,
  hz: number,
  from: number,
  seconds: number,
  gain: number,
  vibrato = 0,
): void {
  const tone = new Biquad('lowpass', rate, 800, 1.2);
  let phase = 0;
  const start = Math.floor(from * rate);
  const length = Math.floor(seconds * rate);
  for (let k = 0; k < length && start + k < out.length; k += 1) {
    const t = k / rate;
    const wobble = vibrato > 0 && t > 0.15 ? 1 + vibrato * Math.sin(2 * Math.PI * 5.5 * t) : 1;
    const step = (hz * wobble) / rate;
    phase = (phase + step) % 1;
    if (k % 32 === 0) tone.tune(500 + 2200 * swell(t, 0.03, 0.4), 1.2);
    const env = Math.min(1, t / 0.02) * Math.min(1, (seconds - t) / 0.06);
    const j = start + k;
    out[j] = (out[j] ?? 0) + tone.step(saw(phase, step)) * env * gain;
  }
}

/** Caught: a short brass stab on a tense chord, and a timpani under it. */
const stingCatch: Make = (rate) => {
  const out = buffer(rate, 0.9);
  for (const n of [-12, -6, -3, 0]) brass(out, rate, semis(n), 0, 0.34, 0.5);
  let phase = 0;
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    phase += (65 + 20 * decay(t, 0.05)) / rate;
    out[i] = (out[i] ?? 0) + Math.sin(2 * Math.PI * phase) * decay(t, 0.6) * 0.9;
  }
  return edges(normalise(out, 0.9), rate);
};

/** A double take: a quick slide-whistle up, and a little bounce at the top. */
const stingDouble: Make = (rate) => {
  const out = buffer(rate, 0.42);
  let phase = 0;
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    const climb = Math.min(1, t / 0.22);
    const hz = 500 + 900 * climb * climb + (t > 0.22 ? 40 * Math.sin(2 * Math.PI * 14 * t) : 0);
    phase += hz / rate;
    const env = Math.min(1, t / 0.02) * (t < 0.3 ? 1 : decay(t - 0.3, 0.1));
    out[i] = (Math.sin(2 * Math.PI * phase) + 0.15 * Math.sin(4 * Math.PI * phase)) * env;
  }
  return edges(normalise(out, 0.8), rate);
};

/** A reveal: a plucked climb, four notes up. */
const stingReveal: Make = (rate) => {
  const out = buffer(rate, 1.1);
  [0, 4, 7, 12, 16].forEach((n, k) => {
    const hz = semis(n + 12);
    const start = Math.floor(k * 0.075 * rate);
    for (let j = 0; start + j < out.length; j += 1) {
      const t = j / rate;
      const v =
        (Math.sin(2 * Math.PI * hz * t) + 0.3 * Math.sin(4 * Math.PI * hz * t)) * decay(t, 0.7);
      out[start + j] = (out[start + j] ?? 0) + v * 0.6;
    }
  });
  return edges(normalise(out, 0.8), rate);
};

/** The sad trombone: three falling notes, and the last one sags. */
const stingTrombone: Make = (rate) => {
  const out = buffer(rate, 2.1);
  brass(out, rate, semis(-14), 0, 0.36, 0.8, 0.004);
  brass(out, rate, semis(-15), 0.4, 0.36, 0.8, 0.004);
  brass(out, rate, semis(-16), 0.8, 0.36, 0.8, 0.004);
  brass(out, rate, semis(-17), 1.2, 0.9, 0.85, 0.018);
  return edges(normalise(out, 0.85), rate);
};

/** A thinking hum, mouth closed: low, through the nose. */
const hmm: Make = (rate, rand) => {
  const out = buffer(rate, 0.55);
  const nose = new Biquad('lowpass', rate, 550, 1.4);
  const ring = new Biquad('bandpass', rate, 260, 2);
  let phase = 0;
  const base = 120 + rand() * 30;
  for (let i = 0; i < out.length; i += 1) {
    const t = i / rate;
    const hz = base * (1 + 0.08 * Math.sin((Math.PI * t) / 0.55));
    const step = hz / rate;
    phase = (phase + step) % 1;
    const v = saw(phase, step);
    out[i] = (nose.step(v) + ring.step(v) * 0.8) * swell(t, 0.06, 0.4);
  }
  return edges(normalise(out, 0.7), rate);
};

const MAKERS: Readonly<Record<SynthSound, Make>> = {
  thud,
  clap,
  slap,
  whoosh,
  'snow-puff': snowPuff,
  'snow-crunch': snowCrunch,
  tiptoe,
  munch,
  clink,
  cardboard,
  'sting-catch': stingCatch,
  'sting-double': stingDouble,
  'sting-reveal': stingReveal,
  'sting-trombone': stingTrombone,
  hmm,
};

/** How many takes each sound has: a repeated one gets several. */
export const SYNTH_TAKES = 4;

/** Never over 0.95, whatever the high-pass did to the peak. */
function ceiling(samples: Float32Array): Float32Array {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  return max > 0.95 ? normalise(samples, 0.95) : samples;
}

/** One built-in sound, the same samples every time for the same take. */
export function renderSynth(id: SynthSound, rate: number, take = 0): Float32Array {
  const make = MAKERS[id];
  const samples = make(rate, seeded(seedOf(`${id}#${String(take % SYNTH_TAKES)}`)));
  return ceiling(filter(samples, 'highpass', rate, 30));
}
