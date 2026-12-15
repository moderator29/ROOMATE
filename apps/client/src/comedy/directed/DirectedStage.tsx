/**
 * Stages a directed scene (`DirectedScene`) inside a home: the raccoons on
 * their marks, the doors on their cues, the things on the table, the lines
 * as bubbles over heads, and the home camera's glide.
 *
 * Everything is read from one scene clock (`sceneClock`), which the capture
 * script steps one frame at a time (`tools/render/style-frame.ts`), so a
 * frame looks the same however slow the renderer is.
 *
 * Lane C's faces and authored clips plug in by name. A clip a model does not
 * have falls back to the blocking's `fallback`, then to the action. Sauce on
 * a face is drawn here until the face rig has its own sauce dial.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { type Object3D, Vector3, type Group } from 'three';
import {
  CONTAINER_TIMING,
  containerFor,
  getCharacter,
  type Blocking,
  type CharacterId,
  type DirectedLine,
  type DirectedScene,
  type InteriorObjectDef,
  type PlanPoint,
  type SceneProp,
} from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { CHARACTER_HEIGHT_M } from '../../scene/normaliseCharacter.ts';
import { setFaceDriver } from '../../scene/face/faceDriver.ts';
import { findJoint, socketDef } from '../../scene/wearSockets.ts';
import { setDoorOpen } from '../../game/doorSwing.ts';
import { SpeechBubble } from '../../ui/SpeechBubble.tsx';
import { doorAt, glide, linesAt, positionAt, stateAt, type Locate } from './stager.ts';
import styles from './DirectedStage.module.css';

const DEG = Math.PI / 180;

/** The node at the front of the muzzle, in the raccoon models that have one. */
const MUZZLE = 'headfront';

/**
 * Where the sauce sits: from the muzzle marker, a touch forward and down to
 * the mouth; from a bare head joint, forward to the muzzle first.
 */
const SAUCE = { forward: 0.17, drop: 0.02, muzzleForward: 0.005, muzzleDrop: -0.035 } as const;

/** The scene clock, and whether every raccoon is in: the capture script reads both. */
export interface SceneClock {
  /** Seconds into the scene. */
  time: number;
  ready: boolean;
  reset: () => void;
}

export const sceneClock: SceneClock = {
  time: 0,
  ready: false,
  reset() {
    sceneClock.time = 0;
  },
};

/** The clock moves first each frame, and the camera with it. */
function Director({ scene }: { readonly scene: DirectedScene }): null {
  const keys = useMemo(
    () =>
      scene.camera.map((key) => ({
        t: key.t,
        values: [...key.target, key.azimuth, key.pitch, key.distance],
      })),
    [scene.camera],
  );
  useFrame(({ camera }, delta) => {
    sceneClock.time += delta;
    const [tx = 0, ty = 0, tz = 0, azimuth = 0, pitch = 45, distance = 8] = glide(
      keys,
      sceneClock.time,
    );
    const flat = Math.cos(pitch * DEG) * distance;
    camera.position.set(
      tx + Math.sin(azimuth * DEG) * flat,
      ty + Math.sin(pitch * DEG) * distance,
      tz + Math.cos(azimuth * DEG) * flat,
    );
    camera.lookAt(tx, ty, tz);
  });
  return null;
}

/** Suspends until every raccoon's model is in, then says so. */
function Ready({ urls }: { readonly urls: readonly string[] }): null {
  useGLTF([...urls]);
  useEffect(() => {
    sceneClock.ready = true;
    return () => {
      sceneClock.ready = false;
    };
  }, []);
  return null;
}

/** Each raccoon's head joint, found by the face driver as the rigs draw. */
const heads = new Map<string, Object3D>();

function useHeadFinder(): void {
  useEffect(
    () =>
      setFaceDriver(({ scene, characterId }) => {
        const known = heads.get(characterId);
        if (known !== undefined && known.parent !== null) return;
        // The models carry a marker at the front of the muzzle; older ones
        // fall back to the head joint and the offsets below.
        const joint = findJoint(scene, [MUZZLE, ...socketDef('eyes').joints]);
        if (joint !== null) heads.set(characterId, joint);
      }),
    [],
  );
}

function Actor({
  id,
  blocking,
  objects,
  locate,
}: {
  readonly id: CharacterId;
  readonly blocking: readonly Blocking[];
  readonly objects: readonly InteriorObjectDef[];
  readonly locate: Locate;
}): React.JSX.Element {
  const motion = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: null });
  const [carrying, setCarrying] = useState<readonly string[]>([]);
  const carried = useRef('');
  const sauce = useRef<Group>(null);
  const ahead = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const state = stateAt(blocking, sceneClock.time, locate);
    const m = motion.current;
    m.x = state.x;
    m.z = state.z;
    m.facing = state.facing;
    m.speed = state.speed;
    m.action = state.action;
    m.clip = state.clip;
    m.clipFallback = state.fallback;
    m.expression = state.expression;
    m.gesture =
      state.gesture === null
        ? null
        : { kind: state.gesture.kind, startedMinute: state.gesture.from, seconds: 1.6 };
    const seat = state.rest === null ? undefined : objects.find((one) => one.id === state.rest);
    m.rest = seat === undefined ? null : (restFrameFor(seat, 'sit', 0) ?? null);
    const key = state.carry.join(',');
    if (key !== carried.current) {
      carried.current = key;
      setCarrying(state.carry);
    }

    const smear = sauce.current;
    const head = heads.get(id);
    if (smear !== null) {
      smear.visible = state.sauce > 0.01 && head !== undefined;
      if (head !== undefined && smear.visible) {
        head.getWorldPosition(smear.position);
        ahead.set(Math.sin(state.facing), 0, Math.cos(state.facing));
        const muzzle = head.name === MUZZLE;
        smear.position.addScaledVector(ahead, muzzle ? SAUCE.muzzleForward : SAUCE.forward);
        smear.position.y += muzzle ? SAUCE.muzzleDrop : SAUCE.drop;
        smear.rotation.set(0, state.facing, 0);
        smear.scale.setScalar(0.4 + state.sauce * 0.6);
      }
    }
  });

  return (
    <>
      <CharacterRig characterId={id} motion={motion} carrying={carrying} />
      <group ref={sauce} visible={false}>
        <SauceSmear />
      </group>
    </>
  );
}

/** Sauce round a mouth: a few flattened dabs, glossy red-brown. */
function SauceSmear(): React.JSX.Element {
  const dabs: readonly (readonly [number, number, number, number])[] = [
    [0, 0, 0, 0.035],
    [0.035, 0.012, -0.01, 0.026],
    [-0.032, -0.006, -0.008, 0.024],
    [0.012, -0.03, -0.004, 0.02],
  ];
  return (
    <>
      {dabs.map(([x, y, z, r]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]} scale={[1, 0.75, 0.42]}>
          <sphereGeometry args={[r, 12, 8]} />
          <meshStandardMaterial color="#a5301c" roughness={0.32} metalness={0} />
        </mesh>
      ))}
    </>
  );
}

/** Doors on their cues: the leaf turns and `doorOpen` says how far, for the light and the shelves. */
function Doors({ scene }: { readonly scene: DirectedScene }): null {
  const root = useThree((state) => state.scene);
  useEffect(
    () => () => {
      for (const cue of scene.doors) setDoorOpen(cue.objectId, 0);
    },
    [scene.doors],
  );
  useFrame(() => {
    for (const cue of scene.doors) {
      const open = doorAt(
        cue,
        sceneClock.time,
        CONTAINER_TIMING.swingSeconds * 2.5,
        CONTAINER_TIMING.shutSeconds * 2,
      );
      setDoorOpen(cue.objectId, open);
      const container = containerFor(cue.objectId);
      const leaf = root.getObjectByName(cue.objectId)?.getObjectByName('door');
      if (leaf !== undefined && container !== undefined) {
        leaf.rotation.y = open * container.swingDegrees * DEG;
      }
    }
  });
  return null;
}

function Props({ scene }: { readonly scene: DirectedScene }): React.JSX.Element {
  return (
    <>
      {scene.props.map((prop) => (
        <PropPiece key={prop.id} prop={prop} />
      ))}
    </>
  );
}

function PropPiece({ prop }: { readonly prop: SceneProp }): React.JSX.Element {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) {
      group.current.visible = prop.takenAt === undefined || sceneClock.time < prop.takenAt;
    }
  });
  return (
    <group ref={group} position={[...prop.at]} rotation={[0, prop.turn * DEG, 0]}>
      {prop.kind === 'pizza-box' ? <PizzaBox /> : <PizzaSlice />}
    </group>
  );
}

const CARDBOARD = '#c99a62';
const CARDBOARD_INSIDE = '#e2c393';

/** An open takeaway box, the lid tipped back, a grease ring where the pizza was. */
function PizzaBox(): React.JSX.Element {
  const side = 0.4;
  const wall = 0.035;
  return (
    <group>
      <mesh position={[0, 0.004, 0]} castShadow receiveShadow>
        <boxGeometry args={[side, 0.008, side]} />
        <meshStandardMaterial color={CARDBOARD_INSIDE} roughness={0.9} />
      </mesh>
      {(
        [
          [0, side / 2, side, 0.006],
          [0, -side / 2, side, 0.006],
          [side / 2, 0, 0.006, side],
          [-side / 2, 0, 0.006, side],
        ] as const
      ).map(([x, z, w, d]) => (
        <mesh key={`${x},${z}`} position={[x, wall / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[w, wall, d]} />
          <meshStandardMaterial color={CARDBOARD} roughness={0.85} />
        </mesh>
      ))}
      {/* The lid, hinged at the back and tipped past upright. */}
      <group position={[0, wall, -side / 2]} rotation={[-1.95, 0, 0]}>
        <mesh position={[0, 0.003, side / 2]} castShadow receiveShadow>
          <boxGeometry args={[side, 0.006, side]} />
          <meshStandardMaterial color={CARDBOARD} roughness={0.85} />
        </mesh>
      </group>
      {/* The grease ring of the pizza that was. */}
      <mesh position={[0, 0.0095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.13, 0.17, 40]} />
        <meshStandardMaterial color="#b98747" roughness={0.6} transparent opacity={0.55} />
      </mesh>
      {/* Crumbs of crust left in the box. */}
      {(
        [
          [0.07, 0.05],
          [-0.09, -0.04],
          [-0.03, 0.11],
        ] as const
      ).map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.014, z]} castShadow>
          <boxGeometry args={[0.022, 0.01, 0.014]} />
          <meshStandardMaterial color="#c98d45" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/** One slice: crust, cheese, a few slices of pepperoni. */
export function PizzaSlice(): React.JSX.Element {
  const radius = 0.17;
  const arc = 42 * DEG;
  return (
    <group rotation={[0, -arc / 2, 0]}>
      <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, 0.012, 12, 1, false, 0, arc]} />
        <meshStandardMaterial color="#f1c45a" roughness={0.45} />
      </mesh>
      {/* The crust along the outer edge. */}
      <mesh position={[0, 0.012, 0]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[radius - 0.012, 0.014, 8, 12, arc]} />
        <meshStandardMaterial color="#c9893d" roughness={0.7} />
      </mesh>
      {(
        [
          [0.07, 0.3],
          [0.12, 0.55],
          [0.1, 0.12],
        ] as const
      ).map(([r, a]) => (
        <mesh
          key={`${r},${a}`}
          position={[Math.sin(a * arc) * r, 0.0135, Math.cos(a * arc) * r]}
          castShadow
        >
          <cylinderGeometry args={[0.018, 0.018, 0.004, 14]} />
          <meshStandardMaterial color="#a8321f" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** Each line as a bubble over its speaker, popped in and out on the scene clock. */
function Bubbles({
  scene,
  locate,
}: {
  readonly scene: DirectedScene;
  readonly locate: Locate;
}): React.JSX.Element {
  const [up, setUp] = useState<readonly DirectedLine[]>([]);
  const shown = useRef(new Map<DirectedLine, number>());
  const key = useRef('');
  useFrame(() => {
    const now = linesAt(scene.lines, sceneClock.time);
    shown.current = new Map(now.map(({ line, shown: k }) => [line, k]));
    const next = now.map(({ line }) => `${line.who}${line.from}`).join('|');
    if (next !== key.current) {
      key.current = next;
      setUp(now.map(({ line }) => line));
    }
  });
  return (
    <>
      {up.map((line) => (
        <Bubble key={`${line.who}${line.from}`} line={line} locate={locate} shown={shown} />
      ))}
    </>
  );
}

/** How far over the ears a bubble's tail lands, in metres. */
const BUBBLE_LIFT = 0.28;

function Bubble({
  line,
  locate,
  shown,
}: {
  readonly line: DirectedLine;
  readonly locate: Locate;
  readonly shown: { readonly current: ReadonlyMap<DirectedLine, number> };
}): React.JSX.Element {
  const anchor = useRef<Group>(null);
  const card = useRef<HTMLDivElement>(null);
  useFrame(() => {
    const at = locate(line.who);
    if (anchor.current && at !== undefined) {
      anchor.current.position.set(at[0], CHARACTER_HEIGHT_M + BUBBLE_LIFT, at[1]);
    }
    const k = shown.current.get(line) ?? 0;
    if (card.current) {
      card.current.style.opacity = String(Math.min(1, k * 1.4));
      card.current.style.transform = `scale(${0.82 + 0.18 * easeOut(k)})`;
    }
  });
  return (
    <group ref={anchor}>
      <Html zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
        <div className={styles.anchor}>
          <div ref={card} className={styles.card}>
            <SpeechBubble text={line.text} tail="centre" tone={line.tone} />
          </div>
        </div>
      </Html>
    </group>
  );
}

function easeOut(k: number): number {
  return 1 - (1 - k) * (1 - k);
}

export interface DirectedStageProps {
  readonly scene: DirectedScene;
  /** Everything in the home, for a raccoon who sits on something (`Blocking.rest`). */
  readonly objects: readonly InteriorObjectDef[];
}

/** Everything a directed scene puts in the home, to be mounted inside `HouseScene`. */
export function DirectedStage({ scene, objects }: DirectedStageProps): React.JSX.Element {
  useHeadFinder();
  useEffect(() => {
    sceneClock.time = 0;
  }, [scene]);
  const locate = useMemo<Locate>(() => {
    const byId = new Map(scene.cast.map((member) => [member.id, member.blocking]));
    return (id): PlanPoint | undefined => {
      const blocking = byId.get(id);
      return blocking === undefined ? undefined : positionAt(blocking, sceneClock.time);
    };
  }, [scene.cast]);
  const urls = useMemo(
    () =>
      scene.cast
        .map((member) => getCharacter(member.id)?.model)
        .filter((url): url is string => typeof url === 'string'),
    [scene.cast],
  );
  return (
    <>
      <Director scene={scene} />
      <Doors scene={scene} />
      <Suspense fallback={null}>
        <Ready urls={urls} />
      </Suspense>
      {scene.cast.map((member) => (
        <Actor
          key={member.id}
          id={member.id}
          blocking={member.blocking}
          objects={objects}
          locate={locate}
        />
      ))}
      <Props scene={scene} />
      <Bubbles scene={scene} locate={locate} />
    </>
  );
}
