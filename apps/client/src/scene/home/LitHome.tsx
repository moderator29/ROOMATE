/**
 * Real light for a home built the old way (`InteriorDef.light`): the key and
 * the lamps of the room he is in, and the soft shade everybody and everything
 * stands in. The home kit's own pieces, over a floor that is not on the kit.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { FLAT_LAMPS_DRAWN, FOOT_SPOTS, type HomeLight, type InteriorDef } from '@roomate/content';
import { FootSpots } from '../../render/FootSpots.tsx';
import { HomeGlows } from './HomeGlows.tsx';
import { HomeLamps } from './HomeLamps.tsx';
import { ObjectShades } from './ObjectShades.tsx';

/** The flat's pale boards take more shade than the loft's before it reads as ground under a foot. */
const SHADE_DARK = 0.88;

export function LitHome({
  home,
  light,
  focusRef,
  hour,
}: {
  readonly home: InteriorDef;
  readonly light: HomeLight;
  readonly focusRef: { readonly current: readonly [number, number, number] };
  readonly hour: number;
}): React.JSX.Element | null {
  const [room, setRoom] = useState(home.rooms[0]);
  const now = useRef(room);
  const lit = useMemo(() => ({ light }), [light]);
  useFrame(() => {
    const [x, , z] = focusRef.current;
    const inside = home.rooms.find((r) => x >= r.x[0] && x < r.x[1] && z >= r.z[0] && z < r.z[1]);
    /* In a doorway he is in no room: the last one stays lit. */
    if (inside === undefined || inside === now.current) return;
    now.current = inside;
    setRoom(inside);
  });
  return (
    <>
      {room === undefined ? null : (
        <HomeLamps shell={lit} room={room} hour={hour} drawn={FLAT_LAMPS_DRAWN} />
      )}
      {/* Every room's at once: a room looked into has its lamps on too. */}
      <HomeGlows patches={light.glows} hour={hour} />
      <ObjectShades objects={home.objects} dark={SHADE_DARK} />
      <FootSpots look={FOOT_SPOTS.home} dark={SHADE_DARK} />
    </>
  );
}
