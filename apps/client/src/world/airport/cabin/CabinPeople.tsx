/**
 * Who is aboard when the player boards (AP-14): the passengers already in
 * their seats and the crew member serving from the trolley, on the cast's
 * own rigs and clips. Barefoot, as every raccoon is unless it put shoes on.
 *
 * The seat is the rest system's own (`restFrame`), so a passenger sits on
 * the cushion the way a visitor sits on a bench anywhere in the city.
 */

import { useMemo } from 'react';
import {
  AIRLINER_CABIN as C,
  cabinRowZ,
  cabinSeatX,
  type CharacterBuild,
  type CharacterId,
  type Outfit,
} from '@roomate/content';
import { restFrame } from '@roomate/sim';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';

/** A raccoon in a seat: row from the front (0 first), seat 0 to 5 across, window to window. */
export function SeatedRaccoon({
  row,
  seat,
  who,
  build,
  worn,
  player = false,
}: {
  readonly row: number;
  readonly seat: number;
  readonly who: CharacterId;
  /** The player's own height, build and clothes; the cast wear their own. */
  readonly build?: CharacterBuild | undefined;
  readonly worn?: Outfit | undefined;
  readonly player?: boolean;
}): React.JSX.Element {
  const motion = useMemo<MotionRef>(() => {
    const x = cabinSeatX(seat);
    const z = cabinRowZ(row) + C.sitForward;
    const frame = restFrame({ x, z, surfaceY: C.cushionY, facing: 0, pose: 'sit' });
    return { current: { x, z, facing: frame.facing, speed: 0, action: 'sit', rest: frame } };
  }, [row, seat]);
  return (
    <CharacterRig characterId={who} motion={motion} build={build} worn={worn} player={player} />
  );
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

export interface CabinSeat {
  readonly row: number;
  readonly seat: number;
}

/** Everyone aboard; `free` is the player's own seat, which nobody else sits in. */
export function CabinPeople({
  free = null,
}: {
  readonly free?: CabinSeat | null;
}): React.JSX.Element {
  const aboard = C.passengers.filter(
    ([row, seat]) => free === null || row !== free.row || seat !== free.seat,
  );
  return (
    <group>
      {aboard.map(([row, seat, who]) => (
        <SeatedRaccoon key={`${row}-${seat}`} row={row} seat={seat} who={who} />
      ))}
      <Crew />
    </group>
  );
}
