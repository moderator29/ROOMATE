/**
 * Who is aboard when the player boards (AP-14): the passengers already in
 * their seats and the crew member, on the cast's own rigs and clips.
 * Barefoot, as every raccoon is unless it put shoes on.
 *
 * A seated passenger's origin is on the floor, his back's depth ahead of the
 * backrest (`cabinSitForward`), and the seated clip lowers him onto the
 * cushion, knees bent and soles flat, whatever his build (`fitSeat` in
 * `authorClips.ts`).
 * Some of them are doing something: dozing, on the phone, sipping a can,
 * chatting across the aisle (`CABIN_ACTING`). Everyone wears the lap belt.
 */

import { useMemo } from 'react';
import { Matrix4, Quaternion, Vector3 } from 'three';
import {
  AIRLINER_CABIN as C,
  BELT_OVER_HIP_M,
  CABIN_ACTING,
  CABIN_ENTRY,
  LAP_BELT as B,
  SEATED_HIP_AHEAD_M,
  SEAT_HIP_M,
  WORK_COSTUMES,
  cabinRowZ,
  cabinSeatX,
  cabinSitForward,
  seatBody,
  type CharacterBuild,
  type CharacterClip,
  type CharacterId,
  type Outfit,
} from '@roomate/content';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';

const UP = new Vector3(0, 1, 0);

/** One length of strap from `from` to `to`: upright, its flat face turned out from him. */
function strap(from: Vector3, to: Vector3): { at: Vector3; length: number; turn: Quaternion } {
  const along = to.clone().sub(from);
  const length = along.length();
  along.normalize();
  const up = UP.clone().addScaledVector(along, -UP.dot(along)).normalize();
  const out = new Vector3().crossVectors(along, up);
  const turn = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along, up, out));
  return { at: from.clone().add(to).multiplyScalar(0.5), length, turn };
}

/**
 * The lap belt done up on a seated raccoon, in his seat's frame (origin on
 * the floor at his origin): from the anchors beside his hips, up past them
 * and round the front of his belly at belt height to the buckle, standing a
 * finger off his fur all the way (`SEAT_BODY`, measured off his model).
 */
export function LapBelt({
  x,
  z,
  who,
}: {
  readonly x: number;
  readonly z: number;
  readonly who: CharacterId;
}): React.JSX.Element {
  const body = seatBody(who);
  const { straps, buckle } = useMemo(() => {
    const y = SEAT_HIP_M + BELT_OVER_HIP_M;
    const hipZ = SEATED_HIP_AHEAD_M;
    const half = body.beltHalf + B.clearM;
    const front = body.beltFront + B.clearM;
    const anchorX = C.seatWidth / 2 - B.anchorInM;
    const pieces: { at: Vector3; length: number; turn: Quaternion }[] = [];
    for (const side of [1, -1] as const) {
      const path = [new Vector3(side * anchorX, B.anchorY, hipZ - 0.02)];
      for (let i = 0; i <= B.arcSteps; i += 1) {
        const a = (i / B.arcSteps) * (Math.PI / 2);
        path.push(new Vector3(side * half * Math.cos(a), y, hipZ + front * Math.sin(a)));
      }
      for (let i = 1; i < path.length; i += 1) {
        const from = path[i - 1];
        const to = path[i];
        if (from !== undefined && to !== undefined) pieces.push(strap(from, to));
      }
    }
    return { straps: pieces, buckle: new Vector3(0, y, hipZ + front + B.buckle[2] / 2) };
  }, [body]);
  return (
    <group position={[x, 0, z]}>
      {straps.map((s, i) => (
        <mesh key={i} position={s.at} quaternion={s.turn} castShadow>
          <boxGeometry args={[s.length + 0.004, B.strapWidthM, B.strapThickM]} />
          <meshStandardMaterial color={B.colour} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={buckle} castShadow>
        <boxGeometry args={B.buckle} />
        <meshStandardMaterial color={B.metal} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Where a seated raccoon's origin goes for a row and seat: his build sets how far forward. */
export function cabinSeatOrigin(
  row: number,
  seat: number,
  who: CharacterId,
): readonly [number, number] {
  return [cabinSeatX(seat), cabinRowZ(row) + cabinSitForward(who)];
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
  const [x, z] = cabinSeatOrigin(row, seat, who);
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
      {belted && <LapBelt x={x} z={z} who={who} />}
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
  /* ROOMATE's gold wings on the chest: the airline's own crew. */
  return (
    <CharacterRig characterId={C.crew.who} motion={motion} worn={WORK_COSTUMES['cabin-crew']} />
  );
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
