/// <reference lib="dom" />
/**
 * What film 2 draws over the game's picture, in the game's own type,
 * colours and radii (the same look as film 3's overlays):
 *
 * - the location title: the gold bar, the place, the hour;
 * - the caption of each voiced line at the bottom third, the speaker's
 *   name on their own accent colour, for the investor watching muted (the
 *   world's speech bubbles step aside, so a line is never on screen twice);
 * - in a gameplay shot, a thumb on the stick that really drives it, and a
 *   thumb that comes in and really taps a control (the Go sheet, a row).
 *
 * `overlayScript` runs in the page before its own scripts and gives it
 * `__film2Draw`; `drawOverlay` sets every value for one frame, so nothing
 * here moves on its own clock.
 */

import type { Page } from '@playwright/test';
import { CHARACTERS, type Pitch2Shot } from '../../packages/content/src/index.ts';
import type { ShotLine } from '../../apps/client/src/film/lines.ts';
import type { ShotMoment, ShotTitle } from './titles.ts';

interface Drawn {
  readonly place: string;
  readonly detail: string;
  /** 0 hidden to 1 shown. */
  readonly title: number;
  readonly name: string;
  readonly text: string;
  readonly accent: string;
  readonly ink: string;
  readonly caption: number;
  readonly thumb: {
    readonly x: number;
    readonly y: number;
    readonly ring: number;
    /** The hand it comes from: a control on the right is reached by the right thumb. */
    readonly right: boolean;
  } | null;
  /** The snowball on the lens: seconds since it hit, or -1. */
  readonly splat: number;
  /** The phone's message, 0 to 1 shown. */
  readonly toast: number;
  readonly toastTitle: string;
  readonly toastText: string;
}

/** Serialised into the page with `toString()`: it may use nothing from outside its own body. */
export function overlayScript(): void {
  const g = globalThis as unknown as { __film2Draw?: (d: Drawn) => void };
  let layer: HTMLDivElement | null = null;
  const css = `
#film2-layer{position:fixed;inset:0;pointer-events:none;z-index:2147483000;--u:calc(100vh/592);
  font-family:var(--font-text,'Nunito',system-ui,sans-serif);color:var(--c-cream,#f2f0eb)}
#film2-title{position:absolute;bottom:calc(var(--u)*104);left:calc(var(--u)*40);
  padding:calc(var(--u)*14) calc(var(--u)*24) calc(var(--u)*16) calc(var(--u)*22);
  border-radius:calc(var(--u)*14);background:rgb(15 16 18 / 58%);backdrop-filter:blur(6px);
  box-shadow:0 calc(var(--u)*6) calc(var(--u)*24) rgb(0 0 0 / 22%)}
#film2-bar{display:block;width:calc(var(--u)*44);height:calc(var(--u)*4);margin-bottom:calc(var(--u)*10);
  border-radius:calc(var(--u)*2);background:var(--c-identity-gold,#f5b427);transform-origin:left}
#film2-place{margin:0;font-family:var(--font-display,'Baloo 2',system-ui,sans-serif);font-weight:600;
  font-size:calc(var(--u)*30);line-height:1.05}
#film2-detail{margin:calc(var(--u)*4) 0 0;font-weight:700;font-size:calc(var(--u)*15);
  color:var(--c-cream-soft,#b2b4ba);letter-spacing:.02em}
#film2-caption{position:absolute;bottom:calc(var(--u)*30);left:50%;display:flex;align-items:center;
  gap:calc(var(--u)*12);max-width:70%;padding:calc(var(--u)*9) calc(var(--u)*18) calc(var(--u)*9) calc(var(--u)*9);
  border-radius:calc(var(--u)*14);background:rgb(15 16 18 / 66%);backdrop-filter:blur(6px)}
#film2-name{flex:none;padding:calc(var(--u)*4) calc(var(--u)*10);border-radius:calc(var(--u)*8);
  font-family:var(--font-display,'Baloo 2',system-ui,sans-serif);font-weight:600;font-size:calc(var(--u)*16);line-height:1.2}
#film2-text{font-weight:700;font-size:calc(var(--u)*22);line-height:1.25}
#film2-thumb{position:absolute;width:0;height:0}
#film2-thumb svg{position:absolute;left:-46px;top:-40px;width:150px;height:300px;overflow:visible;
  transform-origin:46px 40px;transform:rotate(38deg);filter:drop-shadow(0 6px 10px rgb(0 0 0 / 32%))}
#film2-thumb.right svg{transform:scaleX(-1) rotate(38deg)}
#film2-ring{position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;
  border:2px solid rgb(255 255 255 / 70%)}
#film2-splat{position:absolute;left:60%;top:42%;width:92vh;height:92vh;margin:-46vh 0 0 -46vh}
#film2-splat svg{width:100%;height:100%;overflow:visible}
#film2-wet{position:absolute;inset:0;backdrop-filter:blur(7px) brightness(1.08);
  -webkit-mask-image:radial-gradient(42vh 38vh at 60% 42%,#000 55%,transparent 100%);
  mask-image:radial-gradient(42vh 38vh at 60% 42%,#000 55%,transparent 100%)}
#film2-toast{position:absolute;top:calc(var(--u)*26);left:50%;display:flex;gap:calc(var(--u)*12);align-items:center;
  min-width:calc(var(--u)*360);padding:calc(var(--u)*12) calc(var(--u)*20) calc(var(--u)*12) calc(var(--u)*12);
  border-radius:calc(var(--u)*18);background:var(--m-surface,rgb(247 244 238 / 96%));color:var(--m-text,#1c1a17);
  box-shadow:0 calc(var(--u)*10) calc(var(--u)*30) rgb(0 0 0 / 30%)}
#film2-toast-icon{display:grid;place-items:center;flex:none;width:calc(var(--u)*44);height:calc(var(--u)*44);
  border-radius:calc(var(--u)*12);background:var(--c-identity-gold,#f5b427);color:#1c1a17}
#film2-toast-icon svg{width:calc(var(--u)*24);height:calc(var(--u)*24)}
#film2-toast-title{margin:0;font-weight:700;font-size:calc(var(--u)*14);color:var(--m-text-soft,#5f5a51)}
#film2-toast-text{margin:calc(var(--u)*2) 0 0;font-family:var(--font-display,'Baloo 2',system-ui,sans-serif);
  font-weight:600;font-size:calc(var(--u)*24);line-height:1.1}
.film-keep:has([data-tone]){display:none !important}
html[data-hud='hidden'] button[aria-pressed='true']{visibility:hidden}`;
  const make = (): HTMLDivElement => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    const root = document.createElement('div');
    root.id = 'film2-layer';
    root.innerHTML =
      '<div id="film2-title"><span id="film2-bar"></span><p id="film2-place"></p>' +
      '<p id="film2-detail"></p></div>' +
      '<div id="film2-caption"><span id="film2-name"></span><span id="film2-text"></span></div>' +
      '<span id="film2-thumb"><span id="film2-ring"></span><svg viewBox="0 0 150 300">' +
      '<defs><linearGradient id="f2-skin" x1="0" x2="1"><stop offset="0" stop-color="#c99a82"/>' +
      '<stop offset=".45" stop-color="#f0cdb8"/><stop offset="1" stop-color="#b98670"/></linearGradient></defs>' +
      '<path d="M8 300 L10 70 C10 22 34 4 46 4 C58 4 84 22 84 70 L88 300 Z" fill="url(#f2-skin)" opacity=".9"/>' +
      '<path d="M30 30 C30 14 40 10 46 10 C54 10 64 14 64 30 L63 62 C56 68 38 68 31 62 Z" fill="#f6ddd0" opacity=".85"/>' +
      '<path d="M18 150 C34 158 62 158 78 150" stroke="#a8765f" stroke-width="2" fill="none" opacity=".5"/>' +
      '</svg></span>' +
      '<div id="film2-wet"></div><div id="film2-splat"><svg viewBox="0 0 200 200">' +
      '<defs><filter id="f2-edge" x="-30%" y="-30%" width="160%" height="160%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="11"/>' +
      '<feDisplacementMap in="SourceGraphic" scale="34"/><feGaussianBlur stdDeviation="0.6"/></filter>' +
      '<filter id="f2-grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/>' +
      '<feColorMatrix values="0 0 0 0 0.78 0 0 0 0 0.84 0 0 0 0 0.92 0 0 0 -1.6 1.1"/>' +
      '<feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '<radialGradient id="f2-snow" cx="45%" cy="40%" r="62%"><stop offset="0" stop-color="#fdfeff"/>' +
      '<stop offset="0.55" stop-color="#f1f5fa"/><stop offset="0.85" stop-color="#d9e2ee" stop-opacity="0.92"/>' +
      '<stop offset="1" stop-color="#c8d3e2" stop-opacity="0.6"/></radialGradient></defs>' +
      '<g id="f2-blob" filter="url(#f2-edge)" fill="url(#f2-snow)"><ellipse cx="100" cy="100" rx="46" ry="40"/>' +
      '<circle cx="58" cy="74" r="14"/><circle cx="146" cy="88" r="12"/><circle cx="124" cy="146" r="11"/>' +
      '<circle cx="66" cy="138" r="9"/><circle cx="32" cy="104" r="5"/><circle cx="170" cy="124" r="5"/>' +
      '<circle cx="108" cy="44" r="6"/><circle cx="150" cy="48" r="3.5"/><circle cx="40" cy="160" r="3"/>' +
      '<rect x="92" y="130" width="9" height="40" rx="4.5"/><rect x="128" y="118" width="6" height="30" rx="3"/></g>' +
      '<g filter="url(#f2-edge)"><ellipse cx="100" cy="100" rx="46" ry="40" fill="#fff" filter="url(#f2-grain)"/></g>' +
      '</svg></div>' +
      '<div id="film2-toast"><span id="film2-toast-icon"><svg viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 ' +
      '2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>' +
      '<div><p id="film2-toast-title"></p><p id="film2-toast-text"></p></div></div>';
    document.body.append(root);
    return root;
  };
  const el = (root: HTMLElement, id: string): HTMLElement => {
    const found = root.querySelector<HTMLElement>(`#${id}`);
    if (found === null) throw new Error(`film 2 overlay: no #${id}`);
    return found;
  };
  g.__film2Draw = (d) => {
    layer ??= make();
    const title = el(layer, 'film2-title');
    el(layer, 'film2-place').textContent = d.place;
    el(layer, 'film2-detail').textContent = d.detail;
    title.style.opacity = String(d.title);
    title.style.transform = `translateX(${String((1 - d.title) * -18)}px)`;
    title.style.display = d.title > 0 ? 'block' : 'none';
    el(layer, 'film2-bar').style.transform = `scaleX(${String(d.title)})`;
    const caption = el(layer, 'film2-caption');
    caption.style.display = d.caption > 0 ? 'flex' : 'none';
    caption.style.opacity = String(d.caption);
    caption.style.transform = `translate(-50%, ${String((1 - d.caption) * 8)}px)`;
    const name = el(layer, 'film2-name');
    name.textContent = d.name;
    name.style.background = d.accent;
    name.style.color = d.ink;
    el(layer, 'film2-text').textContent = d.text;
    const splat = el(layer, 'film2-splat');
    const wet = el(layer, 'film2-wet');
    splat.style.display = d.splat < 0 ? 'none' : 'block';
    wet.style.display = d.splat < 0 ? 'none' : 'block';
    wet.style.opacity = String(Math.max(0, Math.min(1, 1.6 - d.splat * 0.45)));
    if (d.splat >= 0) {
      /* It lands whole, squashes a touch, then slides and melts off the glass. */
      const land = Math.min(1, d.splat / 0.08);
      splat.style.transform = `translateY(${String(d.splat * d.splat * 1.6)}vh) scale(${String(0.7 + 0.3 * land)}, ${String(0.7 + 0.32 * land)})`;
      splat.style.opacity = String(Math.max(0, Math.min(1, 2.2 - d.splat * 0.6)));
    }
    const toast = el(layer, 'film2-toast');
    toast.style.display = d.toast > 0 ? 'flex' : 'none';
    toast.style.opacity = String(d.toast);
    toast.style.transform = `translate(-50%, ${String((1 - d.toast) * -24)}px)`;
    el(layer, 'film2-toast-title').textContent = d.toastTitle;
    el(layer, 'film2-toast-text').textContent = d.toastText;
    const thumb = el(layer, 'film2-thumb');
    thumb.style.display = d.thumb === null ? 'none' : 'block';
    if (d.thumb !== null) {
      thumb.classList.toggle('right', d.thumb.right);
      thumb.style.left = `${String(d.thumb.x)}px`;
      thumb.style.top = `${String(d.thumb.y)}px`;
      const ring = el(layer, 'film2-ring');
      ring.style.opacity = String(1 - d.thumb.ring);
      ring.style.transform = `scale(${String(1 + d.thumb.ring * 0.9)})`;
    }
  };
}

const ease = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

/** In and out over `fade` seconds, 0 to 1. */
function windowed(t: number, from: number, to: number, fade: number): number {
  return ease(Math.min(clamp01((t - from) / fade), clamp01((to - t) / fade)));
}

/** A speaker's name and colour, as the roster has them: "The Boss" is "Boss". */
function speaker(who: string): { name: string; accent: string; ink: string } {
  const c = CHARACTERS.find((x) => x.id === who);
  const accent = c?.accentColour ?? '#f5b427';
  const n = Number.parseInt(accent.slice(1), 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return {
    name: (c?.name ?? who).replace(/^The /, ''),
    accent,
    ink: lum > 140 ? '#0f1012' : '#f2f0eb',
  };
}

/** Travel of the stick's knob from its centre, pixels (`input/Joystick.tsx`). */
const STICK_RADIUS = 38;

const hold: { down: boolean; centre: { x: number; y: number }; since: number } = {
  down: false,
  centre: { x: 150, y: 460 },
  since: 0,
};

/** Where the thumb lands on the stick's zone: low in the left corner, inside a thumb's reach. */
async function stickCentre(page: Page, height: number): Promise<{ x: number; y: number }> {
  const box = await page.locator('[data-testid="joystick"]').boundingBox();
  if (box === null) return { x: 150, y: height - 130 };
  return { x: box.x + Math.min(150, box.width / 2), y: box.y + box.height - 120 };
}

const tapping: { id: string; at: { x: number; y: number } | null; done: boolean } = {
  id: '',
  at: null,
  done: false,
};

/** How long the thumb takes to come in before it presses, seconds. */
const TAP_REACH_S = 0.5;

/**
 * A tap on a control by test id: the thumb comes in from below, presses it
 * for real once it is there, and lifts away at the end of the touch.
 */
async function tapAt(
  page: Page,
  touch: { readonly fromS: number; readonly toS: number; readonly tap: string },
  t: number,
  height: number,
): Promise<Drawn['thumb']> {
  const since = t - touch.fromS;
  const target = page.locator(`[data-testid="${touch.tap}"]`).first();
  if (tapping.id !== `${touch.tap}@${String(touch.fromS)}`) {
    tapping.id = `${touch.tap}@${String(touch.fromS)}`;
    tapping.done = false;
  }
  /* A row below the fold: its list scrolls it up, eased, while the thumb comes in. */
  if (!tapping.done && (await target.count()) > 0) {
    await target.evaluate(
      (el, k) => {
        let box: HTMLElement | null = el.parentElement;
        while (
          box !== null &&
          !(
            box.scrollHeight > box.clientHeight + 1 &&
            /auto|scroll/.test(getComputedStyle(box).overflowY)
          )
        ) {
          box = box.parentElement;
        }
        if (box === null) return;
        const data = box.dataset;
        if (data.film2From === undefined) {
          const r = el.getBoundingClientRect();
          const b = box.getBoundingClientRect();
          data.film2From = String(box.scrollTop);
          data.film2To = String(box.scrollTop + r.top + r.height / 2 - (b.top + b.height / 2));
        }
        const from = Number(data.film2From);
        const to = Number(data.film2To);
        const e = k * k * (3 - 2 * k);
        box.scrollTop = from + (to - from) * e;
        if (k >= 1) {
          delete data.film2From;
          delete data.film2To;
        }
      },
      clamp01(since / TAP_REACH_S),
    );
  }
  if (!tapping.done || tapping.at === null) {
    const box = (await target.count()) > 0 ? await target.boundingBox() : null;
    tapping.at = box === null ? null : { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }
  if (tapping.at === null) return null;
  const { x, y } = tapping.at;
  if (!tapping.done && since >= TAP_REACH_S) {
    await page.mouse.click(x, y);
    tapping.done = true;
  }
  const come = ease(clamp01(since / TAP_REACH_S));
  const leave = ease(clamp01((touch.toS - t) / 0.2));
  const away = (1 - Math.min(come, leave)) * (height - y + 120);
  const width = page.viewportSize()?.width ?? 1280;
  /* The ring is the press: none while the thumb is still on its way. */
  const ring = since < TAP_REACH_S ? 1 : clamp01((since - TAP_REACH_S) / 0.4);
  return { x, y: y + away, ring, right: x > width / 2 };
}

/** Sets the overlay for the frame at `t`, and in a gameplay shot moves the real stick. */
export async function drawOverlay(
  page: Page,
  shot: Pitch2Shot,
  title: ShotTitle | null,
  lines: readonly ShotLine[],
  moments: readonly ShotMoment[],
  t: number,
  height: number,
): Promise<void> {
  let thumb: Drawn['thumb'] = null;
  const touch = shot.touches?.find((x) => t >= x.fromS && t < x.toS && x.stick !== undefined);
  if (touch?.stick !== undefined) {
    if (!hold.down) {
      hold.centre = await stickCentre(page, height);
      await page.mouse.move(hold.centre.x, hold.centre.y);
      await page.mouse.down();
      hold.down = true;
      hold.since = t;
    }
    /* The thumb leans over a quarter second, the way a real one rolls onto the stick. */
    const k = ease(clamp01((t - touch.fromS) / 0.25));
    const x = hold.centre.x + touch.stick[0] * STICK_RADIUS * 1.2 * k;
    const y = hold.centre.y + touch.stick[1] * STICK_RADIUS * 1.2 * k;
    await page.mouse.move(x, y);
    thumb = { x, y, ring: clamp01((t - hold.since) / 0.4), right: false };
  } else if (hold.down) {
    await page.mouse.up();
    hold.down = false;
  }
  const tap = shot.touches?.find((x) => t >= x.fromS && t < x.toS && x.tap !== undefined);
  if (tap?.tap !== undefined && thumb === null) {
    thumb = await tapAt(page, { fromS: tap.fromS, toS: tap.toS, tap: tap.tap }, t, height);
  }
  const line = lines.find((l) => t >= l.fromS - 0.1 && t < l.toS + 0.35);
  const who = speaker(line?.who ?? '');
  const drawn: Drawn = {
    place: title?.place ?? '',
    detail: title?.detail ?? '',
    title: title === null ? 0 : windowed(t, title.at, title.at + title.seconds, 0.45),
    name: who.name,
    text: line?.text ?? '',
    accent: who.accent,
    ink: who.ink,
    caption: line === undefined ? 0 : windowed(t, line.fromS - 0.1, line.toS + 0.35, 0.14),
    thumb,
    splat: (() => {
      const m = moments.find((x) => x.kind === 'splat' && t >= x.fromS && t < x.toS);
      return m === undefined ? -1 : t - m.fromS;
    })(),
    toast: (() => {
      const m = moments.find((x) => x.kind === 'toast' && t >= x.fromS && t < x.toS);
      return m === undefined ? 0 : windowed(t, m.fromS, m.toS + 1, 0.3);
    })(),
    toastTitle: moments.find((x) => x.kind === 'toast')?.title ?? '',
    toastText: moments.find((x) => x.kind === 'toast')?.text ?? '',
  };
  await page.evaluate((d) => {
    (globalThis as unknown as { __film2Draw?: (x: typeof d) => void }).__film2Draw?.(d);
  }, drawn);
}
