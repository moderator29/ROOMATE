/**
 * One boat's parts as single instances, so its paint rides on the shared
 * boat materials (`boatMaterials.ts`), with its name plates on both
 * quarters. Used by every boat that is not one of the marina's moored rows.
 */

import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, InstancedBufferAttribute, Matrix4, type InstancedMesh } from 'three';
import { BOAT_PAINT, type BoatSpec } from '@roomate/content';
import { BOAT_SLOTS, plateSpots, type BoatParts } from './boatKit.ts';
import {
  LetteringContext,
  makeLettering,
  plateGeometry,
  plateKey,
  plateMaterial,
} from './boatLettering.ts';
import type { BoatMaterials } from './boatMaterials.ts';

export interface Paint {
  readonly hull: string;
  /** What the canvas slot is painted: the ferry's funnel band, a fishing boat's nets. */
  readonly canvas: string;
  readonly accent: string;
}

/** One boat's parts as single instances, so its paint rides on the shared materials. */
export function BoatBody({
  parts,
  materials,
  paint,
  spec,
  plate,
}: {
  readonly parts: BoatParts;
  readonly materials: BoatMaterials;
  readonly paint: Paint;
  readonly spec: BoatSpec;
  readonly plate: {
    readonly name: string;
    readonly registration: string;
    readonly dark: boolean;
    readonly size: number;
  };
}): React.JSX.Element {
  const meshes = useRef(new Map<string, InstancedMesh>());
  const shared = useContext(LetteringContext);
  const lettering = useMemo(
    () => shared ?? makeLettering([[plate.name, plate.registration]]),
    [shared, plate],
  );
  const plates = useMemo(() => {
    const geometry = plateGeometry(2.3 * plate.size, 0.58 * plate.size, 2);
    const cells = geometry.getAttribute('aCell');
    const [u, v] = lettering.cell(plateKey(plate.name, plate.registration));
    if (cells instanceof InstancedBufferAttribute) {
      cells.setXY(0, u, v);
      cells.setXY(1, u, v);
    }
    return { geometry, material: plateMaterial(lettering) };
  }, [lettering, plate]);
  const plateMesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const colour = new Color();
    const set = (slot: string, hex: string | null): void => {
      const mesh = meshes.current.get(slot);
      if (mesh === undefined) return;
      mesh.setMatrixAt(0, new Matrix4());
      mesh.setColorAt(0, hex === null ? colour.setRGB(1, 1, 1) : colour.set(hex));
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    BOAT_SLOTS.forEach((slot) => set(slot, null));
    set('hull', paint.hull);
    set('canvas', paint.canvas);
    set('accent', paint.accent);
    const p = plateMesh.current;
    if (p !== null) {
      plateSpots(spec).forEach((spot, i) => {
        const lift = new Matrix4().makeScale(plate.size, plate.size, 1);
        p.setMatrixAt(i, spot.clone().multiply(lift));
        p.setColorAt(i, colour.set(plate.dark ? BOAT_PAINT.inkOnDark : BOAT_PAINT.inkOnLight));
      });
      p.instanceMatrix.needsUpdate = true;
      if (p.instanceColor) p.instanceColor.needsUpdate = true;
    }
  }, [paint, spec, plate]);

  useEffect(
    () => () => {
      BOAT_SLOTS.forEach((slot) => parts[slot]?.dispose());
      plates.geometry.dispose();
      plates.material.dispose();
      if (lettering !== shared) lettering.texture?.dispose();
    },
    [parts, plates, lettering, shared],
  );

  return (
    <>
      {BOAT_SLOTS.map((slot) => {
        const geometry = parts[slot];
        if (geometry === null) return null;
        return (
          <instancedMesh
            key={slot}
            ref={(mesh) => {
              if (mesh === null) meshes.current.delete(slot);
              else meshes.current.set(slot, mesh);
            }}
            args={[geometry, materials[slot], 1]}
            castShadow={slot === 'hull' || slot === 'white'}
            receiveShadow
            frustumCulled={false}
          />
        );
      })}
      <instancedMesh
        ref={plateMesh}
        args={[plates.geometry, plates.material, 2]}
        frustumCulled={false}
      />
    </>
  );
}
