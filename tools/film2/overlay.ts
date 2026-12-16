/**
 * What film 2 draws over the game's picture: the location title in the
 * game's panel (gold bar, display type, the night scrim; the same look as
 * film 3's titles) and, in a gameplay shot, a thumb on the stick that
 * really drives it.
 *
 * `overlayScript` runs in the page before its own scripts and gives it
 * `__film2Draw`; `drawOverlay` sets every value for one frame, so nothing
 * here moves on its own clock.
 */

import type { Page } from '@playwright/test';
import type { Pitch2Shot } from '../../packages/content/src/index.ts';
import type { ShotTitle } from './titles.ts';

interface Drawn {
  readonly place: string;
  readonly detail: string;
  /** 0 hidden to 1 shown. */
  readonly title: number;
  readonly thumb: { readonly x: number; readonly y: number; readonly ring: number } | null;
}

/** Serialised into the page with `toString()`: it may use nothing from outside its own body. */
export function overlayScript(): void {
  const g = globalThis as unknown as { __film2Draw?: (d: Drawn) => void };
  let layer: HTMLDivElement | null = null;
  const css = `
#film2-layer{position:fixed;inset:0;pointer-events:none;z-index:2147483000;--u:calc(100vh/592);
  font-family:var(--font-text,'Nunito',system-ui,sans-serif);color:var(--c-cream,#f2f0eb)}
#film2-title{position:absolute;top:calc(var(--u)*34);left:calc(var(--u)*40);display:flex;
  gap:calc(var(--u)*14);padding:calc(var(--u)*14) calc(var(--u)*24) calc(var(--u)*14) calc(var(--u)*14);
  border-radius:calc(var(--u)*14);background:rgb(15 16 18 / 58%);backdrop-filter:blur(6px);
  box-shadow:0 calc(var(--u)*6) calc(var(--u)*24) rgb(0 0 0 / 22%)}
#film2-bar{width:calc(var(--u)*5);border-radius:calc(var(--u)*3);background:var(--c-identity-gold,#f5b427);
  transform-origin:top}
#film2-place{margin:0;font-family:var(--font-display,'Baloo 2',system-ui,sans-serif);font-weight:600;
  font-size:calc(var(--u)*34);line-height:1.05}
#film2-detail{margin:calc(var(--u)*4) 0 0;font-weight:700;font-size:calc(var(--u)*17);
  color:var(--c-cream-soft,#b2b4ba);letter-spacing:.02em}
#film2-thumb{position:absolute;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;
  background:radial-gradient(circle at 40% 35%,rgb(255 236 222 / 55%),rgb(214 170 150 / 42%));
  border:2px solid rgb(255 255 255 / 70%);box-shadow:0 3px 14px rgb(0 0 0 / 28%)}
#film2-ring{position:absolute;inset:-2px;border-radius:50%;border:2px solid rgb(255 255 255 / 60%)}`;
  const make = (): HTMLDivElement => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    const root = document.createElement('div');
    root.id = 'film2-layer';
    root.innerHTML =
      '<div id="film2-title"><span id="film2-bar"></span><div><p id="film2-place"></p>' +
      '<p id="film2-detail"></p></div></div><span id="film2-thumb"><span id="film2-ring"></span></span>';
    document.body.append(root);
    return root;
  };
  g.__film2Draw = (d) => {
    layer ??= make();
    const title = layer.querySelector<HTMLElement>('#film2-title');
    const bar = layer.querySelector<HTMLElement>('#film2-bar');
    const place = layer.querySelector<HTMLElement>('#film2-place');
    const detail = layer.querySelector<HTMLElement>('#film2-detail');
    const thumb = layer.querySelector<HTMLElement>('#film2-thumb');
    const ring = layer.querySelector<HTMLElement>('#film2-ring');
    if (!title || !bar || !place || !detail || !thumb || !ring) return;
    place.textContent = d.place;
    detail.textContent = d.detail;
    title.style.opacity = String(d.title);
    title.style.transform = `translateX(${String((1 - d.title) * -18)}px)`;
    bar.style.transform = `scaleY(${String(d.title)})`;
    title.style.display = d.title > 0 ? 'flex' : 'none';
    thumb.style.display = d.thumb === null ? 'none' : 'block';
    if (d.thumb !== null) {
      thumb.style.left = `${String(d.thumb.x)}px`;
      thumb.style.top = `${String(d.thumb.y)}px`;
      ring.style.opacity = String(1 - d.thumb.ring);
      ring.style.transform = `scale(${String(1 + d.thumb.ring * 0.9)})`;
    }
  };
}

const ease = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

/** The title's showing, 0 to 1: in and out over 0.45 s. */
function shown(title: ShotTitle | null, t: number): number {
  if (title === null) return 0;
  const into = clamp01((t - title.at) / 0.45);
  const out = clamp01((title.at + title.seconds - t) / 0.45);
  return ease(Math.min(into, out));
}

/** Travel of the stick's knob from its centre, pixels (`input/Joystick.tsx`). */
const STICK_RADIUS = 38;

interface StickHold {
  down: boolean;
  centre: { x: number; y: number } | null;
  since: number;
}
const hold: StickHold = { down: false, centre: null, since: 0 };

/** Where the thumb lands on the stick's zone: low in the left corner, inside a thumb's reach. */
async function stickCentre(page: Page, height: number): Promise<{ x: number; y: number }> {
  const box = await page.locator('[data-testid="joystick"]').boundingBox();
  if (box === null) return { x: 150, y: height - 130 };
  return { x: box.x + Math.min(150, box.width / 2), y: box.y + box.height - 120 };
}

/** Sets the overlay for the frame at `t`, and in a gameplay shot moves the real stick. */
export async function drawOverlay(
  page: Page,
  shot: Pitch2Shot,
  title: ShotTitle | null,
  t: number,
  _width: number,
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
    const centre = hold.centre ?? { x: 150, y: height - 130 };
    /* The thumb leans over a quarter second, the way a real one rolls onto the stick. */
    const k = ease(clamp01((t - touch.fromS) / 0.25));
    const x = centre.x + touch.stick[0] * STICK_RADIUS * 1.2 * k;
    const y = centre.y + touch.stick[1] * STICK_RADIUS * 1.2 * k;
    await page.mouse.move(x, y);
    thumb = { x, y, ring: clamp01((t - hold.since) / 0.4) };
  } else if (hold.down) {
    await page.mouse.up();
    hold.down = false;
  }
  const drawn: Drawn = {
    place: title?.place ?? '',
    detail: title?.detail ?? '',
    title: shown(title, t),
    thumb,
  };
  await page.evaluate((d) => {
    (globalThis as unknown as { __film2Draw?: (x: typeof d) => void }).__film2Draw?.(d);
  }, drawn);
}
