/**
 * The eight instanced meshes a fleet is drawn from, mounted once.
 *
 * A vehicle is eight parts now rather than five, and two different scenes
 * draw vehicles — the street's traffic and the kerb a ride pulls up at.
 * Listing the meshes in both of them is how one of them quietly ends up a
 * part behind, so the list lives here and the callers keep a handle.
 */

import { useRef } from 'react';
import type { InstancedMesh } from 'three';
import {
  FLEET_PARTS,
  PART_GEOMETRY,
  PART_MATERIAL,
  PER_VEHICLE,
  type FleetMeshes,
  type FleetPart,
} from './fleet.ts';

/** A mutable handle onto the meshes, for writing poses into every frame. */
export type FleetHandle = { [K in FleetPart]: InstancedMesh | null };

function emptyHandle(): FleetHandle {
  return {
    hull: null,
    cabin: null,
    glass: null,
    tyre: null,
    rim: null,
    arch: null,
    lamp: null,
    trim: null,
  };
}

/** A handle that survives re-renders, to pass to `FleetParts` and `writeFleet`. */
export function useFleetHandle(): { readonly current: FleetHandle } {
  return useRef<FleetHandle>(emptyHandle());
}

export interface FleetPartsProps {
  /** How many vehicles the meshes must have room for. */
  readonly capacity: number;
  readonly handle: { readonly current: FleetHandle };
}

export function FleetParts({ capacity, handle }: FleetPartsProps): React.JSX.Element {
  return (
    <group>
      {FLEET_PARTS.map((part) => (
        <instancedMesh
          key={part}
          ref={(mesh): void => {
            handle.current[part] = mesh;
          }}
          args={[PART_GEOMETRY[part], PART_MATERIAL[part], capacity * PER_VEHICLE[part]]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

/** The handle as `writeFleet` wants it: the same object, read-only. */
export function meshesOf(handle: { readonly current: FleetHandle }): FleetMeshes {
  return handle.current;
}
