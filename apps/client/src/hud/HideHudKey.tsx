/**
 * The key that puts the buttons away, and brings them back.
 *
 * Benchmark 05 of 14 December: a corner key that clears the screen so the
 * room can be looked at. It is the one key that stays when everything else
 * goes, in the same place, so the way back is exactly where the way out was.
 * H does the same on a keyboard.
 *
 * It also writes `data-hud="hidden"` on the document, so the pieces drawn
 * outside the HUD (the stick's resting ghost, Go, the network chip) can step
 * aside in their own stylesheets.
 */

import { useEffect } from 'react';
import { Eye, EyeOff } from '../ui/icons/index.ts';
import { matchesControl, t } from '@roomate/content';
import { cx } from '../ui/cx.ts';
import { tap } from '../ui/index.ts';
import { useHudHidden } from './hudHidden.ts';
import styles from './hud.module.css';

/** Typing a name or a message must not fold the HUD away. */
function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function HideHudKey(): React.JSX.Element {
  const hidden = useHudHidden((s) => s.hidden);
  const toggle = useHudHidden((s) => s.toggle);

  useEffect(() => {
    const root = document.documentElement;
    if (hidden) root.dataset.hud = 'hidden';
    return () => {
      delete root.dataset.hud;
    };
  }, [hidden]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!matchesControl('hideHud', event) || event.repeat || typing(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [toggle]);

  /* Leaving the flat with the buttons away must not strand the next screen. */
  useEffect(() => () => useHudHidden.getState().show(), []);

  return (
    <button
      type="button"
      className={cx(styles.iconButton, hidden && styles.hideKeyOn)}
      aria-label={hidden ? t('hud.show') : t('hud.hide')}
      aria-pressed={hidden}
      title={hidden ? t('hud.show') : t('hud.hide')}
      onClick={() => {
        tap();
        toggle();
      }}
      data-testid="hud-hide"
    >
      {hidden ? <Eye size={18} aria-hidden /> : <EyeOff size={18} aria-hidden />}
    </button>
  );
}
