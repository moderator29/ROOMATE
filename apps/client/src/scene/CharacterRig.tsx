/**
 * A raccoon in the world.
 *
 * `GlbRig` loads one of the three generated models, seats it through
 * `normaliseCharacter` (the files do not honour the contract on their own)
 * and blends idle, walk and run from the raccoon's own speed. `CapsuleRig`
 * stands in while a model loads or if one is missing, so a player is never
 * invisible and the scene never blocks on art.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { MathUtils, Mesh, type AnimationAction, type Group } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  DEFAULT_BUILD,
  MOVEMENT,
  PALETTE,
  STAGE_FACING,
  clampBuild,
  getCharacter,
  type CharacterBuild,
  type CharacterId,
} from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
} from './normaliseCharacter.ts';
import { ROOM_ENV_INTENSITY, createRoomEnvironment } from './lighting/roomEnvironment.ts';
import { tuneCharacterMaterials } from './studio/characterMaterial.ts';
import { applyPose, resolvePose } from './studio/idlePose.ts';
import type { AnimHint, Outfit } from '@roomate/content';
import { WornItems } from './WornItems.tsx';

export type Gait = 'idle' | 'walk' | 'run';

/**
 * A clip the rig can play: the three locomotion gaits, plus the action poses
 * the interaction catalogue names in its `anim` field. The action names are
 * `AnimHint` exactly, so a hint is a clip name with no lookup table.
 */
export type Pose = Gait | AnimHint;

/** Frames to let the mixer pose the skeleton before measuring it. */
const SEAT_AFTER_FRAMES = 3;
/** A measurement outside these is the unposed file, not the raccoon. */
const MIN_PLAUSIBLE_HEIGHT = 0.3;
const MAX_PLAUSIBLE_OFFSET = 2;
/** Take whatever we have rather than leave a player invisible for ever. */
const GIVE_UP_AFTER_FRAMES = 90;

/** What the rig reads each frame. Driven players update this without rendering. */
export interface Motion {
  /** Metres. */
  x: number;
  z: number;
  /** Radians, 0 is +Z, as the sim reports it. */
  facing: number;
  /** Metres a second. */
  speed: number;
  /**
   * The action this character is in the middle of, or null when they are
   * only standing or moving. Standing still with an action plays that clip
   * instead of the idle; moving always wins, so walking away from a chore
   * looks like walking away rather than scrubbing across the floor.
   */
  action: AnimHint | null;
}

export type MotionRef = { readonly current: Motion };

/**
 * Which clip a given speed should be playing.
 *
 * The thresholds have a dead band round them, because a stick held near the
 * run tilt sits exactly on the boundary and the raccoon flickered between
 * walk and run several times a second. `from` is the gait already playing:
 * it takes a little more speed to break into a run than it does to keep one.
 */
export function gaitForSpeed(speed: number, from: Gait = 'idle'): Gait {
  const stopping = from !== 'idle';
  if (speed < (stopping ? GAIT.stop : GAIT.start)) return 'idle';
  const run = (MOVEMENT.walkSpeed + MOVEMENT.runSpeed) / 2;
  const threshold = from === 'run' ? run - GAIT.runHysteresis : run + GAIT.runHysteresis;
  return speed > threshold ? 'run' : 'walk';
}

/**
 * The gait a pose counts as for hysteresis. An action pose is something you
 * do standing still, so it reads as an idle to `gaitForSpeed`.
 */
export function poseGait(pose: Pose): Gait {
  return pose === 'walk' || pose === 'run' ? pose : 'idle';
}

/**
 * Game feel on the raccoon: the lean and the dead bands that keep a gait
 * from flickering. Tuning, and so really `packages/content` material; that
 * package belongs to another agent this pass, so these are named here and
 * flagged in the report. Seconds, metres a second and radians.
 */
const GAIT = {
  /** Speed at which a standing raccoon starts to walk, and stops again. */
  start: 0.12,
  stop: 0.06,
  /** Dead band either side of the walk-to-run threshold. */
  runHysteresis: 0.35,
} as const;

const STANCE = {
  /** How fast the standing stance fades in and out, in reciprocal seconds. */
  fade: 8,
} as const;

const LEAN = {
  /** Radians of forward lean at full sprint, and into a hard turn. */
  pitchAtRun: 0.1,
  rollAtTurn: 0.085,
  /** Turn rate, in radians a second, that counts as a hard turn. */
  turnForFullRoll: 5,
  /** How fast the lean itself follows, in reciprocal seconds. */
  damping: 7,
} as const;

function CapsuleRig({ characterId }: { readonly characterId: CharacterId }): React.JSX.Element {
  const character = getCharacter(characterId);
  const colour = character?.furColour ?? PALETTE.woodWarm;
  const body = CHARACTER_HEIGHT_M * 0.62;
  return (
    <group>
      <mesh position={[0, body / 2 + 0.18, 0]} castShadow>
        <capsuleGeometry args={[0.24, body * 0.5, 4, 10]} />
        <meshLambertMaterial color={colour} />
      </mesh>
      <mesh position={[0, CHARACTER_HEIGHT_M * 0.84, 0]} castShadow>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshLambertMaterial color={colour} />
      </mesh>
    </group>
  );
}

function GlbRig({
  url,
  motion,
  characterId,
}: {
  readonly url: string;
  readonly motion: MotionRef;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const wrapper = useRef<Group>(null);
  const lean = useRef<Group>(null);
  const seated = useRef(false);
  const framesSeen = useRef(0);
  const renderer = useThree((state) => state.gl);
  const gltf = useGLTF(url);
  const { actions } = useAnimations(gltf.animations, wrapper);
  const current = useRef<Pose>('idle');
  const lastFacing = useRef(motion.current.facing);
  /**
   * How much of the standing stance is in force, 0 to 1. See `STANCE` below.
   */
  const stance = useRef(0);

  // Each raccoon needs its own copy of the scene graph, or two players
  // sharing a character would share one skeleton and animate as one.
  // Object3D.clone does not rebind a skeleton to the cloned bones, which
  // leaves the mesh skinned to the original and standing in the wrong place;
  // SkeletonUtils.clone is the one that rebinds.
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  const pose = useMemo(() => resolvePose(scene, characterId), [scene, characterId]);

  useEffect(() => {
    const idle = actions['idle'];
    if (idle) idle.reset().play();
  }, [actions]);

  /*
   * The same per-pixel sort the character test uses, so the chain reads as
   * metal and the lenses as glass in the flat too, lit by the room he is
   * standing in rather than by the studio booth. And a raccoon drops a
   * shadow: without one he hovers a few centimetres over the floor however
   * carefully he is seated on it.
   */
  useEffect(() => {
    tuneCharacterMaterials(scene, renderer, characterId, {
      environment: createRoomEnvironment(renderer),
      intensity: ROOM_ENV_INTENSITY,
    });
    scene.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      child.castShadow = true;
      child.receiveShadow = true;
    });
  }, [scene, renderer, characterId]);

  useFrame((_, delta) => {
    const group = wrapper.current;
    if (!group) return;

    // Seat the model once the mixer has actually posed the skeleton. A
    // skinning-aware bounding box read before the first clip has been applied
    // measures whatever pose the file was left in, which for these rigs is
    // metres from where the raccoon stands. Waiting a few frames and
    // sanity-checking the result costs nothing and avoids a character that
    // loads in the wrong place or at the wrong size.
    if (!seated.current) {
      framesSeen.current += 1;
      if (framesSeen.current >= SEAT_AFTER_FRAMES) {
        const n = measureNormalisation(group);
        const plausible =
          n.posed &&
          n.measuredHeight > MIN_PLAUSIBLE_HEIGHT &&
          n.offset.length() < MAX_PLAUSIBLE_OFFSET;
        if (plausible || framesSeen.current > GIVE_UP_AFTER_FRAMES) {
          applyNormalisation(group, n);
          stance.current = 1;
          seated.current = true;
        }
      }
      // Keep the raccoon out of sight until it has been seated, rather than
      // letting a frame of the unseated pose flash up.
      group.visible = seated.current;
    }

    const speed = motion.current.speed;

    /*
     * Standing still, the generated idle clip walks the body round until the
     * raccoon has his back to the camera — the character test hit this too,
     * and it is why the player's own raccoon was showing you his tail on the
     * first frame in the flat. The same stabiliser the stage uses holds him
     * still, with the turn it costs measured off the rig and given back on
     * the group. It fades out the moment he moves, so a walk clip is never
     * fighting a stance authored for standing.
     */
    if (seated.current) {
      // The standing stabiliser is authored for the idle pose. An action clip
      // poses the whole body itself, so the stance fades out of its way.
      const wanted = speed < GAIT.start && motion.current.action === null ? 1 : 0;
      stance.current += (wanted - stance.current) * (1 - Math.exp(-STANCE.fade * delta));
      applyPose(pose, stance.current);
    }

    const gait = gaitForSpeed(speed, poseGait(current.current));
    const action = motion.current.action;
    // An action only holds while they are standing on the spot. The moment
    // they move it drops, so no clip plays over a walk.
    const want: Pose = gait === 'idle' && action !== null ? action : gait;
    if (want !== current.current) {
      const from: AnimationAction | null = actions[current.current] ?? null;
      const to: AnimationAction | null = actions[want] ?? null;
      if (to) {
        to.reset().play();
        if (from) to.crossFadeFrom(from, MOVEMENT.blendMs / 1000, false);
      }
      current.current = want;
    }

    // Match the clip's pace to the real speed so the feet do not skate.
    // Action clips are not locomotion and keep their authored pace.
    const playing = actions[current.current];
    if (playing) {
      const authored =
        current.current === 'run'
          ? MOVEMENT.runClipSpeed
          : current.current === 'walk'
            ? MOVEMENT.walkClipSpeed
            : 0;
      const [min, max] = MOVEMENT.clipRateRange;
      playing.timeScale = authored > 0 ? MathUtils.clamp(speed / authored, min, max) : 1;
    }

    // Weight. He leans into the run and banks into a turn, and both settle
    // back as he stops: the clips alone read as a model being slid about.
    const body = lean.current;
    if (body) {
      // Give back the turn the stance costs, in step with it: the stabiliser
      // parks the body on the rest pose, which this rig authored facing away
      // from the camera, so the correction fades in exactly as the stance does.
      body.rotation.y = (STAGE_FACING[characterId] ?? 0) * stance.current;
      const turn = delta > 0 ? shortestTurn(lastFacing.current, motion.current.facing) / delta : 0;
      lastFacing.current = motion.current.facing;
      const drive = MathUtils.clamp(speed / MOVEMENT.runSpeed, 0, 1);
      const bank = MathUtils.clamp(turn / LEAN.turnForFullRoll, -1, 1) * drive;
      body.rotation.x = MathUtils.damp(
        body.rotation.x,
        drive * LEAN.pitchAtRun,
        LEAN.damping,
        delta,
      );
      body.rotation.z = MathUtils.damp(
        body.rotation.z,
        bank * LEAN.rollAtTurn,
        LEAN.damping,
        delta,
      );
    }
  });

  return (
    <group ref={lean}>
      <primitive ref={wrapper} object={scene} />
    </group>
  );
}

/** The signed angle from `a` to `b`, never the long way round. */
function shortestTurn(a: number, b: number): number {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/**
 * The scale a build becomes. The build itself is content: `CharacterBuild`,
 * `BUILD_RANGE` and `clampBuild` all live in `packages/content`, and the rig
 * clamps whatever it is handed so no stored or hand-edited number can make
 * something that is not a raccoon.
 *
 * It is applied to a wrapper, never to the skinned mesh: the model is seated
 * with its feet on that wrapper's origin, so scaling about it keeps the feet
 * on the floor, and the mixer, the skeleton and the clips never see it.
 * Nothing the simulation reads changes — the collision radius is a tuning
 * number in `packages/content`, so a wider raccoon still walks the same
 * doorways and the client and the server stay in step.
 */
export function buildScale(build: CharacterBuild = DEFAULT_BUILD): [number, number, number] {
  const fitted = clampBuild(build);
  return [fitted.girth, fitted.height, fitted.girth];
}

export interface CharacterRigProps {
  readonly characterId: CharacterId;
  /**
   * Where the raccoon is and how fast it is going, read every frame. A player
   * moves continuously, so this is a ref: putting it in React state would
   * re-render the scene sixty times a second.
   */
  readonly motion: MotionRef;
  /**
   * Overrides the build the character is defined with: what a player's own
   * height and build sliders write to.
   */
  readonly build?: CharacterBuild | undefined;
  /**
   * What this raccoon has on, by slot.
   *
   * The models hang off the rig's sockets inside the build wrapper, so a
   * bought cap is on the head at the right size whatever height the player
   * chose, and it rides the walk clip rather than floating beside it.
   */
  readonly worn?: Outfit | undefined;
}

export function CharacterRig({
  characterId,
  motion,
  build,
  worn,
}: CharacterRigProps): React.JSX.Element {
  const group = useRef<Group>(null);
  const seat = useRef<Group>(null);
  const character = getCharacter(characterId);
  const model = character?.model ?? null;
  const scale = useMemo(() => buildScale(build ?? character?.build), [build, character?.build]);
  /*
   * Worn things look their socket up in the rig, which does not exist on the
   * first render. One flag after mount is cheaper than a callback ref that
   * would re-run the lookup every time the group is touched.
   */
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    g.position.set(motion.current.x, 0, motion.current.z);
    g.rotation.y = motion.current.facing;
  });

  return (
    <group ref={group}>
      {/* Build scales this wrapper, whose origin is the floor under the feet. */}
      <group ref={seat} scale={scale}>
        <Suspense fallback={<CapsuleRig characterId={characterId} />}>
          {model ? (
            <GlbRig url={model} motion={motion} characterId={characterId} />
          ) : (
            <CapsuleRig characterId={characterId} />
          )}
        </Suspense>
        {/*
          Inside the build wrapper, beside the model rather than parented to
          its bones: a metre here is a metre on the raccoon, and the piece
          grows with the player's own height instead of being authored per
          model. It is outside the Suspense boundary on purpose, so a cap
          bought a second ago is on the head while the model is still loading
          rather than appearing a beat later than the receipt said it would.
        */}
        {worn === undefined || !mounted ? null : (
          <WornItems outfit={worn} root={seat.current} />
        )}
      </group>
    </group>
  );
}

/** A raccoon that does not move: the start screen, and anything decorative. */
export function useStaticMotion(x: number, z: number, facingDegrees: number): MotionRef {
  return useRef<Motion>({ x, z, facing: (facingDegrees * Math.PI) / 180, speed: 0, action: null });
}
