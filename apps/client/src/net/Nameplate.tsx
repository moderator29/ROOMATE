/**
 * The label above a raccoon: who is driving it, and which of the cast it is.
 *
 * Drawn as a DOM element through drei's `Html`, so the type is as crisp as
 * the rest of the interface and uses the same tokens. It is a billboard, it
 * shrinks with distance, it never takes a tap, and it sits in a z-index band
 * below the HUD so it can never cover a control.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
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
}

export function Nameplate({ motion, name, role }: NameplateProps): React.JSX.Element {
  const anchor = useRef<Group>(null);

  useFrame(() => {
    const group = anchor.current;
    if (!group) return;
    group.position.set(motion.current.x, PLATE_HEIGHT, motion.current.z);
  });

  return (
    <group ref={anchor}>
      <Html
        center
        sprite
        // Shrinks with distance like a real sign, but never to nothing.
        distanceFactor={9}
        // Under the HUD, over the world.
        zIndexRange={[20, 0]}
        pointerEvents="none"
        prepend
      >
        <div className="nameplate" data-testid="nameplate" data-name={name}>
          <span className="nameplate__name">{name}</span>
          <span className="nameplate__role">{role}</span>
        </div>
      </Html>
    </group>
  );
}
