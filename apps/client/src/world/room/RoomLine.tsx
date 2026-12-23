/** What he makes of what he has just looked at or read, over his own head. */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CHARACTER_HEIGHT_M } from '../../scene/normaliseCharacter.ts';
import type { MotionRef } from '../../scene/CharacterRig.tsx';
import { TalkBubbles, type SaidNow } from '../life/TalkBubbles.tsx';
import { useRoomKey } from './roomThing.ts';

/** The bubble's tail lands this far over his ears, metres. */
const LIFT_M = 0.28;

export function RoomLine({ motion }: { readonly motion: MotionRef }): React.JSX.Element {
  const talk = useRef<readonly SaidNow[]>([]);
  useFrame(() => {
    const { said } = useRoomKey.getState();
    const { x, z } = motion.current;
    talk.current =
      said === null
        ? []
        : [
            {
              key: `room-${String(said.count)}`,
              x,
              y: CHARACTER_HEIGHT_M + LIFT_M,
              z,
              text: said.text,
              murmur: false,
            },
          ];
  });
  return <TalkBubbles talkRef={talk} />;
}
