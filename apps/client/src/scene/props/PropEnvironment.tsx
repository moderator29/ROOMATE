/**
 * Hands the room's own environment to every built prop (wave 57), so a
 * mirror, a glazed cabinet and a worktop reflect the flat they stand in.
 * The texture is shared and cached per renderer by `createRoomEnvironment`.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { createRoomEnvironment, type RoomColours } from '../lighting/roomEnvironment.ts';
import { setPropEnvironment } from './materials.ts';

export function PropEnvironment({ colours }: { readonly colours?: RoomColours | undefined }): null {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    setPropEnvironment(createRoomEnvironment(gl, colours));
  }, [gl, colours]);
  return null;
}
