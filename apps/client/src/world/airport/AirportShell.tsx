/**
 * The terminal's hall, drawn from Lane 10's kit around the terminal's plan.
 *
 * Baked once at the near tier: it is one building the player is inside, so
 * there is nothing to stream. Nothing in it casts a shadow — the roof would
 * put the whole hall in shade, and the hall is lit as daylight through glass
 * — and none of it collides: the plan's own walls do that. The kit's painted
 * rooms behind the glass are left out, because the real room is in here,
 * and so is the kit's borrowed sky: lent to the scene, it would light the
 * terminal's own floor as well and wash it out.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import {
  MeshStandardMaterial,
  PMREMGenerator,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AIRPORT_SHELL, AIRPORT_SHELL_AT, type KitFamily } from '@roomate/content';
import { assembleBuilding } from '@roomate/world';
import { bakeParts, mergeFamily } from '../building/kit/geometry.ts';
import { kitMaterial, setKitTime } from '../building/kit/materials.ts';

/**
 * The kit's metals and glass read their colour from what they reflect. The
 * scene's own environment is left alone (it would light the terminal's floor
 * too), so the shell's materials are copied once and handed a bright room to
 * reflect of their own.
 */
function useShellMaterials(): (family: KitFamily) => Material {
  const gl = useThree((state) => state.gl);
  const reflected = useMemo<Texture>(() => {
    const pmrem = new PMREMGenerator(gl);
    const texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    return texture;
  }, [gl]);
  const copies = useMemo(() => new Map<KitFamily, Material>(), []);
  useEffect(
    () => () => {
      reflected.dispose();
      for (const material of copies.values()) material.dispose();
      copies.clear();
    },
    [reflected, copies],
  );
  return (family) => {
    const found = copies.get(family);
    if (found !== undefined) return found;
    const shared = kitMaterial(family);
    if (!(shared instanceof MeshStandardMaterial)) return shared;
    const copy = shared.clone();
    copy.envMap = reflected;
    copies.set(family, copy);
    return copy;
  };
}

export function AirportShell({ hour }: { readonly hour: number }): React.JSX.Element {
  const materialFor = useShellMaterials();
  useEffect(() => {
    setKitTime(0, hour);
  }, [hour]);

  const meshes = useMemo(() => {
    const parts = assembleBuilding(
      { id: 'airport-hall', design: AIRPORT_SHELL, ...AIRPORT_SHELL_AT, facing: 0 },
      'near',
    ).parts;
    const out: { family: KitFamily; geometry: BufferGeometry }[] = [];
    for (const [family, buffers] of bakeParts(parts)) {
      /* The kit paints a room behind each pane for streets; this hall has a real one. */
      if (family === 'interior') continue;
      out.push({ family, geometry: mergeFamily(family, [buffers]) });
    }
    return out;
  }, []);

  useEffect(
    () => () => {
      for (const mesh of meshes) mesh.geometry.dispose();
    },
    [meshes],
  );

  return (
    <group name="airport-shell">
      {meshes.map(({ family, geometry }) => (
        <mesh
          key={family}
          geometry={geometry}
          material={materialFor(family)}
          receiveShadow={family !== 'lamp' && family !== 'interior'}
          renderOrder={family === 'glass' ? 2 : 0}
        />
      ))}
    </group>
  );
}
