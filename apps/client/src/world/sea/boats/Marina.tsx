/**
 * The moored boats: every berth from `harbourBerths`, drawn as one
 * instanced mesh per kind of boat per paint, plus one instanced mesh for
 * every name plate in the harbour. Each boat bobs, rolls and pitches on
 * its own phase, gently, the way a boat on a calm berth does; its plates
 * ride with it. About twenty draw calls for the whole marina.
 */

import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  Euler,
  InstancedBufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
  type InstancedMesh,
} from 'three';
import { BOAT_PAINT, BOAT_SPECS, type BoatKind } from '@roomate/content';
import { BOAT_SLOTS, buildBoat, plateSpots, type BoatParts, type BoatSlot } from './boatKit.ts';
import {
  LetteringContext,
  makeLettering,
  plateGeometry,
  plateKey,
  plateMaterial,
} from './boatLettering.ts';
import type { BoatMaterials } from './boatMaterials.ts';
import type { Berth } from '../harbour/harbourLayout.ts';

const KINDS: readonly BoatKind[] = ['sail', 'motor', 'fishing', 'yacht', 'speed'];

/** How a moored boat moves: metres and radians, and the cycle in seconds. */
const BOB = { heave: 0.06, roll: 0.035, pitch: 0.012, period: 4.2 } as const;

interface MarinaProps {
  readonly berths: readonly Berth[];
  readonly level: number;
  readonly materials: BoatMaterials;
}

function boatMatrix(berth: Berth, level: number, time: number, out: Matrix4): Matrix4 {
  const w = (Math.PI * 2) / BOB.period;
  const heave = Math.sin(time * w + berth.phase) * BOB.heave;
  const roll = Math.sin(time * w * 0.83 + berth.phase * 1.7) * BOB.roll;
  const pitch = Math.sin(time * w * 1.21 + berth.phase * 0.6) * BOB.pitch;
  return out.compose(
    new Vector3(berth.x, level + heave, berth.z),
    new Quaternion().setFromEuler(new Euler(roll, berth.heading, pitch, 'YXZ')),
    new Vector3(1, 1, 1),
  );
}

export function Marina({ berths, level, materials }: MarinaProps): React.JSX.Element {
  const parts = useMemo(
    () =>
      Object.fromEntries(KINDS.map((kind) => [kind, buildBoat(BOAT_SPECS[kind])])) as Record<
        BoatKind,
        BoatParts
      >,
    [],
  );
  const byKind = useMemo(
    () =>
      Object.fromEntries(
        KINDS.map((kind) => [kind, berths.filter((b) => b.kind === kind)]),
      ) as Record<BoatKind, Berth[]>,
    [berths],
  );
  const shared = useContext(LetteringContext);
  const lettering = useMemo(
    () => shared ?? makeLettering(berths.map((b) => [b.name, b.registration] as const)),
    [shared, berths],
  );
  const plates = useMemo(() => {
    const geometry = plateGeometry(2.6, 0.65, berths.length * 2);
    const cells = geometry.getAttribute('aCell');
    if (cells instanceof InstancedBufferAttribute) {
      berths.forEach((b, i) => {
        const [u, v] = lettering.cell(plateKey(b.name, b.registration));
        cells.setXY(i * 2, u, v);
        cells.setXY(i * 2 + 1, u, v);
      });
    }
    return { geometry, material: plateMaterial(lettering) };
  }, [berths, lettering]);
  const spots = useMemo(
    () =>
      Object.fromEntries(KINDS.map((kind) => [kind, plateSpots(BOAT_SPECS[kind])])) as Record<
        BoatKind,
        readonly Matrix4[]
      >,
    [],
  );

  useEffect(
    () => () => {
      KINDS.forEach((kind) => BOAT_SLOTS.forEach((slot) => parts[kind][slot]?.dispose()));
    },
    [parts],
  );
  useEffect(
    () => () => {
      plates.geometry.dispose();
      plates.material.dispose();
      if (lettering !== shared) lettering.texture?.dispose();
    },
    [plates, lettering, shared],
  );

  const meshes = useRef(new Map<string, InstancedMesh>());
  const plateMesh = useRef<InstancedMesh>(null);

  /* Colours, once: topsides per boat, the fenders and the buoys, the ink. */
  useLayoutEffect(() => {
    const colour = new Color();
    KINDS.forEach((kind) => {
      const hull = meshes.current.get(`${kind}-hull`);
      const accent = meshes.current.get(`${kind}-accent`);
      const canvas = meshes.current.get(`${kind}-canvas`);
      byKind[kind].forEach((b, i) => {
        hull?.setColorAt(i, colour.set(b.topsides));
        accent?.setColorAt(i, colour.set(kind === 'fishing' ? BOAT_PAINT.buoy : BOAT_PAINT.fender));
        canvas?.setColorAt(
          i,
          colour.set(kind === 'fishing' ? BOAT_PAINT.net : BOAT_PAINT.sailCover),
        );
      });
      for (const mesh of [hull, accent, canvas]) {
        if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    });
    const plate = plateMesh.current;
    if (plate !== null) {
      berths.forEach((b, i) => {
        colour.set(b.darkHull ? BOAT_PAINT.inkOnDark : BOAT_PAINT.inkOnLight);
        plate.setColorAt(i * 2, colour);
        plate.setColorAt(i * 2 + 1, colour);
      });
      if (plate.instanceColor) plate.instanceColor.needsUpdate = true;
    }
  }, [byKind, berths]);

  const m = useMemo(() => new Matrix4(), []);
  const p = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    KINDS.forEach((kind) => {
      byKind[kind].forEach((b, i) => {
        boatMatrix(b, level, t, m);
        for (const slot of BOAT_SLOTS) meshes.current.get(`${kind}-${slot}`)?.setMatrixAt(i, m);
      });
      for (const slot of BOAT_SLOTS) {
        const mesh = meshes.current.get(`${kind}-${slot}`);
        if (mesh) mesh.instanceMatrix.needsUpdate = true;
      }
    });
    const plate = plateMesh.current;
    if (plate === null) return;
    berths.forEach((b, i) => {
      boatMatrix(b, level, t, m);
      spots[b.kind].forEach((spot, side) =>
        plate.setMatrixAt(i * 2 + side, p.multiplyMatrices(m, spot)),
      );
    });
    plate.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="harbour-marina">
      {KINDS.flatMap((kind) =>
        BOAT_SLOTS.map((slot: BoatSlot) => {
          const geometry = parts[kind][slot];
          const count = byKind[kind].length;
          if (geometry === null || count === 0) return null;
          return (
            <instancedMesh
              key={`${kind}-${slot}`}
              ref={(mesh) => {
                if (mesh === null) meshes.current.delete(`${kind}-${slot}`);
                else meshes.current.set(`${kind}-${slot}`, mesh);
              }}
              args={[geometry, materials[slot], count]}
              castShadow={slot === 'hull' || slot === 'white'}
              receiveShadow
              frustumCulled={false}
            />
          );
        }),
      )}
      {berths.length === 0 ? null : (
        <instancedMesh
          ref={plateMesh}
          args={[plates.geometry, plates.material, berths.length * 2]}
          frustumCulled={false}
        />
      )}
    </group>
  );
}
