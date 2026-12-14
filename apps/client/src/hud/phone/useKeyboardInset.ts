/**
 * How much of the screen the on-screen keyboard is covering, in pixels.
 *
 * A phone held sideways is 390px tall and its keyboard takes most of that,
 * so the compose bar has to ride up with it or the player types blind. The
 * visual viewport is the part of the page still showing; whatever it lost
 * at the bottom is the keyboard. Zero on a desktop, and zero while closed.
 */

import { useEffect, useState } from 'react';

export function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || viewport === null) {
      setInset(0);
      return undefined;
    }
    const measure = (): void => {
      const covered = window.innerHeight - viewport.height - viewport.offsetTop;
      /* Under 80px is a browser bar settling, not a keyboard. */
      setInset(covered > 80 ? Math.round(covered) : 0);
    };
    measure();
    viewport.addEventListener('resize', measure);
    viewport.addEventListener('scroll', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      viewport.removeEventListener('scroll', measure);
    };
  }, [active]);

  return inset;
}
