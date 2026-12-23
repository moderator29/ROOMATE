/**
 * Draws one moment of the race: the real street behind, the cast's own
 * frames walking over it, and the weather and a lamp in front. Everything is
 * placed in metres along the pavement, so his feet, her feet and the
 * shopping share one ground, and the three layers pass at three speeds.
 */

import {
  type Art,
  PIECES,
  riseAt,
  STREET,
  strideAt,
  STRIP_METRE,
  STRIPS,
  type StripName,
} from './raceArt.ts';
import { lies, RACE, SHOPPING, type Race, wobble } from './raceRules.ts';

/** What the page knows that the rules do not: how the picture itself feels. */
export interface Feel {
  /** Seconds the scene has run. */
  readonly clock: number;
  /** How far the snow has come down: slower while he takes his time. */
  readonly fall: number;
  /** Where the camera is along the pavement, eased after him. */
  readonly camera: number;
  /** 0 calm to 1 hurried, eased. */
  readonly rush: number;
  /** Seconds since something last hit the ground. */
  readonly landed: number;
  /** Seconds since he got home, 0 until then. */
  readonly home: number;
  /** Where he has trodden, and which way up: newest last. */
  readonly prints: readonly number[];
  /** The colours the page draws with, from its own tokens. */
  readonly ink: string;
  readonly snow: string;
  readonly yolk: string;
}

export interface View {
  readonly width: number;
  readonly height: number;
  /** Screen pixels to a metre on the pavement. */
  readonly metre: number;
  /** Where the pavement under him is, down the screen. */
  readonly ground: number;
  /** Where he stands across the screen, 0 to 1. */
  readonly stands: number;
}

/** The bottom of the armful, off his own middle: ahead of him, and up. */
const ARMS = { ahead: 0.3, up: 0.43 } as const;
/** Where the shopping is set down, ahead of him. */
const STEP_AHEAD = 0.55;
/** She walks behind him, a good step nearer the shops: this far up the picture, and that much smaller. */
const FAR_SIDE = 0.07;
const FAR_SIZE = 0.93;
/** Where a lamp stands in front: he goes by each at a walk or a run, and falls at neither. */
const LAMPS = [2.5, 10.2] as const;
/** How much faster than the street the front layer goes by. */
const FRONT = 1.7;
/** The key, the clock bar and a breath, in pixels up from the foot of the picture. */
const UNDER_PX = 166;
const FLAKES = 46;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const held = (t: number): number => Math.min(1, Math.max(0, t));
const smooth = (t: number): number => held(t) * held(t) * (3 - 2 * held(t));
const part = (n: number): number => n - Math.floor(n);
/** A steady scatter: the same flake is always the same flake. */
const scatter = (n: number): number => part(Math.sin(n * 127.1) * 43758.5453);

export function viewOf(width: number, height: number): View {
  const upright = height > width;
  const metre = upright ? Math.min(width / 1.75, height / 2.7) : Math.min(width / 4, height / 2.2);
  return {
    width,
    height,
    metre,
    /* On a phone the key and the clock bar lie under it, and he stands clear of both. */
    ground: upright ? Math.min(height * 0.74, height - UNDER_PX) : height * 0.77,
    stands: upright ? 0.42 : 0.5,
  };
}

/** Which of his strips, which picture of it, and where it is drawn. */
interface Pose {
  readonly name: StripName;
  readonly frame: number;
  readonly x: number;
  /** How far up this picture of him is, metres. */
  readonly bob: number;
}
function pose({ phase, since, x }: Race): Pose {
  const still = (name: StripName, through = 0): Pose => ({
    name,
    frame: Math.floor(part(through) * STRIPS[name].frames),
    x,
    bob: 0,
  });
  switch (phase) {
    case 'ready':
    case 'home':
      return still('stand');
    case 'walk':
    case 'run': {
      const now = strideAt(phase, x);
      return { name: phase, ...now, bob: riseAt(phase, now.frame) };
    }
    case 'steady':
      return still('steady');
    case 'fall':
      return still('fall', held(since / (RACE.falls * 0.8)) * 0.999);
    case 'gather':
      return still('pick', since / RACE.picks);
  }
}

interface Spot {
  readonly x: number;
  readonly up: number;
  readonly turn: number;
}

/** Where a thing rides in the armful. The lean grows with the height, so it starts at the eggs. */
function carried(race: Race, index: number, bob: number): Spot {
  const name = SHOPPING[index] ?? 'eggs';
  const { ahead, up, high } = PIECES[name];
  const gone = wobble(race);
  const share = up / PIECES.eggs.up;
  const sway = (Math.sin(race.time * 10.5) * 0.5 + 0.16 * gone) * gone;
  const lean = sway * share * share;
  const rattle = Math.sin(race.time * 31 + index * 2) * gone * 0.012;
  return {
    x: race.x + ARMS.ahead + ahead + Math.sin(sway) * up * share + rattle,
    up: ARMS.up + up + high / 2 + bob * (1 + share * 0.5) + Math.abs(rattle) * 2,
    turn: lean * 1.6,
  };
}

/** How long after he slips each thing leaves: the eggs first. */
const leaves = (index: number): number => (SHOPPING.length - 1 - index) * 0.06;

/** Off the top of the armful, over, and one small bounce. */
function falling(race: Race, index: number): Spot {
  const from = carried({ ...race, ran: RACE.drops, x: race.fell }, index, 0);
  const t = held((race.since - leaves(index)) / (RACE.falls * 0.72));
  const { high, wide } = PIECES[SHOPPING[index] ?? 'eggs'];
  /* The cone lands on its base, because it would; the rest roll over. */
  const over =
    SHOPPING[index] === 'cone' || SHOPPING[index] === 'eggs' ? 2 : index % 2 === 0 ? 1.5 : 1;
  const flat = over % 1 === 0 ? high / 2 : wide / 2;
  const drop = held(t / 0.72);
  const bounce = t < 0.72 ? 0 : Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.09;
  return {
    x: mix(from.x, lies(race.fell, index) + 0.62, smooth(t)),
    up:
      Math.max(
        flat,
        mix(from.up, flat, drop * drop) + Math.sin(drop * Math.PI) * (0.25 + 0.1 * index),
      ) + bounce,
    turn: from.turn + smooth(t) * Math.PI * over,
  };
}

/** Home: he puts it all down on the step, and both their faces can be seen. */
function putDown(race: Race, index: number, home: number): Spot {
  const from = carried(race, index, 0);
  const { ahead, up, high } = PIECES[SHOPPING[index] ?? 'eggs'];
  const t = smooth((home - 0.25) / 0.7);
  return {
    x: mix(from.x, race.x + STEP_AHEAD + ahead, t),
    up: mix(from.up, up + high / 2, t) + Math.sin(t * Math.PI) * 0.06,
    turn: from.turn,
  };
}

function spotOf(race: Race, index: number, bob: number, home: number): Spot {
  if (race.phase === 'home') return putDown(race, index, home);
  if (race.phase === 'fall') return falling(race, index);
  if (race.phase !== 'gather') return carried(race, index, bob);
  const lain = falling({ ...race, since: RACE.falls }, index);
  const t = smooth((race.since / RACE.picks - index - 0.5) / 0.5);
  const arms = carried(race, index, 0);
  return {
    x: mix(lain.x, arms.x, t),
    up: mix(lain.up, arms.up, t) + Math.sin(t * Math.PI) * 0.12,
    turn: mix(lain.turn % (Math.PI * 2), arms.turn, t),
  };
}

export function paint(
  ctx: CanvasRenderingContext2D,
  art: Art,
  view: View,
  now: Race,
  feel: Feel,
): void {
  /* He, his armful and his shade are all drawn where this picture of him belongs. */
  const him = pose(now);
  const race: Race = { ...now, x: him.x };
  const { width, height, metre, ground } = view;
  /* The camera stops where the street does. */
  const last = STREET.across - STREET.start - width / metre;
  const left = Math.max(-STREET.start, Math.min(last, feel.camera - (width * view.stands) / metre));
  const across = (x: number): number => (x - left) * metre;

  ctx.save();
  if (feel.landed < 0.32) {
    const jolt = (1 - feel.landed / 0.32) ** 2 * 5;
    ctx.translate(Math.sin(feel.landed * 70) * jolt, Math.cos(feel.landed * 55) * jolt);
  }

  ctx.drawImage(
    art.street,
    across(-STREET.start),
    ground - STREET.ground * metre,
    STREET.across * metre,
    STREET.down * metre,
  );

  /* Where he has been, in the snow. */
  ctx.fillStyle = feel.ink;
  feel.prints.forEach((x, i) => {
    ctx.globalAlpha = 0.17 * held((i + 4) / 10);
    ctx.beginPath();
    ctx.ellipse(
      across(x),
      ground + (i % 2 === 0 ? -0.012 : 0.022) * metre,
      0.075 * metre,
      0.017 * metre,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });

  ctx.globalAlpha = 1;

  /* The eggs, where they stopped being eggs. */
  const inTheAir = race.spills === 1 && race.phase === 'fall' && feel.landed > 5;
  const lostEggs = race.eggs !== null && !inTheAir;
  if (race.eggs !== null && lostEggs) {
    const { wide, high } = PIECES.eggs;
    const x = across(lies(race.eggs, SHOPPING.length - 1) + 0.62);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = feel.yolk;
    for (const [dx, dy, r] of [
      [-0.14, 0.012, 0.075],
      [0.03, 0.024, 0.1],
      [0.17, 0.006, 0.05],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(
        x + dx * metre,
        ground + dy * metre,
        r * metre,
        r * 0.24 * metre,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(
      art.pieces.eggs,
      x - (wide / 2) * metre,
      ground - high * 0.86 * metre,
      wide * metre,
      high * metre,
    );
    ctx.fillStyle = feel.ink;
  }

  /** The dark where a body meets the ground, softest at its edge. */
  const contact = (x: number, y: number, wide: number, strong: number): void => {
    ctx.save();
    ctx.translate(across(x), y);
    ctx.scale(wide * metre, 0.035 * metre);
    const dark = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    dark.addColorStop(0, feel.ink);
    dark.addColorStop(1, 'transparent');
    ctx.globalAlpha = strong;
    ctx.fillStyle = dark;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  const strip = (name: StripName, frame: number, x: number, y: number, size = 1): void => {
    const { box, foot } = STRIPS[name];
    const scale = (metre / STRIP_METRE) * size;
    ctx.drawImage(
      art.strips[name],
      /* A hair inside the frame, or its neighbour shows at the edge. */
      frame * box[0] + 1,
      0,
      box[0] - 2,
      box[1],
      across(x) - (foot[0] - 1) * scale,
      y - foot[1] * scale,
      (box[0] - 2) * scale,
      box[1] * scale,
    );
  };

  const far = ground - FAR_SIDE * metre;
  const she =
    race.phase === 'ready' || race.lady >= RACE.course + RACE.ladyStops
      ? ({ name: 'ladyStands', frame: 0, x: race.lady } as const)
      : ({ name: 'lady', ...strideAt('lady', race.lady) } as const);
  contact(she.x, far, 0.28, 0.6);
  strip(she.name, she.frame, she.x, far, FAR_SIZE);

  contact(race.x, ground, race.phase === 'fall' ? 0.46 : 0.3, 0.7);
  ctx.save();
  /* Thumb down: he leans into it and stretches. */
  const lean = race.phase === 'run' ? feel.rush : 0;
  const spring = race.phase === 'run' ? Math.max(0, 1 - race.since / 0.3) : 0;
  ctx.translate(across(race.x), ground);
  ctx.transform(1 + spring * 0.1, 0, -0.1 * lean, 1 - spring * 0.1, 0, 0);
  ctx.translate(-across(race.x), -ground);
  strip(him.name, him.frame, race.x, ground);

  SHOPPING.forEach((piece, index) => {
    /* The eggs go once. After that they are part of the street. */
    if (piece === 'eggs' && lostEggs) return;
    const { wide, high } = PIECES[piece];
    const spot = spotOf(race, index, him.bob, feel.home);
    ctx.save();
    ctx.translate(across(spot.x), ground - spot.up * metre);
    ctx.rotate(spot.turn);
    ctx.drawImage(
      art.pieces[piece],
      (-wide / 2) * metre,
      (-high / 2) * metre,
      wide * metre,
      high * metre,
    );
    ctx.restore();
  });
  ctx.restore();

  /* In no hurry, he hums. */
  if (race.phase === 'walk' && race.since > 1.2) {
    const t = part((race.since - 1.2) / 1.9);
    const size = 0.055 * metre;
    ctx.save();
    ctx.globalAlpha = Math.sin(t * Math.PI);
    ctx.fillStyle = feel.snow;
    ctx.strokeStyle = feel.snow;
    ctx.lineWidth = size * 0.3;
    ctx.lineCap = 'round';
    ctx.translate(
      across(race.x) + Math.sin(t * 5) * size - size * 2,
      ground - (1.14 + t * 0.3) * metre,
    );
    ctx.rotate(0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.72, size * 0.52, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.6, 0);
    ctx.lineTo(size * 0.6, -size * 2.3);
    ctx.quadraticCurveTo(size * 1.5, -size * 1.9, size * 1.3, -size * 1.1);
    ctx.stroke();
    ctx.restore();
  }

  /* Snow: near flakes large and quick, far ones small and slow; all of it slower when he is. */
  ctx.fillStyle = feel.snow;
  for (let i = 0; i < FLAKES; i += 1) {
    const near = scatter(i + 1);
    const falls = (0.035 + near * 0.07) * feel.fall;
    const x = part(
      scatter(i + 50) - feel.camera * (0.12 + near * 0.3) + Math.sin(feel.clock * 0.5 + i) * 0.02,
    );
    ctx.globalAlpha = 0.4 + near * 0.5;
    ctx.beginPath();
    ctx.arc(
      x * (width + 20) - 10,
      part(scatter(i + 90) + falls) * (height + 20) - 10,
      1 + near * near * 3.4,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  /* A lamp goes by close to the lens, faster than the street. */
  const tall = height * 1.12;
  const wide = tall * (339 / 867);
  for (const at of LAMPS) {
    const x = width / 2 + (at - feel.camera) * FRONT * metre;
    if (x > -wide && x < width + wide)
      ctx.drawImage(art.lamp, x - wide / 2, height - tall * 0.92, wide, tall);
  }
  ctx.restore();
}
