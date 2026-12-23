/**
 * Walks flat 3B by the stick on the glass, front door to every room and back,
 * and says where he is stopped dead and what the lens does on the way.
 *
 *   pnpm rooms:walk --base-url http://localhost:4173 --out /tmp/walk
 *   pnpm rooms:walk ... --steer thumb        corrects a little, as a player does
 *   pnpm rooms:walk ... --thumbs             every thumb: still, trembling, turning back, a whole hand; PASS or FAIL
 *   pnpm rooms:walk ... --leg kitchen        one leg only
 *   pnpm rooms:walk ... --hold still         presses once and never moves the thumb: does he keep his line
 *   pnpm rooms:walk ... --hold drift         the same with a hand's own tremble, under two pixels at a time
 *   pnpm rooms:walk ... --steer hand         a whole hand: late, trembling, and pushing further when he drifts
 *   pnpm rooms:walk ... --stick fixed        with the stick set to Fixed (or Off) in Settings
 *   pnpm rooms:walk ... --px 30              the thumb that far out; the stick's rim is at 38, and 44 is past it
 *   pnpm rooms:walk ... --lens never         a trial build's lens, by its name in the address
 *   pnpm rooms:walk ... --turns              far past the rim and back, and straight to the other side: does he turn
 *   pnpm rooms:walk ... --rest -95           the lens dragged to rest on this bearing first; -95 by the front door is the hard case
 *   pnpm rooms:walk ... --swing 90           sets off while the lens is still that far round from behind him
 *   pnpm rooms:walk ... --aside 0.15         starts that far to the side, to walk a leg again
 *
 * The page runs on a steady clock: a thirtieth of a second for each frame it
 * draws, however long that took. So he moves and the lens turns exactly as at
 * thirty frames a second, and what is told is the game's and not this
 * machine's. No frame rate is claimed.
 *
 * `--steer rule` (the default) knows how the game reads a held stick
 * (`HeldBasis`, client `input/useInput.ts`) and is for looking at rooms.
 * `--steer thumb` pushes to where the place lies in the picture now, and is
 * for looking at the stick.
 *
 * A leg passes by a bar and not by arriving: the right rooms, no more frames
 * than the build before the turning lens took, under half a metre off the way,
 * and at most two frames against the thumb on open floor. Two and not none: a
 * hand a fifth of a second late is a frame or two behind a picture that turns.
 *
 * He sets off when the lens has come to rest, and each walk tells where that
 * was: compare two builds only where it was the same. A lens bearing of 90
 * looks the way he faces as he comes home, and -95 looks at his face. By the
 * front door the wall is at his back and it rests wherever it can, so the
 * ordinary start is where coming home puts him, `bathroom-from-home`.
 *
 * Counts told before 16:20 UTC on 23 December 2026 are not to be compared with
 * later ones: the first looked only every five or six frames, and the rest set
 * off with the lens still swinging.
 *
 * Every leg is a page of its own under the render lock, so that none is cut
 * off by it. `turns.csv` holds every frame the lens turned more than 6
 * degrees in; `walk.log` holds the rest.
 */

import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync } from 'node:fs';
import type { CDPSession, Page } from '@playwright/test';
import { FLAT_3B, MOVEMENT } from '../../packages/content/src/index.ts';
import { buildObstacles, clearLine, isWalkable } from '../../packages/sim/src/index.ts';
import { doorwaysOf, pieceOf } from '../../packages/sim/src/world/doorways.testkit.ts';
import { flag, has, launch, seedScript } from '../perf/browser.ts';
import { FIND_STORE, ROOTS } from '../perf/sceneStore.ts';

type Spot = readonly [x: number, z: number];

const FRONT: Spot = [0.9, 2.7];
/** Where coming home puts him. Set down further off, the lens keeps the side it had. */
const HOME: Spot = [3.5, 3.1];
/** The way in between the sofa and the coffee table, clear of the pouf and the dining table. */
const BY_THE_SOFA: readonly Spot[] = [
  [2.4, 3.06],
  [5.9, 3.06],
];
/** Each leg from where it starts; one that starts elsewhere has him set down there. */
const LEGS: Readonly<Record<string, readonly Spot[]>> = {
  kitchen: [FRONT, ...BY_THE_SOFA, [5.9, 1.66], [9, 1.66], [10.4, 2.2]],
  'kitchen-home': [[10.4, 2.2], [9, 1.66], [9, 4.5], [9, 5.5], [2.38, 5.5], [2.38, 4.4], FRONT],
  'bedroom-b': [FRONT, ...BY_THE_SOFA, [5.86, 4.5], [5.86, 6.5], [5.8, 7.2]],
  'bedroom-b-home': [[5.86, 6.8], [5.86, 5.5], [2.38, 5.5], [2.38, 4.5], FRONT],
  bathroom: [FRONT, [2.38, 4.6], [2.38, 5.5], [10.64, 5.5], [10.6, 6.9]],
  /* The thumb straight at the front door from the living room: it meets the sofa's corner, as many will. */
  'bathroom-home': [[10.6, 6.9], [10.64, 5.5], [5.86, 5.5], [5.86, 4.5], FRONT],
  'bathroom-home-round': [
    [10.6, 6.9],
    [10.64, 5.5],
    [5.86, 5.5],
    [5.86, 4.5],
    [5.9, 3.06],
    [2.4, 3.06],
    FRONT,
  ],
  /* From where a player coming home is really put, with the lens behind him. */
  'bathroom-from-home': [HOME, [2.45, 3.1], [2.38, 4.6], [2.38, 5.5], [10.64, 5.5], [10.6, 6.9]],
  study: [FRONT, [2.38, 4.6], [2.38, 5.5], [12.9, 5.5], [12.9, 4.4]],
  terrace: [
    [12.9, 4.4],
    [13.4, 2.6],
    [15, 2.5],
    [16.3, 2.55],
  ],
  'terrace-home': [
    [16.3, 2.55],
    [15, 2.5],
    [12.9, 4.4],
    [12.9, 5.5],
  ],
  balcony: [FRONT, ...BY_THE_SOFA, [5.86, 4.6], [5.86, 5.5], [8.25, 5.5], [8.25, 7.2]],
  'balcony-home': [
    [8.25, 7.2],
    [8.25, 5.5],
    [9, 5.4],
    [9, 4.45],
    [5.9, 4.45],
    [5.9, 3.06],
    [2.4, 3.06],
    FRONT,
  ],
  'bedroom-c': [
    [2.38, 5.5],
    [12.9, 5.5],
    [12.9, 6.5],
    [13.7, 6.8],
  ],
  dressing: [
    [13.7, 6.8],
    [13.9, 7.5],
    [15.4, 7.63],
    [15.5, 6.9],
    [16.4, 6.6],
  ],
  'dressing-home': [
    [16.4, 6.6],
    [15.5, 6.9],
    [15.4, 7.63],
    [13.9, 7.5],
    [13.6, 6.8],
    [12.9, 6.5],
    [12.9, 5.5],
  ],
  'bedroom-a': [FRONT, [2.38, 4.6], [2.38, 6.5], [2.4, 7.5], [2.38, 6.4], [2.38, 4.5], FRONT],
};

/** A thumb pressed once and held: where from, which way he had been going, and what he pushes for. */
const HOLDS: readonly (readonly [name: string, from: Spot, facing: number, to: Spot])[] = [
  ['out of the hall door and along the corridor', [2.4, 5.5], 0, [10.6, 5.5]],
  ['up the kitchen, with the lens looking east', [9, 4.6], 1.57, [9, 1.6]],
  ['down the kitchen, at the lens', [9, 1.8], 3.14, [9, 4.7]],
];

const STEADY = `(() => {
  const raf = window.requestAnimationFrame.bind(window);
  const now = performance.now.bind(performance), date = Date.now.bind(Date);
  let on = false, at = 0, from = 0, day = 0, drawn = -1;
  /* gate: the last frame that may be drawn; the page waits there for the thumb. */
  const w = window.__steady = { frames: 0, gate: Infinity, trace: [], sample: null, start() { on = true; at = from = now(); day = date(); } };
  const draw = (call) => (t) => {
    if (!on) { call(t); return; }
    const first = t !== drawn;
    if (first && w.frames >= w.gate) { raf(draw(call)); return; }
    if (first) { drawn = t; at += 1000 / 30; w.frames += 1; }
    call(at);
    if (first && w.sample) Promise.resolve().then(() => w.trace.push(w.sample()));
  };
  window.requestAnimationFrame = (call) => raf(draw(call));
  performance.now = () => (on ? at : now());
  Date.now = () => (on ? Math.round(day + at - from) : date());
})()`;

/** One frame: him, the lens, how near the picture's edge he is (1 is the edge), and the lens's bearing. */
const SAMPLE = `(() => {
  const store = ${FIND_STORE};
  const get = () => (store.getState ? store.getState() : store).camera;
  window.__steady.sample = () => {
    const he = window.__roomatePerf, lens = get(), m = lens.matrixWorld.elements;
    const seen = new lens.position.constructor(he.x, 0.9, he.z).project(lens);
    return { x: he.x, z: he.z, lx: m[12], ly: m[13], lz: m[14], yaw: Math.atan2(-m[8], -m[10]),
      edge: Math.max(Math.abs(seen.x), Math.abs(seen.y)) * (seen.z > 1 ? 9 : 1) };
  };
})()`;

interface Frame {
  readonly x: number;
  readonly z: number;
  readonly lx: number;
  readonly ly: number;
  readonly lz: number;
  readonly yaw: number;
  readonly edge: number;
}
interface Now extends Frame {
  readonly frames: number;
  readonly card: boolean;
}

/** The stick as a player set it, written into the seeded profile before the game reads it. */
const STICK_SET = `(() => {
  const all = Object.keys(localStorage).filter((key) => key.startsWith('roomate.profile'));
  for (const key of all) {
    const profile = JSON.parse(localStorage.getItem(key));
    profile.settings.stickMode = ${JSON.stringify(flag('stick') ?? 'move')};
    localStorage.setItem(key, JSON.stringify(profile));
  }
})()`;

/** For a trial build that takes its lens from the address. */
const LENS = flag('lens') === undefined ? '' : `&lens=${String(flag('lens'))}`;

const DEG = Math.PI / 180;
/** Past this the game takes a held stick's direction from the lens again. */
const REAIM = Math.PI / 5;
const RUN_PX = 44;
/** Half out, he walks. */
const THUMB_PX = Number(flag('px') ?? (flag('pace') === 'walk' ? 24 : RUN_PX));
const THERE_M = 0.22;
/** Held a second with less than this to show for it, he is stopped. */
const STOPPED_M = 0.06;
const HELD_FRAMES = 32;
const LEG_FRAMES = 330;
const TURN_DEG = 6;
/** He or the lens set down somewhere else, not walked there. */
const SET_DOWN_M = 0.5;
const LENS_SET_DOWN_M = 3;

const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

const OBSTACLES = buildObstacles(FLAT_3B);
const WALLS = {
  arena: { minX: -99, maxX: 99, minZ: -99, maxZ: 99 },
  boxes: OBSTACLES.boxes.filter((box) => pieceOf(FLAT_3B, box) === undefined),
};

const beside = (x: number, z: number): string =>
  OBSTACLES.boxes
    .filter(
      (box) =>
        Math.hypot(
          Math.max(box.minX - x, x - box.maxX, 0),
          Math.max(box.minZ - z, z - box.maxZ, 0),
        ) <
        MOVEMENT.radius + 0.1,
    )
    .map((box) => pieceOf(FLAT_3B, box)?.id ?? 'a wall')
    .join(' and ') || 'nothing solid';

/** A thumb on the stick that steers by one of the two ways. */
class Thumb {
  private down = false;
  private held = 0;
  /** The stick's angle when the game last took its direction, and now. */
  private pressed = 0;
  private angle = 0;

  constructor(
    private readonly cdp: CDPSession,
    private readonly home: Spot,
    private readonly knowsTheRule: boolean,
  ) {}

  /** Which way it is pushed on the glass: 0 is up the picture. */
  get points(): number {
    return this.angle;
  }

  async push(aim: number, yaw: number, share: number, off: Spot = [0, 0]): Promise<void> {
    if (!this.down) {
      await this.touch('touchStart', this.home[0], this.home[1]);
      this.down = true;
      this.held = yaw;
      this.pressed = wrap(aim - yaw);
    }
    let angle = wrap(aim - (this.knowsTheRule ? this.held : yaw));
    if (this.knowsTheRule && Math.abs(wrap(angle - this.pressed)) > REAIM) {
      this.held = yaw;
      angle = wrap(aim - yaw);
      this.pressed = angle;
    }
    this.angle = angle;
    const px = THUMB_PX * share;
    await this.touch(
      'touchMove',
      this.home[0] - Math.sin(angle) * px + off[0],
      this.home[1] - Math.cos(angle) * px + off[1],
    );
  }

  /**
   * The lens may be on its way round in the very frame the stick is read, so
   * what it was held by is seen best in the way he goes, out on open floor.
   */
  learn(from: Now, to: Now): void {
    const gone = Math.hypot(to.x - from.x, to.z - from.z);
    if (!this.down || gone < 0.04 || gone > SET_DOWN_M) return;
    if (!isWalkable(to.x, to.z, MOVEMENT.radius + 0.12, OBSTACLES)) return;
    const off = wrap(Math.atan2(to.x - from.x, to.z - from.z) - this.angle - this.held);
    if (Math.abs(off) < REAIM) this.held += off * 0.5;
  }

  /** Straight to a spot this far out on the first push's line; behind the start when less than 0. */
  async slide(px: number): Promise<void> {
    await this.touch(
      'touchMove',
      this.home[0] - Math.sin(this.angle) * px,
      this.home[1] - Math.cos(this.angle) * px,
    );
  }

  /** The thumb where it is, moved by a hand's tremble and no more. */
  async tremble(dx: number, dy: number): Promise<void> {
    await this.touch('touchMove', this.at[0] + dx, this.at[1] + dy);
  }

  async lift(): Promise<void> {
    if (!this.down) return;
    this.down = false;
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  private at: Spot = [0, 0];
  private async touch(type: 'touchStart' | 'touchMove', x: number, y: number): Promise<void> {
    this.at = [x, y];
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y, id: 1 }] });
  }
}

const look = async (page: Page): Promise<Now> =>
  page.evaluate<Now>(
    "({ ...window.__steady.sample(), frames: window.__steady.frames, card: document.querySelector('[data-move-card]') !== null })",
  );

/** Lets the page draw this many frames, and no more. */
const pass = async (page: Page, frames: number): Promise<void> => {
  const to = (await look(page)).frames + frames;
  await page.evaluate(`window.__steady.gate = ${String(to)}`);
  await page.waitForFunction(`window.__steady.frames >= ${String(to)}`, undefined, {
    timeout: 90_000,
    polling: 10,
  });
};

/** Turning less than this in as many frames, the lens stands still. */
const STILL_DEG = 0.5;
const STILL_FRAMES = 20;

/**
 * Set down, he waits until the lens has done swinging in behind him. Walked
 * off in the middle of it, the same start told one thing on one run and
 * another on the next, by where the lens happened to be.
 */
async function settled(page: Page): Promise<string> {
  let was = await look(page);
  for (let waited = 0; waited < 300; waited += STILL_FRAMES) {
    await pass(page, STILL_FRAMES);
    const now = await look(page);
    const still = Math.abs(wrap(now.yaw - was.yaw)) < STILL_DEG * DEG;
    if (still && waited > 0) return `${(now.yaw / DEG).toFixed(0)} deg`;
    was = now;
  }
  return `${(was.yaw / DEG).toFixed(0)} deg, still turning,`;
}

const REST_WITHIN_DEG = 10;

/** A way round what stopped him, on open floor. */
function wayRound(from: Spot, to: Spot): readonly Spot[] {
  const STEP = 0.1;
  const cell = ([x, z]: Spot): Spot => [Math.round(x / STEP), Math.round(z / STEP)];
  const key = ([x, z]: Spot): string => `${String(x)},${String(z)}`;
  const [start, goal] = [cell(from), cell(to)];
  const cameBy = new Map<string, Spot | null>([[key(start), null]]);
  const queue: Spot[] = [start];
  for (let at = queue.shift(); at !== undefined; at = queue.shift()) {
    if (Math.abs(at[0] - goal[0]) + Math.abs(at[1] - goal[1]) <= 1) {
      const way: Spot[] = [];
      for (let one: Spot | null = at; one !== null; one = cameBy.get(key(one)) ?? null)
        way.unshift([one[0] * STEP, one[1] * STEP]);
      return way.filter((_, i) => i % 4 === 3 || i === way.length - 1);
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const next: Spot = [at[0] + dx, at[1] + dz];
      if (cameBy.has(key(next))) continue;
      if (!isWalkable(next[0] * STEP, next[1] * STEP, MOVEMENT.radius + 0.04, OBSTACLES)) continue;
      cameBy.set(key(next), at);
      queue.push(next);
    }
  }
  return [];
}

/** How far a spot is from the straight way between two others, in metres. */
function offTheWay([x, z]: Spot, [ax, az]: Spot, [bx, bz]: Spot): number {
  const [dx, dz] = [bx - ax, bz - az];
  const along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

const inSight = ([x, z]: Spot, [tx, tz]: Spot): boolean =>
  clearLine({ x, z }, { x: tx, z: tz }, MOVEMENT.radius * 0.7, WALLS);

type Went = 'there' | 'stopped' | 'slow' | 'cut off';

/** How far a resting thumb wanders each way: half a millimetre on a phone. */
const TREMBLE_PX = Number(flag('tremble') ?? '4');
/** A slow wander in a small square round where the thumb was put. */
const wander = (step: number): Spot => [
  TREMBLE_PX * Math.sin(step * 0.35),
  TREMBLE_PX * Math.sin(step * 0.23),
];
/** The render lock ends a page at 175 seconds; a walk tells what it has before that. */
const CUT_OFF_S = 150;

const HAND = flag('steer') === 'hand';
const BY_EYE = HAND || flag('steer') === 'thumb';
const TREMBLES = HAND || flag('tremble') !== undefined;
/** Going the wrong way by this much, or this far off the way, a hand pushes further. */
const ASTRAY_DEG = 40;
const ASTRAY_M = 0.5;
/** Come round to within this, it eases back. */
const ROUND_DEG = 15;
const SWING_DEG = 45;
/** The push out takes a tenth of a second, the easing back a third. */
const SWING_OUT_DEG = 15;
const SWING_BACK_DEG = 4.5;
/** He goes this far from where the thumb points in the picture: against it. */
const AGAINST_DEG = 45;

/** The hand's extra push, in degrees past where the place lies. */
class Swing {
  private side = 0;
  now = 0;

  /** What the eye has: him, him a moment before, and the straight way to the place. */
  see(at: Spot, before: Spot, from: Spot, to: Spot): number {
    const wants = Math.atan2(to[0] - at[0], to[1] - at[1]);
    const gone = Math.hypot(at[0] - before[0], at[1] - before[1]);
    if (gone > 0.08 && gone < SET_DOWN_M) {
      const error = wrap(wants - Math.atan2(at[0] - before[0], at[1] - before[1])) / DEG;
      const off = offTheWay(at, from, to) > ASTRAY_M;
      /* Come round, or gone past: either way the hand eases. */
      if (Math.abs(error) < ROUND_DEG || error * this.side < 0) this.side = 0;
      else if (this.side === 0 && (Math.abs(error) > ASTRAY_DEG || off))
        this.side = Math.sign(error);
    }
    const goal = this.side * SWING_DEG;
    const step = this.side === 0 ? SWING_BACK_DEG : SWING_OUT_DEG;
    this.now += Math.min(step, Math.max(-step, goal - this.now));
    return this.now * DEG;
  }
}

/** Frames he went, and those he went against the thumb. */
const felt = { frames: 0, against: 0, open: 0 };

/** Frames between what is on the glass and what the thumb does about it. A person's is about six. */
const LATE = Number(flag('late') ?? '6');

async function goTo(
  page: Page,
  thumb: Thumb,
  to: Spot,
  say: (line: string) => void,
): Promise<Went> {
  let mark = await look(page);
  const swing = new Swing();
  const from: Spot = [mark.x, mark.z];
  const began = mark.frames;
  let was = mark;
  let was2 = mark;
  const seen: Now[] = [mark];
  for (;;) {
    if (process.uptime() > CUT_OFF_S) return 'cut off';
    let he = await look(page);
    const gone = Math.hypot(he.x - was.x, he.z - was.z);
    if (he !== was && gone > 0.03 && gone < SET_DOWN_M) {
      felt.frames += 1;
      const went = Math.atan2(he.x - was.x, he.z - was.z);
      if (seen.length > 2 && Math.abs(wrap(went - thumb.points - was.yaw)) > AGAINST_DEG * DEG) {
        felt.against += 1;
        if (isWalkable(he.x, he.z, MOVEMENT.radius + 0.12, OBSTACLES)) felt.open += 1;
      }
    }
    thumb.learn(was, he);
    was = he;
    if (he.card) {
      /* A story's question: answered, as a player would, and on he goes. */
      await thumb.lift();
      await page.evaluate("document.querySelector('[data-move-card] button')?.click()");
      say('  a card came up and was answered');
      await pass(page, 60);
      he = await look(page);
      mark = he;
    }
    seen.push(he);
    const saw = seen[Math.max(0, seen.length - 1 - LATE)] ?? he;
    /* Out of sight of the place, a player makes for the door he can see. */
    const lost = HAND && !inSight([saw.x, saw.z], to);
    const aim = lost
      ? (wayRound([saw.x, saw.z], to)
          .filter((one) => inSight([saw.x, saw.z], one))
          .at(-1) ?? to)
      : to;
    const [dx, dz] = [aim[0] - saw.x, aim[1] - saw.z];
    const far = Math.hypot(to[0] - he.x, to[1] - he.z);
    if (far < THERE_M) return 'there';
    if (Math.hypot(he.x - mark.x, he.z - mark.z) > STOPPED_M) mark = he;
    else if (he.frames - mark.frames > HELD_FRAMES) {
      await thumb.lift();
      return 'stopped';
    }
    if (he.frames - began > LEG_FRAMES) return 'slow';
    const before = seen[Math.max(0, seen.length - 1 - LATE - 3)] ?? saw;
    const more = HAND
      ? swing.see([saw.x, saw.z], [before.x, before.z], lost ? [saw.x, saw.z] : from, aim)
      : 0;
    const share = Math.min(1, Math.max(0.6, far / 0.6));
    const off = TREMBLES ? wander(he.frames) : undefined;
    await thumb.push(Math.atan2(dx, dz) + more, saw.yaw, share, off);
    if (has('trace'))
      say(
        `    f ${String(he.frames)} at ${he.x.toFixed(2)},${he.z.toFixed(2)} went ${(Math.atan2(he.x - was2.x, he.z - was2.z) / DEG).toFixed(0)} by ${Math.hypot(he.x - was2.x, he.z - was2.z).toFixed(2)} wants ${(Math.atan2(dx, dz) / DEG).toFixed(0)} and ${swing.now.toFixed(0)} more, lens ${(he.yaw / DEG).toFixed(0)} to ${aim.map((one) => one.toFixed(2)).join(',')}`,
      );
    was2 = he;
    await pass(page, 1);
  }
}

const roomOf = ({ x, z }: { readonly x: number; readonly z: number }): string | undefined =>
  FLAT_3B.rooms.find(
    (room) =>
      x > room.x[0] + MOVEMENT.radius &&
      x < room.x[1] - MOVEMENT.radius &&
      z > room.z[0] + MOVEMENT.radius &&
      z < room.z[1] - MOVEMENT.radius,
  )?.id;
/** Walked through on the way to anywhere. */
const BETWEEN = ['hall', 'living', 'kitchen', 'corridor'];

/** The rooms he went into that the leg has no business in, once for each time. */
function wrongRooms(trace: readonly Frame[], spots: readonly Spot[]): readonly string[] {
  const right = new Set([...BETWEEN, ...spots.map(([x, z]) => roomOf({ x, z }))]);
  const wrong: string[] = [];
  let was: string | undefined;
  for (const at of trace) {
    const room = roomOf(at);
    if (room === undefined) continue;
    if (room !== was && !right.has(room)) wrong.push(room);
    was = room;
  }
  return wrong;
}

/** The furthest he was from the leg's own way, in metres. */
const furthestOff = (trace: readonly Frame[], spots: readonly Spot[]): number =>
  Math.max(
    0,
    ...trace.map(({ x, z }) =>
      Math.min(...spots.slice(1).map((to, i) => offTheWay([x, z], spots[i] ?? to, to))),
    ),
  );

const turned = (a: Frame, b: Frame): number => Math.abs(wrap(b.yaw - a.yaw)) / DEG;
const hidden = (at: Frame): boolean =>
  !clearLine({ x: at.x, z: at.z }, { x: at.lx, z: at.lz }, 0.02, WALLS);

/** What the lens did, in all and at each door he came by. */
function report(leg: string, trace: readonly Frame[], out: string, say: (line: string) => void) {
  const steps = trace.slice(1).flatMap((at, i) => {
    const was = trace[i];
    if (was === undefined || Math.hypot(at.x - was.x, at.z - was.z) > SET_DOWN_M) return [];
    const moved = Math.hypot(at.lx - was.lx, at.ly - was.ly, at.lz - was.lz);
    if (moved > LENS_SET_DOWN_M) return [];
    return [{ frame: i + 1, at, moved, turn: turned(was, at), behind: hidden(at) }];
  });
  const line = (name: string, some: typeof steps): void => {
    if (some.length === 0) return;
    const most = (pick: (one: (typeof steps)[number]) => number): number =>
      Math.max(...some.map(pick));
    say(
      `  ${name}: ${String(some.length)} frames, largest turn ${most(({ turn }) => turn).toFixed(1)} deg, ` +
        `lens step ${most(({ moved }) => moved).toFixed(2)} m, over ${String(TURN_DEG)} deg ${String(some.filter(({ turn }) => turn > TURN_DEG + 0.05).length)}, ` +
        `behind a wall ${String(some.filter(({ behind }) => behind).length)}, out of the picture ${String(some.filter(({ at }) => at.edge > 1).length)}`,
    );
  };
  line('the whole leg', steps);
  for (const door of doorwaysOf(FLAT_3B))
    line(
      `door ${door.wall} ${door.x.toFixed(1)},${door.z.toFixed(1)}`,
      steps.filter(({ at }) => Math.hypot(at.x - door.x, at.z - door.z) < 1),
    );
  for (const { frame, at, moved, turn } of steps)
    if (turn > TURN_DEG + 0.05)
      appendFileSync(
        `${out}/turns.csv`,
        `${leg},${String(frame)},${at.x.toFixed(2)},${at.z.toFixed(2)},${turn.toFixed(1)},${moved.toFixed(2)},${Math.hypot(at.lx - at.x, at.lz - at.z).toFixed(2)},${at.edge.toFixed(2)}\n`,
      );
}

/** His way is judged over a third of a second, once he has had as long to come round. */
const OVER_FRAMES = 10;
const LINE_DEG = 10;

/** Presses once, holds through the turn, and tells how far off his first line he was led. */
async function hold(page: Page, thumb: Thumb, drifts: boolean, say: (line: string) => void) {
  for (const [name, from, facing, to] of HOLDS.slice(0, has('first') ? 1 : 9)) {
    await page.evaluate(
      `window.__roomatePlace(${String(from[0])}, ${String(from[1])}, ${String(facing)})`,
    );
    await pass(page, 45);
    await page.evaluate('window.__steady.trace.length = 0');
    const start = await look(page);
    const aim = Math.atan2(to[0] - start.x, to[1] - start.z);
    await thumb.push(aim, start.yaw, 1);
    const full = Math.hypot(to[0] - start.x, to[1] - start.z);
    let [x, y, step] = [0, 0, 0];
    let mark = start;
    let prev = start;
    for (;;) {
      const he = await look(page);
      if (has('trace'))
        say(
          `    h ${String(he.frames)} at ${he.x.toFixed(2)},${he.z.toFixed(2)} aim ${(aim / DEG).toFixed(0)} went ${(Math.atan2(he.x - prev.x, he.z - prev.z) / DEG).toFixed(0)} lens ${(he.yaw / DEG).toFixed(0)} thumb off ${x.toFixed(1)},${y.toFixed(1)}`,
        );
      prev = he;
      if (he.card || Math.hypot(he.x - start.x, he.z - start.z) > full) break;
      if (Math.hypot(he.x - mark.x, he.z - mark.z) > STOPPED_M) mark = he;
      else if (he.frames - mark.frames > HELD_FRAMES) break;
      if (drifts) {
        step += 1;
        const [nx, ny] = wander(step);
        await thumb.tremble(nx - x, ny - y);
        [x, y] = [nx, ny];
      }
      await pass(page, 1);
    }
    await thumb.lift();
    const trace = await page.evaluate<Frame[]>('window.__steady.trace');
    const first = trace[0];
    const last = trace.at(-1);
    if (first === undefined || last === undefined) continue;
    let led = 0;
    let far = 0;
    trace.slice(1).forEach((at, i) => {
      const was = trace[i];
      const gone = was === undefined ? 0 : Math.hypot(at.x - was.x, at.z - was.z);
      const off = (at.x - first.x) * Math.cos(aim) - (at.z - first.z) * Math.sin(aim);
      if (Math.abs(off) > Math.abs(far)) far = off;
      if (was === undefined || gone < 0.05 || gone > SET_DOWN_M) return;
      led = Math.max(led, Math.abs(wrap(Math.atan2(at.x - was.x, at.z - was.z) - aim)) / DEG);
    });
    const lens = Math.abs(wrap(last.yaw - first.yaw)) / DEG;
    const way = trace.slice(2 * OVER_FRAMES).flatMap((at, i) => {
      const was = trace[i + OVER_FRAMES];
      if (was === undefined || Math.hypot(at.x - was.x, at.z - was.z) < 0.4) return [];
      return [Math.abs(wrap(Math.atan2(at.x - was.x, at.z - was.z) - aim)) / DEG];
    });
    const widest = Math.max(0, ...way);
    const there = Math.hypot(last.x - first.x, last.z - first.z) > full - 0.5;
    say(
      `${widest <= LINE_DEG && there ? 'PASS' : 'FAIL'} a thumb held ${drifts ? `trembling ${String(TREMBLE_PX)} px` : 'still'}, ${name}: ` +
        `his line within ${widest.toFixed(1)} deg while the lens came round ${lens.toFixed(0)}`,
    );
    say(
      `  ${name}: ${Math.hypot(last.x - first.x, last.z - first.z).toFixed(1)} m, the lens came round ${lens.toFixed(0)} deg, ` +
        `he was led off by at most ${led.toFixed(1)} deg and ${Math.abs(far).toFixed(2)} m; ended ${last.x.toFixed(2)}, ${last.z.toFixed(2)} by ${beside(last.x, last.z)}`,
    );
  }
}

/** Frames until he goes the other way: a third of a second is at once. */
const AT_ONCE_FRAMES = 10;

/**
 * What a stick that follows must not lose. Far past the rim and part of the
 * way back is the other side of a centre that came along; and a thumb put
 * straight to the other side turns him whatever the centre did.
 */
async function turns(page: Page, say: (line: string) => void, fresh: () => Thumb) {
  const tries = [
    ['far past the rim (120 px) and back to 40', [44, 70, 95, 120], [100, 80, 60, 40]],
    ['a full reversal, 44 px to the other side', [44], [-44]],
    ['a full reversal inside the rim, 30 px', [30], [-30]],
  ] as const;
  for (const [name, out, back] of tries) {
    await page.evaluate('window.__roomatePlace(6.4, 5.5, 1.57)');
    await pass(page, 45);
    const thumb = fresh();
    const start = await look(page);
    await thumb.push(Math.PI / 2, start.yaw, 1);
    for (const px of out) {
      await thumb.slide(px);
      await pass(page, 2);
    }
    await pass(page, 14);
    const before = await look(page);
    for (const px of back) {
      await thumb.slide(px);
      await pass(page, 1);
    }
    let was = await look(page);
    let frames = 0;
    for (; frames < 45; frames += 1) {
      await pass(page, 1);
      const he = await look(page);
      if (he.x - was.x < -0.03) break;
      was = he;
    }
    const lens = Math.abs(wrap(was.yaw - start.yaw)) / DEG;
    say(
      `${frames <= AT_ONCE_FRAMES ? 'PASS' : 'FAIL'} ${name}: ` +
        `${frames < 45 ? `went the other way ${String(frames)} frames after` : 'never went the other way'}, ` +
        `having gone ${(before.x - start.x).toFixed(1)} m out; the lens turned ${lens.toFixed(0)} deg`,
    );
    await thumb.lift();
    await pass(page, 20);
  }
}

/** The bar: 150 frames for the bathroom leg's 13 m, and as many for each metre of any other. */
const FRAMES_A_METRE = 11.6;
const OFF_BAR_M = 0.5;
/** Aimed straight at a place with a sofa between: to get there is the bar, and neither frames nor line. */
const ROUND_SOMETHING: ReadonlySet<string> = new Set(['bathroom-home']);
const AGAINST_BAR = 2;

async function walkLeg(name: string, url: string, out: string): Promise<void> {
  const [start, ...stops] = LEGS[name] ?? [];
  if (start === undefined) throw new Error(`No leg called ${name}: ${Object.keys(LEGS).join(' ')}`);
  const say = (line: string): void => {
    console.log(line);
    appendFileSync(`${out}/walk.log`, `${line}\n`);
  };
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: has('sideways') ? { width: 844, height: 390 } : { width: 390, height: 700 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 0.5,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      say(`  ERROR ${error.message}`);
    });
    for (const script of [ROOTS, STEADY, seedScript('medium'), STICK_SET])
      await page.addInitScript(script);
    await page.goto(`${url}/?debug=1&hour=${flag('hour') ?? '13'}${LENS}#play`);
    await page.waitForFunction(
      'window.__roomatePerf?.x > 0 && !document.querySelector(\'[data-testid="flat-curtain"],[data-testid="scene-loading"],[data-testid="front-loading"]\')',
      undefined,
      { timeout: 90_000 },
    );
    await page.evaluate(SAMPLE);
    await page.evaluate('window.__steady.start()');
    const aside = Number(flag('aside') ?? '0');
    const swing = Number(flag('swing') ?? '0') * DEG;
    const place = (facing: number): Promise<unknown> =>
      page.evaluate(
        `window.__roomatePlace(${String(start[0])}, ${String(start[1] + aside)}, ${String(facing)})`,
      );
    const put = await look(page);
    say(`the game put him at ${put.x.toFixed(2)}, ${put.z.toFixed(2)}`);
    if (Math.hypot(put.x - start[0], put.z - start[1] - aside) > 0.02 || swing !== 0)
      await place(1.57 + swing);
    let stood = await settled(page);
    const wanted = flag('rest');
    if (wanted !== undefined) {
      /* By the front door the lens has several places to rest: a finger drags it to this one, as a player's would. */
      const offBy = async (): Promise<number> =>
        wrap(Number(wanted) * DEG - (await look(page)).yaw) / DEG;
      const finger = await context.newCDPSession(page);
      let perPx = 0.3;
      for (
        let tries = 0;
        tries < 6 && (tries === 0 || Math.abs(await offBy()) >= REST_WITHIN_DEG);
        tries += 1
      ) {
        const before = await offBy();
        /* Always dragged off it first, so that a lens that stood there by itself is no other case. */
        const px = tries === 0 ? 120 : Math.max(-150, Math.min(150, -before / perPx));
        const touch = (
          type: 'touchStart' | 'touchMove' | 'touchEnd',
          x: number,
        ): Promise<unknown> =>
          finger.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x, y: 260, id: 2 }],
          });
        await touch('touchStart', 195 - px / 2);
        for (let step = 1; step <= 10; step += 1) {
          await touch('touchMove', 195 - px / 2 + (px * step) / 10);
          await pass(page, 1);
        }
        await touch('touchEnd', 0);
        stood = await settled(page);
        const came = wrap((before - (await offBy())) * DEG) / DEG;
        if (Math.abs(came / px) > 0.05) perPx = -came / px;
        say(`  dragged ${px.toFixed(0)} px, the lens rests at ${stood}`);
      }
      if (Math.abs(await offBy()) >= REST_WITHIN_DEG)
        throw new Error(`the lens would not rest at ${wanted}, but at ${stood}`);
    }
    if (swing !== 0) {
      /* The lens is behind the way he faced; he turns and is off before it has come round. */
      await place(1.57);
      await pass(page, 2);
      stood = `${((await look(page)).yaw / DEG).toFixed(0)} deg, on its way round,`;
    }
    say(`the lens stood at ${stood} when he set off`);
    await page.evaluate('window.__steady.trace.length = 0');

    const pad = await page.locator('[data-testid="joystick"]').boundingBox();
    if (pad === null) throw new Error('no stick on the glass');
    const mode = await page.locator('[data-testid="joystick"]').getAttribute('data-mode');
    /* A fixed stick has a middle of its own, and a push is measured from it. */
    const own =
      mode === 'fixed' ? await page.locator('[data-testid="joystick-pad"]').boundingBox() : null;
    if (flag('stick') !== undefined && mode !== flag('stick'))
      throw new Error(`the stick is ${String(mode)}, not ${String(flag('stick'))}`);
    say(
      `the stick on the glass says ${String(mode)}; the thumb ${String(THUMB_PX)} px out${LENS.replace('&', '; ')}`,
    );
    const at: Spot =
      own === null
        ? [pad.x + Math.min(66, pad.width / 2), pad.y + pad.height - 66]
        : [own.x + own.width / 2, own.y + own.height / 2];
    const cdp = await context.newCDPSession(page);
    const thumb = new Thumb(cdp, at, !BY_EYE);
    if (has('turns')) {
      /* Room below and to the side for a thumb that goes far out either way. */
      const middle: Spot = own === null ? [Math.max(at[0], 150), at[1] - 90] : at;
      await turns(page, say, () => new Thumb(cdp, middle, false));
      return;
    }
    const held = flag('hold');
    if (held !== undefined) {
      say(`a thumb held ${held}`);
      await hold(page, thumb, held === 'drift', say);
      return;
    }
    say(`${name}, steering by the ${flag('steer') ?? 'rule'}, ${aside.toFixed(2)} m aside`);
    for (const stop of stops) {
      const went = await goTo(page, thumb, stop, say);
      if (went === 'there') continue;
      if (went === 'cut off') break;
      const he = await look(page);
      say(
        `  ${went === 'stopped' ? 'STOPPED' : 'not there in time'} at ${he.x.toFixed(2)}, ${he.z.toFixed(2)} on his way to ${stop.join(', ')}: ${beside(he.x, he.z)}`,
      );
      await page.screenshot({
        path: `${out}/${name}-${he.x.toFixed(1)}-${he.z.toFixed(1)}.jpg`,
        type: 'jpeg',
      });
      for (const step of wayRound([he.x, he.z], stop)) await goTo(page, thumb, step, say);
    }
    await thumb.lift();
    const trace = await page.evaluate<Frame[]>('window.__steady.trace');
    const wrong = wrongRooms(trace, [start, ...stops]);
    const end = trace.at(-1);
    const goal = stops.at(-1);
    const home =
      end !== undefined && goal !== undefined && Math.hypot(end.x - goal[0], end.z - goal[1]) < 1;
    const metres = stops.reduce((sum, [x, z], i) => {
      const [fx, fz] = i === 0 ? start : (stops[i - 1] ?? start);
      return sum + Math.hypot(x - fx, z - fz);
    }, 0);
    const most = Math.round(metres * FRAMES_A_METRE);
    const off = furthestOff(trace, [start, ...stops]);
    const bar: readonly (readonly [string, boolean])[] = [
      ['did not get there', home],
      [`wrong room ${wrong.join(', ')}`, wrong.length === 0],
      ...(ROUND_SOMETHING.has(name)
        ? []
        : ([
            [`over ${String(most)} frames`, trace.length <= most],
            [`over ${String(OFF_BAR_M)} m off the way`, off < OFF_BAR_M],
          ] as const)),
      [`over ${String(AGAINST_BAR)} against on open floor`, felt.open <= AGAINST_BAR],
    ];
    const failed = bar.filter(([, held]) => !held).map(([what]) => what);
    say(
      `${failed.length === 0 ? 'PASS' : `FAIL (${failed.join('; ')})`} ${name}, ${flag('steer') ?? 'rule'}, from ${aside.toFixed(2)} m aside: ` +
        `${String(trace.length)} frames, at most ${off.toFixed(2)} m off the way, ` +
        `${String(felt.against)} of ${String(felt.frames)} against the thumb, ${String(felt.open)} on open floor` +
        `${process.uptime() > CUT_OFF_S ? '; cut off by the page' : ''}`,
    );
    report(name, trace, out, say);
  } finally {
    await browser.close();
  }
}

const out = flag('out') ?? '/tmp/walk-stick';
const url = flag('base-url');
if (url === undefined) throw new Error('--base-url: where the build to walk is served');
mkdirSync(out, { recursive: true });
/** Every thumb a new stick or lens has to pass before anybody plays with it. */
const WALKED_BY_HAND: readonly (readonly string[])[] = [
  ...['-0.15', '0', '0.05'].map((aside) => ['--leg', 'bathroom-from-home', '--aside', aside]),
  ...['-0.15', '0'].map((aside) => ['--leg', 'bathroom-home', '--aside', aside]),
  /* The hard one: by the front door with the lens looking at his face, so it comes half round in the hall. */
  ['--leg', 'bathroom', '--aside', '-0.15', '--rest', '-95'],
];
const THUMBS: readonly (readonly string[])[] = [
  ['--hold', 'still', '--first'],
  ['--hold', 'drift', '--first', '--tremble', '4'],
  ['--hold', 'drift', '--first', '--tremble', '6'],
  ['--turns'],
  ...WALKED_BY_HAND.map((walk) => ['--steer', 'hand', ...walk]),
];

/** A page of its own for each, under the render lock, so that none is cut off by it. */
function each(jobs: readonly (readonly string[])[]): void {
  for (const job of jobs) {
    const again = [...process.argv.slice(1).filter((one) => one !== '--thumbs'), ...job];
    const done = spawnSync('render', ['pnpm', 'exec', 'tsx', ...again], { stdio: 'inherit' });
    if (done.status !== 0) {
      const line = `FAIL ${job.join(' ')}: not finished (${String(done.status)})`;
      console.log(line);
      appendFileSync(`${out}/walk.log`, `${line}\n`);
    }
  }
}

const leg = flag('leg') ?? (flag('hold') === undefined && !has('turns') ? undefined : 'kitchen');
if (leg !== undefined) await walkLeg(leg, url, out);
else if (has('thumbs')) each(THUMBS);
else each(Object.keys(LEGS).map((name) => ['--leg', name]));
