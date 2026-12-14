import { useEffect, type RefObject } from 'react';

/**
 * Publishes where the HUD's top-left line sits, on the document, so a
 * control that lives outside the HUD can stand beside it or under it rather
 * than guess a pixel figure that the quest pill outgrows.
 *
 * - `--hud-line-top` and `--hud-line-end`: the top of the line and its right
 *   edge. The flat's network chip (`net/play/play.module.css`) stands at the
 *   end of the line, so Play together and the quest are one slim row (D-001).
 * - `--hud-left-end`: under the line, for anything that needs a row of its
 *   own.
 *
 * `remount` is whatever makes the HUD draw the line afresh (it is not drawn
 * while the buttons are put away), so the watcher follows the new element.
 */
export function useSlotBelow(line: RefObject<HTMLElement | null>, remount: unknown): void {
  useEffect(() => {
    const element = line.current;
    if (element === null) return;
    const root = document.documentElement;
    const publish = (): void => {
      const box = element.getBoundingClientRect();
      root.style.setProperty('--hud-left-end', `${String(Math.ceil(box.bottom) + 8)}px`);
      root.style.setProperty('--hud-line-top', `${String(Math.floor(box.top))}px`);
      root.style.setProperty('--hud-line-end', `${String(Math.ceil(box.right) + 8)}px`);
    };
    publish();
    const watcher = new ResizeObserver(publish);
    watcher.observe(element);
    window.addEventListener('resize', publish);
    return () => {
      watcher.disconnect();
      window.removeEventListener('resize', publish);
      root.style.removeProperty('--hud-left-end');
      root.style.removeProperty('--hud-line-top');
      root.style.removeProperty('--hud-line-end');
    };
  }, [line, remount]);
}
