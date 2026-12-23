/**
 * Inside The Deep End (`DEEP_END_HALL`): the drained pool as the dance
 * floor, the DJ on the high-dive platform, the bar under the arches, the
 * booths in the old cubicles, and the night going on in all of it.
 *
 * The room is one merged mesh per material (`hallParts.ts`), lit by a few
 * coloured washes and a warm bar; moving heads sweep beams through the
 * haze and a mirror ball throws its specks over the tile. The music's clock
 * is the frame's own, so a frame-stepped recording draws the same night as
 * a live one.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  DoubleSide,
  IcosahedronGeometry,
  type InstancedMesh,
  type Material,
  MeshBasicMaterial,
  ShaderMaterial,
  MeshStandardMaterial,
  Object3D,
  CircleGeometry,
  CylinderGeometry,
  type Group,
  type Mesh,
  Vector3,
} from 'three';
import { DEEP_END_HALL, DEEP_END_PEOPLE, type ClubPerson } from '@roomate/content';
import { restFrame, type RestFrame } from '@roomate/sim';
import { CharacterRig } from '../../../scene/CharacterRig.tsx';
import type { Motion } from '../../../scene/motion.ts';
import { buildHall, type HallSlot } from './hallParts.ts';
import { registerClubRig, useSoundZone } from '../../../audio/index.ts';
import { deckTile, glazedTile, plaster } from './hallTextures.ts';

const H = DEEP_END_HALL;
const C = H.colours;

function hallMaterials(): Readonly<Record<HallSlot, Material>> {
  const lit = (colour: string, strength = 2.2): MeshStandardMaterial =>
    new MeshStandardMaterial({
      color: colour,
      emissive: colour,
      emissiveIntensity: strength,
      roughness: 0.4,
    });
  const tile = (map: ReturnType<typeof glazedTile>, roughness: number): MeshStandardMaterial =>
    new MeshStandardMaterial({ map, roughness, metalness: 0, color: '#ffffff' });
  return {
    wallTile: tile(glazedTile('deep-end-white', C.tileWhite, C.grout, 8), 0.16),
    poolTile: tile(glazedTile('deep-end-aqua', C.tileAqua, C.groutAqua, 6), 0.2),
    deck: new MeshStandardMaterial({ map: deckTile(C.deck, C.deckAlt), roughness: 0.55 }),
    coping: new MeshStandardMaterial({ color: '#e7e2d6', roughness: 0.45 }),
    plaster: new MeshStandardMaterial({ map: plaster(C.plaster), roughness: 0.9 }),
    vault: new MeshStandardMaterial({ map: plaster(C.vault), roughness: 0.95, side: DoubleSide }),
    stripe: lit(C.stripe, 2.6),
    lane: lit(C.stripe, 3.2),
    accent: lit(C.accent, 2.8),
    brass: new MeshStandardMaterial({ color: C.brass, metalness: 0.85, roughness: 0.3 }),
    barTop: new MeshStandardMaterial({ color: C.barTop, roughness: 0.25, metalness: 0.1 }),
    barFront: new MeshStandardMaterial({ color: C.barFront, roughness: 0.6 }),
    velvet: new MeshStandardMaterial({ color: C.velvet, roughness: 0.85 }),
    concrete: new MeshStandardMaterial({ color: C.concrete, roughness: 0.8 }),
    rail: new MeshStandardMaterial({ color: C.rail, metalness: 0.9, roughness: 0.25 }),
    black: new MeshStandardMaterial({ color: C.black, roughness: 0.5 }),
    window: new MeshStandardMaterial({ color: C.window, roughness: 0.08, metalness: 0.6 }),
    candle: lit('#ffb45a', 3.5),
    /* The bottles glow a little, lit from behind by the back bar. */
    bottleGreen: lit(C.bottleGreen, 0.9),
    bottleAmber: lit(C.bottleAmber, 0.9),
    bottleClear: lit(C.bottleClear, 0.7),
    bottleDark: lit(C.bottleDark, 0.8),
    buoyRed: new MeshStandardMaterial({ color: C.buoyRed, roughness: 0.6 }),
    buoyWhite: new MeshStandardMaterial({ color: C.buoyWhite, roughness: 0.6 }),
    exit: lit(C.exit, 3),
    screen: lit(C.screen, 2.4),
  };
}

function Room({ open }: { readonly open: boolean }): React.JSX.Element {
  const parts = useMemo(() => [...buildHall(open)], [open]);
  const materials = useMemo(() => hallMaterials(), []);
  useEffect(
    () => () => {
      for (const [, g] of parts) g.dispose();
      for (const m of Object.values(materials)) m.dispose();
    },
    [parts, materials],
  );
  return (
    <group name="deep-end-room">
      {parts.map(([slot, geometry]) => (
        <mesh
          key={slot}
          geometry={geometry}
          material={materials[slot]}
          receiveShadow
          castShadow={slot === 'concrete' || slot === 'barFront' || slot === 'black'}
        />
      ))}
    </group>
  );
}

/** The back bar's bottles, lit from behind: one instanced draw. */
function Bottles(): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  const spots = useMemo(() => {
    const out: { x: number; y: number; z: number; h: number; colour: string }[] = [];
    const tones = ['#3fbf7f', '#d9a441', '#b4472f', '#e8e2c8', '#5a8fd6', '#a03a6e'];
    let n = 0;
    for (const y of [1.47, 1.97, 2.47]) {
      for (let x = H.bar.x0 + 0.25; x < H.bar.x1 - 0.2; x += 0.17) {
        n += 1;
        const h = 0.24 + ((n * 7) % 5) * 0.03;
        out.push({ x, y, z: H.bar.backZ - 0.06, h, colour: tones[n % tones.length] ?? '#d9a441' });
      }
    }
    return out;
  }, []);
  const kit = useMemo(
    () => ({
      geometry: new CylinderGeometry(0.035, 0.04, 1, 10),
      material: new MeshStandardMaterial({
        roughness: 0.1,
        metalness: 0.1,
        emissive: '#ffffff',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.9,
      }),
    }),
    [],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const o = new Object3D();
    const colour = new Color();
    spots.forEach((b, i) => {
      o.position.set(b.x, b.y + b.h / 2, b.z);
      o.scale.set(1, b.h, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, colour.set(b.colour));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots]);
  useEffect(
    () => () => {
      kit.geometry.dispose();
      kit.material.dispose();
    },
    [kit],
  );
  return <instancedMesh ref={ref} args={[kit.geometry, kit.material, spots.length]} />;
}

/**
 * A beam through haze: brightest at the lamp, gone by the floor, and soft at
 * its edges, where the eye looks through less of it.
 */
const BEAM_VERTEX = `
varying float vAlong;
varying float vFacing;
uniform float uLength;
void main() {
  vAlong = clamp(-position.y / uLength, 0.0, 1.0);
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vFacing = abs(dot(n, normalize(-view.xyz)));
  gl_Position = projectionMatrix * view;
}`;
const BEAM_FRAGMENT = `
varying float vAlong;
varying float vFacing;
uniform vec3 uColour;
uniform float uStrength;
void main() {
  float fade = pow(max(1.0 - vAlong, 0.0), 1.6);
  float soft = vFacing * vFacing;
  gl_FragColor = vec4(uColour * fade * soft * uStrength, 1.0);
}`;

/** The moving heads: soft cones of light sweeping the pool from the vault. */
function Beams(): React.JSX.Element {
  const b = H.light.beams;
  const heads = useRef<(Group | null)[]>([]);
  const kit = useMemo(() => {
    const geometry = new ConeGeometry(b.radiusM, b.lengthM, 24, 1, true);
    geometry.translate(0, -b.lengthM / 2, 0);
    const materials = Array.from(
      { length: b.count },
      (_, i) => b.colours[i % b.colours.length] ?? '#ffffff',
    ).map(
      (colour) =>
        new ShaderMaterial({
          uniforms: {
            uColour: { value: new Color(colour) },
            uLength: { value: b.lengthM },
            uStrength: { value: b.strength },
          },
          vertexShader: BEAM_VERTEX,
          fragmentShader: BEAM_FRAGMENT,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          side: DoubleSide,
        }),
    );
    return { geometry, materials };
  }, [b]);
  useEffect(
    () => () => {
      kit.geometry.dispose();
      for (const m of kit.materials) m.dispose();
    },
    [kit],
  );
  const at = useMemo(
    () =>
      Array.from({ length: b.count }, (_, i) => ({
        x: H.pool.x0 + 1 + (i * (H.pool.x1 - H.pool.x0 - 2)) / Math.max(1, b.count - 1),
        z: i % 2 === 0 ? -2.6 : 2.6,
        phase: i * 1.7,
      })),
    [b.count],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * b.sweepHz * Math.PI * 2;
    at.forEach((head, i) => {
      const g = heads.current[i];
      if (g === null || g === undefined) return;
      g.rotation.set(Math.sin(t + head.phase) * 0.55, 0, Math.cos(t * 0.7 + head.phase) * 0.5);
    });
  });
  return (
    <group name="deep-end-beams">
      {at.map((head, i) => (
        <group
          key={`${String(head.x)}:${String(head.z)}`}
          visible={kit.materials[i] !== undefined}
          position={[head.x, H.wallHeight + 0.4, head.z]}
          ref={(g) => {
            heads.current[i] = g;
          }}
        >
          {kit.materials[i] === undefined ? null : (
            <mesh geometry={kit.geometry} material={kit.materials[i]} />
          )}
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.16, 0.2, 0.3, 12]} />
            <meshStandardMaterial color={C.black} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The mirror ball and the specks it throws round the walls. */
function MirrorBall(): React.JSX.Element {
  const m = H.light.mirrorBall;
  const ball = useRef<Mesh>(null);
  const specks = useRef<InstancedMesh>(null);
  const count = 90;
  const kit = useMemo(
    () => ({
      geometry: new CircleGeometry(0.06, 8),
      material: new MeshBasicMaterial({
        color: new Color('#ffffff').multiplyScalar(0.9),
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
      ball: new IcosahedronGeometry(m.radius, 2),
    }),
    [m.radius],
  );
  useEffect(
    () => () => {
      kit.geometry.dispose();
      kit.material.dispose();
      kit.ball.dispose();
    },
    [kit],
  );
  const dirs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        a: (i / count) * Math.PI * 2 * 7.3,
        y: 0.6 + (((i * 37) % 23) / 23) * 4.2,
      })),
    [],
  );
  const o = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    const turn = clock.elapsedTime * m.turnHz * Math.PI * 2;
    if (ball.current !== null) ball.current.rotation.y = turn;
    const mesh = specks.current;
    if (mesh === null) return;
    dirs.forEach((d, i) => {
      const a = d.a + turn;
      /* Each speck runs along the long walls, where its ray lands. */
      const onNorth = Math.sin(a) < 0;
      const z = onNorth ? -H.halfWidth + 0.03 : H.halfWidth - 0.03;
      const x = Math.max(
        -H.halfLength + 0.2,
        Math.min(H.halfLength - 0.2, m.at[0] + Math.cos(a) * 9),
      );
      o.position.set(x, d.y, z);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group name="deep-end-mirror-ball">
      <mesh ref={ball} geometry={kit.ball} position={[...m.at]}>
        <meshStandardMaterial color="#d9dde2" metalness={1} roughness={0.12} flatShading />
      </mesh>
      <mesh position={[m.at[0], m.at[1] + 1.2, m.at[2]]}>
        <cylinderGeometry args={[0.01, 0.01, 2.4, 4]} />
        <meshStandardMaterial color={C.rail} />
      </mesh>
      <instancedMesh
        ref={specks}
        args={[kit.geometry, kit.material, count]}
        frustumCulled={false}
      />
    </group>
  );
}

/** Sat on the side bench of a booth, in his own frame: half its width is under his thighs. */
const onBench = (surfaceY: number): RestFrame => ({
  ...restFrame({ x: 0, z: 0, facing: 0, pose: 'sit', surfaceY }),
  front: 0.25,
});

function Person({ person }: { readonly person: ClubPerson }): React.JSX.Element {
  const motion = useMemo<{ current: Motion }>(
    () => ({
      current: {
        x: 0,
        z: 0,
        facing: 0,
        speed: 0,
        action: person.seatY === undefined ? null : 'sit',
        clip: person.clip,
        rest: person.seatY === undefined ? null : onBench(person.seatY),
      },
    }),
    [person.clip, person.seatY],
  );
  return (
    <group
      position={[person.x, person.y, person.z]}
      rotation={[0, (person.facingDeg * Math.PI) / 180, 0]}
    >
      <CharacterRig characterId={person.model} motion={motion} />
    </group>
  );
}

/**
 * The club. `open` is how play draws it (the near walls at the dado, no
 * vault, so the follow camera sees in); the film's wide shots keep it closed.
 */
/** How deep the doorway's box reaches either side of the west wall, metres. */
const DOOR_DEPTH = 0.6;
/** The speaker stacks stand either side of the tower; the music is heard from between them. */
const SPEAKERS_Y = 1.2;

/**
 * The club's set (SOUND.md §8): four stems from the speakers by the tower,
 * and the ear in the club's own zone while the player is in the hall, so it
 * is the full mix. The street hears it through the door (`registerClubRig`).
 */
function ClubMusic(): React.JSX.Element {
  const speakers = useRef<Group>(null);
  const door = useRef<Group>(null);
  useSoundZone('deep-end');
  useEffect(() => {
    const at = new Vector3();
    const doorway = door.current;
    if (doorway === null) return undefined;
    doorway.updateWorldMatrix(true, false);
    doorway.getWorldPosition(at);
    const half = H.door.width / 2;
    const rig = registerClubRig('deep-end', {
      speakers: () => {
        const stack = speakers.current;
        if (stack === null) return null;
        stack.getWorldPosition(at);
        return { x: at.x, y: at.y, z: at.z };
      },
      door: { x: [at.x - DOOR_DEPTH, at.x + DOOR_DEPTH], z: [at.z - half, at.z + half] },
      doorHeight: 2.7,
    });
    return () => {
      rig?.dispose();
    };
  }, []);
  return (
    <>
      <group ref={speakers} position={[H.tower.x - 0.6, SPEAKERS_Y, 0]} />
      <group ref={door} position={[-H.halfLength, 0, H.door.z]} />
    </>
  );
}

export function DeepEndHall({ open = false }: { readonly open?: boolean }): React.JSX.Element {
  const l = H.light;
  return (
    <group name="deep-end">
      <color attach="background" args={['#05070d']} />
      <fog attach="fog" args={['#0a0f1f', 14, 40]} />
      <ambientLight color={l.ambient} intensity={l.ambientStrength} />
      <hemisphereLight args={['#3a4a80', '#1a0f18', 0.5]} />
      {l.washes.map((w) => (
        <pointLight
          key={`${String(w.at[0])}:${String(w.at[2])}`}
          position={[...w.at]}
          color={w.colour}
          intensity={w.intensity}
          distance={w.reach}
          decay={1.6}
        />
      ))}
      <Room open={open} />
      {open ? <ClubMusic /> : null}
      <Bottles />
      <Beams />
      <MirrorBall />
      {DEEP_END_PEOPLE.map((person) => (
        <Person key={person.id} person={person} />
      ))}
    </group>
  );
}
