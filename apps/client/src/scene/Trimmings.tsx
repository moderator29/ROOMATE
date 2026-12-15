/**
 * A character's own fixed look, where the model does not carry it.
 *
 * The Boss Lady wears the Student's body re-dyed until a model of her own
 * is approved (DECISIONS, 15 December 2026), so her hair bun, the longer
 * hem of her cardigan, the whistle round her neck and the
 * clipboard in her paw are drawn here (`CHARACTER_TRIMMINGS` in content).
 * Each piece follows a joint the way a bought cap does (`wearSockets.ts`): it lives beside the
 * model in the character's own space and copies the joint every frame, and
 * head pieces scale with the measured head.
 *
 * The clipboard is put away while the paws are busy: an action, an authored
 * clip or a seat.
 */

import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, Quaternion, Vector3, type Group, type Object3D } from 'three';
import { TRIMMING_COLOURS as C, type TrimmingId } from '@roomate/content';
import { followFit, followJoint, headFit, mountFor, type HeadFit } from './wearSockets.ts';

const SOCKET: Record<TrimmingId, string> = {
  bun: 'head-top',
  hem: 'hips',
  whistle: 'neck',
  clipboard: 'hand-right',
};

function Bun(): React.JSX.Element {
  /* Her own hair: a soft base sunk into the head fur, the bun on it, the plum scrunchie between. */
  return (
    <group position={[0, -0.08, -0.06]}>
      <mesh position={[0, 0.01, 0]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.085, 18, 12]} />
        <meshStandardMaterial color={C.fur} roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 0.075, 0]} scale={[1, 0.82, 1]}>
        <sphereGeometry args={[0.058, 18, 14]} />
        <meshStandardMaterial color={C.fur} roughness={1} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, 0.04, 0]}>
        <torusGeometry args={[0.05, 0.016, 10, 24]} />
        <meshStandardMaterial color={C.plum} roughness={0.7} />
      </mesh>
    </group>
  );
}

/** The cardigan's longer hem, flared a little over the hips. */
function Hem(): React.JSX.Element {
  return (
    <mesh position={[0, -0.03, 0]}>
      <cylinderGeometry args={[0.185, 0.215, 0.1, 28, 1, true]} />
      <meshStandardMaterial color={C.knit} roughness={0.95} side={DoubleSide} />
    </mesh>
  );
}

/** A thin straight cord between two points, in the piece's own space. */
function Strand({
  from,
  to,
  radius,
  colour,
  metal = false,
}: {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly radius: number;
  readonly colour: string;
  readonly metal?: boolean;
}): React.JSX.Element {
  const { position, quaternion, length } = useMemo(() => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const along = b.clone().sub(a);
    return {
      position: a.add(b).multiplyScalar(0.5),
      quaternion: new Quaternion().setFromUnitVectors(UP, along.clone().normalize()),
      length: along.length(),
    };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 6]} />
      <meshStandardMaterial
        color={colour}
        metalness={metal ? 0.8 : 0}
        roughness={metal ? 0.3 : 0.8}
      />
    </mesh>
  );
}

const UP = new Vector3(0, 1, 0);

/* The whistle's cord, from either side of the neck down to the whistle. */
const CORD_L = [
  [0.09, -0.04, 0.04],
  [0.012, -0.19, 0.13],
] as const;
const CORD_R = [
  [-0.09, -0.04, 0.04],
  [-0.012, -0.19, 0.13],
] as const;

function Whistle(): React.JSX.Element {
  return (
    <group>
      <Strand from={CORD_L[0]} to={CORD_L[1]} radius={0.005} colour={C.cord} />
      <Strand from={CORD_R[0]} to={CORD_R[1]} radius={0.005} colour={C.cord} />
      <group position={[0, -0.21, 0.135]} rotation-x={0.2}>
        <mesh rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.022, 0.022, 0.065, 14]} />
          <meshStandardMaterial color={C.steel} metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0.04, 0.008, 0]}>
          <boxGeometry args={[0.03, 0.014, 0.02]} />
          <meshStandardMaterial color={C.steel} metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function Clipboard(): React.JSX.Element {
  return (
    <group position={[0, 0.08, 0.03]}>
      <mesh castShadow>
        <boxGeometry args={[0.2, 0.27, 0.012]} />
        <meshStandardMaterial color={C.board} roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.01, 0.007]}>
        <boxGeometry args={[0.17, 0.22, 0.002]} />
        <meshStandardMaterial color={C.paper} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.125, 0.01]}>
        <boxGeometry args={[0.08, 0.03, 0.012]} />
        <meshStandardMaterial color={C.steel} metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}

const PIECES: Record<TrimmingId, () => React.JSX.Element> = {
  bun: Bun,
  hem: Hem,
  whistle: Whistle,
  clipboard: Clipboard,
};

function Trimming({
  id,
  root,
  handsBusy,
}: {
  readonly id: TrimmingId;
  readonly root: Object3D;
  readonly handsBusy: RefObject<boolean>;
}): React.JSX.Element {
  const holder = useRef<Group>(null);
  const socket = SOCKET[id];
  const mount = useRef(mountFor(root, socket));
  const head = useRef<HeadFit | null>(null);
  const since = useRef(99);
  const away = useRef(new Vector3());
  const onHead = socket === 'head-top' || socket === 'eyes';
  const Piece = PIECES[id];

  useFrame(() => {
    const piece = holder.current;
    if (!piece) return;
    since.current += 1;
    if (since.current >= 30) {
      since.current = 0;
      if (mount.current.joint === null) mount.current = mountFor(root, socket);
      const joint = mount.current.joint;
      head.current = onHead && joint !== null ? headFit(root, joint) : null;
      piece.scale.setScalar(head.current?.scale ?? 1);
    }
    const joint = mount.current.joint;
    /* No skeleton yet (the model still loading, a capsule stand-in): nothing to wear it on. */
    piece.visible = joint !== null && (id !== 'clipboard' || !handsBusy.current);
    if (joint === null) return;
    if (head.current !== null) {
      away.current.set(...(socket === 'eyes' ? head.current.eyes : head.current.top));
      followFit(joint, root, piece, head.current, away.current);
      return;
    }
    followJoint(joint, root, piece, [...mount.current.offset], id !== 'clipboard');
  });

  return (
    <group ref={holder} name={`trimming-${id}`}>
      <Piece />
    </group>
  );
}

/** Every trimming a character has, on the body under `root`. */
export function Trimmings({
  pieces,
  root,
  handsBusy,
}: {
  readonly pieces: readonly TrimmingId[];
  readonly root: Object3D | null;
  readonly handsBusy: RefObject<boolean>;
}): React.JSX.Element | null {
  if (root === null) return null;
  return (
    <>
      {pieces.map((id) => (
        <Trimming key={id} id={id} root={root} handsBusy={handsBusy} />
      ))}
    </>
  );
}
