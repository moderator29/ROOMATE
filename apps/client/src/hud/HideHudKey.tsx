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
import { Maximize, Minimize } from '../ui/icons/index.ts';
import { matchesControl, t } from '@roomate/content';
import { IconButton } from '../kit/index.ts';
import { useHudHidden } from './hudHidden.ts';
import { isTyping } from '../input/typing.ts';
import { useLeaving } from '../ui/leaving.ts';

export function HideHudKey(): React.JSX.Element {
  const hidden = useHudHidden((s) => s.hidden);
  const toggle = useHudHidden((s) => s.toggle);

  const leaving = useLeaving();
  useEffect(() => {
    const root = document.documentElement;
    if (hidden) root.dataset.hud = 'hidden';
    return () => {
      delete root.dataset.hud;
    };
  }, [hidden]);

  useEffect(() => {
    if (leaving) return;
    const onKey = (event: KeyboardEvent): void => {
      if (!matchesControl('hideHud', event) || event.repeat || isTyping(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [toggle, leaving]);

  /* Leaving the flat with the buttons away must not strand the next screen. */
  useEffect(() => {
    if (leaving) useHudHidden.getState().show();
    return () => {
      useHudHidden.getState().show();
    };
  }, [leaving]);

  return (
    <IconButton
      icon={hidden ? Minimize : Maximize}
      size="s"
      label={hidden ? t('hud.show') : t('hud.hide')}
      pressed={hidden}
      onClick={toggle}
      testId="hud-hide"
    />
  );
}
