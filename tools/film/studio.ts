/**
 * A browser that films: opens a place once, lets it load small and unseen,
 * and then draws exactly the frames that are kept.
 *
 * What makes it quick: loading and lead-up frames run at 320 by 180 with the
 * draw calls dropped (`blind.ts`); a place stays open for every shot that
 * uses it; a picture of the canvas alone is read in the same breath it was
 * drawn, and only a shot with the page's HTML goes through the compositor.
 * Software GL, offline: nothing here says anything about a frame rate.
 */

import { existsSync } from 'node:fs';
import { chromium, type Browser, type CDPSession, type Page } from '@playwright/test';
import type { WorldMove } from '../../packages/content/src/film/worldTour.ts';
import type { StillSpec } from '../../apps/client/src/stills/stillStage.ts';
import { blindDraws } from './blind.ts';
import { takeClock } from './clock.ts';
import { handScript, Hands } from './hands.ts';
import { playerScript } from './player.ts';
import { FPS, placeOf, type FilmShot } from './shot.ts';

/** The picture, in pixels. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** A shot with its functions already worked out, so it can wait in a file. */
export interface PlainShot extends Omit<FilmShot, 'at' | 'upright'> {
  /** What the stage holds at each frame, for an `acted` shot. */
  readonly specs?: readonly StillSpec[];
}

/** Turns a shot into plain data for one framing. */
export function plain(shot: FilmShot, upright: boolean): PlainShot {
  /* What is said and heard over it is laid on at the join: the picture is the same without. */
  const { at, upright: other, captions: _, sounds: __, ...rest } = shot;
  const lens = upright ? (other?.move ?? rest.move) : rest.move;
  const stand = upright ? (other?.at ?? at) : at;
  const frames = Math.round(shot.seconds * FPS);
  return {
    ...rest,
    ...(lens === undefined ? {} : { move: lens }),
    ...(stand === undefined
      ? {}
      : { specs: Array.from({ length: frames + 1 }, (_, i) => stand(i / FPS)) }),
  };
}

/** A staged face in shares of the frame; `r` is a share of its height. */
export interface Face {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

type Stage = typeof globalThis & {
  __filmStep?: (ms: number) => void;
  __filmBlind?: boolean;
  __filmReal?: () => number;
  __filmNow?: () => number;
  /** The browser's own animation frame, under the one the film has taken over. */
  __filmPaint?: (call: () => void) => number;
  __filmSeed?: (from: number) => void;
  roomateWorldStart?: (atSeconds?: number) => void;
  roomateWorldShot?: (shot: object) => void;
  roomateWorldCovered?: () => boolean;
  roomateFilmStart?: (fromMs?: number) => void;
  /** The game's own count behind `debug=1`: how far along its world is. */
  __roomatePerf?: {
    readonly worldStage?: string;
    readonly nearFadeMin?: number;
    readonly cyclists?: readonly { readonly x: number; readonly z: number }[];
  };
  roomateFilm?: { readonly fps?: number; go: (frame: number) => void; busy: () => boolean };
  roomateStill?: {
    set: (spec: StillSpec) => void;
    world: () => string;
    tally: () => { readonly cast: number };
    faces?: () => Face[];
    find?: () => {
      readonly heads: readonly { readonly name: string; readonly head: readonly number[] }[];
      readonly eye: readonly number[];
      readonly toward: readonly number[];
    };
  };
};

const SMALL = { width: 320, height: 180 } as const;
/** The same for a page whose interface is filmed: small, but held the way it is played. */
const smallOf = (full: Size): Size => {
  const k = 360 / Math.max(full.width, full.height);
  return { width: Math.round(full.width * k), height: Math.round(full.height * k) };
};
const FRAME_MS = 1000 / FPS;
/** A place that has worked this long and is not ready never will be. */
const LONGEST_LOAD_MS = 240_000;
/** Steps with nothing asked for and no word of a world: there is none. */
const WORLDLESS = 80;
/** While a place loads, time runs in longer steps. */
const LOAD_MS = 60;
/**
 * While the game tries its shaders out it lets more in at once the sooner a
 * draw is done (`perf/firstUse.ts`), by this clock. In long steps every draw
 * looks slow, and it goes on one shader at a time until nobody waits.
 */
const SHADERS_MS = 10;
/** Unseen time runs in steps of this many frames, under the tenth of a second the game takes in one go. */
const STRIDE = 2;
/**
 * A shot starts on a round moment of the page's clock, in milliseconds, and
 * with the same chance each time: how long a place took to load must not
 * decide where its cars are, or a take could not be taken up again. A machine
 * with one film on it seldom stops a take, and may ask for a nearer moment:
 * `FILM_ROUND_MS=2000` saves some twenty seconds a shot.
 */
const ROUND_MS = Number(process.env['FILM_ROUND_MS'] ?? 20_000);
/** For a still nobody joins to anything, a nearer one will do. */
const ROUND_STILL_MS = 2_000;
/** Frames really drawn before a kept one, at its own size: shaders are built and trails are laid. */
const SIGHTED = 3;
/**
 * The same for a take. At full size nearer copies of bodies come in for the
 * far ones, eased over a few frames, and the picture's brightness settles.
 */
const SETTLED = 8;
/** Steps a shot waits for its cyclist: two minutes of the street. */
const LONGEST_MEET = 1440;
const JPEG = 95;
/** A body drawn less solid than this has been faded for standing near the lens. */
const WHOLE = 0.99;
const HIDE_HTML =
  'body *:not(:has(canvas)):not(canvas) { visibility: hidden !important; } html, body, body * { background-color: transparent !important; }';

/* This machine has no game server: the chip that says nobody was found is about it, not about the game. */
const NO_SERVER = '[data-testid="net-here"] { display: none !important; }';

const CHROME = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  '--force-color-profile=srgb',
];

export interface Times {
  /** Seconds from asking for the place to it being ready; 0 when it was open already. */
  load: number;
  /** Seconds from there to the first kept frame. */
  lead: number;
  /** Seconds a kept frame, each, its unseen frames and its capture in it. */
  frames: number[];
  /** Of those, the seconds taking the picture off the page. */
  capture: number[];
}

/** What a page says about itself while it loads; null for what it does not have. */
interface Said {
  readonly canvas: boolean;
  readonly covered: boolean | null;
  readonly film: boolean | null;
  readonly world: string | null;
  readonly cast: number | null;
}

interface Place {
  readonly key: string;
  readonly page: Page;
  readonly cdp: CDPSession;
  readonly problems: Set<string>;
  readonly inFlight: { count: number };
}

export type Kind = 'png' | 'jpeg';

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

export class Studio {
  private browser: Browser | null = null;
  private place: Place | null = null;
  times: Times = { load: 0, lead: 0, frames: [], capture: [] };
  private readonly url: string;
  private readonly breathe: (long?: boolean) => Promise<void>;

  /**
   * `breathe` is called between frames, so a turn on the render lock can be
   * handed on; with `true` before a piece of work that may be long.
   */
  constructor(url: string, breathe: (long?: boolean) => Promise<void> = () => Promise.resolve()) {
    this.url = url;
    this.breathe = breathe;
  }

  async close(): Promise<void> {
    await this.browser?.close().catch(() => undefined);
    this.browser = null;
    this.place = null;
  }

  /** Where the staged faces are in the frame just drawn. */
  async faces(): Promise<readonly Face[]> {
    return (
      (await this.place?.page.evaluate(
        () => (globalThis as Stage).roomateStill?.faces?.() ?? [],
      )) ?? []
    );
  }

  /** Where the page's lens stands and looks, and whose heads are near it: for staging a shot there. */
  async found(): Promise<string> {
    return (
      (await this.place?.page.evaluate(() => {
        const found = (globalThis as Stage).roomateStill?.find?.();
        if (found === undefined) return '';
        const short = (v: readonly number[]): string => v.map((n) => n.toFixed(2)).join(', ');
        const heads = found.heads.map(({ name, head }) => `${name} (${short(head)})`).join('; ');
        return `eye ${short(found.eye)} toward ${short(found.toward)} heads ${heads}`;
      })) ?? ''
    );
  }

  /** What went wrong in the page, for the log. */
  problems(): readonly string[] {
    return [...(this.place?.problems ?? [])];
  }

  /**
   * Films `frames` (ascending, 24 a second) of one shot and hands over each
   * picture. Everything before a wanted frame is run unseen, so a take can
   * be taken up again part way.
   */
  async film(
    shot: PlainShot,
    size: Size,
    frames: readonly number[],
    kind: Kind,
    keep: (frame: number, picture: Buffer) => Promise<void> | void,
    /** Unseen frames one at a time, exactly as if they were drawn: for a take taken up again. */
    exact = false,
  ): Promise<void> {
    this.times = { load: 0, lead: 0, frames: [], capture: [] };
    const html = shot.html ?? shot.stage === 'play';
    const play = shot.stage === 'play';
    const across = play ? (shot.across ?? (size.height > size.width ? 432 : 960)) : size.width;
    const dpr = size.width / across;
    const full = { width: across, height: Math.ceil(size.height / dpr - 1e-6) };
    const place = await this.open(shot, dpr, html, full);
    const { page } = place;
    const ready = Date.now();
    await page.setViewportSize(html ? smallOf(full) : SMALL);
    const sighted = exact ? SETTLED : SIGHTED;
    let large = html || frames[0] === 0;
    await this.begin(place, shot, exact ? ROUND_MS : ROUND_STILL_MS, sighted, async () => {
      if (!large) return;
      /* The interface lays itself out for the size it is played at, so a hand finds its button. */
      await this.resize(place, shot, 0, full, size);
      if (html) for (let i = 0; i < 12; i += 1) await this.step(place, shot, 0, 1, true);
    });
    const hands = new Hands(page, place.cdp, shot.hands ?? [], full, exact);
    const total = Math.round(shot.seconds * FPS);
    let next = 0;
    for (const wanted of frames) {
      if (wanted > total) throw new Error(`${shot.id} has ${String(total)} frames`);
      const from = Date.now();
      while (next < wanted) {
        const unseen = wanted - sighted - next;
        /* A hand lands on its own frame; without one the unseen stretch takes longer strides. */
        const long = !exact && unseen > 0 && !hands.busy(next / FPS, (next + STRIDE) / FPS);
        const count = long ? Math.min(STRIDE, unseen) : 1;
        if (large && !html && unseen > 0) {
          await page.setViewportSize(SMALL);
          large = false;
        } else if (!large && unseen <= 0) {
          await this.resize(place, shot, next, full, size);
          large = true;
        }
        await hands.at(next / FPS);
        await this.step(place, shot, next, count, unseen > 0);
        next += count;
        await this.settled(place);
        await this.breathe();
      }
      if (!large) {
        await this.resize(place, shot, wanted, full, size);
        large = true;
      }
      await hands.at(wanted / FPS);
      const picture = await this.shoot(place, shot, wanted, html, kind, size, dpr);
      const got = sizeOf(picture);
      if (Math.abs(got.width - size.width) > 1 || Math.abs(got.height - size.height) > 1)
        throw new Error(
          `${shot.id}: a picture of ${String(got.width)}x${String(got.height)} where ${String(size.width)}x${String(size.height)} was asked`,
        );
      const solid = await page.evaluate(
        () => (globalThis as Stage).__roomatePerf?.nearFadeMin ?? 1,
      );
      if (solid < WHOLE) {
        /* Nobody is ever half there on film: he stands elsewhere, or the lens does. */
        const said = `${shot.id}: somebody is see-through (${solid.toFixed(2)}) at ${(wanted / FPS).toFixed(2)} s`;
        if (exact) throw new Error(said);
        console.log(`  GHOST ${said}`);
      }
      next = wanted + 1;
      if (this.times.frames.length === 0) this.times.lead = (Date.now() - ready) / 1000;
      this.times.frames.push((Date.now() - from) / 1000);
      await keep(wanted, picture);
      await this.breathe();
    }
    await hands.away();
  }

  /** Full size, and not before the canvas itself has it: it is told a moment after the window. */
  private async resize(
    place: Place,
    shot: PlainShot,
    frame: number,
    full: Size,
    size: Size,
  ): Promise<void> {
    await place.page.setViewportSize(full);
    for (let i = 0; i < 100; i += 1) {
      const width = await place.page.evaluate(() =>
        Math.max(0, ...Array.from(document.querySelectorAll('canvas')).map((c) => c.width)),
      );
      if (Math.abs(width - size.width) <= 2) return;
      await pause(30);
      /* No time passes: React only takes the new size in with a frame. */
      await this.step(place, shot, frame, 0, true);
    }
    /* A page of its own, a sheet or a map, may lay its canvas out narrower than the frame. */
    if (shot.html ?? shot.stage === 'play') return;
    throw new Error(`${shot.id}: the canvas never came to ${String(size.width)} pixels across`);
  }

  /** Draws one frame at full size and takes it off the page. */
  private async shoot(
    place: Place,
    shot: PlainShot,
    frame: number,
    html: boolean,
    kind: Kind,
    size: Size,
    dpr: number,
  ): Promise<Buffer> {
    await this.settled(place);
    if (html) {
      await this.step(place, shot, frame, 1, false);
      /* The browser lays the canvas under the page in its own time: twice round, and this frame is up. */
      await place.page.evaluate(
        () =>
          new Promise<void>((done) => {
            const paint = (globalThis as Stage).__filmPaint;
            if (paint === undefined) done();
            else
              paint(() => {
                paint(() => {
                  done();
                });
              });
          }),
      );
      const from = Date.now();
      const { data } = await place.cdp.send('Page.captureScreenshot', {
        format: kind,
        ...(kind === 'jpeg' ? { quality: JPEG } : { optimizeForSpeed: true }),
        /* A page is handed over in CSS pixels unless it is asked for at the screen's own scale. */
        clip: { x: 0, y: 0, width: size.width / dpr, height: size.height / dpr, scale: dpr },
      });
      this.times.capture.push((Date.now() - from) / 1000);
      return Buffer.from(data, 'base64');
    }
    const { url, spent } = await place.page.evaluate(
      async ({ ms, type, quality, at, spec, first }) => {
        const g = globalThis as Stage;
        const film = g.roomateFilm;
        if (spec !== null) {
          g.roomateStill?.set(spec);
          /* The stage is React's: its change is in the scene once React has had its turn. */
          await new Promise((done) => {
            const { port1, port2 } = new MessageChannel();
            port1.onmessage = done;
            port2.postMessage(0);
          });
        }
        if (first !== null) film?.go((first + at / 24) * (film.fps ?? 30));
        g.__filmStep?.(ms);
        const began = g.__filmReal?.() ?? 0;
        const [largest] = Array.from(document.querySelectorAll('canvas')).sort(
          (a, b) => b.width * b.height - a.width * a.height,
        );
        return {
          url: largest?.toDataURL(`image/${type}`, quality) ?? '',
          spent: (g.__filmReal?.() ?? 0) - began,
        };
      },
      {
        ms: FRAME_MS,
        type: kind,
        quality: JPEG / 100,
        at: frame,
        spec: shot.specs?.[frame] ?? null,
        first: shot.stage === 'set' ? (shot.from ?? 0) : null,
      },
    );
    if (url === '') throw new Error(`${shot.id}: the page has no canvas`);
    this.times.capture.push(spent / 1000);
    return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  }

  private async step(
    place: Place,
    shot: PlainShot,
    frame: number,
    count: number,
    blind: boolean,
  ): Promise<void> {
    await place.page.evaluate(
      async ({ ms, at, spec, first, unseen }) => {
        const g = globalThis as Stage;
        const film = g.roomateFilm;
        if (spec !== null) {
          g.roomateStill?.set(spec);
          /* The stage is React's: its change is in the scene once React has had its turn. */
          await new Promise((done) => {
            const { port1, port2 } = new MessageChannel();
            port1.onmessage = done;
            port2.postMessage(0);
          });
        }
        if (first !== null) film?.go((first + at / 24) * (film.fps ?? 30));
        /* Nothing is laid on the screen either; touches still land on what is there. */
        document.documentElement.style.opacity = unseen ? '0' : '';
        g.__filmBlind = unseen;
        g.__filmStep?.(ms);
        g.__filmBlind = false;
      },
      {
        ms: FRAME_MS * count,
        at: frame,
        spec: shot.specs?.[frame] ?? null,
        first: shot.stage === 'set' ? (shot.from ?? 0) : null,
        unseen: blind,
      },
    );
  }

  /** A file asked for in the middle of a shot is waited for; one that never comes, three seconds. */
  private async settled(place: Place): Promise<void> {
    let last = place.inFlight.count;
    for (let same = 0; place.inFlight.count > 0 && same < 30; same += 1) {
      await pause(100);
      if (place.inFlight.count !== last) same = 0;
      last = place.inFlight.count;
    }
    /* Whatever is still open now never ends: it is not waited for again. */
    if (last > 0) place.inFlight.count = 0;
  }

  /** The shot's first frame: its lens, its people, and the time the world runs before it. */
  private async begin(
    place: Place,
    shot: PlainShot,
    round: number,
    sighted: number,
    grow: () => Promise<void>,
  ): Promise<void> {
    await place.page.evaluate((handed) => {
      (globalThis as Stage).roomateWorldShot?.(handed);
    }, lensOf(shot));
    if (shot.stage === 'set') await this.ready(place, shot);
    const behind = await place.page.evaluate((to) => {
      const g = globalThis as Stage;
      const now = g.__filmNow?.() ?? 0;
      g.__filmSeed?.(0x1f1e2b1);
      return Math.ceil((now + 1) / to) * to - now;
    }, round);
    const even = Math.ceil(behind / (FRAME_MS * STRIDE));
    for (let i = 0; i < even; i += 1) {
      await this.step(place, shot, 0, behind / even / FRAME_MS, true);
      await this.breathe();
    }
    const lead = Math.round(((shot.lead ?? 0) * FPS) / STRIDE);
    for (let i = 0; i < lead; i += 1) {
      await this.step(place, shot, 0, STRIDE, true);
      await this.breathe();
    }
    if (shot.meet !== undefined) await this.meet(place, shot, shot.meet);
    /* The first frame at full size builds its shaders, in one go. */
    await this.breathe(true);
    await grow();
    await this.breathe();
    const run = async (steps: number, frames: number, blind: boolean): Promise<void> => {
      for (let i = 0; i < steps; i += 1) {
        await this.step(place, shot, 0, frames, blind);
        await this.breathe();
      }
    };
    /* A pose and a crossfade come to rest before the shutter opens. */
    if (shot.stage === 'acted') await run(16, STRIDE, true);
    await run(sighted, 1, false);
    await place.page.evaluate(() => {
      const g = globalThis as Stage;
      g.roomateWorldStart?.(0);
      g.roomateFilmStart?.(0);
    });
  }

  /** Runs the street, unseen, until a cyclist who was not there rides into a piece of it. */
  private async meet(
    place: Place,
    shot: PlainShot,
    { x, z }: NonNullable<PlainShot['meet']>,
  ): Promise<void> {
    let last = Infinity;
    for (let i = 0; i < LONGEST_MEET; i += 1) {
      const there = await place.page.evaluate(
        (box) =>
          ((globalThis as Stage).__roomatePerf?.cyclists ?? []).filter(
            (one) =>
              one.x >= box.x[0] && one.x <= box.x[1] && one.z >= box.z[0] && one.z <= box.z[1],
          ).length,
        { x, z },
      );
      if (there > last) return;
      last = there;
      await this.step(place, shot, 0, STRIDE, true);
      await this.breathe();
    }
    throw new Error(`${shot.id}: no cyclist came`);
  }

  /** The shot's place, loaded: the one already open when it is the same. */
  private async open(shot: PlainShot, dpr: number, html: boolean, full: Size): Promise<Place> {
    const address = placeOf(shot);
    const key = `${address} ${String(dpr)} ${String(html)} ${JSON.stringify(shot.player ?? null)}`;
    /* Real play changes its world, so each of its shots starts from a new page. */
    if (this.place?.key === key && shot.stage !== 'play' && !this.place.page.isClosed())
      return this.place;
    const from = Date.now();
    await this.place?.page
      .context()
      .close()
      .catch(() => undefined);
    this.place = null;
    const bundled = '/opt/pw-browsers/chromium';
    this.browser ??= await chromium.launch({
      ...(existsSync(bundled) ? { executablePath: bundled } : {}),
      args: CHROME,
    });
    const touch = shot.stage === 'play';
    const context = await this.browser.newContext({
      viewport: html ? smallOf(full) : SMALL,
      /* A phone's layout with a film's drawing: the screen is told to be a large one. */
      screen: { width: 1920, height: 1920 },
      deviceScaleFactor: dpr,
      hasTouch: touch,
      isMobile: touch,
    });
    const style = html ? NO_SERVER : HIDE_HTML;
    const dress = `document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = ${JSON.stringify(style)};
      document.head.appendChild(style);
    });`;
    const scripts = [
      /* tsx names functions with a helper the page does not have: give it one. */
      `globalThis.__name = (f) => f; { const p = performance, n = p.now.bind(p); globalThis.__filmReal = n; globalThis.__filmPaint = requestAnimationFrame.bind(globalThis); }`,
      `(${takeClock.toString()})(); (${blindDraws.toString()})(); (${handScript.toString()})();`,
      playerScript(shot.player),
      `globalThis.__filmShot = ${JSON.stringify(lensOf(shot))};`,
      dress,
    ];
    for (const content of scripts) await context.addInitScript({ content });
    const page = await context.newPage();
    page.setDefaultTimeout(170_000);
    const problems = new Set<string>();
    page.on('pageerror', (e) => problems.add(e.message.slice(0, 300)));
    page.on('console', (m) => {
      if (m.type() === 'error') problems.add(m.text().slice(0, 300));
    });
    const inFlight = { count: 0 };
    page.on('request', () => (inFlight.count += 1));
    const done = (): void => {
      inFlight.count = Math.max(0, inFlight.count - 1);
    };
    page.on('requestfinished', done);
    page.on('requestfailed', done);
    const cdp = await context.newCDPSession(page);
    const place: Place = { key, page, cdp, problems, inFlight };
    this.place = place;
    await page.goto(`${this.url}/${address}`, { waitUntil: 'domcontentloaded' });
    await this.ready(place, shot);
    this.times.load = (Date.now() - from) / 1000;
    return place;
  }

  /** Steps the place, unseen, until it says it is drawn and nothing moves on the network. */
  private async ready(place: Place, shot: PlainShot): Promise<void> {
    /* Working time only: the page may stand still for minutes while another has the machine. */
    let spent = 0;
    const game = shot.page.startsWith('index.html');
    const cast = shot.specs?.[0]?.cast?.length ?? 0;
    let quiet = 0;
    let world: string | null = null;
    let same = 0;
    let waiting = -1;
    let alone = 0;
    for (let frames = 0; frames < 24 || quiet < 8; frames += 1) {
      const from = Date.now();
      const state: Said = await place.page.evaluate(
        async ({ ms, spec, first }) => {
          const g = globalThis as Stage;
          if (spec !== null) {
            g.roomateStill?.set(spec);
            /* The stage is React's: its change is in the scene once React has had its turn. */
            await new Promise((done) => {
              const { port1, port2 } = new MessageChannel();
              port1.onmessage = done;
              port2.postMessage(0);
            });
          }
          if (first !== null) g.roomateFilm?.go(first * (g.roomateFilm.fps ?? 30));
          g.__filmBlind = true;
          g.__filmStep?.(ms);
          g.__filmBlind = false;
          return {
            canvas: document.querySelector('canvas') !== null,
            covered: g.roomateWorldCovered?.() ?? null,
            film: g.roomateFilm === undefined ? null : g.roomateFilm.busy(),
            world: g.roomateStill?.world() ?? g.__roomatePerf?.worldStage ?? null,
            cast: g.roomateStill?.tally().cast ?? null,
          };
        },
        {
          ms: world === 'shaders' ? SHADERS_MS : LOAD_MS,
          spec: shot.specs?.[0] ?? null,
          first: shot.stage === 'set' ? (shot.from ?? 0) : null,
        },
      );
      world = state.world;
      if (process.env['FILM_LOG'] !== undefined && frames % 50 === 0)
        console.log(
          `  ${(spent / 1000).toFixed(1)} s, step ${String(frames)}: ${JSON.stringify(state)}, ${String(place.inFlight.count)} in flight`,
        );
      if (spent > LONGEST_LOAD_MS)
        throw new Error(
          `${shot.id} never finished loading: ${JSON.stringify(state)}, ${String(place.inFlight.count)} files in flight. ${this.problems().slice(0, 4).join(' | ')}`,
        );
      await pause(40);
      spent += Date.now() - from;
      await this.breathe();
      same = place.inFlight.count === waiting ? same + 1 : 0;
      waiting = place.inFlight.count;
      /* The city map opened by its own address has no world behind it, and never says anything. */
      const silent = state.canvas && state.world === null && state.covered === null;
      alone = silent && waiting === 0 ? alone + 1 : 0;
      const busy =
        (!state.canvas && shot.html !== true) ||
        /* A request that never ends (a game server that is not there) does not hold the shot. */
        (waiting > 0 && same < 40) ||
        state.covered === true ||
        /* The game says itself when its world is drawn; its shots carry `debug=1` for that. */
        (game && state.world !== 'ready' && !(alone > WORLDLESS)) ||
        (shot.stage === 'set' && state.film !== false) ||
        (shot.stage === 'acted' && (state.cast === null || state.cast < cast));
      quiet = busy ? 0 : quiet + 1;
    }
  }
}

/** The size written in a PNG's or a JPEG's own header. */
export function sizeOf(picture: Buffer): Size {
  if (picture.readUInt32BE(0) === 0x89504e47)
    return { width: picture.readUInt32BE(16), height: picture.readUInt32BE(20) };
  for (let at = 2; at + 9 < picture.length; at += 2 + picture.readUInt16BE(at + 2)) {
    const mark = picture.readUInt16BE(at);
    if (mark >= 0xffc0 && mark <= 0xffc3)
      return { width: picture.readUInt16BE(at + 7), height: picture.readUInt16BE(at + 5) };
  }
  throw new Error('Not a PNG or a JPEG');
}

const HOLD: WorldMove = { kind: 'hold' };

/** What the page's lens is given (`WorldLens.tsx`). */
function lensOf(shot: PlainShot): object {
  return {
    id: shot.id,
    page: shot.page,
    query: shot.query,
    seconds: shot.seconds,
    move: shot.move ?? HOLD,
    sound: [],
  };
}
