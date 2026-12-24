/**
 * The jump, drawn: the airfield and the country below it, the plane, the
 * jumper, the canopy, and a camera that tells the story phase by phase.
 *
 * Everything is read off the jump state the sim steps (`stepJump`): where
 * the jumper is, how high, which way the canopy faces, whether it has landed
 * and how. Nothing here decides anything. The camera:
 * - on the ground (briefing, kit-up, boarding), a low three-quarter view of
 *   the jumper beside the plane;
 * - on the climb, a chase beside the plane as the field drops away;
 * - at the door, close on the open door with the ground far below;
 * - in freefall, beside and a little below, looking up at the jumper with
 *   the country rushing behind;
 * - under canopy, behind and above, the landing ring ahead;
 * - landed, at standing height on the grass.
 *
 * The body poses are the rig's stand-ins until Lane 3's jump clips land:
 * arms up (`reach`) turned belly-to-earth in freefall, arms up on the
 * toggles under canopy, sitting in the plane.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Color,
  DoubleSide,
  Euler,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
} from 'three';
import { PARACHUTE, REST, type CharacterId } from '@roomate/content';
import { restFrame, type JumpState } from '@roomate/sim';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { finishMaterial, lawnMaterial } from './materials.ts';
import { facade, fields } from './surfaces.ts';

/** Seat heights, metres: the briefing bench, and the door sill the jumper sits on. */
const BENCH_SEAT = REST.seat.cut.cushionM;
const SILL_SEAT = 0.05;

/** Where the plane waits on the field, and the hangar beside it, metres from the ring. */
const APRON = { x: -60, z: 40 };

/** The jump's own colours: the canopy's three panels and the landing ring. */
export const JUMP_COLOURS = {
  canopy: ['#e0533f', '#f2f0eb', '#2f8f8a'],
  ring: '#f2f0eb',
  ringInner: '#e0533f',
  plane: '#f4f2ea',
  planeStripe: '#2f8f8a',
  sky: '#9cc6e4',
  field: '#86ad5e',
} as const;

function useStandard(colour: string, roughness = 0.6, metalness = 0): MeshStandardMaterial {
  return useMemo(
    () => new MeshStandardMaterial({ color: new Color(colour), roughness, metalness }),
    [colour, roughness, metalness],
  );
}

/** The country: patchwork fields to the haze, a mown landing field and its ring. */
function Ground(): React.JSX.Element {
  const fieldsMaterial = useMemo(() => {
    const map = fields().clone();
    map.repeat.set(10, 10);
    map.needsUpdate = true;
    return new MeshStandardMaterial({ map, roughness: 0.95 });
  }, []);
  const ring = useStandard(JUMP_COLOURS.ring, 0.7);
  const inner = useStandard(JUMP_COLOURS.ringInner, 0.7);
  const tarmac = useStandard('#55585c', 0.9);
  const water = useStandard('#3f7fa6', 0.15, 0.1);
  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        material={fieldsMaterial}
        receiveShadow
      >
        <planeGeometry args={[9000, 9000]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={lawnMaterial()}
        receiveShadow
      >
        <circleGeometry args={[160, 48]} />
      </mesh>
      {/* The landing ring: a ring of panels with a disc at its heart. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={ring}>
        <ringGeometry args={[PARACHUTE.grade.great - 1, PARACHUTE.grade.great, 48]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={inner}>
        <circleGeometry args={[1.6, 24]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} material={ring}>
        <ringGeometry args={[PARACHUTE.grade.decent - 0.6, PARACHUTE.grade.decent, 64]} />
      </mesh>
      {/* The airstrip and the apron the plane waits on. */}
      <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[-120, 0.01, 60]} material={tarmac}>
        <planeGeometry args={[24, 600]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[APRON.x, 0.012, APRON.z]} material={tarmac}>
        <planeGeometry args={[40, 30]} />
      </mesh>
      {/* The briefing bench and whiteboard beside the apron. */}
      <mesh
        position={[APRON.x + 6, BENCH_SEAT - 0.03, APRON.z + 4]}
        material={finishMaterial('timber')}
        castShadow
      >
        <boxGeometry args={[0.5, 0.06, 1.8]} />
      </mesh>
      <mesh
        position={[APRON.x + 6, (BENCH_SEAT - 0.06) / 2, APRON.z + 4]}
        material={finishMaterial('frame')}
      >
        <boxGeometry args={[0.4, BENCH_SEAT - 0.06, 1.6]} />
      </mesh>
      <mesh
        position={[APRON.x + 4.2, 1.2, APRON.z + 4]}
        material={finishMaterial('plastic')}
        castShadow
      >
        <boxGeometry args={[0.06, 1.0, 1.6]} />
      </mesh>
      <mesh position={[APRON.x + 4.2, 0.6, APRON.z + 4]} material={finishMaterial('frame')}>
        <boxGeometry args={[0.05, 1.2, 0.05]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[700, 0.01, -500]} material={water}>
        <circleGeometry args={[320, 40]} />
      </mesh>
    </group>
  );
}

/** Trees round the field and a town on the horizon, instanced: a few draws for all of it. */
function Country(): React.JSX.Element {
  const crowns = useRef<InstancedMesh>(null);
  const blocks = useRef<InstancedMesh>(null);
  const trees = useMemo(() => {
    const out: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < 220; i += 1) {
      const angle = (i * 2.399) % (Math.PI * 2);
      const radius = 170 + ((i * 37) % 900);
      out.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, s: 3 + ((i * 13) % 5) });
    }
    return out;
  }, []);
  const town = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number }[] = [];
    for (let i = 0; i < 90; i += 1) {
      out.push({
        x: -1800 + (i % 15) * 70 + ((i * 17) % 20),
        z: -1400 - Math.floor(i / 15) * 70,
        w: 26 + ((i * 7) % 20),
        h: 14 + ((i * 29) % 9) * 12,
      });
    }
    return out;
  }, []);
  const leaf = useStandard('#4d7a44', 0.9);
  const townMaterial = useMemo(() => {
    const map = facade(false).clone();
    map.repeat.set(2, 4);
    map.needsUpdate = true;
    const walls = new MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.3 });
    const roof = new MeshStandardMaterial({ color: new Color('#6f7378'), roughness: 0.85 });
    /* A box's faces in order: +x, -x, +y, -y, +z, -z. Roofs are plain. */
    return [walls, walls, roof, roof, walls, walls];
  }, []);
  useLayoutEffect(() => {
    const m = new Matrix4();
    trees.forEach((t, i) => {
      crowns.current?.setMatrixAt(
        i,
        m.compose(new Vector3(t.x, t.s, t.z), new Quaternion(), new Vector3(t.s, t.s * 1.2, t.s)),
      );
    });
    town.forEach((b, i) => {
      blocks.current?.setMatrixAt(
        i,
        m.compose(new Vector3(b.x, b.h / 2, b.z), new Quaternion(), new Vector3(b.w, b.h, b.w)),
      );
    });
    if (crowns.current !== null) crowns.current.instanceMatrix.needsUpdate = true;
    if (blocks.current !== null) blocks.current.instanceMatrix.needsUpdate = true;
  }, [trees, town]);
  return (
    <group>
      <instancedMesh ref={crowns} args={[undefined, leaf, trees.length]}>
        <icosahedronGeometry args={[1, 2]} />
      </instancedMesh>
      <instancedMesh ref={blocks} args={[undefined, townMaterial, town.length]}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
    </group>
  );
}

/** A small high-wing jump plane, with a roller door on the right and a turning propeller. */
function Plane(): React.JSX.Element {
  const prop = useRef<Group>(null);
  const body = useStandard(JUMP_COLOURS.plane, 0.35, 0.2);
  const stripe = useStandard(JUMP_COLOURS.planeStripe, 0.4, 0.2);
  const dark = finishMaterial('frame');
  const glass = useStandard('#1e2a33', 0.1, 0.5);
  useFrame((_, delta) => {
    if (prop.current !== null) prop.current.rotation.z += delta * 40;
  });
  return (
    <group>
      <mesh material={body} castShadow>
        <boxGeometry args={[1.5, 1.6, 7.5]} />
      </mesh>
      <mesh position={[0, -0.2, 0]} material={stripe}>
        <boxGeometry args={[1.52, 0.22, 7.0]} />
      </mesh>
      <mesh position={[0, 0.3, 3.0]} material={glass}>
        <boxGeometry args={[1.42, 0.6, 1.0]} />
      </mesh>
      <mesh position={[0, 1.0, 0.6]} material={body} castShadow>
        <boxGeometry args={[14, 0.18, 1.7]} />
      </mesh>
      <mesh position={[0, 0.4, -3.9]} material={body}>
        <boxGeometry args={[0.6, 0.9, 1.2]} />
      </mesh>
      <mesh position={[0, 1.1, -4.2]} material={stripe}>
        <boxGeometry args={[0.15, 1.5, 1.2]} />
      </mesh>
      <mesh position={[0, 0.5, -4.2]} material={body}>
        <boxGeometry args={[4.2, 0.12, 1.0]} />
      </mesh>
      <group ref={prop} position={[0, 0, 3.85]}>
        <mesh material={dark}>
          <boxGeometry args={[2.2, 0.16, 0.06]} />
        </mesh>
      </group>
      {/* Wheels and struts. */}
      {[-0.9, 0.9].map((x) => (
        <mesh
          key={`w-${String(x)}`}
          position={[x, -1.1, 0.6]}
          rotation={[0, 0, Math.PI / 2]}
          material={dark}
        >
          <cylinderGeometry args={[0.3, 0.3, 0.18, 14]} />
        </mesh>
      ))}
      {/* The door: a jump plane flies with its roller door up, a dark opening on the right. */}
      <mesh position={[0.76, -0.05, -0.6]} material={dark}>
        <boxGeometry args={[0.02, 1.2, 1.3]} />
      </mesh>
    </group>
  );
}

/** The ram-air canopy: seven cells in an arc, its lines to the jumper's shoulders. */
function Canopy(): React.JSX.Element {
  const panels = useMemo(
    () =>
      JUMP_COLOURS.canopy.map(
        (c) => new MeshStandardMaterial({ color: new Color(c), roughness: 0.7, side: DoubleSide }),
      ),
    [],
  );
  const line = useStandard('#e8e6e0', 0.6);
  const cells = 7;
  const span = 5.2;
  const height = 4.2;
  return (
    <group>
      {Array.from({ length: cells }, (_, i) => {
        const t = (i - (cells - 1) / 2) / ((cells - 1) / 2);
        const angle = t * 0.55;
        const x = Math.sin(angle) * span * 0.6;
        const y = height - (1 - Math.cos(angle)) * 1.6;
        return (
          <mesh
            key={`c-${String(i)}`}
            position={[x, y, 0]}
            rotation={[0, 0, -angle]}
            material={panels[i % panels.length] ?? line}
            castShadow
          >
            <boxGeometry args={[span / cells + 0.05, 0.35, 1.8]} />
          </mesh>
        );
      })}
      {[-1, -0.5, 0.5, 1].map((t) => {
        const angle = t * 0.55;
        const top = new Vector3(
          Math.sin(angle) * span * 0.6,
          height - (1 - Math.cos(angle)) * 1.6,
          0,
        );
        const bottom = new Vector3(0, 1.0, 0);
        const mid = top.clone().add(bottom).multiplyScalar(0.5);
        const length = top.distanceTo(bottom);
        const tilt = Math.atan2(top.x - bottom.x, top.y - bottom.y);
        return (
          <mesh key={`l-${String(t)}`} position={mid} rotation={[0, 0, -tilt]} material={line}>
            <cylinderGeometry args={[0.012, 0.012, length, 4]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Where the plane is in each phase: on the apron, circling up, then over the spot. */
function planePose(jump: JumpState): { x: number; y: number; z: number; heading: number } {
  if (jump.phase === 'briefing' || jump.phase === 'kit-up' || jump.phase === 'board') {
    return { x: APRON.x, y: 1.3, z: APRON.z, heading: Math.PI / 2 };
  }
  if (jump.phase === 'climb') {
    const t = jump.phaseSeconds / PARACHUTE.phaseSeconds.climb;
    const angle = t * Math.PI * 1.5;
    const r = 500;
    return {
      x: jump.x + Math.cos(angle) * r * (1 - t),
      y: Math.max(1.3, jump.altitude),
      z: jump.z + Math.sin(angle) * r * (1 - t),
      heading: angle + Math.PI / 2,
    };
  }
  /* Over the spot, into the wind, and then away once the jumper is out. */
  const away = jump.phase === 'door' ? 0 : Math.min(400, 20 + jump.phaseSeconds * 45);
  const heading = Math.atan2(jump.windX, jump.windZ) + Math.PI;
  return {
    x: jump.x - Math.sin(heading) * 1.2 + (jump.phase === 'door' ? 0 : Math.sin(heading) * away),
    y: PARACHUTE.exitAltitude + 1,
    z: jump.z - Math.cos(heading) * 1.2 + (jump.phase === 'door' ? 0 : Math.cos(heading) * away),
    heading,
  };
}

/** The jumper's body: where, which way, in which pose, and how it is turned. */
function bodyPose(jump: JumpState): {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  roll: number;
  action: Motion['action'];
  visible: boolean;
} {
  const plane = planePose(jump);
  switch (jump.phase) {
    case 'briefing':
      return {
        x: APRON.x + 6,
        y: 0,
        z: APRON.z + 4,
        heading: -Math.PI / 2,
        pitch: 0,
        roll: 0,
        action: 'sit',
        visible: true,
      };
    case 'kit-up':
      return {
        x: APRON.x + 4,
        y: 0,
        z: APRON.z + 2,
        heading: -Math.PI / 2,
        pitch: 0,
        roll: 0,
        action: 'stand-use',
        visible: true,
      };
    case 'board': {
      const t = Math.min(1, jump.phaseSeconds / PARACHUTE.phaseSeconds.board);
      return {
        x: APRON.x + 3 - t * 2.2,
        y: 0,
        z: APRON.z - 0.6,
        heading: -Math.PI / 2,
        pitch: 0,
        roll: 0,
        action: null,
        visible: t < 0.95,
      };
    }
    case 'climb':
      return { ...plane, y: plane.y, pitch: 0, roll: 0, action: 'sit', visible: false };
    case 'door':
      return {
        x: plane.x + Math.cos(plane.heading) * 0.9,
        y: plane.y - 0.9,
        z: plane.z - Math.sin(plane.heading) * 0.9,
        heading: plane.heading + Math.PI / 2,
        pitch: 0,
        roll: 0,
        action: 'sit',
        visible: true,
      };
    case 'freefall':
      return {
        x: jump.x,
        y: jump.altitude,
        z: jump.z,
        heading: jump.heading,
        pitch: -Math.PI / 2,
        roll: 0,
        action: 'reach',
        visible: true,
      };
    case 'canopy':
      return {
        x: jump.x,
        y: jump.altitude,
        z: jump.z,
        heading: jump.heading,
        pitch: 0,
        roll: 0,
        action: 'reach',
        visible: true,
      };
    case 'landed': {
      const rolled = jump.landing !== null && !jump.landing.soft;
      return {
        x: jump.x,
        y: 0,
        z: jump.z,
        heading: jump.heading,
        pitch: 0,
        roll: rolled ? Math.PI / 2 : 0,
        action: rolled ? null : 'stand-use',
        visible: true,
      };
    }
  }
}

const camTarget = new Vector3();
const camWant = new Vector3();
/** The shot the camera is on, and how long it has been on it. */
const shot = { phase: '' as string, age: 0 };

/** The camera for each phase, eased so a cut between phases is a move, not a jump. */
function JumpCamera({ jumpRef }: { readonly jumpRef: { readonly current: JumpState } }): null {
  const camera = useThree((state) => state.camera);
  useFrame((_, delta) => {
    const jump = jumpRef.current;
    const body = bodyPose(jump);
    const plane = planePose(jump);
    const h = jump.heading;
    switch (jump.phase) {
      case 'briefing':
      case 'kit-up':
      case 'board':
        camWant.set(APRON.x + 12, 3.2, APRON.z + 9);
        camTarget.set(APRON.x + 2, 1.0, APRON.z);
        break;
      case 'climb':
        camWant.set(
          plane.x + Math.cos(plane.heading) * 16,
          plane.y + 4,
          plane.z - Math.sin(plane.heading) * 16,
        );
        camTarget.set(plane.x, plane.y - 6, plane.z);
        break;
      case 'door':
        camWant.set(
          plane.x + Math.cos(plane.heading) * 5,
          plane.y + 1.2,
          plane.z - Math.sin(plane.heading) * 5 + 2,
        );
        camTarget.set(body.x, body.y - 2, body.z);
        break;
      case 'freefall':
        /* Above and behind, past the near-fade distance, the country rushing up beyond. */
        camWant.set(body.x - Math.sin(h) * 6, body.y + 3.2, body.z - Math.cos(h) * 6);
        camTarget.set(body.x + Math.sin(h) * 6, body.y - 8, body.z + Math.cos(h) * 6);
        break;
      case 'canopy':
        /* Behind and above the canopy, so the wing, the jumper and the ring ahead share the frame. */
        camWant.set(body.x - Math.sin(h) * 13, body.y + 7, body.z - Math.cos(h) * 13);
        camTarget.set(
          body.x + Math.sin(h) * 10,
          Math.max(0, body.y - 4),
          body.z + Math.cos(h) * 10,
        );
        break;
      case 'landed':
        camWant.set(body.x + 6, 1.8, body.z + 6);
        camTarget.set(body.x, 0.6, body.z);
        break;
    }
    /*
     * Ease into a new shot, then hold it tight: the plane and the falling
     * body move tens of metres a second, and a lazy follow loses them.
     */
    if (jump.phase !== shot.phase) {
      shot.phase = jump.phase;
      shot.age = 0;
    }
    shot.age += delta;
    const rate = shot.age < 0.8 ? 5 : 30;
    const k = 1 - Math.exp(-rate * Math.min(delta, 0.1));
    camera.position.lerp(camWant, k);
    camera.lookAt(camTarget);
  });
  return null;
}

export function JumpScene({
  jumpRef,
  characterId,
}: {
  /** The live jump, stepped by the experience each frame. */
  readonly jumpRef: { readonly current: JumpState };
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const holder = useRef<Group>(null);
  const motion = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: 'sit', aboard: true });
  const planeRef = useRef<Group>(null);
  const canopyRef = useRef<Group>(null);
  const opened = useRef(0);

  useFrame((_, delta) => {
    const jump = jumpRef.current;
    const body = bodyPose(jump);
    const plane = planePose(jump);
    const g = holder.current;
    if (g !== null) {
      g.position.set(body.x, body.y, body.z);
      g.setRotationFromEuler(new Euler(body.pitch, body.heading, body.roll, 'YXZ'));
      g.visible = body.visible;
    }
    motion.current.action = body.action;
    /* Sitting is always on something: the briefing bench, the door sill. */
    const seat = jump.phase === 'briefing' ? BENCH_SEAT : jump.phase === 'door' ? SILL_SEAT : null;
    motion.current.rest =
      seat === null ? null : restFrame({ x: 0, z: 0, facing: 0, pose: 'sit', surfaceY: seat });
    motion.current.speed = jump.phase === 'board' ? 1.1 : 0;
    const p = planeRef.current;
    if (p !== null) {
      p.position.set(plane.x, plane.y, plane.z);
      p.rotation.set(0, plane.heading - Math.PI / 2, jump.phase === 'climb' ? -0.25 : 0);
    }
    /* The canopy blossoms over the inflation and folds onto the grass after a landing. */
    const want = jump.phase === 'canopy' ? 1 : 0;
    opened.current += (want - opened.current) * (1 - Math.exp(-(want > 0 ? 2.5 : 1.5) * delta));
    const c = canopyRef.current;
    if (c !== null) {
      c.position.set(jump.x, jump.phase === 'landed' ? 0.1 : jump.altitude, jump.z);
      c.rotation.set(0, jump.heading, 0);
      c.visible = jump.phase === 'canopy' || (jump.phase === 'landed' && opened.current > 0.05);
    }
  });

  return (
    <>
      <color attach="background" args={[JUMP_COLOURS.sky]} />
      <fog attach="fog" args={[JUMP_COLOURS.sky, 600, 4200]} />
      <hemisphereLight args={['#dcecf7', '#6e7f52', 1.1]} />
      <directionalLight position={[300, 900, 200]} intensity={2.2} color="#fff2dc" />
      <Ground />
      <Country />
      <group ref={planeRef}>
        <Plane />
      </group>
      <group ref={canopyRef}>
        <CanopyHolder opened={opened} />
      </group>
      <group ref={holder}>
        <CharacterRig characterId={characterId} motion={motion} />
      </group>
      <JumpCamera jumpRef={jumpRef} />
    </>
  );
}

/** Reads the canopy's opening each frame so the scale eases without re-rendering the tree. */
function CanopyHolder({
  opened,
}: {
  readonly opened: { readonly current: number };
}): React.JSX.Element {
  const g = useRef<Group>(null);
  useFrame(() => {
    const s = Math.max(0.05, opened.current);
    g.current?.scale.set(s, s, s);
  });
  return (
    <group ref={g}>
      <Canopy />
    </group>
  );
}
