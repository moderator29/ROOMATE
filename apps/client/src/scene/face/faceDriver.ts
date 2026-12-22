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
  FACE_DRAW,
  FACE_FEEL,
  LIP_SHAPES,
  MOUTH_LIMITS,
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
  /** His own take on the shared expressions (`FaceRig.expressions`). */
  private readonly own: FaceRig['expressions'];
  /** Dark lenses: a punchline makes him peer over them. */
  private readonly shaded: boolean;
  /** Seconds since the newest peer began, or -1 for none. */
  private peerSince = -1;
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
  /** The last burst count seen, and seconds since the newest burst began (-1 for none). */
  private burstSeen: number | null = null;
  private burstSince = -1;
  /** The eyes' small dart off their aim, and when the next one comes. */
  private dart = { x: 0, y: 0 };
  private dartTo = { x: 0, y: 0 };
  private dartAt: number;
  /** The voice's loudness as the mouth follows it: quick up, a little slower down. */
  private lipLevel = 0;
  /** Between syllables: the loudness has dropped, so the next rise is a new one. */
  private lipRest = true;
  /** The syllable's shape the mouth is easing into, and the shape it has got to. */
  private lipTarget: LipShape = REST_SHAPE;
  /** Which of `LIP_SHAPES` the last syllable took; the first is never the nearly shut one. */
  private lipIndex = LIP_SHAPES.length - 1;
  private lipShape = { open: 0, width: 1, teeth: 0 };
  /** Seconds since the newest brow flick on a stressed syllable, or -1 for none. */
  private flickSince = -1;

  constructor(rig: FaceRig, seed: number) {
    this.neutral = { ...NEUTRAL_DIALS, ...rig.neutral };
    this.own = rig.expressions;
    this.shaded = rig.eye.style !== 'open' && rig.lens !== null;
    this.now = { ...this.neutral };
    this.seed = seed >>> 0 || 1;
    this.blinkAt = this.roll(FACE_FEEL.blink.minGapSeconds * 0.3, FACE_FEEL.blink.maxGapSeconds);
    this.glanceAt = this.roll(FACE_FEEL.glance.minGapSeconds, FACE_FEEL.glance.maxGapSeconds);
    this.dartAt = this.roll(FACE_FEEL.dart.minGapSeconds, FACE_FEEL.dart.maxGapSeconds);
  }

  private roll(min: number, max: number): number {
    this.seed = nextSeed(this.seed);
    return min + (this.seed / 4294967296) * (max - min);
  }

  /** The dials as they are drawn this frame, before blink and glance. */
  dials(): Readonly<Record<FaceDialKey, number>> {
    return this.now;
  }

  /** How far he is peering over his shades this frame, 0 to 1: the head dips with it. */
  peer(): number {
    return this.peerSince < 0 ? 0 : peerEnvelope(this.peerSince);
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

  /** The dials with the punchline burst laid over them, while one is playing. */
  private burst(
    dials: Readonly<Record<FaceDialKey, number>>,
  ): Readonly<Record<FaceDialKey, number>> {
    if (this.burstSince < 0) return dials;
    const amount = burstEnvelope(this.burstSince);
    if (amount <= 0) return dials;
    const out = { ...dials };
    for (const [key, value] of Object.entries(FACE_FEEL.burst.dials) as [FaceDialKey, number][]) {
      out[key] = dials[key] + (value - dials[key]) * amount;
    }
    return out;
  }

  /** A shaded face at a distance: its brows and mouth pushed further from his neutral. */
  private farther(
    dials: Readonly<Record<FaceDialKey, number>>,
    far: number,
  ): Readonly<Record<FaceDialKey, number>> {
    if (!this.shaded || far <= 0) return dials;
    const gain = 1 + (FACE_DRAW.shaded.far.gain - 1) * Math.min(1, far);
    const out = { ...dials };
    for (const key of FAR_PUSHED) {
      out[key] = this.neutral[key] + (dials[key] - this.neutral[key]) * gain;
    }
    /* A full smile or frown pushed a little past the drawn range still reads; much past it tears. */
    out.mouthOpen = Math.min(1, Math.max(0, out.mouthOpen));
    out.mouthCurve = Math.min(1.25, Math.max(-1.25, out.mouthCurve));
    out.mouthSkew = Math.min(1, Math.max(-1, out.mouthSkew));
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
   * to let them wander. `act` is the voice and the punchline: see `FaceAct`.
   */
  update(
    delta: number,
    expression: Expression | null,
    slots: FaceSlots,
    look: { readonly x: number; readonly y: number } | null = null,
    sauce = 0,
    act: FaceAct = NO_ACT,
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
    const target = dialsFor(wanted, this.neutral, this.own);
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
    /*
     * Some faces hold the eyes (`FACE_FEEL.heldGaze`): a side-eye hard over
     * towards whoever it is given, an eye-roll up and over, a sulk down and away.
     */
    const hold = FACE_FEEL.heldGaze[wanted];
    const held =
      hold === undefined
        ? null
        : { x: Math.sign(look?.x ?? 1) * hold.x, y: hold.y === 0 ? (look?.y ?? 0) : hold.y };
    const aim = held ?? look ?? this.gazeTo;
    const g =
      1 - Math.exp(-dt / (look === null && held === null ? FACE_FEEL.glance.seconds : 0.12));
    this.gaze.x += (aim.x - this.gaze.x) * g;
    this.gaze.y += (aim.y - this.gaze.y) * g;

    /* Darts: the eyes flick about their aim, landing almost at once. */
    if (this.seconds >= this.dartAt) {
      const { reach, minGapSeconds, maxGapSeconds } = FACE_FEEL.dart;
      const home = this.roll(0, 1) < 0.4;
      this.dartTo = home
        ? { x: 0, y: 0 }
        : { x: this.roll(-reach, reach), y: this.roll(-reach * 0.6, reach * 0.6) };
      this.dartAt = this.seconds + this.roll(minGapSeconds, maxGapSeconds);
    }
    const d = 1 - Math.exp(-dt / FACE_FEEL.dart.seconds);
    this.dart.x += (this.dartTo.x - this.dart.x) * d;
    this.dart.y += (this.dartTo.y - this.dart.y) * d;
    const eyeX = clampUnit(this.gaze.x + this.dart.x);
    const eyeY = clampUnit(this.gaze.y + this.dart.y);

    /* The burst: a new count starts one, whatever is already playing. */
    if (this.burstSeen === null) {
      /* The count a face is born with is not a punchline. */
      this.burstSeen = act.burst;
    } else if (act.burst !== this.burstSeen) {
      this.burstSeen = act.burst;
      this.burstSince = 0;
      /* Behind dark lenses the punchline is a look over the top of them. */
      if (this.shaded) this.peerSince = 0;
    } else if (this.burstSince >= 0) {
      this.burstSince += dt;
      if (this.burstSince > FACE_FEEL.burst.settleSeconds) this.burstSince = -1;
    }
    if (this.peerSince >= 0) {
      this.peerSince += dt;
      if (this.peerSince > FACE_FEEL.peer.seconds) this.peerSince = -1;
    }
    const peer = this.peer();

    /* The voice: the mouth chases the loudness, up fast and down a touch slower. */
    const loud = Math.min(1, Math.max(0, act.talk));
    const { attackSeconds, releaseSeconds, syllableOn, syllableOff, shapeSeconds } = FACE_FEEL.lip;
    const lipTau = loud > this.lipLevel ? attackSeconds : releaseSeconds;
    this.lipLevel += (loud - this.lipLevel) * (1 - Math.exp(-dt / lipTau));
    /*
     * Each syllable its own shape: a new one begins as the voice itself climbs
     * out of a dip (the raw level, which dips between syllables where the eased
     * one barely does), and it is never the shape just used.
     */
    if (loud < syllableOff) this.lipRest = true;
    else if (this.lipRest && loud > syllableOn) {
      this.lipRest = false;
      this.lipIndex =
        (this.lipIndex + 1 + Math.floor(this.roll(0, LIP_SHAPES.length - 1))) % LIP_SHAPES.length;
      this.lipTarget = LIP_SHAPES[this.lipIndex] ?? REST_SHAPE;
      /* Now and then a syllable is stressed, and the brows flick with it. */
      if (this.roll(0, FACE_FEEL.lip.browFlickEvery) < 1) this.flickSince = 0;
    }
    if (this.flickSince >= 0) {
      this.flickSince += dt;
      if (this.flickSince > FACE_FEEL.lip.browFlickSeconds) this.flickSince = -1;
    }
    const flick =
      this.flickSince < 0
        ? 0
        : FACE_FEEL.lip.browFlick * flickEnvelope(this.flickSince / FACE_FEEL.lip.browFlickSeconds);
    const s = 1 - Math.exp(-dt / shapeSeconds);
    this.lipShape.open += (this.lipTarget.open - this.lipShape.open) * s;
    this.lipShape.width += (this.lipTarget.width - this.lipShape.width) * s;
    this.lipShape.teeth += (this.lipTarget.teeth - this.lipShape.teeth) * s;

    const shut = this.blink();
    const micro = FACE_FEEL.micro;
    const phase = (this.seconds / micro.seconds) * Math.PI * 2;
    /* Breathing: the in-breath parts the lips a touch and lifts the brows a hair. */
    const breath = FACE_FEEL.breath;
    const inhale = 0.5 + 0.5 * Math.sin((this.seconds / breath.seconds) * Math.PI * 2);
    const n = this.farther(this.burst(this.popped(target)), act.far ?? 0);
    const sip = act.sip ?? 0;
    const mouth = sippingMouth(
      talkingMouth(n, this.lipLevel, this.lipShape),
      sip,
      1 - 2 * (act.gulp ?? 0),
    );
    const lid = n.lid * (1 - shut);
    const uneven = (FACE_FEEL.asymmetry[wanted] ?? 0) * n.lid;
    slots.a.set(lid, Math.max(0, lid - uneven * (1 - shut)), n.lidTilt, n.squint + shut * 0.2);
    slots.b.set(
      n.pupil,
      eyeX,
      eyeY - (FACE_FEEL.downcast[wanted] ?? 0),
      n.browRaise +
        Math.sin(phase * 1.3) * micro.brow +
        inhale * breath.brow +
        flick +
        shut * 0.08 +
        peer * FACE_FEEL.peer.browRaise,
    );
    slots.c.set(
      n.browTilt,
      n.mouthCurve * (1 - sip) + Math.sin(phase + 1.7) * micro.mouth,
      Math.min(
        MOUTH_LIMITS.maxOpen,
        Math.max(
          0,
          mouth.open +
            Math.sin(phase * 0.7) * micro.mouth * 0.4 * mouth.open +
            inhale * breath.mouth * (1 - this.lipLevel),
        ),
      ),
      mouth.width,
    );
    slots.d.set(
      n.mouthSkew * (1 - sip),
      n.mouthWobble * (1 - sip),
      mouth.teeth,
      n.tongue * (1 - sip),
    );
    slots.e.set(n.blush, n.sweat, Math.max(n.sauce, sauce), this.seconds);
    slots.f.x = peer;
    slots.g.set(n.tears, n.sparkle, n.cheeksIn, act.crumbs ?? 0);
  }
}

/**
 * What a face is doing besides its expression, each frame. `talk` is how
 * loud its voice is right now, 0 to 1 (`lipFlap.ts` reads it off a voice).
 * `burst` counts punchlines: each time it goes up, the face bursts.
 */
export interface FaceAct {
  readonly talk: number;
  readonly burst: number;
  /** Something at his lips, 0 to 1 (`handheld/driver.ts`, `sippingNow`). */
  readonly sip?: number;
  /** How far through a swallow he is, 0 none to 1 the bottom of it (`gulpNow`). */
  readonly gulp?: number;
  /** How small the head is on screen, 0 close to 1 far (`FACE_DRAW.shaded.far`). */
  readonly far?: number;
  /** Crumbs on the chin, 0 to 1. */
  readonly crumbs?: number;
}

/** One syllable's mouth: see `LIP_SHAPES`. */
interface LipShape {
  readonly open: number;
  readonly width: number;
  readonly teeth: number;
}

/** The mouth at rest between lines: shut, its own width, no teeth. */
const REST_SHAPE: LipShape = { open: 0, width: 1, teeth: 0 };

/**
 * The mouth as drawn: the expression's own jaw, width and teeth with the
 * voice laid over them. The voice opens the jaw at most `FACE_FEEL.lip.open`
 * further, in the syllable's shape, less the more the expression has already
 * opened it; and the width stays inside `MOUTH_LIMITS`, so the corners never
 * leave the muzzle.
 */
export function talkingMouth(
  dials: Readonly<Pick<FaceDials, 'mouthOpen' | 'mouthWidth' | 'teeth'>>,
  level: number,
  shape: LipShape,
): LipShape {
  const lip = Math.min(1, Math.max(0, level));
  const room = 1 - Math.min(1, Math.max(0, dials.mouthOpen)) * 0.8;
  const open = dials.mouthOpen + lip * FACE_FEEL.lip.open * shape.open * room;
  const width = dials.mouthWidth * (1 + (shape.width - 1) * lip);
  const teeth = Math.max(dials.teeth, lip * shape.teeth);
  return {
    open: Math.min(MOUTH_LIMITS.maxOpen, Math.max(0, open)),
    width: Math.min(MOUTH_LIMITS.maxWidth, Math.max(MOUTH_LIMITS.minWidth, width)),
    teeth: Math.min(1, teeth),
  };
}

/** The mouth with something at it: rounded to the rim, `gulp` (1 open to -1 on the swallow) working it, no teeth. */
export function sippingMouth(mouth: LipShape, sip: number, gulp: number): LipShape {
  const { open, width, gulp: depth } = FACE_FEEL.sip;
  return {
    open: mouth.open + (open + depth * gulp - mouth.open) * sip,
    width: mouth.width + (width - mouth.width) * sip,
    teeth: mouth.teeth * (1 - sip),
  };
}

/** The dials that carry a shaded face, pushed further from neutral at a distance. */
const FAR_PUSHED = ['browRaise', 'browTilt', 'mouthCurve', 'mouthOpen', 'mouthSkew'] as const;

const NO_ACT: FaceAct = { talk: 0, burst: 0 };

/** Up to the burst's peak almost at once, held, then eased away. */
function burstEnvelope(seconds: number): number {
  const { peakSeconds, holdSeconds, settleSeconds } = FACE_FEEL.burst;
  if (seconds < 0 || seconds >= settleSeconds) return 0;
  if (seconds < peakSeconds) return easeInOut(seconds / peakSeconds);
  if (seconds < peakSeconds + holdSeconds) return 1;
  return (
    1 -
    easeInOut((seconds - peakSeconds - holdSeconds) / (settleSeconds - peakSeconds - holdSeconds))
  );
}

/** A brow flick over its length, 0 to 1 of the way through: up quick, eased down. */
function flickEnvelope(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.2) return easeInOut(t / 0.2);
  return 1 - easeInOut((t - 0.2) / 0.8);
}

/** Up over the frame quickly, held, then down a touch slower. */
function peerEnvelope(seconds: number): number {
  const { seconds: total, riseSeconds, fallSeconds } = FACE_FEEL.peer;
  if (seconds < 0 || seconds >= total) return 0;
  if (seconds < riseSeconds) return easeInOut(seconds / riseSeconds);
  if (seconds < total - fallSeconds) return 1;
  return 1 - easeInOut((seconds - (total - fallSeconds)) / fallSeconds);
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(-1, value));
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
