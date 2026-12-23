/// <reference lib="dom" />
/**
 * The hand that plays the game in a `play` shot. Every touch is a real one
 * (the browser's own touch events, on the shot's own frame), and the thumb
 * drawn over the picture stands where that touch is, so it can never point
 * at something it did not press.
 */

import type { CDPSession, Page } from '@playwright/test';
import type { Hand } from './shot.ts';

interface Drawn {
  readonly x: number;
  readonly y: number;
  /** 0 away to 1 there. */
  readonly near: number;
  readonly pressed: boolean;
  /** The hand it belongs to: what is on the right is reached by the right thumb. */
  readonly right: boolean;
}

/** Runs in the page before its scripts. Serialised: nothing from outside its body. */
export function handScript(): void {
  const g = globalThis as unknown as { __filmThumbs?: (list: readonly Drawn[]) => void };
  const skin =
    '<svg viewBox="0 0 100 900" width="100" height="900" style="position:absolute;left:-50px;top:-34px;overflow:visible">' +
    '<defs><linearGradient id="film-skin" x1="0" x2="1"><stop offset="0" stop-color="#b98670"/>' +
    '<stop offset=".42" stop-color="#efcab4"/><stop offset="1" stop-color="#c4937b"/></linearGradient>' +
    '<radialGradient id="film-nail" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#fbe9df"/>' +
    '<stop offset="1" stop-color="#e9c0ab"/></radialGradient></defs>' +
    '<path d="M-6 900 L15 62 C16 20 34 2 50 2 C66 2 84 20 85 62 L104 900 Z" fill="url(#film-skin)"/>' +
    '<path d="M31 34 C31 17 41 10 50 10 C59 10 69 17 69 34 L68 52 C60 58 40 58 32 52 Z" fill="url(#film-nail)"/>' +
    '<path d="M24 112 C38 120 62 120 77 112 M25 119 C40 126 60 126 76 119" stroke="#a8765f" stroke-width="1.6" fill="none" opacity=".45"/></svg>';
  const made: HTMLDivElement[] = [];
  g.__filmThumbs = (list) => {
    while (made.length < list.length) {
      const el = document.createElement('div');
      el.style.cssText =
        'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483000;filter:drop-shadow(0 6px 9px rgb(0 0 0 / 34%))';
      el.innerHTML = skin;
      document.body.append(el);
      made.push(el);
    }
    made.forEach((el, i) => {
      const d = list[i];
      el.style.display = d === undefined || d.near <= 0 ? 'none' : 'block';
      if (d === undefined) return;
      const away = (1 - d.near) * (window.innerHeight - d.y + 80);
      const lean = d.right ? -32 : 32;
      const side = (d.right ? 1 : -1) * (1 - d.near) * 60;
      el.style.transform = `translate(${String(d.x + side)}px,${String(d.y + away)}px) rotate(${String(lean)}deg) scale(${d.pressed ? '0.6' : '0.64'})`;
      el.style.transformOrigin = '0 0';
    });
  };
}

const ease = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

/** Seconds a thumb takes to come in, and to leave. */
const COME = 0.4;
const LEAVE = 0.28;
/** Seconds a tap stays down. */
const TAP = 0.12;
/** Seconds the thumb takes to roll on to its lean. */
const ROLL = 0.22;

/** Why a press here would touch nothing that is seen, or null: a tap below the picture's edge is no tap. */
export function cannotPress(
  point: { readonly x: number; readonly y: number },
  bare: boolean,
  full: { readonly width: number; readonly height: number },
): string | null {
  if (point.x < 0 || point.y < 0 || point.x > full.width || point.y > full.height)
    return 'is outside the picture';
  return bare ? null : 'lies under something else';
}

const endOf = (hand: Hand): number =>
  hand.kind === 'tap' ? hand.t + (hand.hold ?? TAP) : hand.until;

interface Touch {
  x: number;
  y: number;
  down: boolean;
  done: boolean;
}

export class Hands {
  private readonly page: Page;
  private readonly cdp: CDPSession;
  private readonly hands: readonly Hand[];
  private readonly full: { readonly width: number; readonly height: number };
  private readonly touches: Touch[];
  /** A take fails when a hand finds nothing to press; a still says so and goes on. */
  private readonly strict: boolean;
  private readonly missed = new Set<string>();

  constructor(
    page: Page,
    cdp: CDPSession,
    hands: readonly Hand[],
    full: { readonly width: number; readonly height: number },
    strict: boolean,
  ) {
    this.page = page;
    this.cdp = cdp;
    this.hands = hands;
    this.full = full;
    this.strict = strict;
    this.touches = hands.map(() => ({ x: 0, y: 0, down: false, done: false }));
  }

  /** Whether a hand does anything in this stretch. */
  busy(from: number, to: number): boolean {
    return this.hands.some((h) => h.t - COME <= to && endOf(h) + LEAVE >= from);
  }

  /** Every touch and thumb as it is at `t`, before that frame is stepped. */
  async at(t: number): Promise<void> {
    if (this.hands.length === 0) return;
    const drawn: Drawn[] = [];
    for (const [i, hand] of this.hands.entries()) {
      const touch = this.touches[i];
      if (touch === undefined) continue;
      if (hand.kind === 'key') {
        await this.key(hand.key, t >= hand.t && t < hand.until, touch);
        continue;
      }
      const end = endOf(hand);
      if (t < hand.t - COME || (touch.done && t > end + LEAVE)) continue;
      if (!touch.down && !touch.done) await this.aim(hand, touch, t);
      if (touch.x === 0 && touch.y === 0) continue;
      const rest = { x: touch.x, y: touch.y };
      if (t >= hand.t && !touch.down && !touch.done) {
        touch.down = true;
        await this.send('touchStart', i, rest);
      }
      let point = rest;
      if (touch.down && hand.kind !== 'tap') {
        point = this.moved(hand, t, rest);
        await this.send('touchMove', i, point);
      }
      if (t >= end && touch.down) {
        touch.down = false;
        touch.done = true;
        await this.send('touchEnd', i, point);
      }
      if (touch.done && hand.kind !== 'tap') point = this.moved(hand, hand.until, rest);
      if (hand.kind === 'tap' && hand.unseen === true) continue;
      const near = Math.min(
        clamp01((t - hand.t + COME) / COME),
        clamp01((end + LEAVE - t) / LEAVE),
      );
      drawn.push({
        ...point,
        near: ease(near),
        pressed: touch.down,
        right: rest.x > this.full.width / 2,
      });
    }
    await this.page.evaluate((list) => {
      (globalThis as unknown as { __filmThumbs?: (l: typeof list) => void }).__filmThumbs?.(list);
    }, drawn);
  }

  /** Lifts whatever is still down: the shot is over. */
  async away(): Promise<void> {
    for (const touch of this.touches) {
      if (touch.down) await this.cdp.send('Input.dispatchTouchEvent', cancelled);
      touch.down = false;
    }
  }

  private moved(
    hand: Extract<Hand, { kind: 'stick' | 'drag' }>,
    t: number,
    rest: { x: number; y: number },
  ): { x: number; y: number } {
    if (hand.kind === 'stick') {
      const k = ease(clamp01((t - hand.t) / ROLL));
      return { x: rest.x + hand.lean[0] * 46 * k, y: rest.y + hand.lean[1] * 46 * k };
    }
    const k = ease(clamp01((t - hand.t) / (hand.until - hand.t)));
    return {
      x: this.full.width * (hand.from[0] + (hand.to[0] - hand.from[0]) * k),
      y: this.full.height * (hand.from[1] + (hand.to[1] - hand.from[1]) * k),
    };
  }

  /** Where the touch lands, looked up until it is down: a button may still be sliding in. */
  private async aim(hand: Exclude<Hand, { kind: 'key' }>, touch: Touch, t: number): Promise<void> {
    const { width, height } = this.full;
    if (hand.kind === 'drag') {
      touch.x = hand.from[0] * width;
      touch.y = hand.from[1] * height;
      return;
    }
    const selector = hand.kind === 'stick' ? '[data-testid="joystick"]' : hand.on;
    const box =
      selector === undefined
        ? null
        : await this.page.evaluate((s) => {
            const el = document.querySelector(s);
            if (el === null) return null;
            const r = el.getBoundingClientRect();
            const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return { x: r.x, y: r.y, w: r.width, h: r.height, bare: el.contains(top) };
          }, selector);
    if (hand.kind === 'stick') {
      /* Low in its corner, inside a thumb's reach; the stick comes to the thumb. */
      touch.x = box === null ? 120 : box.x + Math.min(120, box.w / 2);
      touch.y = box === null ? height - 120 : box.y + box.h - 110;
      return;
    }
    if (box !== null) {
      touch.x = box.x + box.w / 2;
      touch.y = box.y + box.h / 2;
      /* It may still be sliding in; at the press itself it has to be there to be pressed. */
      const wrong = t < hand.t ? null : cannotPress(touch, box.bare, this.full);
      if (wrong !== null) this.miss(`${String(hand.on)} ${wrong}`, t, touch);
    } else if (hand.at !== undefined) {
      touch.x = hand.at[0] * width;
      touch.y = hand.at[1] * height;
    } else {
      /* Until the press itself it may still be on its way in. */
      if (t >= hand.t) this.miss(`Nothing on the page is ${String(hand.on)}`, t, touch);
    }
  }

  private miss(said: string, t: number, touch: Touch): void {
    if (this.strict) throw new Error(said);
    if (!this.missed.has(said)) console.log(`  HAND ${said} at ${t.toFixed(2)} s`);
    this.missed.add(said);
    touch.done = true;
  }

  private async send(
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    id: number,
    point: { x: number; y: number },
  ): Promise<void> {
    /* The browser wants every finger that is down, this one last where it is lifted. */
    const others = this.touches.flatMap((t, i) =>
      t.down && i !== id ? [{ x: t.x, y: t.y, id: i }] : [],
    );
    await this.cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? others : [...others, { ...point, id }],
    });
  }

  private async key(name: string, down: boolean, touch: Touch): Promise<void> {
    if (down === touch.down) return;
    touch.down = down;
    if (down) await this.page.keyboard.down(name);
    else await this.page.keyboard.up(name);
  }
}

const cancelled = { type: 'touchCancel' as const, touchPoints: [] };
