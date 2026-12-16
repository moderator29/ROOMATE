/**
 * The Landlord in the flat's front door while his notice is being served.
 *
 * The notice is a scene at the door (`EVICTION_NOTICE`), but nobody stood
 * in it: the paper came from an empty doorway. He stands just inside the
 * front door, facing into the flat, for as long as the notice is open, and
 * is gone when it is answered.
 */

import { useRef } from 'react';
import { DOOR_KNOCK, EVICTION_NOTICE, FLAT_3B } from '@roomate/content';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { useGameStore } from '../../game/store.ts';

/** Where he stands: the middle of the door in its wall, stepped into the room along the wall's inward side. */
function doorStand(): { x: number; z: number; facing: number } | null {
  const wall = FLAT_3B.walls.find((w) => w.id === DOOR_KNOCK.doorWall);
  const opening = wall?.openings?.[0];
  if (wall === undefined || opening === undefined) return null;
  const [ax, az] = wall.from;
  const [bx, bz] = wall.to;
  const length = Math.hypot(bx - ax, bz - az) || 1;
  const along = [(bx - ax) / length, (bz - az) / length] as const;
  /* The flat's side of its west wall, walked north to south, is east: the along vector turned a quarter. */
  const inward = [along[1], -along[0]] as const;
  const x = ax + along[0] * opening.at + inward[0] * DOOR_KNOCK.standInside;
  const z = az + along[1] * opening.at + inward[1] * DOOR_KNOCK.standInside;
  return { x, z, facing: Math.atan2(inward[0], inward[1]) };
}

const STAND = doorStand();

export function LandlordAtDoor(): React.JSX.Element | null {
  const serving = useGameStore((s) => s.confrontation?.def.id === EVICTION_NOTICE.id);
  const motion = useRef<Motion>({
    x: STAND?.x ?? 0,
    z: STAND?.z ?? 0,
    facing: STAND?.facing ?? 0,
    speed: 0,
    action: null,
    clip: 'hands-hips',
  });
  if (!serving || STAND === null) return null;
  return <CharacterRig characterId="landlord" motion={motion} />;
}
