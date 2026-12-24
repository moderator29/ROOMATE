/**
 * Keeps an open-plan home's furniture from the lens where walls and shut
 * doors hide it (`behindWalls.ts`). The home kit builds its rooms apart and
 * leaves out whole ones (`HomeInterior.tsx`); a flat built in one piece asks
 * here which of its rooms can be seen into, by the same plan of the view.
 *
 * Whichever way the lens looks: what is off the picture is not drawn anyway,
 * and a quick turn never finds a room missing.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { sightWays, type InteriorDef } from '@roomate/content';
import { drawRooms } from '../../render/behindWalls.ts';
import { bodiesHere } from '../bodiesHere.ts';
import type { Doorway } from '../autoDoors.ts';
import { leafHung } from '../camera/doorLeaves.ts';
import { isShut, roomsSeen } from './roomsSeen.ts';

const eye = new Vector3();

export function RoomsBehindWalls({
  home,
  doors,
  focusRef,
}: {
  readonly home: InteriorDef;
  readonly doors: readonly Doorway[];
  readonly focusRef: { readonly current: readonly [number, number, number] };
}): null {
  const ways = useMemo(() => sightWays(home), [home]);
  const byId = useMemo(() => new Map(doors.map((door) => [door.id, door])), [doors]);
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { scene } = get();
    const before = scene.onBeforeRender.bind(scene);
    let here = true;
    /* Right before the picture, when lens, bodies and doors stand where this frame has them. */
    const look: typeof before = (...frame) => {
      before(...frame);
      if (!here || frame[2] !== get().camera) return;
      eye.setFromMatrixPosition(get().camera.matrixWorld);
      const [x, , z] = focusRef.current;
      const about = [{ x, z }, { x: eye.x, z: eye.z }, ...bodiesHere()];
      const shut = (id: string): boolean => {
        const door = byId.get(id);
        return door !== undefined && isShut(door, leafHung, about);
      };
      drawRooms(roomsSeen(home, ways, shut, [eye.x, eye.z], [x, z]));
    };
    scene.onBeforeRender = look;
    return () => {
      here = false;
      /* Somebody may have hooked in after: theirs then calls this one, which does nothing more. */
      if (scene.onBeforeRender === look) scene.onBeforeRender = before;
      drawRooms(null);
    };
  }, [get, home, ways, byId, focusRef]);
  return null;
}
