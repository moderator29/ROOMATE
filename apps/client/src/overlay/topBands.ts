/**
 * Keeping a world-anchored bubble out from under the bars along the top.
 *
 * Both speech layers use it, the roommates' and the players': a raccoon near
 * the top of a phone held sideways put his line over the purse.
 */

/** How far below the screen's top, or a top bar's foot, a bubble keeps. */
const TOP_GAP = 6;

export interface Band {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * What a bubble may not rise into: the screen's own top, and the top bars.
 *
 * Read from the page, not a fixed number, because the bar is a full-width
 * strip in the game and two chips at the left in the test harness: a fixed
 * band either cut a bubble off under the strip or pushed one down over its
 * raccoon's face where nothing was in the way. A surface marks its bar with
 * `data-top-strip`; `"items"` means each child is its own block.
 */
export function topBands(): readonly Band[] {
  return topBlocks()
    .map((block) => block.getBoundingClientRect())
    .filter((box) => box.height > 0)
    .map(({ left, right, bottom }) => ({ left, right, bottom }));
}

/** The bars themselves, each a block of its own. */
export function topBlocks(): readonly Element[] {
  return [...document.querySelectorAll<HTMLElement>('[data-top-strip]')].flatMap((strip) =>
    strip.dataset['topStrip'] === 'items' ? [...strip.children] : [strip],
  );
}

/**
 * Lower a bubble just enough that its top clears whatever is above it.
 *
 * Measured on the anchor, which the drop never moves, and not on the bubble
 * it moves: a bubble that eases into place reports a half-way top, and
 * reading that back made the drop see-saw between two values every frame.
 */
export function dropUnderTop(element: HTMLElement, bands: readonly Band[]): void {
  const box = element.getBoundingClientRect();
  const shift = Number.parseFloat(element.style.getPropertyValue('--shift')) || 0;
  const left = box.left + shift;
  const right = box.right + shift;
  let clear = 0;
  for (const band of bands) {
    if (band.right > left && band.left < right) clear = Math.max(clear, band.bottom);
  }
  const drop = Math.max(0, clear + TOP_GAP - box.top);
  const current = Number.parseFloat(element.style.getPropertyValue('--drop')) || 0;
  if (Math.abs(drop - current) > 0.5) element.style.setProperty('--drop', `${drop.toFixed(0)}px`);
}
