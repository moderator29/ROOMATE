/**
 * The last thing between the title screen and the flat.
 *
 * Filmed frame by frame, arriving in the flat used to go: the loading
 * screen, then one long moment of the HUD painted on an empty dark page
 * while three.js built the apartment, then the whole room cutting in at
 * once. Three states, two of them wrong.
 *
 * So the HUD brings its own curtain. It is armed only when the interface
 * gets there first — if the canvas has already painted, there is nothing to
 * hide and the curtain never shows — and it lifts a beat after the scene
 * has had a frame to draw itself, so the room fades up under it instead of
 * appearing. The beat is deliberate: a curtain that lifts the instant the
 * canvas exists shows a half-built room.
 *
 * It cannot trap anyone. Whatever happens to the scene, it is gone inside
 * `MAX_MS`.
 *
 * It is drawn in a portal on the body rather than inside the HUD, because
 * the HUD is a layer at `z-index: 2` inside the flat screen and the pause
 * button is its sibling at 3. Filmed at 360x780, that one button was left
 * floating on the dark while everything else was covered — a stacking
 * context cannot be escaped from the inside, however high the number is.
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prefersReducedMotion } from '../ui/index.ts';
import styles from './hud.module.css';

/** The shortest the curtain is ever up. Below this it reads as a flash. */
const MIN_MS = 260;
/** The longest, however slow the scene is. A curtain is not a cage. */
const MAX_MS = 2600;
/** How long the room takes to fade up once the curtain starts lifting. */
const LIFT_MS = 420;

function canvasPresent(): boolean {
  return document.querySelector('canvas') !== null;
}

export function Curtain(): React.JSX.Element | null {
  // Decided once, on the first render: is the interface here before the
  // scene? If the canvas already exists we would be covering a room the
  // player can see, which is the very flash this is here to prevent.
  const armed = useRef(!canvasPresent());
  const [up, setUp] = useState(armed.current);
  const [lifting, setLifting] = useState(false);

  useEffect(() => {
    if (!armed.current) return;
    const began = Date.now();
    let frame = 0;
    let timer = 0;

    const lift = (): void => {
      setLifting(true);
      timer = window.setTimeout(() => {
        setUp(false);
      }, LIFT_MS);
    };

    const look = (): void => {
      const waited = Date.now() - began;
      if (waited > MAX_MS || (canvasPresent() && waited >= MIN_MS)) {
        lift();
        return;
      }
      frame = window.requestAnimationFrame(look);
    };
    frame = window.requestAnimationFrame(look);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  if (!up) return null;

  return createPortal(
    <div
      className={lifting ? `${styles.curtain} ${styles.curtainLifting}` : styles.curtain}
      style={prefersReducedMotion() ? { transition: 'none' } : undefined}
      aria-hidden="true"
      data-testid="flat-curtain"
    />,
    document.body,
  );
}
