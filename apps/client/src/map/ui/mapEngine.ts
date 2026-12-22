/**
 * The map under the finger.
 *
 * The city is painted once into a canvas larger than the screen, and that
 * picture is slid and scaled by the browser's own compositor while a finger
 * moves. It is painted again when it runs out at an edge, when it has been
 * stretched far enough to go soft, and once when everything comes to rest. A
 * second canvas the size of the screen carries what moves by itself. The
 * pins are page elements the engine carries along, so their words stay sharp.
 *
 * React says what is on the map; this says where, sixty times a second.
 */

import type { CityPoint } from '@roomate/sim';
import type { MapPalette } from '../draw/colours.ts';
import type { Box } from '../draw/shapes.ts';
import { citySlices, paintLandmarkLife } from '../draw/paintCity.ts';
import {
  farShare,
  paintEdges,
  paintLive,
  type LiveOptions,
  type LiveVehicle,
} from '../draw/paintLive.ts';
import {
  projectorOf,
  toScreen,
  type MapFrame,
  type MapView,
  type Projector,
  type ScreenPoint,
} from '../draw/projection.ts';
import { landmarkAt, landmarkBox, landmarksShown } from '../draw/landmarks/anchors.ts';
import { paintUntil, type Slices } from '../draw/slices.ts';
import type { CityDrawing, DrawnDistrict } from '../draw/types.ts';
import {
  MAP_LIMITS,
  blendView,
  giveScale,
  holdCentre,
  holdScale,
  leanAt,
  levelOf,
  panView,
  settleEase,
  throwLeft,
  travelEase,
  zoomView,
  type MapLevelId,
} from '../motion.ts';

/** How much of a screen is painted past each edge. */
const SPARE = { x: 0.3, y: 0.22 } as const;
/** Stretched or shrunk past this, the picture is painted again mid-gesture. */
const STRETCH = { most: 1.4, least: 0.72 } as const;
/** Never more than this many pixels in the still picture: a phone's memory is not ours to fill. */
const MOST_PIXELS = 5_200_000;
const REST_MS = 90;
/** A frame gives the next picture this long, and the first one, which nobody can pan yet, longer. */
const SLICE_MS = { first: 14, next: 6 } as const;
/** One pixel of the shade covers this many of the screen's: it is all soft. */
const SHADE_PX = 6;
const IDLE_FRAME_MS = 33;
/** Somebody followed may walk this share of the free screen from its middle before the map goes after him. */
const FOLLOW = { share: 0.22, ms: 1100 } as const;
const FRAME_EASE_MS = 260;
/** The mist waits for the map to land, then takes its time. */
const PART = { after: 1.15, takes: 1.9 } as const;

/** A page element the engine carries: where it belongs in the city. */
export interface Carried {
  readonly element: HTMLElement;
  readonly at: CityPoint;
}

export interface Settled {
  readonly view: MapView;
  readonly frame: MapFrame;
  readonly level: MapLevelId;
}

export interface LiveNow {
  readonly vehicles: (seconds: number) => readonly LiveVehicle[];
  readonly route: readonly CityPoint[] | null;
  readonly follow: (() => CityPoint | null) | null;
  /** Where something carried is by now, for what does not keep still; null leaves it where it was put. */
  readonly movedTo?: (key: string) => CityPoint | null;
}

interface Flight {
  readonly from: MapView;
  readonly to: MapView;
  readonly starts: number;
  readonly ms: number;
  readonly ease: (t: number) => number;
}

interface Painted {
  readonly view: MapView;
  readonly frame: MapFrame;
  readonly middle: ScreenPoint;
  readonly width: number;
  readonly height: number;
  /** The pixels the last paint was made at, for each screen pixel. */
  readonly ratio: number;
}

/** The next picture, being painted behind the one that is up. */
interface Making {
  readonly picture: Painted;
  readonly canvas: HTMLCanvasElement;
  readonly slices: Slices;
}

export interface MapEngineOptions {
  readonly still: HTMLCanvasElement;
  readonly live: HTMLCanvasElement;
  /** The shade round the far view: small, stretched, and painted only when the hour turns. */
  readonly edges: HTMLCanvasElement;
  readonly drawing: CityDrawing;
  readonly within: Box;
  readonly view: MapView;
  readonly frame: MapFrame;
  readonly palette: MapPalette;
  readonly reduced: boolean;
  /** Districts that opened since the player last looked: their mist parts once the map lands. */
  readonly opened: readonly string[];
  /** Told when the map comes to rest, or passes into another level. */
  readonly onSettle: (settled: Settled) => void;
}

const sameFrame = (a: MapFrame, b: MapFrame): boolean =>
  a.width === b.width &&
  a.height === b.height &&
  a.left === b.left &&
  a.right === b.right &&
  a.top === b.top &&
  a.bottom === b.bottom;

/** What a map at `view`, flying to `to`, should be labelled as. */
export function boundFor(
  view: MapView,
  to: MapView | null,
  frame: MapFrame,
  frameGoal: MapFrame,
): Settled {
  if (to === null) return { view, frame, level: levelOf(view, frame) };
  return { view: to, frame: frameGoal, level: levelOf(to, frameGoal) };
}

export class MapEngine {
  private view: MapView;
  private frame: MapFrame;
  private frameGoal: MapFrame;
  private frameFrom: MapFrame;
  private frameStarts = 0;
  private palette: MapPalette;
  private flight: Flight | null = null;
  private thrown: { vx: number; vy: number } | null = null;
  private held = false;
  private painted: Painted | null = null;
  private making: Making | null = null;
  private readonly spare = document.createElement('canvas');
  /** The hour or the window changed: what is up is out of date, and stays up until there is better. */
  private stale = false;
  private shaded: MapFrame | null = null;
  private movedAt = 0;
  private rested = false;
  private last = 0;
  private liveAt = 0;
  private request = 0;
  private lean = 0;
  private level: MapLevelId;
  private carried = new Map<string, Carried>();
  private tapped: { readonly id: string; readonly at: number } | null = null;
  private now: LiveNow = { vehicles: () => [], route: null, follow: null };
  /** When the first picture was up: the map's own time starts there. */
  private born = performance.now();

  constructor(private readonly options: MapEngineOptions) {
    this.view = options.view;
    this.frame = options.frame;
    this.frameGoal = options.frame;
    this.frameFrom = options.frame;
    this.palette = options.palette;
    this.level = levelOf(this.view, this.frame);
    this.request = requestAnimationFrame(this.tick);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  stop(): void {
    cancelAnimationFrame(this.request);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  /* ---------- What React tells it ---------- */

  setPalette(palette: MapPalette): void {
    this.palette = palette;
    this.stale = true;
    this.shaded = null;
  }

  setLive(now: LiveNow): void {
    this.now = now;
  }

  /** The free screen changed: eased when a sheet moved, at once when the window did. */
  setFrame(frame: MapFrame): void {
    if (sameFrame(frame, this.frameGoal)) return;
    const resized = frame.width !== this.frame.width || frame.height !== this.frame.height;
    this.frameGoal = frame;
    this.frameFrom = resized || this.options.reduced ? frame : this.frame;
    this.frameStarts = performance.now();
    if (resized) {
      this.frame = frame;
      this.stale = true;
    }
    this.touch();
  }

  carry(key: string, element: HTMLElement | null, at: CityPoint): void {
    if (element === null) {
      this.carried.delete(key);
      return;
    }
    this.carried.set(key, { element, at });
    this.put(element, at, projectorOf(this.view, this.frame));
  }

  /* ---------- What a hand does ---------- */

  get current(): MapView {
    return this.view;
  }

  get goal(): MapFrame {
    return this.frameGoal;
  }

  grab(): void {
    this.held = true;
    /* A hand on the map wins over whoever it was following. */
    this.now = { ...this.now, follow: null };
    this.flight = null;
    this.thrown = null;
    this.touch();
  }

  drag(dx: number, dy: number): void {
    this.view = panView(this.view, this.frame, dx, dy);
    this.touch();
  }

  /** Pinched: `factor` closer about `at`, and leaned by two fingers moving together. */
  pinch(factor: number, at: ScreenPoint, leanBy = 0): void {
    this.flight = null;
    const room = MAP_LIMITS.leanGive;
    this.lean = Math.max(-room * 2, Math.min(room, this.lean + leanBy));
    const scale = giveScale(this.view.scale * factor);
    this.view = zoomView(this.view, this.frame, scale, leanAt(scale, this.lean), at);
    this.touch();
  }

  /** Let go, at a speed in pixels a millisecond. */
  release(vx: number, vy: number): void {
    this.held = false;
    if (!this.options.reduced && Math.hypot(vx, vy) > 0.12) this.thrown = { vx, vy };
    this.goHome();
    this.touch();
  }

  /** A step closer or further, eased, about a point (the middle when none is given). */
  step(factor: number, at?: ScreenPoint): void {
    const from = this.flight?.to ?? this.view;
    const scale = holdScale(from.scale * factor);
    const about = at ?? toScreen(projectorOf(from, this.frame), { x: from.cx, z: from.cz });
    this.fly(zoomView(from, this.frame, scale, leanAt(scale, this.lean), about), 260, settleEase);
  }

  /** A push from the keyboard, in pixels, that keeps up when the key repeats. */
  nudge(dx: number, dy: number): void {
    const from = this.flight?.to ?? this.view;
    this.fly(panView(from, this.frame, dx, dy), 220, settleEase);
  }

  leanBy(radians: number): void {
    const room = MAP_LIMITS.leanGive;
    this.lean = Math.max(-room * 2, Math.min(room, this.lean + radians));
    const from = this.flight?.to ?? this.view;
    this.fly({ ...from, tilt: leanAt(from.scale, this.lean) }, 220, settleEase);
  }

  fly(to: MapView, ms = 720, ease: (t: number) => number = travelEase): void {
    this.thrown = null;
    const goal = holdCentre({ ...to, scale: holdScale(to.scale) }, this.options.within);
    if (this.options.reduced || ms === 0) {
      this.flight = null;
      this.view = goal;
    } else {
      this.flight = { from: this.view, to: goal, starts: performance.now(), ms, ease };
    }
    this.touch();
  }

  /* ---------- The loop ---------- */

  private readonly onVisibility = (): void => {
    cancelAnimationFrame(this.request);
    if (document.hidden) return;
    this.last = 0;
    this.request = requestAnimationFrame(this.tick);
  };

  private touch(): void {
    this.movedAt = performance.now();
    this.rested = false;
  }

  /** Back inside the limits, softly, once nothing is holding it outside. */
  private goHome(): void {
    const scale = holdScale(this.view.scale);
    const goal = holdCentre({ ...this.view, scale }, this.options.within);
    if (
      Math.abs(scale - this.view.scale) > 1e-4 ||
      goal.cx !== this.view.cx ||
      goal.cz !== this.view.cz
    )
      this.fly(goal, 320, settleEase);
  }

  private readonly tick = (now: number): void => {
    this.request = requestAnimationFrame(this.tick);
    const dt = this.last === 0 ? 16 : Math.min(64, now - this.last);
    this.last = now;
    const moving = this.advance(now, dt);
    if (moving) this.movedAt = now;
    const resting = !moving && !this.held && now - this.movedAt > REST_MS;
    const p = projectorOf(this.view, this.frame);
    this.keepPicture(p, resting);
    this.keepShade();
    const level = levelOf(this.view, this.frame);
    if ((resting && !this.rested) || level !== this.level) {
      this.rested = resting;
      this.level = level;
      this.options.onSettle(this.bound());
    }
    if (!resting || now - this.liveAt >= IDLE_FRAME_MS) {
      this.liveAt = now;
      this.paintMoving(p, (now - this.born) / 1000);
      for (const [key, { element, at }] of this.carried)
        this.put(element, this.now.movedTo?.(key) ?? at, p);
    }
  };

  /** Where the map is, or is flying to: names are laid out once, for where they will stand. */
  private bound(): Settled {
    return boundFor(this.view, this.flight?.to ?? null, this.frame, this.frameGoal);
  }

  /** One step of whatever is under way. True while the view is changing. */
  private advance(now: number, dt: number): boolean {
    let moving = false;
    if (!sameFrame(this.frame, this.frameGoal)) {
      const t = settleEase(Math.min(1, (now - this.frameStarts) / FRAME_EASE_MS));
      const ease = (key: 'left' | 'right' | 'top' | 'bottom'): number =>
        this.frameFrom[key] + (this.frameGoal[key] - this.frameFrom[key]) * t;
      this.frame =
        t >= 1
          ? this.frameGoal
          : {
              ...this.frameGoal,
              left: ease('left'),
              right: ease('right'),
              top: ease('top'),
              bottom: ease('bottom'),
            };
      moving = true;
    }
    if (this.flight !== null) {
      const { from, to, starts, ms, ease } = this.flight;
      const t = Math.max(0, Math.min(1, (now - starts) / ms));
      this.view = t >= 1 ? to : blendView(from, to, ease(t));
      if (t >= 1) this.flight = null;
      moving = true;
    } else if (this.thrown !== null) {
      const vx = throwLeft(this.thrown.vx, dt);
      const vy = throwLeft(this.thrown.vy, dt);
      this.view = panView(this.view, this.frame, vx * dt, vy * dt);
      this.thrown = Math.hypot(vx, vy) < 0.02 ? null : { vx, vy };
      if (this.thrown === null) this.goHome();
      moving = true;
    } else if (!this.held) {
      const follow = this.now.follow?.() ?? null;
      if (follow !== null && this.strayed(follow)) {
        this.fly({ ...this.view, cx: follow.x, cz: follow.z }, FOLLOW.ms);
        moving = true;
      }
    }
    return moving;
  }

  /**
   * Whether somebody followed has walked far enough from the middle to go after
   * him. Between two steps like that the map lies still, and still is sharp.
   */
  private strayed({ x, z }: CityPoint): boolean {
    const { left, right, top, bottom, width, height } = this.frame;
    const free = Math.min(width - left - right, height - top - bottom);
    const metres = Math.hypot(x - this.view.cx, z - this.view.cz);
    return metres * this.view.scale > free * FOLLOW.share;
  }

  /** Where the painted picture lies on the screen now, and how far it is stretched. */
  private laid(p: Projector, painted: Painted): { x: number; y: number; stretch: number } {
    const stretch = this.view.scale / painted.view.scale;
    const middle = toScreen(p, { x: painted.view.cx, z: painted.view.cz });
    return {
      x: middle.x - painted.middle.x * stretch,
      y: middle.y - painted.middle.y * stretch,
      stretch,
    };
  }

  /** The boat, the washing and whatever was tapped: glued to the picture they belong to. */
  private paintLife(ctx: CanvasRenderingContext2D, p: Projector, seconds: number): void {
    const { painted, palette, tapped } = this;
    if (painted === null) return;
    const { reduced, drawing } = this.options;
    const { x, y, stretch } = this.laid(p, painted);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(stretch, stretch);
    paintLandmarkLife(
      ctx,
      { view: painted.view, frame: painted.frame, palette, drawing },
      reduced ? 0 : seconds,
      reduced || tapped === null
        ? null
        : { id: tapped.id, age: (performance.now() - tapped.at) / 1000 },
    );
    ctx.restore();
  }

  /** The landmark under a point of the screen: the nearest one where two stand close. */
  landmarkUnder(
    at: ScreenPoint,
  ): { readonly district: DrawnDistrict; readonly foot: ScreenPoint } | null {
    const p = projectorOf(this.view, this.frame);
    const under = landmarksShown(this.options.drawing.districts, this.view.scale, this.frame)
      .map((district) => ({ district, foot: toScreen(p, landmarkAt(district)) }))
      .filter(({ district, foot }) => {
        const box = landmarkBox(foot, this.view.scale, district.id);
        return at.x > box.x0 && at.x < box.x1 && at.y > box.y0 && at.y < box.y1;
      })
      .sort((a, b) => b.foot.y - a.foot.y);
    return under[0] ?? null;
  }

  /** Sets off whatever a landmark does when it is tapped. */
  stir(id: string): void {
    this.tapped = { id, at: performance.now() };
  }

  /** Slides the painted city into place, and paints it again when it no longer serves. */
  private keepPicture(p: Projector, resting: boolean): void {
    if (this.making === null && !this.serves(p, resting)) this.making = this.beginPicture(resting);
    this.goOn();
    const { painted } = this;
    if (painted === null) return;
    const { x, y, stretch } = this.laid(p, painted);
    this.options.still.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${stretch.toFixed(5)})`;
  }

  private keepShade(): void {
    const { edges } = this.options;
    edges.style.opacity = farShare(this.view.scale).toFixed(3);
    if (this.shaded !== null && sameFrame(this.shaded, this.frameGoal)) return;
    this.shaded = this.frameGoal;
    edges.width = Math.max(1, Math.round(this.frameGoal.width / SHADE_PX));
    edges.height = Math.max(1, Math.round(this.frameGoal.height / SHADE_PX));
    const ctx = edges.getContext('2d');
    if (ctx === null) return;
    ctx.setTransform(1 / SHADE_PX, 0, 0, 1 / SHADE_PX, 0, 0);
    paintEdges(ctx, this.frameGoal, this.palette);
  }

  private serves(p: Projector, resting: boolean): boolean {
    const { painted, view, frame } = this;
    if (painted === null || this.stale) return false;
    const stretch = view.scale / painted.view.scale;
    if (resting)
      return (
        Math.abs(stretch - 1) < 0.001 &&
        Math.abs(view.tilt - painted.view.tilt) < 0.001 &&
        painted.ratio >= this.ratioFor(true) - 0.01 &&
        this.covers(p, painted, stretch, frame)
      );
    return (
      stretch < STRETCH.most &&
      stretch > STRETCH.least &&
      Math.abs(view.tilt - painted.view.tilt) < 0.12 &&
      this.covers(p, painted, stretch, frame)
    );
  }

  private covers(p: Projector, painted: Painted, stretch: number, frame: MapFrame): boolean {
    const middle = toScreen(p, { x: painted.view.cx, z: painted.view.cz });
    const x = middle.x - painted.middle.x * stretch;
    const y = middle.y - painted.middle.y * stretch;
    return (
      x <= 0 &&
      y <= 0 &&
      x + painted.width * stretch >= frame.width &&
      y + painted.height * stretch >= frame.height
    );
  }

  /** Sharp at rest, lighter while a hand is on it. */
  private ratioFor(resting: boolean): number {
    const { width, height } = this.frame;
    const spare = (1 + SPARE.x * 2) * (1 + SPARE.y * 2);
    const most = Math.sqrt(MOST_PIXELS / (width * height * spare));
    const screen = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    return Math.min(most, resting ? screen : Math.min(screen, 1.4));
  }

  /** Sets up the next picture of where the map is now. What is up stays up. */
  private beginPicture(resting: boolean): Making | null {
    const { spare: canvas } = this;
    const { drawing } = this.options;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx === null || this.frame.width < 1) return null;
    const ratio = this.ratioFor(resting);
    const mx = Math.round(this.frame.width * SPARE.x);
    const my = Math.round(this.frame.height * SPARE.y);
    const frame: MapFrame = {
      width: this.frame.width + mx * 2,
      height: this.frame.height + my * 2,
      left: this.frame.left + mx,
      right: this.frame.right + mx,
      top: this.frame.top + my,
      bottom: this.frame.bottom + my,
    };
    const width = Math.round(frame.width * ratio);
    const height = Math.round(frame.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(width / frame.width, 0, 0, height / frame.height, 0, 0);
    this.stale = false;
    const unnamed = this.bound().level === 'city';
    const { view, palette } = this;
    return {
      canvas,
      slices: citySlices(ctx, { view, frame, palette, drawing, unnamed, stillOnly: true }),
      picture: {
        view,
        frame,
        middle: toScreen(projectorOf(view, frame), { x: view.cx, z: view.cz }),
        width: frame.width,
        height: frame.height,
        ratio,
      },
    };
  }

  /** One frame's worth of the next picture; when it is done, it goes up. */
  private goOn(): void {
    const { making } = this;
    if (making === null) return;
    const spend = this.painted === null ? SLICE_MS.first : SLICE_MS.next;
    if (!paintUntil(making.slices, performance.now() + spend, () => performance.now())) return;
    this.making = null;
    this.show(making);
  }

  private show({ canvas, picture }: Making): void {
    const { still } = this.options;
    const ctx = still.getContext('2d', { alpha: false });
    if (ctx === null) return;
    if (still.width !== canvas.width || still.height !== canvas.height) {
      still.width = canvas.width;
      still.height = canvas.height;
    }
    still.style.width = `${String(picture.width)}px`;
    still.style.height = `${String(picture.height)}px`;
    ctx.drawImage(canvas, 0, 0);
    if (still.dataset.painted !== 'yes') {
      still.dataset.painted = 'yes';
      this.born = performance.now();
      /* The first picture takes a moment to draw, and the rise over the city waits for it. */
      if (this.flight !== null) this.flight = { ...this.flight, starts: this.born };
    }
    this.painted = picture;
  }

  private paintMoving(p: Projector, seconds: number): void {
    const { live, reduced } = this.options;
    const ctx = live.getContext('2d');
    if (ctx === null) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(this.frame.width * ratio);
    const height = Math.round(this.frame.height * ratio);
    if (live.width !== width || live.height !== height) {
      live.width = width;
      live.height = height;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, this.frame.width, this.frame.height);
    this.paintLife(ctx, p, seconds);
    /* With less motion asked for, the sky and the water hold still; trains still keep time. */
    paintLive(ctx, {
      p,
      frame: this.frame,
      palette: this.palette,
      seconds: reduced ? 4 : seconds,
      vehicles: this.now.vehicles(seconds),
      route: this.now.route,
      drawing: this.options.drawing,
      ...this.parting(seconds),
    });
  }

  private parting(seconds: number): Pick<LiveOptions, 'parting'> {
    const { opened, reduced, drawing } = this.options;
    const gone = (seconds - PART.after) / PART.takes;
    if (reduced || opened.length === 0 || gone >= 1) return {};
    const districts = drawing.districts.filter((district) => opened.includes(district.id));
    return { parting: { districts, gone: settleEase(Math.max(0, gone)) } };
  }

  private put(element: HTMLElement, at: CityPoint, p: Projector): void {
    const point = toScreen(p, at);
    element.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
  }
}
