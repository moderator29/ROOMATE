/**
 * Who is aboard when the player boards (AP-14): the passengers already in
 * their seats and the crew member, on the cast's own rigs and clips.
 * Barefoot, as every raccoon is unless it put shoes on.
 *
 * A seated passenger is put on his place as he is on a chair at home, his
 * legs his own length and his feet on the floor (`cabinSeat.ts`).
 * Some of them are doing something: dozing, on the phone, sipping a can,
 * chatting across the aisle (`CABIN_ACTING`). Everyone wears the lap belt.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4, Quaternion, Vector3, type Group, type Object3D } from 'three';
import {
  AIRLINER_CABIN as C,
  CABIN_ACTING,
  CABIN_ENTRY,
  LAP_BELT as B,
  WORK_COSTUMES,
  cabinRowZ,
  type CharacterClip,
  type CharacterId,
  type Outfit,
} from '@roomate/content';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';
import { cabinSeatFrame } from './cabinSeat.ts';
import { lapBeltPath } from './lapBeltPath.ts';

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
 * The lap belt on a seated raccoon (`lapBeltPath`), done up or, while he
 * pulls it across, `closed` of the way round. `on` is the group he is drawn
 * in: the belt lies across his own hips, wherever his build has put them.
 */
export function LapBelt({
  on,
  who,
  closed = 1,
}: {
  readonly on: { readonly current: Group | null };
  readonly who: CharacterId;
  readonly closed?: number;
}): React.JSX.Element {
  const belt = useRef<Group | null>(null);
  const hips = useRef<Object3D | null>(null);
  useFrame(() => {
    const g = belt.current;
    if (g === null || g.parent === null) return;
    hips.current ??= on.current?.getObjectByName('mixamorigHips') ?? null;
    g.visible = hips.current !== null;
    if (hips.current !== null) {
      g.parent.worldToLocal(hips.current.getWorldPosition(g.position));
    }
  });
  const { straps, buckle } = useMemo(() => {
    const path = lapBeltPath(who, closed);
    const pieces: { at: Vector3; length: number; turn: Quaternion }[] = [];
    for (const half of path.halves) {
      for (let i = 1; i < half.length; i += 1) {
        const from = half[i - 1];
        const to = half[i];
        if (from !== undefined && to !== undefined) pieces.push(strap(from, to));
      }
    }
    return { straps: pieces, buckle: path.buckle };
  }, [who, closed]);
  return (
    <group ref={belt} visible={false}>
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

/** A raccoon in a seat: row from the front (0 first), seat 0 to 5 across, window to window. */
export function SeatedRaccoon({
  row,
  seat,
  who,
  worn,
  player = false,
  clip = 'seated',
  holding,
  belted = true,
}: {
  readonly row: number;
  readonly seat: number;
  readonly who: CharacterId;
  /** The player's own clothes; the cast wear their own. */
  readonly worn?: Outfit | undefined;
  readonly player?: boolean;
  readonly clip?: CharacterClip;
  readonly holding?: string | undefined;
  readonly belted?: boolean;
}): React.JSX.Element {
  const motion = useMemo<MotionRef>(() => {
    const rest = cabinSeatFrame(row, seat);
    const { x, z } = rest.head;
    return { current: { x, z, facing: 0, speed: 0, action: null, clip, rest, aboard: true } };
  }, [row, seat, clip]);
  const him = useRef<Group | null>(null);
  return (
    <group ref={him}>
      <CharacterRig
        characterId={who}
        motion={motion}
        worn={worn}
        player={player}
        carrying={holding === undefined ? undefined : [holding]}
      />
      {belted && <LapBelt on={him} who={who} />}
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
