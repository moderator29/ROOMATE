/**
 * Which boxes above an element have been scrolled, and by how much.
 *
 * A screen that never scrolls can still be moved: focus, or a child hung
 * past an edge, scrolls a hidden box to what is hidden. A spec opens each
 * step or panel and asks this of the thing that must hold still; the answer
 * it wants is an empty list.
 */

import type { Page } from '@playwright/test';

export function scrolledAbove(page: Page, testId: string): Promise<readonly string[]> {
  return page.evaluate((id) => {
    const found: string[] = [];
    let box: Element | null = document.querySelector(`[data-testid="${id}"]`);
    if (box === null) return [`no ${id}`];
    for (; box !== null; box = box.parentElement) {
      if (box.scrollLeft !== 0 || box.scrollTop !== 0) {
        const name = box.getAttribute('data-testid') ?? `${box.tagName}#${box.id}`;
        found.push(`${name} ${String(box.scrollLeft)},${String(box.scrollTop)}`);
      }
    }
    return found;
  }, testId);
}
