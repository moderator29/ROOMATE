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

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Quaternion,
  Vector3,
  type Group,
  type Object3D,
} from 'three';
import { TRIMMING_COLOURS as C, type TrimmingId } from '@roomate/content';
import { followFit, followJoint, headFit, mountFor, type HeadFit } from './wearSockets.ts';

const SOCKET: Record<TrimmingId, string> = {
  bun: 'head-top',
  hem: 'hips',
  whistle: 'neck',
  clipboard: 'hand-right',
};

/*
 * Her bun is hair, not a ball (advisor's notes, 16 December): a twisted coil
 * with grooves that wind round it, darker in the grooves and lighter on the
 * strands, sat low and back on the crown so it grows out of the head fur.
 */
const BUN_RADIUS = 0.07;
const BUN_TWISTS = 7;
const BUN_GROOVE = 0.11;

function bunGeometry(): BufferGeometry {
  const rings = 22;
  const around = 40;
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const base = new Color(C.fur);
  const shade = base.clone().multiplyScalar(0.62);
  const light = base.clone().lerp(new Color('#d9cfc2'), 0.35);
  const tone = new Color();
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    const phi = v * Math.PI;
    for (let a = 0; a <= around; a += 1) {
      const theta = (a / around) * Math.PI * 2;
      /* The strands wind from the crown of the bun down to its foot. */
      const groove = Math.cos(theta * BUN_TWISTS + phi * 5.5);
      const radius = BUN_RADIUS * (1 + BUN_GROOVE * groove * Math.sin(phi));
      const y = Math.cos(phi) * radius * 0.8;
      const ring = Math.sin(phi) * radius;
      positions.push(Math.sin(theta) * ring, y, Math.cos(theta) * ring);
      tone.copy(shade).lerp(light, 0.5 + 0.5 * groove);
      colours.push(tone.r, tone.g, tone.b);
    }
  }
  for (let r = 0; r < rings; r += 1) {
    for (let a = 0; a < around; a += 1) {
      const p = r * (around + 1) + a;
      const q = p + around + 1;
      index.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function Bun(): React.JSX.Element {
  const geometry = useMemo(bunGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  /*
   * A soft base sunk into the head fur, the coil on it, the plum scrunchie
   * between. Low on the crown and toward the back, so it reads from behind
   * as well as from the front and never floats over the head.
   */
  return (
    <group position={[0, -0.095, -0.1]} rotation-x={-0.35}>
      <mesh position={[0, 0.0, 0]} scale={[1.05, 0.4, 1.05]}>
        <sphereGeometry args={[0.085, 18, 12]} />
        <meshStandardMaterial color={C.fur} roughness={1} />
      </mesh>
      <mesh geometry={geometry} castShadow position={[0, 0.085, 0]} rotation-y={0.4}>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, 0.04, 0]}>
        <torusGeometry args={[0.056, 0.017, 10, 28]} />
        <meshStandardMaterial color={C.plum} roughness={0.75} />
      </mesh>
    </group>
  );
}

/*
 * The cardigan's longer hem: a ribbed knit band whose top tucks up inside
 * the cardigan, so the two read as one garment, easing out a little over
 * the hips and rolling in at the edge the way a knit does.
 */
const HEM_PROFILE = [
  [0.172, 0.035],
  [0.19, -0.01],
  [0.203, -0.055],
  [0.2, -0.078],
  [0.192, -0.086],
] as const;
const HEM_RIBS = 56;
const HEM_RIB_DEPTH = 0.012;

function hemGeometry(): BufferGeometry {
  const around = 112;
  const rows = HEM_PROFILE.length;
  const positions: number[] = [];
  const index: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    const [radius, y] = HEM_PROFILE[r] ?? [0.2, 0];
    for (let a = 0; a <= around; a += 1) {
      const angle = (a / around) * Math.PI * 2;
      const rib = 1 + HEM_RIB_DEPTH * Math.cos(angle * HEM_RIBS);
      positions.push(Math.sin(angle) * radius * rib, y, Math.cos(angle) * radius * rib);
    }
  }
  for (let r = 0; r + 1 < rows; r += 1) {
    for (let a = 0; a < around; a += 1) {
      const p = r * (around + 1) + a;
      const q = p + around + 1;
      index.push(p, q, p + 1, p + 1, q, q + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function Hem(): React.JSX.Element {
  const geometry = useMemo(hemGeometry, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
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
/* It hangs low and close to the chest, so it never pokes out in profile. */
const CORD_L = [
  [0.09, -0.04, 0.04],
  [0.012, -0.235, 0.1],
] as const;
const CORD_R = [
  [-0.09, -0.04, 0.04],
  [-0.012, -0.235, 0.1],
] as const;

function Whistle(): React.JSX.Element {
  return (
    <group>
      <Strand from={CORD_L[0]} to={CORD_L[1]} radius={0.005} colour={C.cord} />
      <Strand from={CORD_R[0]} to={CORD_R[1]} radius={0.005} colour={C.cord} />
      <group position={[0, -0.255, 0.105]} rotation-x={0.1}>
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
