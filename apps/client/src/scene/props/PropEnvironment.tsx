/**
 * Hands the room's own environment to every built prop (wave 57), so a
 * mirror, a glazed cabinet and a worktop reflect the flat they stand in.
 * The texture is shared and cached per renderer by `createRoomEnvironment`.
 * A lit home hands the same picture to its modelled furniture too.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { createRoomEnvironment, type RoomColours } from '../lighting/roomEnvironment.ts';
import { setHouseRoom } from './houseFamily.ts';
import { setPropEnvironment } from './materials.ts';

export function PropEnvironment({
  colours,
  things = colours,
  onThings,
}: {
  readonly colours?: RoomColours | undefined;
  /** What the modelled furniture wears, where it is not what the walls do. */
  readonly things?: RoomColours | undefined;
  /** How strongly the modelled furniture wears those colours. Left out, the sky lights it. */
  readonly onThings?: number | undefined;
}): null {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    setPropEnvironment(createRoomEnvironment(gl, colours));
  }, [gl, colours]);
  useEffect(() => {
    if (things === undefined || onThings === undefined) return undefined;
    setHouseRoom({ picture: createRoomEnvironment(gl, things), strength: onThings });
    return () => setHouseRoom(null);
  }, [gl, things, onThings]);
  return null;
}
