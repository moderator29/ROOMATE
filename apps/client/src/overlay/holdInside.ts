/**
 * Where a small label over the world may stand: wholly on the screen, inside
 * the notch, under the top bars and clear of the stick and the keys.
 *
 * `holdInside` is the rule, as arithmetic. `playArea` reads the page for it a
 * few times a second, which is as often as a control moves.
 */

import { MARGIN, TAIL_CORNER } from './anchorFit.ts';
import { BUBBLE_GAP } from './bubbleLayout.ts';
import { safeSides } from './safeArea.ts';
import { topBands, topBlocks, type Band } from './topBands.ts';
import { screenSize, sizeOf } from './measured.ts';

export interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface PlayArea {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly bands: readonly Band[];
  /** The stick and every key along the bottom. */
  readonly controls: readonly Box[];
}

export interface Held {
  /** The label's foot, at its middle. */
  readonly x: number;
  readonly y: number;
  /** How far its tail slides back towards whoever is speaking. */
  readonly tail: number;
}

/**
 * Where a label's foot stands when its owner's head is at `x`, `y`, or null
 * when the owner is out of shot or there is no room left for it.
 */
export function holdInside(
  x: number,
  y: number,
  size: { readonly width: number; readonly height: number },
  area: PlayArea,
): Held | null {
  if (x < 0 || x > area.width || y < 0 || y > area.height) return null;
  const half = size.width / 2;
  const low = area.left + half;
  const high = area.right - half;
  if (low > high) return null;
  const at = Math.min(Math.max(x, low), high);
  const meets = (one: { left: number; right: number }): boolean =>
    one.right + BUBBLE_GAP > at - half && one.left - BUBBLE_GAP < at + half;

  const ceiling = area.bands
    .filter(meets)
    .reduce((foot, band) => Math.max(foot, band.bottom + BUBBLE_GAP), BUBBLE_GAP);
  let foot = Math.min(Math.max(y, ceiling + size.height), area.height - BUBBLE_GAP);
  /* From the lowest key up: over one of them may be into the next. */
  for (const key of area.controls.filter(meets).sort((a, b) => b.top - a.top)) {
    if (foot + BUBBLE_GAP > key.top && foot - size.height - BUBBLE_GAP < key.bottom) {
      foot = key.top - BUBBLE_GAP;
    }
  }
  if (foot - size.height < ceiling) return null;

  const reach = Math.max(0, half - TAIL_CORNER);
  return { x: at, y: foot, tail: Math.min(Math.max(x - at, -reach), reach) };
}

/** Whether a mark hung by its foot at `x`, `y` would sit under a control. */
export function underControl(
  x: number,
  y: number,
  size: { readonly width: number; readonly height: number },
  controls: readonly Box[],
): boolean {
  const half = size.width / 2;
  return controls.some(
    (one) =>
      one.right > x - half && one.left < x + half && one.bottom > y - size.height && one.top < y,
  );
}

/** Whether a plate hung by its foot at `x`, `y` would show through a bar along the top. */
export function underBar(
  x: number,
  y: number,
  size: { readonly width: number; readonly height: number },
  bands: readonly Band[],
): boolean {
  const half = size.width / 2;
  return bands.some(
    (one) => one.right > x - half && one.left < x + half && one.bottom > y - size.height,
  );
}

const CONTROLS = [
  '[data-testid="joystick-pad"]',
  /* Under the thumb while it is held. */
  '[data-testid="joystick"][data-held] [data-testid="joystick-live"] > *',
  '[data-testid="hud-actions"]',
  '[data-testid="go-slot"]',
  '[data-testid="counter-prompt"]',
  '[data-testid="drive-controls"]',
].join();

const FRESH_MS = 250;
let read: { at: number; area: PlayArea } | null = null;

function areaOf(bands: readonly Band[], controls: readonly Box[]): PlayArea {
  const { width, height } = screenSize();
  const safe = safeSides();
  return {
    width,
    height,
    left: safe.left + MARGIN,
    right: width - safe.right - MARGIN,
    bands,
    controls,
  };
}

/**
 * Where the bars and the controls stand. Read off the page the first time and
 * when the phone is turned; after that the browser is asked, a few times a
 * second, and answers once it has laid the page out for itself. Read in the
 * middle of a frame, each time was a layout of the whole page.
 */
export function playArea(): PlayArea {
  const now = performance.now();
  if (read?.area.width !== screenSize().width || typeof IntersectionObserver === 'undefined') {
    if (read !== null && now - read.at < FRESH_MS && read.area.width === screenSize().width)
      return read.area;
    const controls = [...document.querySelectorAll(CONTROLS)]
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.height > 0);
    read = { at: now, area: areaOf(topBands(), controls) };
  } else if (now - read.at >= FRESH_MS) {
    read.at = now;
    askWhereTheyStand();
  }
  return read.area;
}

/** Every bar and control watched once: the first word on each is where it stands. */
function askWhereTheyStand(): void {
  const blocks = new Set(topBlocks());
  const controls = [...document.querySelectorAll(CONTROLS)];
  if (blocks.size + controls.length === 0) {
    /* Nothing to be told about: a film, a menu over the world. */
    if (read !== null) read.area = areaOf([], []);
    return;
  }
  const watcher = new IntersectionObserver((entries) => {
    watcher.disconnect();
    if (read === null) return;
    const standing = entries.filter(({ boundingClientRect }) => boundingClientRect.height > 0);
    read.area = areaOf(
      standing.filter(({ target }) => blocks.has(target)).map((one) => one.boundingClientRect),
      standing.filter(({ target }) => !blocks.has(target)).map((one) => one.boundingClientRect),
    );
  });
  for (const element of [...blocks, ...controls]) watcher.observe(element);
}

/**
 * A thumb on the stick must not find a mark under it: what the mark draws is
 * hidden while it would be. The mark itself is the projector's to show, so it
 * is what stands in it that goes, and it is written only when it changes.
 */
export function keepOffControls(mark: HTMLElement, x: number, y: number): void {
  const drawn = mark.firstElementChild;
  if (!(drawn instanceof HTMLElement)) return;
  const wanted = underControl(x, y, sizeOf(mark), playArea().controls) ? 'hidden' : '';
  if (drawn.style.visibility !== wanted) drawn.style.visibility = wanted;
}
