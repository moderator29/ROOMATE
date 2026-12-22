/**
 * Blades of grass and daisies round the viewer: the lawn at your feet is
 * grass and not a picture of it. Two instanced meshes that are laid out
 * again as he walks; every blade's place comes from a fixed hash, so the
 * same tuft is there when he comes back.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { hash2 } from '../districts/noise.ts';
import { groundAt, shoreAt } from './greenPlan.ts';
import { grows } from './landGeometry.ts';

const REACH = 17;
const CELL = 0.34;
const MOST = 5200;
const DAISIES = 420;
/** Metres he walks before the lawn is laid out round him again. */
const AGAIN = 2.5;

function tuft(): BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  const normals: number[] = [];
  const root = new Color('#5c8338');
  const tip = new Color('#b4d274');
  for (let k = 0; k < 7; k++) {
    const turn = (k / 7) * Math.PI * 2 + hash2(k, 1.1);
    const out = 0.03 + hash2(k, 2.2) * 0.09;
    const tall = 0.075 + hash2(k, 3.3) * 0.075;
    const lean = 0.03 + hash2(k, 4.4) * 0.045;
    const [sx, sz] = [Math.sin(turn), Math.cos(turn)];
    const w = 0.011;
    positions.push(
      sx * out - sz * w, 0, sz * out + sx * w,
      sx * out + sz * w, 0, sz * out - sx * w,
      sx * (out + lean), tall, sz * (out + lean),
    );
    /* Lit as the ground is, so a blade never flashes dark side on. */
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    for (const c of [root, root, tip]) colours.push(c.r, c.g, c.b);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return g;
}

function daisy(): BufferGeometry {
  const positions: number[] = [];
  const colours: number[] = [];
  const normals: number[] = [];
  const disc = (r: number, y: number, colour: Color): void => {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const b = ((k + 1) / 6) * Math.PI * 2;
      positions.push(0, y, 0, Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(b) * r, y, Math.cos(b) * r);
      for (let n = 0; n < 3; n++) {
        colours.push(colour.r, colour.g, colour.b);
        normals.push(0, 1, 0);
      }
    }
  };
  disc(0.034, 0.1, new Color('#fdfaf0'));
  disc(0.013, 0.104, new Color('#efb52f'));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return g;
}

export interface GrassNearProps {
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

export function GrassNear({ viewerRef }: GrassNearProps): React.JSX.Element {
  const made = useMemo(() => {
    const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
    const blades = new InstancedMesh(tuft(), material, MOST);
    const flowers = new InstancedMesh(daisy(), material, DAISIES);
    for (const mesh of [blades, flowers]) {
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.count = 0;
    }
    return { material, blades, flowers };
  }, []);
  useEffect(
    () => () => {
      made.material.dispose();
      for (const mesh of [made.blades, made.flowers]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [made],
  );
  const last = useRef<{ x: number; z: number } | null>(null);
  const work = useMemo(
    () => ({ m: new Matrix4(), q: new Quaternion(), up: new Vector3(0, 1, 0), at: new Vector3(), size: new Vector3(), c: new Color() }),
    [],
  );
  useFrame(() => {
    const here = viewerRef.current;
    if (last.current !== null && Math.hypot(here.x - last.current.x, here.z - last.current.z) < AGAIN) return;
    last.current = { x: here.x, z: here.z };
    let blades = 0;
    let flowers = 0;
    const i0 = Math.floor((here.x - REACH) / CELL);
    const j0 = Math.floor((here.z - REACH) / CELL);
    const n = Math.ceil((REACH * 2) / CELL);
    for (let j = j0; j < j0 + n; j++) {
      for (let i = i0; i < i0 + n; i++) {
        const x = (i + hash2(i, j)) * CELL;
        const z = (j + hash2(j, i + 0.5)) * CELL;
        const away = Math.hypot(x - here.x, z - here.z);
        /* Thick close by, thinning to nothing at the edge, so there is no edge. */
        if (hash2(i + 0.3, j + 0.7) > 1.15 - away / REACH) continue;
        if (shoreAt(x, z) < 1.4 || !grows(x, z)) continue;
        const roll = hash2(i * 1.7, j * 2.3);
        work.q.setFromAxisAngle(work.up, roll * Math.PI * 2);
        const tall = 0.75 + hash2(i, j + 9.1) * 0.7;
        work.m.compose(work.at.set(x, groundAt(x, z) - 0.01, z), work.q, work.size.set(1.1, tall, 1.1));
        if (roll > 0.94 && flowers < DAISIES) {
          made.flowers.setMatrixAt(flowers, work.m);
          flowers += 1;
        } else if (blades < MOST) {
          made.blades.setMatrixAt(blades, work.m);
          made.blades.setColorAt(blades, work.c.setScalar(0.8 + roll * 0.35));
          blades += 1;
        }
      }
    }
    made.blades.count = blades;
    made.flowers.count = flowers;
    made.blades.instanceMatrix.needsUpdate = true;
    made.flowers.instanceMatrix.needsUpdate = true;
    if (made.blades.instanceColor !== null) made.blades.instanceColor.needsUpdate = true;
  });
  return (
    <group name="green-grass">
      <primitive object={made.blades} />
      <primitive object={made.flowers} />
    </group>
  );
}
