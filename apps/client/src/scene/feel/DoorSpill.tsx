/**
 * The light that falls out of an open fridge.
 *
 * `docs/TODO.md` §02.7 has asked for this since the first week: *tap the
 * fridge — door swings, interior light on, warm spill on the floor, raccoon
 * reach, auto-close after a few seconds.* Four of those five have been true
 * for a while. The leaf swings, the bulb inside is lit, the shelves hold the
 * real stored lines and the door lets itself go a few seconds after he has
 * finished. The spill on the floor was the missing one, and it is the half
 * a player actually sees from the resting camera: at this distance the lit
 * back wall of a fridge is a few pixels behind a raccoon, and a warm patch
 * thrown across the kitchen tiles is the whole kitchen changing.
 *
 * It reads `doorOpen` — the same number the animator writes and the shelf of
 * groceries already reads — so the light cannot disagree with the leaf about
 * whether there is a gap. No React state: the patch is scaled and faded on
 * the transform every frame, like the door itself.
 *
 * Cost: two painted discs, on the `pool` surface the flat already uses for
 * every lamp, in a colour the flat already has. One draw call, no shadow.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { CONTAINERS, PROPS, type InteriorObjectDef } from '@roomate/content';
import { doorOpen } from '../../game/doorSwing.ts';
import { composeMatrix, lightPool, mergeParts, placeParts } from '../props/shapes.tsx';
import { materialFor } from '../props/materials.ts';

const DEG = Math.PI / 180;

/** How far out of the doorway the light reaches, as a share of the depth. */
const REACH = 1.35;

export interface DoorSpillProps {
  readonly objects: readonly InteriorObjectDef[];
}

/** Every lit container in the room gets a patch of floor in front of it. */
export function DoorSpill({ objects }: DoorSpillProps): React.JSX.Element | null {
  const lit = useMemo(
    () =>
      CONTAINERS.filter((container) => container.lit)
        .map((container) => objects.find((object) => object.id === container.objectId))
        .filter((object): object is InteriorObjectDef => object !== undefined),
    [objects],
  );

  if (lit.length === 0) return null;

  return (
    <group>
      {lit.map((object) => (
        <Spill key={object.id} object={object} />
      ))}
    </group>
  );
}

function Spill({ object }: { readonly object: InteriorObjectDef }): React.JSX.Element {
  const group = useRef<Group>(null);

  const meshes = useMemo(() => {
    /*
     * The pool sits in front of the door rather than under the fridge: a
     * light that spills has to land somewhere the thing casting it is not
     * standing, or nobody sees it. The object's own +Z is the face the door
     * is on, so the patch steps out along it.
     */
    /* Wider than the door it falls out of: at the resting camera the open
       leaf stands between the player and half the patch, and a pool the
       size of the gap disappeared behind it. */
    const radius = Math.max(object.width, object.depth) * 0.95;
    const parts = lightPool(PROPS.glowWarm, [0, 0.013, object.depth * REACH * 0.5], radius);
    return mergeParts(placeParts(parts, composeMatrix([0, 0, 0], [0, 0, 0])));
  }, [object]);

  useFrame(() => {
    const root = group.current;
    if (!root) return;
    const open = doorOpen(object.id);
    root.visible = open > 0.01;
    /* It grows with the gap, so the light arrives with the swing rather
       than switching on at the end of it. */
    root.scale.set(0.55 + open * 0.45, 1, 0.5 + open * 0.5);
  });

  return (
    <group
      ref={group}
      visible={false}
      position={[object.x, object.elevation ?? 0, object.z]}
      rotation={[0, object.rotation * DEG, 0]}
    >
      {meshes.map((mesh) => (
        <mesh
          key={mesh.key}
          geometry={mesh.geometry}
          material={materialFor(mesh.surface, mesh.colour, mesh.opacity)}
          renderOrder={2}
        />
      ))}
    </group>
  );
}
