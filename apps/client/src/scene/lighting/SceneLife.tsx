/**
 * The small motions that stop a still room looking like a screenshot:
 * leaves and curtains drifting, the television flickering, steam off a hot
 * mug, dust turning in the window light.
 *
 * All of it is cheap. The sway is a shader on one shared material, the steam
 * is four quads and the dust is a single point cloud, so the whole layer
 * costs two draw calls and no geometry rebuilds.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Color,
  type Mesh,
  type MeshBasicMaterial,
  type Points,
} from 'three';
import { IDLE, PROPS } from '@roomate/content';
import { swayTime } from '../props/materials.ts';

export interface SceneLifeProps {
  /** The lip of a mug that should steam, in world metres. */
  readonly steamAt?: readonly [number, number, number] | undefined;
  /** The middle of a window, where dust turns in the light. */
  readonly motesAt?: readonly [number, number, number] | undefined;
}

const STEAM_PUFFS = 4;

export function SceneLife({ steamAt, motesAt }: SceneLifeProps): React.JSX.Element {
  const { scene } = useThree();
  const puffs = useRef<(Mesh | null)[]>([]);
  const motes = useRef<Points>(null);
  const screen = useRef<{ material: MeshBasicMaterial; base: Color } | null>(null);

  // The television's picture is a named child group, so it can be found once
  // and flickered without searching the scene every frame.
  useEffect(() => {
    const mesh = scene.getObjectByName('tv')?.getObjectByName('screen')?.children[0];
    if (!mesh || !('material' in mesh)) return;
    const material = mesh.material as MeshBasicMaterial;
    screen.current = { material, base: material.color.clone() };
  }, [scene]);

  const moteGeometry = useMemo(() => {
    const geometry = new BufferGeometry();
    const positions = new Float32Array(IDLE.motes * 3);
    // Scattered, but the same scatter every run: no randomness anywhere in
    // the project, so a screenshot taken twice looks the same twice.
    const scatter = (i: number, salt: number): number => {
      const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let i = 0; i < IDLE.motes; i += 1) {
      positions[i * 3] = (scatter(i, 1) - 0.5) * 1.6;
      positions[i * 3 + 1] = scatter(i, 2) * 1.5;
      positions[i * 3 + 2] = (scatter(i, 3) - 0.5) * 1.1;
    }
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    return geometry;
  }, []);

  useEffect(() => () => moteGeometry.dispose(), [moteGeometry]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    swayTime.value = time;

    // Steam: each puff rises, fades and starts again a beat behind the last.
    puffs.current.forEach((puff, i) => {
      if (!puff) return;
      const phase = (((time / IDLE.steamSeconds + i / STEAM_PUFFS) % 1) + 1) % 1;
      puff.position.y = phase * IDLE.steamRise;
      puff.position.x = Math.sin(phase * 4 + i) * 0.03;
      const scale = 0.5 + phase * 1.4;
      puff.scale.setScalar(scale);
      const material = puff.material as MeshBasicMaterial;
      material.opacity = Math.sin(phase * Math.PI) * 0.26;
    });

    if (motes.current) {
      motes.current.rotation.y = time * 0.05;
      motes.current.position.y = Math.sin(time * IDLE.moteDrift) * 0.06;
    }

    const lit = screen.current;
    if (lit) {
      const flicker =
        1 +
        Math.sin(time * IDLE.flickerSpeed) * IDLE.flickerDepth * 0.5 +
        Math.sin(time * IDLE.flickerSpeed * 2.7) * IDLE.flickerDepth * 0.5;
      lit.material.color.copy(lit.base).multiplyScalar(flicker);
    }
  });

  return (
    <group>
      {steamAt && (
        <group position={[steamAt[0], steamAt[1], steamAt[2]]}>
          {Array.from({ length: STEAM_PUFFS }, (_, i) => (
            <mesh
              key={i}
              ref={(mesh) => {
                puffs.current[i] = mesh;
              }}
            >
              <sphereGeometry args={[0.035, 6, 5]} />
              <meshBasicMaterial
                color={PROPS.linen}
                transparent
                opacity={0}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}
      {motesAt && (
        <points ref={motes} geometry={moteGeometry} position={[motesAt[0], motesAt[1], motesAt[2]]}>
          <pointsMaterial
            size={0.022}
            color={PROPS.glowWarm}
            transparent
            opacity={0.5}
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
          />
        </points>
      )}
    </group>
  );
}
