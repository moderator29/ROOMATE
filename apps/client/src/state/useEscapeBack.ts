/**
 * Escape leaves the screen, on a keyboard.
 *
 * `CLAUDE.md` §3: touch is the main input and desktop adds keyboard and
 * mouse on top. Every screen below Home has had a back paddle for weeks and
 * no key bound to it, so a desktop player reached for Escape, got nothing,
 * and reached for the browser's own Back — which is the one control that
 * can take them out of the game.
 *
 * Four things it will not do, each one a way this would be worse than
 * nothing:
 *
 * 1. **Not over a sheet or a modal.** Escape belongs to the thing on top
 *    while there is one, and `dismissStack.ts` is how it knows.
 * 2. **Not while the player is typing.** Escape in a text field is how you
 *    abandon what you are writing, and some browsers bind it that way; a
 *    screen that jumped out from under a half-typed message would be worse
 *    than no key at all.
 * 3. **Not on a screen with no way back.** Home, the title and the flat
 *    carry no back arrow, and a key that does what no button does is a
 *    control nobody can discover.
 * 4. **Not instead of the button.** It calls the same `back()` the paddle
 *    calls, so there is one behaviour and the table in `returnTo.ts`
 *    answers for both.
 */

import { useEffect } from 'react';
import { dismissHeld } from '../ui/dismissStack.ts';
import { hasBack } from './returnTo.ts';
import { useRouter } from './router.ts';

/** True while the keystroke belongs to something the player is writing in. */
function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function useEscapeBack(): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (dismissHeld() || typing(event.target)) return;
      const { route, back } = useRouter.getState();
      if (!hasBack(route)) return;
      event.preventDefault();
      back();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}
