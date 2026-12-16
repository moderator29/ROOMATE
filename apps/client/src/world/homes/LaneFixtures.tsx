/**
 * What stands along a Leafy Modern lane: slim dark lamps with flat LED
 * heads, timber poles carrying sagging wires (the leafy suburb reference),
 * the lane's name sign, a letterbox at every gate and bike hoops at the
 * block. Each kind is one instanced draw; the wires are one line set.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MeshStandardMaterial,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
} from 'three';
import type { LeafyLane } from '@roomate/world';
import { libraryParameters } from '../../scene/materials/sharedMaterial.ts';

const TIMBER_GRAIN = '/assets/textures/building/timber/grain.webp';

const dummy = new Object3D();

function instanced(
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  poses: readonly { x: number; y: number; z: number; ry?: number; rx?: number; rz?: number }[],
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, Math.max(1, poses.length));
  poses.forEach((pose, i) => {
    dummy.position.set(pose.x, pose.y, pose.z);
    dummy.rotation.set(pose.rx ?? 0, pose.ry ?? 0, pose.rz ?? 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.count = poses.length;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** The sign's plate: the lane's name in cream on deep green, both faces. */
function signTexture(name: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const g = canvas.getContext('2d');
  if (g !== null) {
    g.fillStyle = '#1e4a37';
    g.fillRect(0, 0, 512, 112);
    g.strokeStyle = '#efe9d8';
    g.lineWidth = 5;
    g.strokeRect(8, 8, 496, 96);
    g.fillStyle = '#f3eedf';
    g.font = '600 58px "Nunito", "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 256, 60);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function LaneFixtures({
  lane,
  night,
}: {
  readonly lane: LeafyLane;
  readonly night: number;
}): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  const built = useMemo(() => {
    const metal = new MeshStandardMaterial({ color: '#25282c', roughness: 0.45, metalness: 0.6 });
    const steel = new MeshStandardMaterial(libraryParameters('brushed-steel'));
    const timber = new MeshStandardMaterial({ color: '#6b5643', roughness: 0.9 });
    const head = new MeshStandardMaterial({
      color: '#e8e4da',
      emissive: '#ffd9a0',
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const groups: Object3D[] = [];

    /* Lamps: a pole, an arm out over the verge towards the road, a flat head. */
    const { height } = lane.def.lamps;
    const reach = 0.9;
    groups.push(
      instanced(
        new CylinderGeometry(0.05, 0.075, height, 10).translate(0, height / 2, 0),
        metal,
        lane.lamps.map((lamp) => ({ x: lamp.x, y: 0.1, z: lamp.z })),
      ),
      instanced(
        new BoxGeometry(0.06, 0.06, reach).translate(0, 0, reach / 2),
        metal,
        lane.lamps.map((lamp) => ({ x: lamp.x, y: height + 0.05, z: lamp.z, ry: lamp.facing })),
      ),
    );
    const heads = instanced(
      new BoxGeometry(0.24, 0.07, 0.56),
      head,
      lane.lamps.map((lamp) => ({
        x: lamp.x,
        y: height,
        z: lamp.z + (lamp.side < 0 ? reach : -reach),
        ry: lamp.facing,
      })),
    );
    heads.castShadow = false;
    groups.push(heads);

    /* Timber poles with a crossarm, and three wires between each pair, sagging. */
    const pole = lane.def.poles;
    groups.push(
      instanced(
        new CylinderGeometry(0.11, 0.14, pole.height, 10).translate(0, pole.height / 2, 0),
        timber,
        lane.poles.map((p) => ({ x: p.x, y: 0.1, z: p.z })),
      ),
      instanced(
        new BoxGeometry(0.12, 0.1, 1.6),
        timber,
        lane.poles.map((p) => ({ x: p.x, y: pole.height - 0.3, z: p.z })),
      ),
    );
    const wire: number[] = [];
    const offsets = [-0.7, 0, 0.7];
    for (let i = 1; i < lane.poles.length; i += 1) {
      const a = lane.poles[i - 1];
      const b = lane.poles[i];
      if (a === undefined || b === undefined) continue;
      for (const off of offsets) {
        const y0 = pole.height - 0.22 + (off === 0 ? 0.35 : 0);
        const segments = 14;
        for (let s = 0; s < segments; s += 1) {
          for (const k of [s, s + 1]) {
            const f = k / segments;
            wire.push(
              a.x + (b.x - a.x) * f,
              y0 - pole.sag * 4 * f * (1 - f),
              a.z + off + (b.z - a.z) * f,
            );
          }
        }
      }
    }
    const wireGeometry = new BufferGeometry();
    wireGeometry.setAttribute('position', new Float32BufferAttribute(wire, 3));
    groups.push(new LineSegments(wireGeometry, new LineBasicMaterial({ color: '#2a2a2a' })));

    /* The name sign: a post and a plate, at the lane's mouth. */
    const plate = new MeshStandardMaterial({ map: signTexture(lane.def.name), roughness: 0.5 });
    const sign = lane.sign;
    groups.push(
      instanced(new CylinderGeometry(0.04, 0.04, 2.7, 8).translate(0, 1.35, 0), steel, [
        { x: sign.x, y: 0.1, z: sign.z },
      ]),
      instanced(new BoxGeometry(1.25, 0.27, 0.03), plate, [
        { x: sign.x + 0.62, y: 2.62, z: sign.z, ry: 0 },
      ]),
    );

    /* Letterboxes: a post and a dark box at each gate. */
    groups.push(
      instanced(
        new BoxGeometry(0.07, 0.95, 0.07).translate(0, 0.47, 0),
        metal,
        lane.letterboxes.map((box) => ({ x: box.x, y: lane.def.section.pavementHeight, z: box.z })),
      ),
      instanced(
        new BoxGeometry(0.32, 0.3, 0.42),
        new MeshStandardMaterial({ color: '#3a3e44', roughness: 0.5, metalness: 0.4 }),
        lane.letterboxes.map((box) => ({
          x: box.x,
          y: lane.def.section.pavementHeight + 1.08,
          z: box.z,
          ry: box.facing,
        })),
      ),
    );

    /* Bike hoops on the block's forecourt, beside its door. */
    const hoops = lane.homes
      .filter((home) => home.placement.design.kind === 'block')
      .flatMap((home) => {
        const door = home.building.doors.find((d) => d.kind === 'door');
        if (door === undefined) return [];
        const out = home.side < 0 ? 1 : -1;
        return [0, 1, 2, 3].map((k) => ({
          x: door.x + 4.2 + k * 0.9,
          y: lane.def.section.pavementHeight,
          z: door.z + out * 1.8,
          ry: Math.PI / 2,
        }));
      });
    groups.push(instanced(new TorusGeometry(0.4, 0.025, 6, 16, Math.PI), steel, hoops));

    return { groups, head, timber };
  }, [lane]);

  /* The poles' grain: the kit's own timber map, streamed with the lane. */
  useEffect(() => {
    let cancelled = false;
    new TextureLoader()
      .loadAsync(TIMBER_GRAIN)
      .then((map) => {
        if (cancelled) return;
        map.wrapS = RepeatWrapping;
        map.wrapT = RepeatWrapping;
        map.colorSpace = SRGBColorSpace;
        map.anisotropy = gl.capabilities.getMaxAnisotropy();
        built.timber.map = map;
        built.timber.needsUpdate = true;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [built, gl]);

  useEffect(() => {
    built.head.emissiveIntensity = night * 1.1;
  }, [built, night]);

  return (
    <group name="lane-fixtures">
      {built.groups.map((object) => (
        <primitive key={object.uuid} object={object} />
      ))}
    </group>
  );
}
