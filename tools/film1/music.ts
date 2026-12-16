/**
 * Film 1's score, made here in code (ours, so licensed by construction; the
 * line in `ASSETS.csv` says so): the family theme in its cosy dress, a
 * lo-fi groove at 92 beats a minute in F. A soft electric piano (two-
 * operator FM, the bell of a tine over a warm body), a round plucked bass,
 * brushed drums and a glockenspiel that carries the four-note motif.
 *
 * The groove runs the whole film; what plays is a curve per part over film
 * seconds (`MeetMix`), so a set is dressed by turning parts up or down, and
 * a gag can stop the music dead (`stops`) and bring it back.
 */

export interface PartLevels {
  readonly keys: number;
  readonly bass: number;
  readonly drums: number;
  readonly bells: number;
}

/** One stretch of the film and how the band plays in it. */
export interface MusicSection {
  readonly from: number;
  readonly to: number;
  readonly levels: PartLevels;
  /** Low-pass on the whole band, Hz: night, or behind a wall. */
  readonly lowpass?: number;
}

export interface MusicStop {
  /** The music cuts here, and comes back here. */
  readonly at: number;
  readonly back: number;
}

export interface MusicPlan {
  readonly seconds: number;
  readonly sections: readonly MusicSection[];
  readonly stops: readonly MusicStop[];
  /** Moments a single chord rings out alone: a freeze, the end. */
  readonly stings: readonly number[];
}

export interface StereoOut {
  readonly left: Float32Array;
  readonly right: Float32Array;
}

const BPM = 92;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

/** F major, the cosy turn: Fmaj9, Dm9, Bbmaj9, C9sus to C9. Midi notes. */
const CHORDS: readonly (readonly number[])[] = [
  [53, 57, 60, 64, 67],
  [50, 53, 57, 60, 64],
  [46, 50, 53, 57, 60],
  [48, 52, 55, 58, 62],
];
const ROOTS: readonly number[] = [29, 26, 34, 24];
/** The motif, on the bells, by beat in a two-bar phrase: the family's four notes. */
const MOTIF: readonly (readonly [beat: number, note: number, length: number])[] = [
  [0, 81, 1],
  [1, 79, 0.5],
  [1.5, 77, 0.5],
  [2, 76, 1.5],
  [4, 77, 1],
  [5, 79, 1],
  [6, 72, 2],
];

function hz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** A deterministic noise source, so the same film always has the same hiss. */
function noise(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

/** Mixes a note in, its last 8 ms faded to nothing so no note ends on a click. */
function add(into: Float32Array, at: number, samples: Float32Array, gain: number): void {
  const tail = Math.min(samples.length, 384);
  for (let i = 0; i < samples.length; i += 1) {
    const j = at + i;
    if (j >= into.length) break;
    const left = samples.length - i;
    const fade = left < tail ? left / tail : 1;
    if (j >= 0) into[j] = (into[j] ?? 0) + (samples[i] ?? 0) * gain * fade;
  }
}

/** One electric-piano note: an FM tine over a soft body, decaying. */
function piano(rate: number, f: number, seconds: number, velocity: number): Float32Array {
  const n = Math.round(rate * (seconds + 0.6));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const env =
      Math.exp(-t * 1.6) *
      Math.min(1, t / 0.004) *
      (t > seconds ? Math.exp(-(t - seconds) * 9) : 1);
    const index = 1.6 * Math.exp(-t * 7) + 0.35;
    const body = Math.sin(2 * Math.PI * f * t + index * Math.sin(2 * Math.PI * f * t));
    const tine = Math.sin(2 * Math.PI * f * 14 * t) * Math.exp(-t * 22) * 0.18;
    out[i] = (body * 0.8 + tine) * env * velocity;
  }
  return out;
}

/** A round bass pluck: a sine with a touch of its octave, a soft thump at the front. */
function bassNote(rate: number, f: number, seconds: number): Float32Array {
  const n = Math.round(rate * (seconds + 0.2));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const env =
      Math.min(1, t / 0.006) *
      Math.exp(-t * 2.2) *
      (t > seconds ? Math.exp(-(t - seconds) * 30) : 1);
    out[i] =
      (Math.sin(2 * Math.PI * f * t) +
        0.22 * Math.sin(4 * Math.PI * f * t) +
        0.08 * Math.sin(6 * Math.PI * f * t)) *
      env;
  }
  return out;
}

/** A glockenspiel strike: two inharmonic partials ringing. */
function bell(rate: number, f: number, seconds: number): Float32Array {
  const n = Math.round(rate * (seconds + 1.2));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 2.8);
    out[i] =
      (Math.sin(2 * Math.PI * f * t) +
        0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6)) *
      env;
  }
  return out;
}

function kick(rate: number): Float32Array {
  const n = Math.round(rate * 0.32);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const f = 48 + 70 * Math.exp(-t * 28);
    phase += (2 * Math.PI * f) / rate;
    out[i] = Math.sin(phase) * Math.exp(-t * 11) * Math.min(1, t / 0.002);
  }
  return out;
}

/** A brush across the snare: filtered noise with a soft swell, not a crack. */
function brush(rate: number, seed: number): Float32Array {
  const n = Math.round(rate * 0.42);
  const out = new Float32Array(n);
  const rand = noise(seed);
  let low = 0;
  let band = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const x = rand();
    low += (x - low) * 0.35;
    band += (low - band) * 0.12;
    const env = Math.min(1, t / 0.03) * Math.exp(-t * 13);
    out[i] = (low - band) * env * 1.6;
  }
  return out;
}

function shaker(rate: number, seed: number): Float32Array {
  const n = Math.round(rate * 0.1);
  const out = new Float32Array(n);
  const rand = noise(seed);
  let prev = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const x = rand();
    const high = x - prev;
    prev = x;
    out[i] = high * Math.min(1, t / 0.008) * Math.exp(-t * 60) * 0.5;
  }
  return out;
}

/** The level of each part at film second `t`, eased across section edges. */
function levelsAt(plan: MusicPlan, t: number): PartLevels {
  const fade = 0.8;
  const acc = { keys: 0, bass: 0, drums: 0, bells: 0 };
  for (const s of plan.sections) {
    const k = Math.min(
      Math.max(0, Math.min(1, (t - s.from + fade / 2) / fade)),
      Math.max(0, Math.min(1, (s.to + fade / 2 - t) / fade)),
    );
    if (k <= 0) continue;
    acc.keys += s.levels.keys * k;
    acc.bass += s.levels.bass * k;
    acc.drums += s.levels.drums * k;
    acc.bells += s.levels.bells * k;
  }
  return acc;
}

function lowpassAt(plan: MusicPlan, t: number): number {
  const found = plan.sections.find((s) => t >= s.from && t < s.to);
  return found?.lowpass ?? 18_000;
}

/** How much of the music is let through at `t`: nothing inside a stop, a quick fade out and a softer one back. */
function gateAt(plan: MusicPlan, t: number): number {
  let g = 1;
  for (const stop of plan.stops) {
    const out = Math.min(1, Math.max(0, (stop.at - t) / 0.06));
    const back = Math.min(1, Math.max(0, (t - stop.back) / 0.5));
    if (t >= stop.at - 0.06 && t <= stop.back + 0.5) g = Math.min(g, Math.max(out, back));
  }
  return g;
}

export function renderScore(plan: MusicPlan, rate: number): StereoOut {
  const n = Math.round(plan.seconds * rate);
  const keysL = new Float32Array(n);
  const keysR = new Float32Array(n);
  const bass = new Float32Array(n);
  const drums = new Float32Array(n);
  const hatsL = new Float32Array(n);
  const hatsR = new Float32Array(n);
  const bellsL = new Float32Array(n);
  const bellsR = new Float32Array(n);
  const stingL = new Float32Array(n);
  const stingR = new Float32Array(n);
  const k = kick(rate);
  const bars = Math.ceil(plan.seconds / BAR) + 1;
  for (let b = 0; b < bars; b += 1) {
    const t0 = b * BAR;
    const chord = CHORDS[b % CHORDS.length] ?? [];
    const root = ROOTS[b % ROOTS.length] ?? 29;
    const lv = levelsAt(plan, t0 + BAR / 2);
    /* Keys: the chord on one, pushed a sixteenth early on the "and" of two. */
    for (const [beat, vel] of [
      [0, 0.5],
      [1.75, 0.34],
      [3, 0.26],
    ] as const) {
      chord.forEach((note, i) => {
        const at = t0 + beat * BEAT + i * 0.011;
        const s = piano(rate, hz(note), BEAT * (beat === 0 ? 1.7 : 1.1), vel / chord.length);
        add(i % 2 === 0 ? keysL : keysR, Math.round(at * rate), s, 1);
        add(i % 2 === 0 ? keysR : keysL, Math.round((at + 0.009) * rate), s, 0.55);
      });
    }
    /* Bass: root on one, a pickup to the fifth, root again. */
    for (const [beat, note, len] of [
      [0, root, 1.4],
      [1.5, root + 7, 0.45],
      [2, root + 12, 0.9],
      [3.5, root + 7, 0.45],
    ] as const) {
      add(bass, Math.round((t0 + beat * BEAT) * rate), bassNote(rate, hz(note), len * BEAT), 0.55);
    }
    /* Drums: kick on one and the "and" of three, brushes on two and four, a swung shaker. */
    if (lv.drums > 0.01) {
      for (const beat of [0, 2.5]) add(drums, Math.round((t0 + beat * BEAT) * rate), k, 0.8);
      for (const beat of [1, 3])
        add(drums, Math.round((t0 + beat * BEAT) * rate), brush(rate, b * 7 + beat), 0.5);
      for (let e = 0; e < 8; e += 1) {
        const swing = e % 2 === 1 ? BEAT * 0.08 : 0;
        const at = t0 + (e * BEAT) / 2 + swing;
        add(
          e % 2 === 0 ? hatsL : hatsR,
          Math.round(at * rate),
          shaker(rate, b * 31 + e),
          e % 2 === 0 ? 0.55 : 0.35,
        );
      }
    }
    /* Bells: the motif over every other pair of bars. */
    if (lv.bells > 0.01 && b % 4 < 2) {
      for (const [beat, note, len] of MOTIF) {
        const at = t0 + (b % 2 === 0 ? 0 : -BAR) + beat * BEAT;
        if (at < t0 || at >= t0 + BAR) continue;
        const s = bell(rate, hz(note), len * BEAT);
        add(bellsL, Math.round(at * rate), s, 0.16);
        add(bellsR, Math.round((at + 0.012) * rate), s, 0.12);
      }
    }
  }
  /* The stings: the tonic chord, struck once and left to ring. */
  for (const at of plan.stings) {
    for (const note of CHORDS[0] ?? []) {
      const s = piano(rate, hz(note), 2.6, 0.14);
      add(stingL, Math.round(at * rate), s, 1);
      add(stingR, Math.round((at + 0.01) * rate), s, 1);
    }
    add(stingL, Math.round(at * rate), bell(rate, hz(77), 2), 0.18);
    add(stingR, Math.round(at * rate), bell(rate, hz(84), 2), 0.12);
  }
  /* The mix: each part to its curve, then the low-pass, then the gate. */
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / rate;
    const lv = levelsAt(plan, t);
    const kL = (keysL[i] ?? 0) * lv.keys;
    const kR = (keysR[i] ?? 0) * lv.keys;
    const bs = (bass[i] ?? 0) * lv.bass;
    const dr = (drums[i] ?? 0) * lv.drums;
    const bl = (bellsL[i] ?? 0) * lv.bells;
    const br = (bellsR[i] ?? 0) * lv.bells;
    const hl = (hatsL[i] ?? 0) * lv.drums;
    const hr = (hatsR[i] ?? 0) * lv.drums;
    const l = kL + bs + dr + bl + hl;
    const r = kR + bs + dr + br + hr;
    const a = 1 - Math.exp((-2 * Math.PI * lowpassAt(plan, t)) / rate);
    lpL += (l - lpL) * a;
    lpR += (r - lpR) * a;
    const g = gateAt(plan, t);
    /* A sting rings whatever the section and the gate say. */
    left[i] = lpL * g + (stingL[i] ?? 0);
    right[i] = lpR * g + (stingR[i] ?? 0);
  }
  return { left, right };
}
