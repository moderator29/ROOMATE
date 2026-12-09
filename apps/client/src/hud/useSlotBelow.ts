import { useEffect, type RefObject } from 'react';

/**
 * Publishes where the HUD's top-left column ends, as `--hud-left-end` on the
 * document, so a control that lives outside the HUD can stand in the slot
 * under it rather than guess a pixel figure that the quest card outgrows.
 *
 * The flat's network bar (`net/play/play.module.css`, chat and mic) is the
 * one tenant: it reads `top: var(--hud-left-end, ...)`.
 */
export function useSlotBelow(column: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = column.current;
    if (element === null) return;
    const root = document.documentElement;
    const publish = (): void => {
      const end = Math.ceil(element.getBoundingClientRect().bottom);
      root.style.setProperty('--hud-left-end', `${String(end + 8)}px`);
    };
    publish();
    const watcher = new ResizeObserver(publish);
    watcher.observe(element);
    window.addEventListener('resize', publish);
    return () => {
      watcher.disconnect();
      window.removeEventListener('resize', publish);
      root.style.removeProperty('--hud-left-end');
    };
  }, [column]);
}
