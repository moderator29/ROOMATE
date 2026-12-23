/**
 * Walks flat 3B by the stick on the glass, front door to every room and back,
 * and says where he is stopped dead and what the lens does on the way.
 *
 *   pnpm rooms:walk --base-url http://localhost:4173 --out /tmp/walk
 *   pnpm rooms:walk ... --steer thumb        corrects a little, as a player does
 *   pnpm rooms:walk ... --leg kitchen        one leg only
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
/** Each leg from where it starts; one that starts elsewhere has him set down there. */
const LEGS: Readonly<Record<string, readonly Spot[]>> = {
  kitchen: [FRONT, [9.2, 3.2], [10.4, 2.2]],
  'kitchen-home': [[10.4, 2.2], [9, 4.5], [9, 5.5], [2.38, 5.5], [2.38, 4.4], FRONT],
  'bedroom-b': [FRONT, [5.86, 4.5], [5.86, 6.5], [5.8, 7.2]],
  'bedroom-b-home': [[5.86, 6.9], [5.86, 5.5], [2.38, 5.5], [2.38, 4.5], FRONT],
  bathroom: [FRONT, [2.38, 4.6], [2.38, 5.5], [10.64, 5.5], [10.6, 6.9]],
  'bathroom-home': [[10.6, 6.9], [10.64, 5.5], [5.86, 5.5], [5.86, 4.5], FRONT],
  study: [FRONT, [2.38, 4.6], [2.38, 5.5], [12.9, 5.5], [12.9, 4.4]],
  terrace: [
    [12.9, 4.4],
    [13.4, 2.6],
    [15, 2.5],
    [16.4, 2.4],
  ],
  'terrace-home': [
    [16.4, 2.4],
    [15, 2.5],
    [12.9, 4.4],
    [12.9, 5.5],
  ],
  balcony: [FRONT, [5.86, 4.6], [5.86, 5.5], [8.25, 5.5], [8.25, 7.2]],
  'balcony-home': [[8.25, 7.2], [8.25, 5.5], [9, 5.4], [9, 4.4], FRONT],
  'bedroom-c': [
    [2.38, 5.5],
    [12.9, 5.5],
    [12.9, 6.5],
    [13.7, 6.8],
  ],
  dressing: [
    [13.7, 6.8],
    [14.4, 7.63],
    [15.4, 7.63],
    [16.4, 6.6],
  ],
  'dressing-home': [
    [16.4, 6.6],
    [15.4, 7.63],
    [14.4, 7.63],
    [13.6, 6.6],
    [12.9, 5.5],
  ],
  'bedroom-a': [FRONT, [2.38, 4.6], [2.38, 6.5], [2.4, 7.5], [2.38, 6.4], [2.38, 4.5], FRONT],
};

const STEADY = `(() => {
  const raf = window.requestAnimationFrame.bind(window);
  const now = performance.now.bind(performance), date = Date.now.bind(Date);
  let on = false, at = 0, from = 0, day = 0, drawn = -1;
  const w = window.__steady = { frames: 0, trace: [], sample: null, start() { on = true; at = from = now(); day = date(); } };
  window.requestAnimationFrame = (call) => raf((t) => {
    if (!on) { call(t); return; }
    const first = t !== drawn;
    if (first) { drawn = t; at += 1000 / 30; w.frames += 1; }
    call(at);
    if (first && w.sample) Promise.resolve().then(() => w.trace.push(w.sample()));
  });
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

const DEG = Math.PI / 180;
/** Past this the game takes a held stick's direction from the lens again. */
const REAIM = Math.PI / 5;
const THUMB_PX = 34;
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

  async push(aim: number, yaw: number, share: number): Promise<void> {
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
      this.home[0] - Math.sin(angle) * px,
      this.home[1] - Math.cos(angle) * px,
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

  async lift(): Promise<void> {
    if (!this.down) return;
    this.down = false;
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  private async touch(type: 'touchStart' | 'touchMove', x: number, y: number): Promise<void> {
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y, id: 1 }] });
  }
}

const look = async (page: Page): Promise<Now> =>
  page.evaluate<Now>(
    "({ ...window.__steady.sample(), frames: window.__steady.frames, card: document.querySelector('[data-move-card]') !== null })",
  );

const pass = async (page: Page, frames: number): Promise<void> => {
  await page.waitForFunction(
    `window.__steady.frames >= ${String((await look(page)).frames + frames)}`,
    undefined,
    { timeout: 60_000 },
  );
};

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

type Went = 'there' | 'stopped' | 'slow';

async function goTo(
  page: Page,
  thumb: Thumb,
  to: Spot,
  say: (line: string) => void,
): Promise<Went> {
  let mark = await look(page);
  const began = mark.frames;
  let was = mark;
  for (;;) {
    let he = await look(page);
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
    const [dx, dz] = [to[0] - he.x, to[1] - he.z];
    const far = Math.hypot(dx, dz);
    if (far < THERE_M) return 'there';
    if (Math.hypot(he.x - mark.x, he.z - mark.z) > STOPPED_M) mark = he;
    else if (he.frames - mark.frames > HELD_FRAMES) {
      await thumb.lift();
      return 'stopped';
    }
    if (he.frames - began > LEG_FRAMES) return 'slow';
    await thumb.push(Math.atan2(dx, dz), he.yaw, Math.min(1, Math.max(0.6, far / 0.6)));
    await page.waitForFunction(`window.__steady.frames > ${String(he.frames)}`);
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
    for (const script of [ROOTS, STEADY, seedScript('medium')]) await page.addInitScript(script);
    await page.goto(`${url}/?debug=1&hour=${flag('hour') ?? '13'}#play`);
    await page.waitForFunction(
      'window.__roomatePerf?.x > 0 && !document.querySelector(\'[data-testid="flat-curtain"],[data-testid="scene-loading"],[data-testid="front-loading"]\')',
      undefined,
      { timeout: 90_000 },
    );
    await page.evaluate(SAMPLE);
    await page.evaluate('window.__steady.start()');
    await page.evaluate(`window.__roomatePlace(${String(start[0])}, ${String(start[1])}, 1.57)`);
    await pass(page, 30);
    await page.evaluate('window.__steady.trace.length = 0');

    const pad = await page.locator('[data-testid="joystick"]').boundingBox();
    if (pad === null) throw new Error('no stick on the glass');
    const thumb = new Thumb(
      await context.newCDPSession(page),
      [pad.x + Math.min(66, pad.width / 2), pad.y + pad.height - 66],
      flag('steer') !== 'thumb',
    );
    say(`${name}, steering by the ${flag('steer') === 'thumb' ? 'thumb' : 'rule'}`);
    for (const stop of stops) {
      const went = await goTo(page, thumb, stop, say);
      if (went === 'there') continue;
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
    say(`  wrong rooms: ${wrong.length === 0 ? 'none' : wrong.join(', ')}`);
    report(name, trace, out, say);
  } finally {
    await browser.close();
  }
}

const out = flag('out') ?? '/tmp/walk-stick';
const url = flag('base-url');
if (url === undefined) throw new Error('--base-url: where the build to walk is served');
mkdirSync(out, { recursive: true });
const leg = flag('leg');
if (leg !== undefined) await walkLeg(leg, url, out);
else
  for (const name of Object.keys(LEGS)) {
    const again = [...process.argv.slice(1), '--leg', name];
    const done = spawnSync('render', ['pnpm', 'exec', 'tsx', ...again], { stdio: 'inherit' });
    if (done.status !== 0) console.log(`${name}: not finished (${String(done.status)})`);
  }
