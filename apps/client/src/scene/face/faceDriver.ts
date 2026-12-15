/**
 * A face that lives: eases between expressions, blinks, glances and never
 * holds perfectly still.
 *
 * The clock is the frame delta it is handed, and the dice are a small
 * seeded generator of its own, so the same raccoon with the same frames
 * blinks at the same moments — which is what lets the showcase be captured
 * frame by frame and look the same every time.
 */

import {
  FACE_FEEL,
  NEUTRAL_DIALS,
  dialsFor,
  type Expression,
  type FaceDialKey,
  type FaceDials,
  type FaceRig,
} from '@roomate/content';
import type { FaceSlots } from './faceMesh.ts';

const KEYS = Object.keys(NEUTRAL_DIALS) as readonly FaceDialKey[];
/** Dials that lead: the mouth and brows answer a beat before the eyes. */
const LEADING: ReadonlySet<FaceDialKey> = new Set([
  'mouthCurve',
  'mouthOpen',
  'mouthWidth',
  'browRaise',
  'browTilt',
]);

/** A 32-bit generator, so a face is the same face in every capture. */
function nextSeed(seed: number): number {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

export class FaceDriver {
  private readonly neutral: FaceDials;
  private readonly now: Record<FaceDialKey, number>;
  private seed: number;
  private seconds = 0;
  private blinkAt: number;
  private blinkStart = -1;
  private blinkTwice = false;
  private glanceAt: number;
  private gaze = { x: 0, y: 0 };
  private gazeTo = { x: 0, y: 0 };
  private expression: Expression = 'neutral';
  private since = 0;
  private lastBlink = 0;
  /** The dials when the take started, so the pop can travel past the new pose. */
  private takeFrom: Record<FaceDialKey, number> | null = null;

  constructor(rig: FaceRig, seed: number) {
    this.neutral = { ...NEUTRAL_DIALS, ...rig.neutral };
    this.now = { ...this.neutral };
    this.seed = seed >>> 0 || 1;
    this.blinkAt = this.roll(FACE_FEEL.blink.minGapSeconds * 0.3, FACE_FEEL.blink.maxGapSeconds);
    this.glanceAt = this.roll(FACE_FEEL.glance.minGapSeconds, FACE_FEEL.glance.maxGapSeconds);
  }

  private roll(min: number, max: number): number {
    this.seed = nextSeed(this.seed);
    return min + (this.seed / 4294967296) * (max - min);
  }

  /** The dials as they are drawn this frame, before blink and glance. */
  dials(): Readonly<Record<FaceDialKey, number>> {
    return this.now;
  }

  /** The expression being eased towards, and seconds since it was asked for. */
  current(): { readonly expression: Expression; readonly seconds: number } {
    return { expression: this.expression, seconds: this.since };
  }

  /** The eased dials, pushed past the new pose for the moment of a take. */
  private popped(target: FaceDials): Readonly<Record<FaceDialKey, number>> {
    const from = this.takeFrom;
    const amount = from === null ? 0 : pop(this.since) * FACE_FEEL.take.overshoot;
    if (from === null || amount <= 0) return this.now;
    const out = { ...this.now };
    for (const key of KEYS) out[key] = this.now[key] + (target[key] - from[key]) * amount;
    return out;
  }

  /** Seconds until a blink is how sleepy eyes are: they blink slower, not faster. */
  private blink(): number {
    const { closeSeconds, holdSeconds, openSeconds, doubleEvery } = FACE_FEEL.blink;
    const slow = 1 + Math.max(0, 0.7 - this.now.lid) * 3;
    const close = closeSeconds * slow;
    const hold = holdSeconds * slow;
    const open = openSeconds * slow;
    if (this.blinkStart < 0 && this.seconds >= this.blinkAt) {
      this.blinkStart = this.seconds;
      this.lastBlink = this.seconds;
      this.blinkTwice = this.roll(0, doubleEvery) < 1;
    }
    if (this.blinkStart < 0) return 0;
    const t = this.seconds - this.blinkStart;
    const total = close + hold + open;
    if (t >= total) {
      if (this.blinkTwice) {
        this.blinkTwice = false;
        this.blinkStart = this.seconds + 0.05;
        return 0;
      }
      this.blinkStart = -1;
      /* A startled face forgets to blink for a moment. */
      const startled = this.expression === 'surprised' ? 1.5 : 0;
      this.blinkAt =
        this.seconds +
        startled +
        this.roll(FACE_FEEL.blink.minGapSeconds, FACE_FEEL.blink.maxGapSeconds);
      return 0;
    }
    if (t < close) return easeInOut(t / close);
    if (t < close + hold) return 1;
    return 1 - easeInOut((t - close - hold) / open);
  }

  /**
   * One frame. `expression` null is the raccoon's own neutral face. `look`
   * nudges the eyes towards something (-1 to 1 across, down to up), or null
   * to let them wander.
   */
  update(
    delta: number,
    expression: Expression | null,
    slots: FaceSlots,
    look: { readonly x: number; readonly y: number } | null = null,
    sauce = 0,
  ): void {
    const dt = Math.min(Math.max(delta, 0), 0.1);
    this.seconds += dt;
    const wanted = expression ?? 'neutral';
    if (wanted !== this.expression) {
      this.expression = wanted;
      this.since = 0;
      const take = FACE_FEEL.take.expressions.includes(wanted);
      this.takeFrom = take ? { ...this.now } : null;
      /* A change of thought blinks as the new face arrives; a take stares. */
      if (
        !take &&
        this.blinkStart < 0 &&
        this.seconds - this.lastBlink > FACE_FEEL.blinkOnChangeAfterSeconds
      ) {
        this.blinkAt = this.seconds;
      }
    }
    this.since += dt;
    const target = dialsFor(wanted, this.neutral);
    for (const key of KEYS) {
      const tau = FACE_FEEL.blendSeconds * (LEADING.has(key) ? 0.7 : 1.15);
      const k = 1 - Math.exp(-dt / tau);
      this.now[key] += (target[key] - this.now[key]) * k;
    }

    if (this.seconds >= this.glanceAt) {
      const reach = FACE_FEEL.glance.reach;
      this.gazeTo = { x: this.roll(-reach, reach), y: this.roll(-reach * 0.5, reach * 0.4) };
      this.glanceAt =
        this.seconds + this.roll(FACE_FEEL.glance.minGapSeconds, FACE_FEEL.glance.maxGapSeconds);
    }
    const aim = look ?? this.gazeTo;
    const g = 1 - Math.exp(-dt / (look === null ? FACE_FEEL.glance.seconds : 0.12));
    this.gaze.x += (aim.x - this.gaze.x) * g;
    this.gaze.y += (aim.y - this.gaze.y) * g;

    const shut = this.blink();
    const micro = FACE_FEEL.micro;
    const phase = (this.seconds / micro.seconds) * Math.PI * 2;
    const n = this.popped(target);
    const lid = n.lid * (1 - shut);
    const uneven = (FACE_FEEL.asymmetry[wanted] ?? 0) * n.lid;
    slots.a.set(lid, Math.max(0, lid - uneven * (1 - shut)), n.lidTilt, n.squint + shut * 0.2);
    slots.b.set(
      n.pupil,
      this.gaze.x,
      this.gaze.y - (wanted === 'sad' || wanted === 'guilty' ? 0.4 : 0),
      n.browRaise + Math.sin(phase * 1.3) * micro.brow + shut * 0.08,
    );
    slots.c.set(
      n.browTilt,
      n.mouthCurve + Math.sin(phase + 1.7) * micro.mouth,
      Math.max(0, n.mouthOpen + Math.sin(phase * 0.7) * micro.mouth * 0.4 * n.mouthOpen),
      n.mouthWidth,
    );
    slots.d.set(n.mouthSkew, n.mouthWobble, n.teeth, n.tongue);
    slots.e.set(n.blush, n.sweat, Math.max(n.sauce, sauce), this.seconds);
  }
}

/** The pop of a take: up fast to its peak, then an eased fall back. */
function pop(seconds: number): number {
  const { peakSeconds, settleSeconds } = FACE_FEEL.take;
  if (seconds <= 0 || seconds >= settleSeconds) return 0;
  if (seconds < peakSeconds) return easeInOut(seconds / peakSeconds);
  return 1 - easeInOut((seconds - peakSeconds) / (settleSeconds - peakSeconds));
}

function easeInOut(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}
