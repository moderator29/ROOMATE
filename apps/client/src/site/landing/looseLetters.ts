/**
 * The greeting's letters are not stuck down. A finger or a mouse that comes
 * close shoves them out of its way; each one tips, slides, and walks back to
 * its place. Transforms only, and only while somebody is pushing.
 */

/** How near, in letter heights, a push is felt. */
const REACH = 0.85;
/** How far the nearest letter goes, in letter heights. */
const SHOVE = 0.34;
const TIP_DEG = 16;
const BACK_MS = 900;

/** Makes every `[data-letter]` in the title loose; returns how to stop. */
export function loosen(area: HTMLElement, title: HTMLElement): () => void {
  const letters = [...title.querySelectorAll<HTMLElement>('[data-letter]')];
  const pushed = new WeakMap<HTMLElement, Animation>();
  const css = getComputedStyle(title);
  const out = css.getPropertyValue('--ease-enter').trim();
  const back = css.getPropertyValue('--ease-chaos').trim();
  let last = 0;
  const push = (event: PointerEvent): void => {
    /* One look at the letters every other frame is plenty. */
    if (event.type === 'pointermove' && event.timeStamp - last < 32) return;
    last = event.timeStamp;
    const box = title.getBoundingClientRect();
    if (event.clientY < box.top - 40 || event.clientY > box.bottom + 40) return;
    const near = letters.map((letter) => ({ letter, at: letter.getBoundingClientRect() }));
    for (const { letter, at } of near) {
      const size = letter.offsetHeight;
      const dx = at.left + at.width / 2 - event.clientX;
      const dy = at.top + at.height / 2 - event.clientY;
      const away = Math.hypot(dx, dy);
      const force = 1 - away / (size * REACH);
      if (force <= 0 || pushed.get(letter)?.playState === 'running') continue;
      const go = (size * SHOVE * force) / Math.max(away, 1);
      const tip = Math.sign(dx || 1) * TIP_DEG * force;
      title.dataset['loose'] = '';
      pushed.set(
        letter,
        letter.animate(
          [
            { transform: 'none', easing: out },
            {
              transform: `translate(${(dx * go).toFixed(1)}px, ${(dy * go).toFixed(1)}px) rotate(${tip.toFixed(1)}deg)`,
              offset: 0.18,
              easing: back,
            },
            { transform: 'none' },
          ],
          BACK_MS,
        ),
      );
    }
  };
  area.addEventListener('pointermove', push, { passive: true });
  area.addEventListener('pointerdown', push, { passive: true });
  return () => {
    area.removeEventListener('pointermove', push);
    area.removeEventListener('pointerdown', push);
  };
}
