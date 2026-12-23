/**
 * A thing sold, on its way: off the counter, over in an arc, into the bag,
 * and the bag gives under it. Played only once the purse has said yes.
 *
 * With less motion asked for nothing travels: the thing fades where it
 * stands and the bag simply brightens for a moment.
 */

import { prefersReducedMotion } from '../../ui/index.ts';

const token = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A token's time in milliseconds. */
function ms(name: string): number {
  const value = Number.parseFloat(token(name));
  return Number.isFinite(value) ? value : 0;
}

export async function dropInBag(
  thing: HTMLElement,
  from: DOMRect,
  bag: HTMLElement,
): Promise<void> {
  if (prefersReducedMotion()) {
    thing.style.opacity = '0';
    await bag.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 200 }).finished;
    return;
  }
  const to = bag.getBoundingClientRect();
  const half = thing.offsetWidth / 2;
  const at = (x: number, y: number, scale: number): string =>
    `translate(${String(x - half)}px, ${String(y - half)}px) scale(${String(scale)})`;
  const start = { x: from.left, y: from.top - half * 0.6 };
  const end = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
  await thing.animate(
    [
      { transform: at(start.x, start.y, 1), opacity: 1, easing: token('--rm-ease-out') },
      {
        transform: at(start.x + (end.x - start.x) * 0.45, Math.min(start.y, end.y) - 34, 0.8),
        opacity: 1,
        offset: 0.5,
        easing: token('--rm-ease-in'),
      },
      { transform: at(end.x, end.y, 0.18), opacity: 0.9 },
    ],
    { duration: ms('--rm-dur-reveal'), fill: 'both' },
  ).finished;
  thing.style.opacity = '0';
  void bag.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.16, 0.84) translateY(4px)', offset: 0.25 },
      { transform: 'scale(0.94, 1.1) translateY(-3px)', offset: 0.6 },
      { transform: 'scale(1)' },
    ],
    { duration: ms('--rm-dur-scene'), easing: token('--rm-ease-out') },
  );
}
