/**
 * The small signal kit the built-in sounds are made from: a seeded noise
 * source, biquad filters, envelopes and a room. Pure arithmetic on arrays,
 * no Web Audio, so the game (in the browser) and the film tool (in Node)
 * build the same samples from the same seed.
 */

/** A seeded random source: the same seed gives the same sequence. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A string as a seed. */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type FilterKind = 'lowpass' | 'highpass' | 'bandpass' | 'peak';

/** One biquad (the cookbook's), retunable between samples. */
export class Biquad {
  #b0 = 1;
  #b1 = 0;
  #b2 = 0;
  #a1 = 0;
  #a2 = 0;
  #x1 = 0;
  #x2 = 0;
  #y1 = 0;
  #y2 = 0;
  readonly #rate: number;
  readonly #kind: FilterKind;

  constructor(kind: FilterKind, rate: number, hz: number, q = 0.707, gainDb = 0) {
    this.#kind = kind;
    this.#rate = rate;
    this.tune(hz, q, gainDb);
  }

  tune(hz: number, q = 0.707, gainDb = 0): void {
    const f = Math.min(Math.max(hz, 10), this.#rate * 0.45);
    const w = (2 * Math.PI * f) / this.#rate;
    const cos = Math.cos(w);
    const alpha = Math.sin(w) / (2 * Math.max(q, 0.05));
    let b0: number;
    let b1: number;
    let b2: number;
    let a0: number;
    let a1: number;
    let a2: number;
    if (this.#kind === 'lowpass') {
      b0 = (1 - cos) / 2;
      b1 = 1 - cos;
      b2 = b0;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
    } else if (this.#kind === 'highpass') {
      b0 = (1 + cos) / 2;
      b1 = -(1 + cos);
      b2 = b0;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
    } else if (this.#kind === 'bandpass') {
      b0 = alpha;
      b1 = 0;
      b2 = -alpha;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
    } else {
      const amp = 10 ** (gainDb / 40);
      b0 = 1 + alpha * amp;
      b1 = -2 * cos;
      b2 = 1 - alpha * amp;
      a0 = 1 + alpha / amp;
      a1 = -2 * cos;
      a2 = 1 - alpha / amp;
    }
    this.#b0 = b0 / a0;
    this.#b1 = b1 / a0;
    this.#b2 = b2 / a0;
    this.#a1 = a1 / a0;
    this.#a2 = a2 / a0;
  }

  step(x: number): number {
    const y =
      this.#b0 * x +
      this.#b1 * this.#x1 +
      this.#b2 * this.#x2 -
      this.#a1 * this.#y1 -
      this.#a2 * this.#y2;
    this.#x2 = this.#x1;
    this.#x1 = x;
    this.#y2 = this.#y1;
    this.#y1 = y;
    return y;
  }
}

/** A filter run over a whole array, in place. */
export function filter(
  samples: Float32Array,
  kind: FilterKind,
  rate: number,
  hz: number,
  q = 0.707,
): Float32Array {
  const f = new Biquad(kind, rate, hz, q);
  for (let i = 0; i < samples.length; i += 1) samples[i] = f.step(samples[i] ?? 0);
  return samples;
}

/** Brought to a peak, so every sound leaves here at the same height. */
export function normalise(samples: Float32Array, peak = 0.9): Float32Array {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  if (max < 1e-9) return samples;
  const k = peak / max;
  for (let i = 0; i < samples.length; i += 1) samples[i] = (samples[i] ?? 0) * k;
  return samples;
}

/** An exponential decay from 1, reaching 1/1000 after `seconds`. */
export function decay(t: number, seconds: number): number {
  return Math.exp((-6.9 * t) / Math.max(seconds, 1e-4));
}

/** A rise over `attack` then a decay over `release`. */
export function swell(t: number, attack: number, release: number): number {
  if (t < 0) return 0;
  if (t < attack) return t / attack;
  return decay(t - attack, release);
}

/** Fades the first and last few milliseconds, so nothing clicks. */
export function edges(samples: Float32Array, rate: number, ms = 4): Float32Array {
  const n = Math.min(Math.floor((rate * ms) / 1000), Math.floor(samples.length / 2));
  for (let i = 0; i < n; i += 1) {
    const k = i / n;
    samples[i] = (samples[i] ?? 0) * k;
    const j = samples.length - 1 - i;
    samples[j] = (samples[j] ?? 0) * k;
  }
  return samples;
}

/** Adds `source` into `into` from sample `at`, times `gain`. */
export function mixInto(into: Float32Array, source: Float32Array, at: number, gain = 1): void {
  const start = Math.max(0, Math.floor(at));
  const skip = start - Math.floor(at);
  for (let i = skip; i < source.length && start + i - skip < into.length; i += 1) {
    const j = start + i - skip;
    into[j] = (into[j] ?? 0) + (source[i] ?? 0) * gain;
  }
}

/** A plain small room (four combs, two all-passes): the glue on a mix. */
export function room(
  dry: Float32Array,
  rate: number,
  options: {
    readonly size: number;
    readonly damp: number;
    readonly wet: number;
    readonly seed: number;
  },
): Float32Array {
  const scale = rate / 44100;
  const jitter = (options.seed % 7) * 3;
  const combs = [1116, 1188, 1277, 1356].map((d) =>
    Math.floor((d + jitter) * scale * options.size),
  );
  const passes = [556, 441].map((d) => Math.floor((d + jitter) * scale));
  const wet = new Float32Array(dry.length);
  for (const length of combs) {
    const line = new Float32Array(Math.max(1, length));
    let at = 0;
    let low = 0;
    for (let i = 0; i < dry.length; i += 1) {
      const out = line[at] ?? 0;
      low = out * (1 - options.damp) + low * options.damp;
      line[at] = (dry[i] ?? 0) + low * 0.8;
      wet[i] = (wet[i] ?? 0) + out * 0.25;
      at = (at + 1) % line.length;
    }
  }
  for (const length of passes) {
    const line = new Float32Array(Math.max(1, length));
    let at = 0;
    for (let i = 0; i < wet.length; i += 1) {
      const held = line[at] ?? 0;
      const x = wet[i] ?? 0;
      line[at] = x + held * 0.5;
      wet[i] = held - x * 0.5;
      at = (at + 1) % line.length;
    }
  }
  const out = new Float32Array(dry.length);
  for (let i = 0; i < dry.length; i += 1) {
    out[i] = (dry[i] ?? 0) + (wet[i] ?? 0) * options.wet;
  }
  return out;
}

/** A saw with its corners rounded (PolyBLEP), so a voice does not fizz. */
export function saw(phase: number, step: number): number {
  let v = 2 * phase - 1;
  if (phase < step) {
    const t = phase / step;
    v -= t + t - t * t - 1;
  } else if (phase > 1 - step) {
    const t = (phase - 1) / step;
    v -= t * t + t + t + 1;
  }
  return v;
}
