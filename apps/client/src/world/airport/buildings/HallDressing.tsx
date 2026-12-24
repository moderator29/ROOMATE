/**
 * The hall lived in: travellers' bags on the scales, riding the belt and
 * waiting at the feet of the gate seats, and the warm glow the ceiling's
 * pools leave on the polished floor (`AIRPORT_HALL_LOOK`, `AIRPORT_LUGGAGE`).
 *
 * One instanced mesh per part (bodies, handles, wheels) of every heap that is
 * seen together, and one more for the floor's glow. Nothing
 * here collides or casts a shadow the plan does not already cast.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  type InstancedMesh,
  type Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  BoxGeometry,
  CylinderGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  AIRPORT_HALL_LOOK,
  AIRPORT_KERB_LUGGAGE,
  AIRPORT_LUGGAGE,
  LUGGAGE_SIZE,
  type LuggagePiece,
} from '@roomate/content';
import { stillCaster } from '../../../render/stillCasters.ts';
import { HALL_POOLS } from './hallPools.ts';

const LOOK = AIRPORT_HALL_LOOK;
const HANDLE = '#26282b';

/** The matrix of a part of a bag, given in the bag's own frame. */
function partMatrix(
  bag: LuggagePiece,
  local: readonly [number, number, number],
  scale: readonly [number, number, number],
  roll = 0,
): Matrix4 {
  const o = new Object3D();
  o.position.set(local[0], local[1], local[2]);
  o.rotation.set(0, 0, roll);
  o.scale.set(scale[0], scale[1], scale[2]);
  o.updateMatrix();
  const base = new Object3D();
  base.position.set(bag.x, bag.y, bag.z);
  base.rotation.y = bag.yaw;
  base.updateMatrix();
  return base.matrix.clone().multiply(o.matrix);
}

interface Placed {
  readonly matrix: Matrix4;
  readonly colour: string;
}

/** Every body, handle and wheel of these bags, in world space. */
function luggageParts(bags: readonly LuggagePiece[]): {
  bodies: Placed[];
  handles: Placed[];
  wheels: Placed[];
} {
  const bodies: Placed[] = [];
  const handles: Placed[] = [];
  const wheels: Placed[] = [];
  for (const bag of bags) {
    const [w, h, d] = LUGGAGE_SIZE[bag.kind];
    const lift = bag.kind === 'check' || bag.kind === 'cabin' ? 0.05 : 0;
    bodies.push({ matrix: partMatrix(bag, [0, lift + h / 2, 0], [w, h, d]), colour: bag.colour });
    if (bag.kind === 'check' || bag.kind === 'cabin') {
      /* The telescopic handle, half out, and the four spinner wheels. */
      for (const side of [-1, 1]) {
        handles.push({
          matrix: partMatrix(
            bag,
            [side * w * 0.22, lift + h + 0.12, -d * 0.3],
            [0.025, 0.24, 0.025],
          ),
          colour: HANDLE,
        });
      }
      handles.push({
        matrix: partMatrix(bag, [0, lift + h + 0.24, -d * 0.3], [w * 0.5, 0.03, 0.035]),
        colour: HANDLE,
      });
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          wheels.push({
            matrix: partMatrix(
              bag,
              [sx * (w / 2 - 0.05), 0.025, sz * (d / 2 - 0.04)],
              [0.05, 0.03, 0.05],
              Math.PI / 2,
            ),
            colour: HANDLE,
          });
        }
      }
    } else if (bag.kind === 'duffel') {
      handles.push({
        matrix: partMatrix(bag, [0, h + 0.03, 0], [w * 0.4, 0.04, 0.05]),
        colour: HANDLE,
      });
    } else {
      /* A backpack's front pocket and its top loop. */
      handles.push({
        matrix: partMatrix(bag, [0, h * 0.32, d / 2 + 0.04], [w * 0.7, h * 0.4, 0.08]),
        colour: bag.colour,
      });
      handles.push({
        matrix: partMatrix(bag, [0, h + 0.02, -0.02], [0.08, 0.04, 0.03]),
        colour: HANDLE,
      });
    }
  }
  return { bodies, handles, wheels };
}

function Instanced({
  parts,
  geometry,
  material,
  name,
}: {
  readonly parts: readonly Placed[];
  readonly geometry: BoxGeometry | CylinderGeometry | RoundedBoxGeometry;
  readonly material: MeshStandardMaterial;
  readonly name: string;
}): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return undefined;
    const colour = new Color();
    parts.forEach((p, i) => {
      mesh.setMatrixAt(i, p.matrix);
      mesh.setColorAt(i, colour.set(p.colour));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    return stillCaster(mesh);
  }, [parts]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, parts.length]}
      castShadow
      receiveShadow
      name={name}
    />
  );
}

/** A soft warm disc of light, painted once. */
function glowTexture(): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  const glow = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function FloorGlow(): React.JSX.Element | null {
  const spots = useMemo(() => [...HALL_POOLS, ...LOOK.glowOnly], []);
  const kit = useMemo(() => {
    const map = glowTexture();
    if (map === null) return null;
    const geometry = new PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({
      map,
      color: new Color(LOOK.glowColour).multiplyScalar(LOOK.glowStrength),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      toneMapped: false,
    });
    return { geometry, material, map };
  }, []);
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const o = new Object3D();
    spots.forEach(([x, z], i) => {
      o.position.set(x, 0.012, z);
      o.scale.set(LOOK.glowRadiusM * 2, 1, LOOK.glowRadiusM * 2);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots, kit]);
  useEffect(
    () => () => {
      if (kit === null) return;
      kit.geometry.dispose();
      kit.material.dispose();
      kit.map.dispose();
    },
    [kit],
  );
  if (kit === null) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[kit.geometry, kit.material, spots.length]}
      renderOrder={1}
      name="airport-floor-glow"
    />
  );
}

/** The bags where he sees them together: check-in, the shops and the first gate, the second gate, and at the kerb. */
const HEAPS: readonly (readonly LuggagePiece[])[] = [
  AIRPORT_LUGGAGE.filter(({ x }) => x < 17),
  AIRPORT_LUGGAGE.filter(({ x }) => x >= 17 && x < 30),
  AIRPORT_LUGGAGE.filter(({ x }) => x >= 30),
  AIRPORT_KERB_LUGGAGE,
].filter((heap) => heap.length > 0);

export function HallDressing(): React.JSX.Element {
  const heaps = useMemo(() => HEAPS.map(luggageParts), []);
  const kit = useMemo(
    () => ({
      body: new RoundedBoxGeometry(1, 1, 1, 3, 0.08),
      part: new BoxGeometry(1, 1, 1),
      wheel: new CylinderGeometry(1, 1, 1, 10),
      shell: new MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 }),
      rubber: new MeshStandardMaterial({ roughness: 0.6, metalness: 0.1 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      kit.body.dispose();
      kit.part.dispose();
      kit.wheel.dispose();
      kit.shell.dispose();
      kit.rubber.dispose();
    },
    [kit],
  );
  return (
    <group name="airport-hall-dressing">
      {heaps.map((parts, at) => (
        <group key={at}>
          <Instanced
            parts={parts.bodies}
            geometry={kit.body}
            material={kit.shell}
            name="airport-luggage"
          />
          {parts.handles.length === 0 ? null : (
            <Instanced
              parts={parts.handles}
              geometry={kit.part}
              material={kit.rubber}
              name="airport-luggage-handles"
            />
          )}
          {parts.wheels.length === 0 ? null : (
            <Instanced
              parts={parts.wheels}
              geometry={kit.wheel}
              material={kit.rubber}
              name="airport-luggage-wheels"
            />
          )}
        </group>
      ))}
      <FloorGlow />
    </group>
  );
}
