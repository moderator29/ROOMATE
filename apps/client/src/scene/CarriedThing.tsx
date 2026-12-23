/**
 * What the raccoon is carrying, in his hands.
 *
 * The founder, looking at his own phone: *"taking things should show thing
 * in it hand you get also"*. Until now a thing picked up moved from one row
 * of a list to another and the raccoon walked away with empty paws. This is
 * the half-second that was missing: from the moment a line is carried until
 * it is eaten, put down or stowed, it is on the body and you can see it.
 *
 * It hangs off a socket rather than a bone, the same way a bought cap does —
 * `wearSockets.ts` turns the socket name into a joint and copies that joint
 * each frame — so a jar rides the walk clip instead of floating beside it,
 * and a rig with no joints still shows the thing at a measured height rather
 * than not at all.
 *
 * **One thing is drawn, not the whole bag.** A raccoon has two paws. Which
 * socket it rides is the thing's own business: `carryStyleOf` puts a box
 * against the chest in both arms and a jar in the right paw. Drawing five
 * tins stacked in one hand would be the same lie as drawing none, so the
 * carried line at the front of the list is the one you see, and the HUD is
 * where the rest are counted.
 */

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Vector3,
  type BufferGeometry,
  type Group,
  type Object3D,
} from 'three';
import { CARRY_SOCKET, FOOD_PROPS, carryStyleOf, catalogueItem } from '@roomate/content';
import {
  characterFit,
  followJoint,
  kitFit,
  mountFor,
  type KitFit,
  type SocketMount,
} from './wearSockets.ts';
import { geometryFor, paintParts, placeParts } from './props/shapes.tsx';
import { paintedMaterialFor } from './props/materials.ts';
import { FOOD_KINDS, foodParts } from './props/food/index.ts';
import { armfulOn } from './things/armful.ts';
import { heldPlacement } from './things/pawGrip.ts';
import { lookOf, thingParts } from './things/thingParts.ts';

/** One material per colour, shared by every raccoon carrying that thing. */
const materials = new Map<string, MeshLambertMaterial>();
function matte(colour: string): MeshLambertMaterial {
  const found = materials.get(colour);
  if (found) return found;
  const made = new MeshLambertMaterial({ color: colour });
  materials.set(colour, made);
  return made;
}

/** How far forward of the chest a both-arms load sits, in metres. */
const ARMS_FORWARD = 0.09;

/** Where his wrists go for what is in his arms, in his own space, left then right; null for an empty pair. */
export type Load = RefObject<readonly [Vector3, Vector3] | null>;

const STANDING = new Matrix4();

/** The food's own model where it has one: what he bought is what he carries. */
function foodMeshes(itemId: string): readonly Mesh[] {
  const kind = FOOD_KINDS.find((one) => one === FOOD_PROPS[itemId]?.kind);
  const tall = FOOD_PROPS[itemId]?.height;
  if (kind === undefined || tall === undefined) return [];
  return paintParts(placeParts(foodParts(kind, tall, false), STANDING)).map((painted) => {
    const mesh = new Mesh(painted.geometry, paintedMaterialFor(painted.surface, painted.opacity));
    mesh.castShadow = true;
    return mesh;
  });
}

interface Built {
  readonly geometry: BufferGeometry;
  readonly colour: string;
  readonly at: readonly [number, number, number];
}

export interface CarriedThingProps {
  /**
   * The character's own group: the one whose origin is the floor under its
   * feet, exactly as `WornItems` is given it. Joints are looked up inside
   * it and offsets are measured in its space.
   */
  readonly root: Object3D | null;
  /** The item ids being carried, front of the bag first. */
  readonly lines: readonly string[];
  /** Told where his paws go while both arms are full. */
  readonly load: Load;
}

export function CarriedThing({ root, lines, load }: CarriedThingProps): React.JSX.Element | null {
  const itemId = lines[0];
  if (root === null || itemId === undefined) return null;
  return <CarriedPiece key={itemId} itemId={itemId} root={root} load={load} />;
}

function CarriedPiece({
  itemId,
  root,
  load,
}: {
  readonly itemId: string;
  readonly root: Object3D;
  readonly load: Load;
}): React.JSX.Element {
  const holder = useRef<Group>(null);
  const style = carryStyleOf(itemId, catalogueItem(itemId)?.category ?? 'oddment');
  const inArms = style === 'both-arms';
  const socket = CARRY_SOCKET[style] ?? 'hand-right';

  /* In a paw a thing keeps the plain shape its grip was fitted to; in both arms it is the real one. */
  const real = useMemo(() => (inArms ? foodMeshes(itemId) : []), [inArms, itemId]);
  useEffect(
    () => () => {
      for (const mesh of real) mesh.geometry.dispose();
    },
    [real],
  );
  const built = useMemo<readonly Built[]>(
    () =>
      real.length > 0
        ? []
        : thingParts(itemId).map((part) => ({
            geometry: geometryFor(part.shape),
            colour: part.colour,
            at: part.at,
          })),
    [real, itemId],
  );
  const box = useMemo(() => {
    const food = FOOD_PROPS[itemId];
    return real.length > 0 && food !== undefined
      ? ([food.width, food.height, food.depth] as const)
      : lookOf(itemId).size;
  }, [real, itemId]);
  const wrists = useRef<readonly [Vector3, Vector3]>([new Vector3(), new Vector3()]);
  const trunk = useRef<KitFit | null>(null);
  useEffect(
    () => () => {
      load.current = null;
    },
    [load],
  );
  useEffect(() => () => built.forEach((piece) => piece.geometry.dispose()), [built]);
  /* Only a paw closes round a thing; on the chest it rides as built. */
  const held = style === 'one-hand' ? heldPlacement(itemId) : null;

  /*
   * Looked up again until a joint answers, for the same reason the worn
   * pieces do it: the model arrives behind a Suspense boundary, so on the
   * frame this mounts the rig can still be an empty group.
   */
  const mount = useRef<SocketMount>(mountFor(root, socket));
  const fit = useRef(1);
  const since = useRef(99);
  const away = useRef(new Vector3());

  useFrame(() => {
    const piece = holder.current;
    if (!piece) return;
    since.current += 1;
    if (since.current >= 30) {
      since.current = 0;
      fit.current = characterFit(root);
      piece.scale.setScalar(fit.current);
      if (mount.current.joint === null) mount.current = mountFor(root, socket);
      if (inArms && mount.current.joint !== null)
        trunk.current ??= kitFit(root, mount.current.joint, 'trunk');
    }
    const { joint } = mount.current;
    if (inArms && joint !== null && trunk.current !== null) {
      const { offset: middle, size: body } = trunk.current;
      const k = fit.current;
      const { base, wrists: at } = armfulOn(
        [middle[0], middle[1], middle[2] + body[2] / 2],
        body[1],
        [box[0] * k, box[1] * k, box[2] * k],
      );
      followJoint(joint, root, piece, [base[0], base[1], base[2]]);
      /* The wrists by the same step from the same joint, so they never leave the box. */
      wrists.current.forEach((wrist, i) => {
        const to = at[i === 0 ? 0 : 1];
        wrist.set(to[0] - base[0], to[1] - base[1], to[2] - base[2]).add(piece.position);
      });
      load.current = wrists.current;
      return;
    }
    const offset = away.current.set(...mount.current.offset);
    // Both arms hold a load out in front of the chest rather than inside it.
    if (style === 'both-arms') offset.z += ARMS_FORWARD;
    offset.multiplyScalar(fit.current);
    if (mount.current.joint === null) {
      piece.position.copy(offset);
      return;
    }
    followJoint(
      mount.current.joint,
      root,
      piece,
      [offset.x, offset.y, offset.z],
      mount.current.upright,
    );
  });

  return (
    <group ref={holder} name={`carried-${itemId}`}>
      <group
        position={held === null ? [0, 0, 0] : [held.base[0], held.base[1], held.base[2]]}
        rotation={[0, 0, held?.roll ?? 0]}
      >
        {real.map((mesh) => (
          <primitive key={mesh.uuid} object={mesh} />
        ))}
        {built.map((piece, index) => (
          <mesh
            key={`${itemId}-${index}`}
            geometry={piece.geometry}
            material={matte(piece.colour)}
            position={[piece.at[0], piece.at[1], piece.at[2]]}
            castShadow
          />
        ))}
      </group>
    </group>
  );
}
