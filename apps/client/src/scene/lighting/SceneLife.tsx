/**
 * The small motions that stop a still room looking like a screenshot:
 * leaves and curtains drifting, the television flickering, steam off a hot
 * mug, dust turning in the window light.
 *
 * All of it is cheap. The sway is a shader on one shared material, the steam
 * is two thin wisps and the dust is a single point cloud, so the whole layer
 * costs three draw calls and no geometry rebuilds.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  type Color,
  DataTexture,
  LinearFilter,
  type Mesh,
  type MeshBasicMaterial,
  type Points,
  TubeGeometry,
  Vector3,
} from 'three';
import { IDLE, MUG, PROPS } from '@roomate/content';
import { swayTime } from '../props/materials.ts';

export interface SceneLifeProps {
  /** The lip of a mug that should steam, in world metres. */
  readonly steamAt?: readonly [number, number, number] | undefined;
  /** The middle of a window, where dust turns in the light. */
  readonly motesAt?: readonly [number, number, number] | undefined;
}

/** A grain of dust is a soft round speck, not the square a bare point is drawn as. */
const SPECK = speck(16);

function speck(size: number): DataTexture {
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i += 1) {
    const x = ((i % size) + 0.5) / size - 0.5;
    const y = (Math.floor(i / size) + 0.5) / size - 0.5;
    pixels[i * 4 + 3] = Math.round(255 * Math.max(0, 1 - 2 * Math.hypot(x, y)) ** 2);
  }
  const texture = new DataTexture(pixels, size, size);
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The wisps off a mug in a paw (`MUG.steam`), standing over a mug on a table:
 * thin threads that thin out and sway, never balls in the air.
 */
const WISPS = MUG.steam.wisps.map(([x, z, tall]) => ({
  at: [x, 0, z] as const,
  thread: wispGeometry(tall),
}));

function wispGeometry(tall: number): TubeGeometry {
  const path = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.006, tall * 0.35, 0.002),
    new Vector3(-0.005, tall * 0.7, -0.003),
    new Vector3(0.003, tall, 0),
  ]);
  return new TubeGeometry(path, 12, MUG.steam.thickM, 5);
}

export function SceneLife({ steamAt, motesAt }: SceneLifeProps): React.JSX.Element {
  const { scene } = useThree();
  const wisps = useRef<(Mesh | null)[]>([]);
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

    // Steam: each wisp climbs, thins and starts again, a beat behind the other.
    wisps.current.forEach((wisp, i) => {
      if (!wisp) return;
      const phase = (((time / IDLE.steamSeconds + i / WISPS.length) % 1) + 1) % 1;
      const sway = Math.sin(time * MUG.steam.swayPerSecond + i * 2.1);
      wisp.position.y = phase * IDLE.steamRise * 0.25;
      wisp.rotation.set(sway * 0.12, time * 0.6 + i, sway * 0.1);
      wisp.scale.set(1, 0.6 + phase * 0.8, 1);
      const material = wisp.material as MeshBasicMaterial;
      material.opacity = Math.sin(phase * Math.PI) * 0.3;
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
          {WISPS.map(({ at, thread }, i) => (
            <mesh
              key={i}
              position={[at[0], at[1], at[2]]}
              geometry={thread}
              ref={(mesh) => {
                wisps.current[i] = mesh;
              }}
            >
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
            map={SPECK}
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
