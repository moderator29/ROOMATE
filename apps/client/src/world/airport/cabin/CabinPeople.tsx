/**
 * Who is aboard when the player boards (AP-14): the passengers already in
 * their seats and the crew member, on the cast's own rigs and clips.
 * Barefoot, as every raccoon is unless it put shoes on.
 *
 * A seated passenger stands on the floor under the cushion's middle and
 * the seated clip lowers him onto it, knees bent and soles flat (the
 * cushion is at a raccoon's knee for exactly this, `AIRLINER_CABIN.cushionY`).
 * Some of them are doing something: dozing, on the phone, sipping a can,
 * chatting across the aisle (`CABIN_ACTING`). Everyone wears the lap belt.
 */

import { useMemo } from 'react';
import { Quaternion, Vector3 } from 'three';
import {
  AIRLINER_CABIN as C,
  CABIN_ACTING,
  CABIN_ENTRY,
  LAP_BELT as B,
  cabinRowZ,
  cabinSeatX,
  type CharacterBuild,
  type CharacterClip,
  type CharacterId,
  type Outfit,
} from '@roomate/content';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';

/** One flat strap from an anchor to the buckle: middle, length and turn. */
function strap(from: Vector3, to: Vector3): { at: Vector3; length: number; turn: Quaternion } {
  const along = to.clone().sub(from);
  const length = along.length();
  const turn = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.normalize());
  return { at: from.clone().add(to).multiplyScalar(0.5), length, turn };
}

/** The lap belt done up across a seated raccoon, in his seat's frame (origin on the floor). */
export function LapBelt({ x, z }: { readonly x: number; readonly z: number }): React.JSX.Element {
  const straps = useMemo(() => {
    const half = B.buckle[0] / 2;
    return ([1, -1] as const).map((side) =>
      strap(
        new Vector3(side * B.anchorX, B.anchorY, B.anchorZ),
        new Vector3(side * half, B.buckleY, B.buckleZ),
      ),
    );
  }, []);
  return (
    <group position={[x, 0, z]}>
      {straps.map((s, i) => (
        <mesh key={i} position={s.at} quaternion={s.turn}>
          <boxGeometry args={[s.length, B.strapThickM, B.strapWidthM]} />
          <meshStandardMaterial color={B.colour} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, B.buckleY + 0.004, B.buckleZ + 0.004]}>
        <boxGeometry args={B.buckle} />
        <meshStandardMaterial color={B.metal} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Where a seated raccoon's origin goes for a row and seat. */
export function cabinSeatOrigin(row: number, seat: number): readonly [number, number] {
  return [cabinSeatX(seat), cabinRowZ(row) + C.sitForward];
}

/** A raccoon in a seat: row from the front (0 first), seat 0 to 5 across, window to window. */
export function SeatedRaccoon({
  row,
  seat,
  who,
  build,
  worn,
  player = false,
  clip = 'seated',
  holding,
  belted = true,
}: {
  readonly row: number;
  readonly seat: number;
  readonly who: CharacterId;
  /** The player's own height, build and clothes; the cast wear their own. */
  readonly build?: CharacterBuild | undefined;
  readonly worn?: Outfit | undefined;
  readonly player?: boolean;
  readonly clip?: CharacterClip;
  readonly holding?: string | undefined;
  readonly belted?: boolean;
}): React.JSX.Element {
  const [x, z] = cabinSeatOrigin(row, seat);
  const motion = useMemo<MotionRef>(
    () => ({ current: { x, z, facing: 0, speed: 0, action: null, clip } }),
    [x, z, clip],
  );
  return (
    <group>
      <CharacterRig
        characterId={who}
        motion={motion}
        build={build}
        worn={worn}
        player={player}
        carrying={holding === undefined ? undefined : [holding]}
      />
      {belted && <LapBelt x={x} z={z} />}
    </group>
  );
}

/** The crew member: at the trolley serving, or at the door saying hello as he boards. */
function Crew({ service }: { readonly service: boolean }): React.JSX.Element {
  const motion = useMemo<MotionRef>(
    () => ({
      current: service
        ? {
            x: 0,
            z: cabinRowZ(C.trolleyRow) + 0.3 + C.crew.aheadOfTrolley,
            /* Facing aft, towards the trolley and the rows it is serving. */
            facing: Math.PI,
            speed: 0,
            action: 'stand-use',
          }
        : {
            /* In the galley's corner across from the door, turned to the door. */
            x: -1.15,
            z: CABIN_ENTRY.doorZ + 0.55,
            facing: Math.PI / 2 + 0.35,
            speed: 0,
            action: null,
            clip: 'wave',
          },
    }),
    [service],
  );
  return <CharacterRig characterId={C.crew.who} motion={motion} />;
}

export interface CabinSeat {
  readonly row: number;
  readonly seat: number;
}

/** Same row and same side of the aisle: the seats he has to squeeze past. */
function sameBlock(row: number, seat: number, free: CabinSeat): boolean {
  return row === free.row && seat < 3 === free.seat < 3;
}

/** Everyone aboard; `free` is the player's own seat, and the row he squeezes into is kept clear. */
export function CabinPeople({
  free = null,
  service = true,
}: {
  readonly free?: CabinSeat | null;
  readonly service?: boolean;
}): React.JSX.Element {
  const aboard = C.passengers.filter(([row, seat]) => free === null || !sameBlock(row, seat, free));
  return (
    <group>
      {aboard.map(([row, seat, who]) => {
        const acting = CABIN_ACTING.find((a) => a.row === row && a.seat === seat);
        return (
          <SeatedRaccoon
            key={`${row}-${seat}`}
            row={row}
            seat={seat}
            who={who}
            clip={acting?.clip ?? 'seated'}
            holding={acting?.holding}
          />
        );
      })}
      <Crew service={service} />
    </group>
  );
}
