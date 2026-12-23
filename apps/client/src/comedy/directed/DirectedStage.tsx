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
 * a face is the face rig's own dial (`Motion.sauce`).
 */

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import { type Group, PerspectiveCamera } from 'three';
import {
  CAMERA,
  CAT_LOOK,
  CONTAINER_TIMING,
  containerFor,
  getCharacter,
  STAGE_CONTACT_SHADOW,
  type CharacterId,
  type DirectedLine,
  type DirectedScene,
  type InteriorDef,
  type InteriorObjectDef,
  type SceneFloor,
  type SceneProp,
  type SceneWitness,
} from '@roomate/content';
import { atTable, restFrameFor } from '@roomate/sim';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { turnTowards, yawTowards } from '../../scene/pets/catPlace.ts';
import { CHARACTER_HEIGHT_M } from '../../scene/normaliseCharacter.ts';
import { setDoorOpen } from '../../game/doorSwing.ts';
import { doorObjectAngle, inwardSide, objectLeaf, opensOnApproach } from '../../scene/autoDoors.ts';
import { bodiesHere } from '../../scene/bodiesHere.ts';
import { clearAngle } from '../../scene/leafClear.ts';
import { SpeechBubble } from '../../ui/SpeechBubble.tsx';
import { directedSound } from '../sound/timeline.ts';
import { useSceneSound } from '../sound/useSceneSound.ts';
import {
  cheatOut,
  doorAt,
  glide,
  linesAt,
  shotRun,
  speakingAt,
  stageCast,
  type Locate,
  type StagedCast,
} from './stager.ts';
import { STAGE_ACTOR_PREFIX, stagedFeet, type StagedFeet } from './stageFeet.ts';
import { CerealCrumbs, EmptyBowl, CerealBox } from './BreakfastThings.tsx';
import styles from './DirectedStage.module.css';

declare global {
  interface Window {
    /** Dev only: where each staged raccoon's feet are, for the end-to-end check. */
    __stageFeet?: () => readonly StagedFeet[];
  }
}

/* Tuesday's rig and its skeleton tools are their own chunk, fetched when she turns up. */
const CatRig = lazy(() => import('../../scene/CatRig.tsx').then((m) => ({ default: m.CatRig })));

const DEG = Math.PI / 180;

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

/** Which way a raccoon faces to look into the camera, radians: the Director's azimuth. */
export const directorAzimuth = { current: 0 };

/** The scene's sound: every cue and line of babble as the clock passes it. */
function Sound({
  scene,
  floor,
}: {
  readonly scene: DirectedScene;
  readonly floor: SceneFloor;
}): null {
  const moments = useMemo(() => directedSound(scene, floor), [scene, floor]);
  useSceneSound(moments, () => sceneClock.time);
  return null;
}

/**
 * The clock moves first each frame, and the camera with it. A `driven` stage
 * has its clock set by whoever mounts it (a film's own clock), so it only
 * moves the camera.
 */
function Director({
  scene,
  locate,
  driven,
}: {
  readonly scene: DirectedScene;
  readonly locate: Locate;
  readonly driven: boolean;
}): null {
  /* One reusable slot per camera key, so a frame allocates nothing (SYS-108). */
  const pool = useMemo(
    () => scene.camera.map(() => ({ t: 0, values: [0, 0, 0, 0, 0, 0, 0] })),
    [scene.camera],
  );
  const keys = useRef<{ t: number; values: number[] }[]>([]);
  useFrame(({ camera }, delta) => {
    if (!driven) sceneClock.time += delta;
    // A follow key's target rides the raccoon it follows, read at this moment,
    // so the glide between two follow keys keeps him in frame.
    const run = shotRun(scene.camera, sceneClock.time);
    const live = keys.current;
    live.length = 0;
    run.forEach((key, i) => {
      const slot = pool[i];
      if (slot === undefined) return;
      const at = key.follow === undefined ? undefined : locate(key.follow);
      slot.t = key.t;
      slot.values[0] = key.target[0] + (at?.[0] ?? 0);
      slot.values[1] = key.target[1];
      slot.values[2] = key.target[2] + (at?.[1] ?? 0);
      slot.values[3] = key.azimuth;
      slot.values[4] = key.pitch;
      slot.values[5] = key.distance;
      slot.values[6] = key.fov ?? CAMERA.fov;
      live.push(slot);
    });
    const [tx = 0, ty = 0, tz = 0, azimuth = 0, pitch = 45, distance = 8, fov = CAMERA.fov] = glide(
      live,
      sceneClock.time,
    );
    const flat = Math.cos(pitch * DEG) * distance;
    camera.position.set(
      tx + Math.sin(azimuth * DEG) * flat,
      ty + Math.sin(pitch * DEG) * distance,
      tz + Math.cos(azimuth * DEG) * flat,
    );
    camera.lookAt(tx, ty, tz);
    directorAzimuth.current = azimuth * DEG;
    if (camera instanceof PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  /* The lens goes back as it was found. */
  const lens = useThree((state) => state.camera);
  useEffect(
    () => () => {
      if (!(lens instanceof PerspectiveCamera)) return;
      lens.fov = CAMERA.fov;
      lens.updateProjectionMatrix();
    },
    [lens],
  );
  return null;
}

/** Dev only: hands the end-to-end check a reading of the staged feet. */
function FeetReading(): null {
  const root = useThree((state) => state.scene);
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__stageFeet = () => stagedFeet(root);
    return () => {
      delete window.__stageFeet;
    };
  }, [root]);
  return null;
}

/** Suspends until every raccoon's model is in, then says so. */
function Ready({ urls }: { readonly urls: readonly string[] }): React.JSX.Element {
  useGLTF([...urls]);
  return <MarkReady />;
}

/**
 * The stage is ready: everything loaded, or a file failed and the cast
 * plays on in whatever it has rather than holding the bit for ever.
 */
function MarkReady(): null {
  useEffect(() => {
    sceneClock.ready = true;
    return () => {
      sceneClock.ready = false;
    };
  }, []);
  return null;
}

function Actor({
  id,
  staged,
  lines,
  objects,
  acting,
}: {
  readonly id: CharacterId;
  readonly staged: StagedCast;
  readonly lines: readonly DirectedLine[];
  readonly objects: readonly InteriorObjectDef[];
  readonly acting?: StageActing | undefined;
}): React.JSX.Element {
  const motion = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: null });
  const [carrying, setCarrying] = useState<readonly string[]>([]);
  const carried = useRef('');
  const shadow = useRef<Group>(null);

  useFrame(() => {
    const state = staged.state(id, sceneClock.time);
    if (state === undefined) return;
    const m = motion.current;
    m.x = state.x;
    m.z = state.z;
    // On his own line a raccoon cheats out, so the camera gets the face.
    m.facing = cheatOut(
      state.facing,
      directorAzimuth.current,
      speakingAt(lines, id, sceneClock.time),
      state.speed,
    );
    m.speed = state.speed;
    m.action = state.action;
    m.clip = state.clip;
    m.clipFallback = state.fallback;
    m.held = state.held;
    m.expression = state.expression;
    m.sauce = state.sauce;
    m.crumbs = state.crumbs;
    m.lookAt =
      state.eyes === null ? null : { x: state.eyes[0], y: state.eyes[1], z: state.eyes[2] };
    m.talk = state.chews ? chewing(sceneClock.time) : 0;
    m.gesture =
      state.gesture === null
        ? null
        : { kind: state.gesture.kind, startedMinute: state.gesture.from, seconds: 1.6 };
    const seat = state.rest === null ? undefined : objects.find((one) => one.id === state.rest);
    const frame = seat === undefined ? undefined : restFrameFor(seat, state.restPose, state.seat);
    m.rest = frame === undefined ? null : atTable(frame, objects);
    /* On the floor under his feet while he stands; a seat or a bed holds him off it. */
    const ground = shadow.current;
    if (ground !== null) {
      ground.position.set(state.x, CONTACT_LIFT_M, state.z);
      ground.visible = m.rest === null;
    }
    acting?.(id, m);
    const key = state.carry.join(',');
    if (key !== carried.current) {
      carried.current = key;
      setCarrying(state.carry);
    }
  });

  return (
    <group name={`${STAGE_ACTOR_PREFIX}${id}`}>
      <CharacterRig characterId={id} motion={motion} carrying={carrying} />
      <ContactShadow ref={shadow} />
    </group>
  );
}

/** How far the jaw is down, mid-mouthful: a slow grind, with a rest in it. */
const chewing = (t: number): number =>
  Math.max(0, Math.sin(t * 8.4)) * 0.45 * (t % 2.6 < 2 ? 1 : 0);

/** Just over the floor, so the floor never fights it. */
const CONTACT_LIFT_M = 0.011;

/** Stacked discs, widest first: a soft falloff with no texture to load or lose. */
const CONTACT_STEPS = [1, 0.84, 0.68, 0.52, 0.36, 0.2] as const;

/** The soft dark a staged raccoon stands in: the floor knows he is on it. */
function ContactShadow({ ref }: { readonly ref: React.Ref<Group> }): React.JSX.Element {
  const { radius, opacity } = STAGE_CONTACT_SHADOW;
  const each = opacity / CONTACT_STEPS.length;
  return (
    <group ref={ref} name="stage-contact-shadow">
      {CONTACT_STEPS.map((share) => (
        <mesh key={share} rotation-x={-Math.PI / 2} renderOrder={2}>
          <circleGeometry args={[radius * share, 28]} />
          <meshBasicMaterial color="black" transparent opacity={each} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Tuesday on her perch, turning to keep the one she is watching in view. */
function Witness({
  witness,
  locate,
}: {
  readonly witness: SceneWitness;
  readonly locate: Locate;
}): React.JSX.Element {
  const body = useRef<Group>(null);
  const [x, y, z] = witness.at;
  useFrame((_, delta) => {
    const g = body.current;
    if (g !== null) g.visible = sceneClock.time >= (witness.from ?? -Infinity);
    const target = locate(witness.watches);
    if (g === null || target === undefined) return;
    const want = yawTowards({ x, z }, { x: target[0], z: target[1] });
    g.rotation.y = turnTowards(g.rotation.y, want, CAT_LOOK.turnDegPerSecond * DEG * delta);
  });
  return (
    <group ref={body} position={[x, y, z]}>
      <CatRig clip={witness.clip} position={[0, 0, 0]} facing={0} />
    </group>
  );
}

/** Doors on their cues: the leaf turns and `doorOpen` says how far, for the light and the shelves. */
function Doors({
  scene,
  objects,
}: {
  readonly scene: DirectedScene;
  readonly objects: readonly InteriorObjectDef[];
}): null {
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
      if (leaf === undefined) continue;
      const door = objects.find((object) => object.id === cue.objectId && object.kind === 'door');
      if (container !== undefined) leaf.rotation.y = open * container.swingDegrees * DEG;
      else if (door !== undefined && (open > 0 || !opensOnApproach(door))) {
        /* A flat's door on its cue, held off whoever stands in its swing. */
        const side = inwardSide(door);
        const angle = Math.abs(doorObjectAngle(door, open));
        leaf.rotation.y =
          side * clearAngle(objectLeaf(door, leaf.position), side, angle, [...bodiesHere()]);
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
    const piece = group.current;
    if (piece === null) return;
    piece.visible = prop.takenAt === undefined || sceneClock.time < prop.takenAt;
    if (prop.moves === undefined) return;
    const { at, turn } = prop.moves.filter((one) => one.from <= sceneClock.time).at(-1) ?? prop;
    piece.position.set(...at);
    piece.rotation.y = turn * DEG;
  });
  return (
    <group ref={group} position={[...prop.at]} rotation={[0, prop.turn * DEG, 0]}>
      <Piece prop={prop} />
    </group>
  );
}

function Piece({ prop }: { readonly prop: SceneProp }): React.JSX.Element {
  switch (prop.kind) {
    case 'pizza-box':
      return <PizzaBox />;
    case 'pizza-slice':
      return <PizzaSlice />;
    case 'cereal-box':
      return <CerealBox name={prop.label} standing={prop.standing ?? false} />;
    case 'empty-bowl':
      return <EmptyBowl />;
    case 'cereal-crumbs':
      return <CerealCrumbs />;
  }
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
    shown.current.clear();
    for (const { line, shown: k } of now) shown.current.set(line, k);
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
            <SpeechBubble text={line.text} tail="centre" tone={line.tone} testId="scene-line" />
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
  /**
   * The clock is set from outside each frame (a film's clock), rather than
   * run by the stage; mount the setter before the stage.
   */
  readonly driven?: boolean;
  /** The home as the scene has it, with everything in it: what he sits on, and what he may not be stepped into. */
  readonly room: InteriorDef;
  /** What the feet land on, for the footsteps. Wood unless the home says otherwise. */
  readonly floor?: SceneFloor;
  /** Lines as bubbles over heads; a film with captions and real voices leaves them out. */
  readonly bubbles?: boolean;
  /** Runs on each raccoon's motion every frame after the blocking: a film's lip flap. */
  readonly acting?: StageActing;
}

/** A last word on a staged raccoon's motion each frame, by id. */
export type StageActing = (id: CharacterId, motion: Motion) => void;

/** Everything a directed scene puts in the home, to be mounted inside `HouseScene`. */
export function DirectedStage({
  scene,
  room,
  floor = 'wood',
  driven = false,
  bubbles = true,
  acting,
}: DirectedStageProps): React.JSX.Element {
  useEffect(() => {
    if (!driven) sceneClock.time = 0;
  }, [scene, driven]);
  const staged = useMemo(() => stageCast(scene, room), [scene, room]);
  const locate = useCallback<Locate>((id) => staged.at(id, sceneClock.time), [staged]);
  const { objects } = room;
  const urls = useMemo(
    () =>
      scene.cast
        .map((member) => getCharacter(member.id)?.model)
        .filter((url): url is string => typeof url === 'string'),
    [scene.cast],
  );
  return (
    <>
      <Director scene={scene} locate={locate} driven={driven} />
      <Sound scene={scene} floor={floor} />
      <Doors scene={scene} objects={objects} />
      <FeetReading />
      <ModelBoundary name="directed cast" broken={<MarkReady />} fade={false}>
        <Ready urls={urls} />
      </ModelBoundary>
      {scene.cast.map((member) => (
        <Actor
          key={member.id}
          id={member.id}
          staged={staged}
          lines={scene.lines}
          objects={objects}
          acting={acting}
        />
      ))}
      <Props scene={scene} />
      {scene.witness === undefined ? null : (
        <Suspense fallback={null}>
          <Witness witness={scene.witness} locate={locate} />
        </Suspense>
      )}
      {bubbles ? <Bubbles scene={scene} locate={locate} /> : null}
    </>
  );
}
