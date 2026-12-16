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
 * socket it rides is the thing's own business: `carryStyleFor` puts a box
 * against the chest in both arms and a jar in the right paw. Drawing five
 * tins stacked in one hand would be the same lie as drawing none, so the
 * carried line at the front of the list is the one you see, and the HUD is
 * where the rest are counted.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  MeshLambertMaterial,
  Vector3,
  type BufferGeometry,
  type Group,
  type Object3D,
} from 'three';
import { CARRY_SOCKET, carryStyleFor, catalogueItem } from '@roomate/content';
import { characterFit, followJoint, mountFor, type SocketMount } from './wearSockets.ts';
import { geometryFor } from './props/shapes.tsx';
import { heldPlacement } from './things/pawGrip.ts';
import { thingParts } from './things/thingParts.ts';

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
}

export function CarriedThing({ root, lines }: CarriedThingProps): React.JSX.Element | null {
  const itemId = lines[0];
  if (root === null || itemId === undefined) return null;
  return <CarriedPiece key={itemId} itemId={itemId} root={root} />;
}

function CarriedPiece({
  itemId,
  root,
}: {
  readonly itemId: string;
  readonly root: Object3D;
}): React.JSX.Element {
  const holder = useRef<Group>(null);
  const style = carryStyleFor(catalogueItem(itemId)?.category ?? 'oddment');
  const socket = CARRY_SOCKET[style] ?? 'hand-right';

  const built = useMemo<readonly Built[]>(
    () =>
      thingParts(itemId).map((part) => ({
        geometry: geometryFor(part.shape),
        colour: part.colour,
        at: part.at,
      })),
    [itemId],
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
