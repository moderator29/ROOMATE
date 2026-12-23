/**
 * Turns down the light that comes from everywhere (the page's ambient and
 * sky lights, and what surfaces take from the surroundings), so that a sun
 * makes real brights and darks. The photographer's stage only; everything is
 * put back when the shot is over.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { roomShare } from './roomShare.ts';

export function RoomLight({ share }: { readonly share: number }): null {
  const scene = useThree((state) => state.scene);
  const room = useMemo(roomShare, []);
  /* After the page's own lamps are written, before the frame is drawn: the stage's own place in the queue. */
  useFrame(() => {
    room.hold(scene, share);
  }, 0.5);
  useEffect(
    () => () => {
      room.release(scene);
    },
    [room, scene],
  );
  return null;
}
