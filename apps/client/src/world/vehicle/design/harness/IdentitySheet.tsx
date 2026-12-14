/**
 * The identity kit on a stand-in: each maker's front and rear, dressed by
 * `dressVehicle` exactly as a sourced model would be (`?view=identity`).
 * The stand-in is a plain rounded block with the contract's named
 * materials and empties, so what is seen is the kit and nothing else.
 */

import { useEffect, useMemo, type ReactElement } from 'react';
import { Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { VEHICLE_MAKERS, type VehicleMaker } from '@roomate/content';
import { dressVehicle } from '../identity/dress.ts';
import { type LampState, setVehicleLamps } from '../lights.ts';

function fascia(maker: VehicleMaker, end: 'front' | 'rear'): Group {
  const root = new Group();
  root.name = `${maker.id}-${end}`;
  const paint = new MeshStandardMaterial();
  paint.name = 'paint';
  const block = new Mesh(new RoundedBoxGeometry(2, 0.62, 0.5, 3, 0.12), paint);
  block.position.y = 0.62;
  root.add(block);
  const empty = (name: string, x: number, y: number, w: number, h: number): void => {
    const o = new Object3D();
    o.name = name;
    o.position.set(x, y, 0.251);
    o.scale.set(w, h, 1);
    root.add(o);
  };
  const lamp = end === 'front' ? 'head' : 'tail';
  // Seen from this face, the car's left is the viewer's right in front and left behind.
  const leftX = end === 'front' ? 0.52 : -0.52;
  empty(`lamp-${lamp}-left`, leftX, 0.78, 0.42, end === 'front' ? 0.11 : 0.1);
  empty(`lamp-${lamp}-right`, -leftX, 0.78, 0.42, end === 'front' ? 0.11 : 0.1);
  empty(`badge-${end}`, 0, 0.64, end === 'front' ? maker.badge.frontM : maker.badge.rearM, 1);
  empty(`plate-${end}`, 0, 0.45, 1, 1);
  return root;
}

export function IdentitySheet({ lamps }: { lamps: LampState }): ReactElement {
  const sets = useMemo(
    () =>
      VEHICLE_MAKERS.flatMap((maker) =>
        (['front', 'rear'] as const).map((end) => {
          const root = fascia(maker, end);
          return { root, dressed: dressVehicle(root, maker, { detail: 'near' }), maker, end };
        }),
      ),
    [],
  );
  useEffect(() => {
    for (const s of sets) setVehicleLamps(s.dressed, lamps);
  }, [sets, lamps]);
  return (
    <group>
      {sets.map(({ root, maker, end }) => {
        const i = VEHICLE_MAKERS.indexOf(maker);
        const x = (i - (VEHICLE_MAKERS.length - 1) / 2) * 2.3;
        return (
          <primitive key={root.name} object={root} position={[x, end === 'front' ? 1.0 : 0, 0]} />
        );
      })}
    </group>
  );
}
