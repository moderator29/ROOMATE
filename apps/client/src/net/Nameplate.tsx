/**
 * The label above a raccoon: who is driving it, and which of the cast it is.
 *
 * Drawn as a DOM element through drei's `Html`, so the type is as crisp as
 * the rest of the interface and uses the same tokens. It is a billboard, it
 * shrinks with distance, it never takes a tap, and it sits in a z-index band
 * below the HUD so it can never cover a control.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Mic } from '../ui/icons/index.ts';
import type { Group } from 'three';
import { CHARACTER_HEIGHT_M } from '../scene/normaliseCharacter.ts';
import type { MotionRef } from '../scene/CharacterRig.tsx';

/** Clear of the ears. */
const PLATE_HEIGHT = CHARACTER_HEIGHT_M + 0.26;

export interface NameplateProps {
  readonly motion: MotionRef;
  readonly name: string;
  /** The character's role name, from the cast. */
  readonly role: string;
  /**
   * Live voice: `open` while their microphone is on, `speaking` while their
   * voice is actually coming through. The ring hangs off the plate's side,
   * so it can never sit on the name.
   */
  readonly live?: 'open' | 'speaking' | undefined;
  /**
   * True while a bubble is over this raccoon. The bubble carries the name
   * itself, so the plate fades out of its way rather than sitting on the
   * bubble's tail.
   */
  readonly quiet?: boolean;
}

export function Nameplate({
  motion,
  name,
  role,
  live,
  quiet = false,
}: NameplateProps): React.JSX.Element {
  const anchor = useRef<Group>(null);

  /**
   * drei's `Html` attaches its DOM element in a layout effect, and that effect
   * gives up silently when it runs in the same commit as the canvas tree: its
   * own anchor is not in the scene graph yet, and it never tries again. A
   * raccoon who is already in the flat when we arrive mounts in exactly that
   * commit, so their plate never appeared. One task later the canvas is up and
   * the plate attaches every time.
   */
  const [attached, setAttached] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setAttached(true), 0);
    return () => clearTimeout(id);
  }, []);

  useFrame(() => {
    const group = anchor.current;
    if (!group) return;
    group.position.set(
      motion.current.x,
      PLATE_HEIGHT + (motion.current.stand ?? 0),
      motion.current.z,
    );
  });

  if (!attached) return <group ref={anchor} />;

  return (
    <group ref={anchor}>
      <Html
        center
        sprite
        // Shrinks with distance like a real sign, but never to nothing.
        // Lower than it was: the plate read larger than the raccoon's head
        // on a phone. The type keeps its own scale and the whole sign
        // scales instead, so nothing drops below the type ramp.
        distanceFactor={7}
        // Under the HUD, over the world. The HUD's own layer is 2, so the
        // plate's band stops below it and a raccoon standing high on the
        // screen never puts its name over the status strip.
        zIndexRange={[1, 0]}
        pointerEvents="none"
        prepend
      >
        <div
          className={quiet ? 'nameplate nameplate--quiet' : 'nameplate'}
          data-testid="nameplate"
          data-name={name}
          data-quiet={quiet ? 'true' : 'false'}
        >
          <span className="nameplate__name">{name}</span>
          <span className="nameplate__role">{role}</span>
          {live === undefined ? null : (
            <span
              className={
                live === 'speaking'
                  ? 'nameplate__live nameplate__live--speaking'
                  : 'nameplate__live'
              }
              data-testid="live-ring"
              data-speaking={live === 'speaking' ? 'true' : 'false'}
              aria-hidden="true"
            >
              <Mic size={14} strokeWidth={2.6} />
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}
