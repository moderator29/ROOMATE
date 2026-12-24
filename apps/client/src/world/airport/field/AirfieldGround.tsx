/**
 * The ground of Riverside's airfield: grass to the horizon, the concrete
 * apron, asphalt runway and taxiways, and the paint and lights on them.
 *
 * Every surface is a real CC0 set (`surfaces.ts`) at its real tile size.
 * The paint is laid as thin geometry just above the paving: yellow taxi
 * lines and lead-ins the aircraft actually follow, stop bars, and the
 * runway's white markings and designators. The edge lights are instanced:
 * white along the runway, green and red across its ends, blue along the
 * taxiways, glowing more as the light goes.
 */

import { useEffect, useMemo } from 'react';
import {
  CanvasTexture,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type BufferGeometry,
} from 'three';
import { AIRFIELD, AIRPORT_COLOURS, STANDS } from '@roomate/content';
import type { Point } from '@roomate/sim';
import {
  fieldLights,
  leadIns,
  runwayDesignators,
  runwayPaint,
  stopBars,
  taxiRoutes,
  taxiwayPaving,
} from './fieldLayout.ts';
import { mergeFlat, patchGeometry, ribbonGeometry } from './groundGeometry.ts';
import { surfaceMaterial } from './surfaces.ts';

const R = AIRFIELD.runway;
const A = AIRFIELD.apron;

/** The field's extent: far enough that its edge is always in the haze. */
const FIELD = { x: 300, z: -250, width: 7000, depth: 4200 } as const;
/** The remote apron east of the pier, where the freighters stand. */
const REMOTE = { fromX: 420, toX: 830, fromZ: -100, toZ: 6 } as const;

/** A number painted in a stand box, or a runway designator, as a texture. */
function textTexture(text: string, colour: string, back: string | null): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  if (g !== null) {
    if (back !== null) {
      g.fillStyle = back;
      g.fillRect(0, 0, 256, 256);
    }
    g.fillStyle = colour;
    g.font = `800 ${text.length > 2 ? 120 : 170}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 128, 136);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function lights(
  points: readonly Point[],
  geometry: BufferGeometry,
  material: MeshBasicMaterial,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, Math.max(1, points.length));
  const m = new Matrix4();
  points.forEach((p, i) => {
    mesh.setMatrixAt(i, m.makeTranslation(p.x, 0.25, p.z));
  });
  mesh.count = points.length;
  return mesh;
}

/** The grass the whole airport stands in, before the terminal and behind it. */
export function AirfieldGrass(): React.JSX.Element {
  const grass = useMemo(() => patchGeometry(FIELD, -0.4), []);
  useEffect(
    () => () => {
      grass.dispose();
    },
    [grass],
  );
  return (
    <mesh
      geometry={grass}
      material={surfaceMaterial('grass', 3, { tint: '#bfb99e' })}
      receiveShadow
      name="airfield-grass"
    />
  );
}

export function AirfieldGround(): React.JSX.Element {
  const built = useMemo(() => {
    const ground = {
      apron: mergeFlat([
        patchGeometry(
          {
            x: (A.fromX + A.toX) / 2,
            z: (A.fromZ + A.toZ) / 2,
            width: A.toX - A.fromX,
            depth: A.toZ - A.fromZ,
          },
          0,
        ),
        patchGeometry(
          {
            x: (REMOTE.fromX + REMOTE.toX) / 2,
            z: (REMOTE.fromZ + REMOTE.toZ) / 2,
            width: REMOTE.toX - REMOTE.fromX,
            depth: REMOTE.toZ - REMOTE.fromZ,
          },
          0.02,
        ),
      ]),
      asphalt: mergeFlat([
        patchGeometry(
          { x: (R.fromX + R.toX) / 2, z: R.z, width: R.toX - R.fromX + 120, depth: R.width + 16 },
          0.06,
        ),
        ...taxiwayPaving().map((ribbon) => ribbonGeometry(ribbon, 0.05)),
      ]),
      yellow: mergeFlat([
        ...[...taxiRoutes(), ...leadIns()].map((points) =>
          ribbonGeometry({ points, width: 0.3 }, 0.12),
        ),
        ...stopBars().map((bar) => patchGeometry(bar, 0.12)),
      ]),
      white: mergeFlat(runwayPaint().map((patch) => patchGeometry(patch, 0.13))),
    };
    const paint = {
      yellow: new MeshStandardMaterial({
        color: AIRPORT_COLOURS.apronYellow,
        roughness: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      white: new MeshStandardMaterial({
        color: AIRPORT_COLOURS.apronWhite,
        roughness: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    };
    const designators = runwayDesignators().map((d) => ({
      ...d,
      texture: textTexture(d.text, AIRPORT_COLOURS.apronWhite, null),
    }));
    const standNumbers = STANDS.map((stand) => ({
      stand,
      texture: textTexture(stand.label, AIRPORT_COLOURS.signDark, AIRPORT_COLOURS.apronYellow),
    }));
    const glow = {
      runway: new MeshBasicMaterial({ color: '#fff6dc', toneMapped: false }),
      ends: new MeshBasicMaterial({ color: '#7dff9a', toneMapped: false }),
      taxi: new MeshBasicMaterial({ color: '#5b8cff', toneMapped: false }),
    };
    const lamp = new CylinderGeometry(0.16, 0.2, 0.5, 6);
    const spots = fieldLights();
    const lamps = [
      lights(spots.runway, lamp, glow.runway),
      lights(spots.ends, lamp, glow.ends),
      lights(spots.taxi, lamp, glow.taxi),
    ];
    return {
      ground,
      paint,
      designators,
      standNumbers,
      glow,
      lamp,
      lamps,
      plane: new PlaneGeometry(1, 1),
    };
  }, []);

  useEffect(
    () => () => {
      for (const g of Object.values(built.ground)) g.dispose();
      for (const m of Object.values(built.paint)) m.dispose();
      for (const m of Object.values(built.glow)) m.dispose();
      for (const d of built.designators) d.texture.dispose();
      for (const n of built.standNumbers) n.texture.dispose();
      for (const lamp of built.lamps) lamp.dispose();
      built.lamp.dispose();
      built.plane.dispose();
    },
    [built],
  );

  return (
    <group name="airfield-ground">
      <mesh
        geometry={built.ground.apron}
        material={surfaceMaterial('concrete', 5, { tint: '#e9e6df' })}
        receiveShadow
      />
      <mesh
        geometry={built.ground.asphalt}
        material={surfaceMaterial('asphalt', 4, { tint: '#9a9a9a' })}
        receiveShadow
      />
      <mesh geometry={built.ground.yellow} material={built.paint.yellow} receiveShadow />
      <mesh geometry={built.ground.white} material={built.paint.white} receiveShadow />
      {built.designators.map((d) => (
        <mesh
          key={d.text}
          geometry={built.plane}
          position={[d.x, 0.13, d.z]}
          rotation={[-Math.PI / 2, 0, d.turn]}
          scale={[30, 30, 1]}
        >
          <meshStandardMaterial
            map={d.texture}
            transparent
            roughness={0.7}
            polygonOffset
            polygonOffsetFactor={-4}
            polygonOffsetUnits={-4}
          />
        </mesh>
      ))}
      {built.standNumbers.map(({ stand, texture }) => (
        <mesh
          key={stand.id}
          geometry={built.plane}
          position={[stand.x - 5, 0.12, stand.noseZ - 3]}
          rotation={[-Math.PI / 2, 0, Math.PI]}
          scale={[3, 3, 1]}
        >
          <meshStandardMaterial
            map={texture}
            roughness={0.7}
            polygonOffset
            polygonOffsetFactor={-4}
            polygonOffsetUnits={-4}
          />
        </mesh>
      ))}
      {built.lamps.map((lamp, i) => (
        <primitive key={i} object={lamp} />
      ))}
    </group>
  );
}
