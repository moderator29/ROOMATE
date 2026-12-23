/**
 * The street's own story, outside Number 14 (`STREET_SCENE`): two
 * flatmates chatting, two more walking up together and waving, and the Gym
 * Bro going over on the ice into the snow pile and swearing he meant it.
 *
 * The same stage player as the flat's scenes; this file adds only what the
 * street brings to it: the ice he slips on, the pile he lands in and the
 * puff of snow when he does.
 */

import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  ShaderMaterial,
  SphereGeometry,
  type Points,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STREET_SCENE, WINTER, streetScenePassing, type CharacterId } from '@roomate/content';
import { layBeats } from '@roomate/sim';
import { blockScene, type StagePose } from '../../comedy/gate/blocking.ts';
import { stillCaster } from '../../render/stillCasters.ts';
import { StagedCast } from '../../comedy/gate/StagedCast.tsx';
import { stagedSound } from '../../comedy/sound/timeline.ts';
import { hearingAt, useSceneSound } from '../../comedy/sound/useSceneSound.ts';

/** How long the puff hangs after he lands, milliseconds. */
const PUFF_MS = 1100;
const PUFF_BITS = 60;

/** The pile stands on the pavement's top, metres, and is a low heap, not a ball. */
const PILE_LIFT_M = 0.12;
const PILE_SQUASH = 0.42;

/**
 * A lump of ploughed snow: a sphere whose surface is pushed in and out by a
 * fixed ripple, so it reads as heaped snow rather than a smooth ball.
 */
function lumpy(): SphereGeometry {
  const geometry = new SphereGeometry(1, 20, 12);
  const at = geometry.getAttribute('position');
  for (let i = 0; i < at.count; i += 1) {
    const x = at.getX(i);
    const y = at.getY(i);
    const z = at.getZ(i);
    const ripple =
      1 +
      0.09 * Math.sin(x * 5.1 + z * 3.7) +
      0.06 * Math.sin(y * 7.3 - x * 4.2) +
      0.04 * Math.sin(z * 11.0 + y * 2.3);
    at.setXYZ(i, x * ripple, y * ripple, z * ripple);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Where the heap's lumps lie, and how big each is, as shares of its radius. */
const LUMPS = [
  [0, 0, 1],
  [0.55, 0.12, 0.72],
  [-0.5, -0.1, 0.66],
  [0.15, 0.45, 0.6],
  [-0.2, -0.42, 0.55],
] as const;

/** The whole heap, a metre in radius: one mesh, so one draw and one in the shadow. */
function heap(): BufferGeometry {
  const lump = lumpy();
  const place = new Matrix4();
  const lumps = LUMPS.map(([dx, dz, s]) =>
    lump.clone().applyMatrix4(place.makeScale(s, s * PILE_SQUASH, s).setPosition(dx, 0, dz)),
  );
  const made = mergeGeometries(lumps);
  for (const geometry of [lump, ...lumps]) geometry.dispose();
  return made;
}

/** A heap of snow against the kerb: nothing to load. */
export function SnowPile({
  x,
  z,
  radius,
}: {
  x: number;
  z: number;
  radius: number;
}): React.JSX.Element {
  const geometry = useMemo(heap, []);
  return (
    <mesh
      ref={stillCaster}
      geometry={geometry}
      position={[x, PILE_LIFT_M, z]}
      scale={radius}
      castShadow
      receiveShadow
      userData={{ roomateNoSnow: true }}
    >
      <meshStandardMaterial
        color={WINTER.coverColour}
        roughness={0.9}
        emissive={WINTER.pileGlow}
        emissiveIntensity={1}
      />
    </mesh>
  );
}

/**
 * A spill that froze where it ran: a lobed outline, clear at the rim. As a
 * plain ellipse it read as a plate laid on the snow.
 */
function iceGeometry(): BufferGeometry {
  const around = 40;
  const rings = [0, 0.55, 0.85, 1] as const;
  const alpha = [0.85, 0.75, 0.4, 0] as const;
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  rings.forEach((ring, r) => {
    for (let k = 0; k <= around; k += 1) {
      const a = (k / around) * Math.PI * 2;
      const lobes =
        0.74 + 0.13 * Math.sin(a * 2 + 0.7) + 0.09 * Math.sin(a * 3 + 2.1) + 0.05 * Math.sin(a * 7);
      position.push(Math.cos(a) * ring * lobes, Math.sin(a) * ring * lobes, 0);
      colour.push(1, 1, 1, alpha[r] ?? 0);
      if (r > 0 && k < around) {
        const outer = r * (around + 1) + k;
        const inner = outer - (around + 1);
        index.push(inner, outer, outer + 1, inner, outer + 1, inner + 1);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colour, 4));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
const ICE = iceGeometry();

/** The ice: a smooth, dark, glassy patch the sky shows in. */
function IcePatch({ x, z }: { x: number; z: number }): React.JSX.Element {
  return (
    <mesh
      position={[x, 0.155, z]}
      rotation={[-Math.PI / 2, 0, 0.3]}
      scale={[1.5, 0.9, 1]}
      receiveShadow
      userData={{ roomateNoSnow: true }}
    >
      <primitive object={ICE} attach="geometry" />
      <meshStandardMaterial
        color="#8fa6ba"
        roughness={0.04}
        metalness={0.1}
        vertexColors
        transparent
        depthWrite={false}
        opacity={0.8}
      />
    </mesh>
  );
}

/** The burst of snow when he lands: one draw call, driven by the time since. */
function Puff({
  x,
  z,
  points,
}: {
  x: number;
  z: number;
  points: RefObject<Points | null>;
}): React.JSX.Element {
  const { geometry, material } = useMemo(() => {
    const geo = new BufferGeometry();
    const dirs = new Float32Array(PUFF_BITS * 3);
    for (let i = 0; i < PUFF_BITS; i += 1) {
      const a = (i / PUFF_BITS) * Math.PI * 2 * 7.13;
      const r = 0.5 + ((i * 37) % 11) / 11;
      dirs[i * 3] = Math.cos(a) * r;
      dirs[i * 3 + 1] = 0.6 + ((i * 53) % 13) / 13;
      dirs[i * 3 + 2] = Math.sin(a) * r;
    }
    geo.setAttribute('position', new BufferAttribute(dirs, 3));
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uK: { value: 0 } },
      vertexShader: `
uniform float uK;
varying float vA;
void main() {
  vec3 p = position * uK * 1.2;
  p.y = position.y * uK * 1.4 - 2.2 * uK * uK;
  vec4 view = modelViewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * view;
  gl_PointSize = 60.0 / max( 0.5, -view.z );
  vA = ( 1.0 - uK ) * step( 0.001, uK );
}`,
      fragmentShader: `
varying float vA;
void main() {
  float d = length( gl_PointCoord - 0.5 );
  gl_FragColor = vec4( vec3( 0.95 ) * ( 1.0 - smoothstep( 0.15, 0.5, d ) ) * vA, 1.0 );
}`,
    });
    return { geometry: geo, material: mat };
  }, []);
  return (
    <points
      ref={points}
      geometry={geometry}
      material={material}
      position={[x, 0.3, z]}
      frustumCulled={false}
    />
  );
}

export function StreetStory({
  player,
  onPose,
  time,
}: {
  /** Whoever the player is: nobody on the pavement has their face, or their flatmates'. */
  readonly player: CharacterId;
  readonly onPose?: (pose: StagePose, t: number) => void;
  /** The film's clock, when a film is being made; the story loops on its own otherwise. */
  readonly time?: () => number;
}): React.JSX.Element {
  const directed = time !== undefined;
  const scene = useMemo(
    () => (directed ? STREET_SCENE : streetScenePassing(player)),
    [directed, player],
  );
  const { blocking, fallAt, moments } = useMemo(() => {
    const laid = layBeats(scene.beats, { cast: scene.roles, level: 0 });
    const fall = laid.directions.find((d) => d.beat === 'fall');
    const blocked = blockScene(laid.directions, scene, null, laid.endMs, scene.ice.slideM);
    return {
      blocking: blocked,
      fallAt: fall === undefined ? -1 : fall.atMs + fall.ms * 0.45,
      /* The stings are in here too, from the one cue table, so the cast plays none of its own. */
      moments: stagedSound(blocked, laid.directions, 'snow'),
    };
  }, [scene]);
  const puff = useRef<Points>(null);
  const holder = useRef<{ t: number }>({ t: 0 });
  useSceneSound(
    moments,
    () => holder.current.t / 1000,
    () => hearingAt(scene.pile.x, scene.pile.z),
  );

  useFrame(() => {
    const p = puff.current;
    if (p === null || !(p.material instanceof ShaderMaterial)) return;
    const k = (holder.current.t - fallAt) / PUFF_MS;
    const u = p.material.uniforms.uK;
    if (u !== undefined) u.value = k > 0 && k < 1 ? k : 0;
  });

  return (
    <group>
      <IcePatch x={scene.ice.x} z={scene.ice.z} />
      <SnowPile x={scene.pile.x} z={scene.pile.z} radius={scene.pile.radiusM} />
      <Puff x={scene.pile.x} z={scene.pile.z} points={puff} />
      <StagedCast
        blocking={blocking}
        restMs={4000}
        overGame={time === undefined}
        {...(time === undefined ? {} : { time })}
        onPose={(pose, t) => {
          holder.current.t = t;
          onPose?.(pose, t);
        }}
      />
    </group>
  );
}
