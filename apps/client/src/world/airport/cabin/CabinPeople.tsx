/**
 * Who is aboard when the player boards (AP-14): the passengers already in
 * their seats and the crew member serving from the trolley, on the cast's
 * own rigs and clips. Barefoot, as every raccoon is unless it put shoes on.
 *
 * The seat is the rest system's own (`restFrame`), so a passenger sits on
 * the cushion the way a visitor sits on a bench anywhere in the city.
 */

import { useMemo } from 'react';
import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX, type CharacterId } from '@roomate/content';
import { restFrame } from '@roomate/sim';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';

function Passenger({
  row,
  seat,
  who,
}: {
  readonly row: number;
  readonly seat: number;
  readonly who: CharacterId;
}): React.JSX.Element {
  const motion = useMemo<MotionRef>(() => {
    const x = cabinSeatX(seat);
    const z = cabinRowZ(row) + C.sitForward;
    const frame = restFrame({ x, z, surfaceY: C.cushionY, facing: 0, pose: 'sit' });
    return { current: { x, z, facing: frame.facing, speed: 0, action: 'sit', rest: frame } };
  }, [row, seat]);
  return <CharacterRig characterId={who} motion={motion} />;
}

function Crew(): React.JSX.Element {
  const motion = useMemo<MotionRef>(
    () => ({
      current: {
        x: 0,
        z: cabinRowZ(C.trolleyRow) + 0.3 + C.crew.aheadOfTrolley,
        /* Facing aft, towards the trolley and the rows it is serving. */
        facing: Math.PI,
        speed: 0,
        action: 'stand-use',
      },
    }),
    [],
  );
  return <CharacterRig characterId={C.crew.who} motion={motion} />;
}

export function CabinPeople(): React.JSX.Element {
  return (
    <group>
      {C.passengers.map(([row, seat, who]) => (
        <Passenger key={`${row}-${seat}`} row={row} seat={seat} who={who} />
      ))}
      <Crew />
    </group>
  );
}
