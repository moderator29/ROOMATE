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
import {
  LoopOnce,
  MathUtils,
  Mesh,
  Vector3,
  type AnimationAction,
  type MeshStandardMaterial,
  type Group,
  type Object3D,
} from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  BODY_FEEL,
  CUTAWAY,
  DEFAULT_BUILD,
  MOVEMENT,
  NEAR_FADE,
  PALETTE,
  REST,
  LOOK_SCALE,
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
import { debugEnabled, perfStats } from '../perf/stats.ts';
import { useCharacterLods } from '../perf/characterLod.ts';
import { tuneCharacterMaterials } from './studio/characterMaterial.ts';
import { applyPose, findBone, resolvePose } from './studio/idlePose.ts';
import { holdFor, holdTime } from './studio/restClip.ts';
import { applyGesture, gestureEnvelope, resolveGestures } from './studio/gesturePose.ts';
import { gaitForSpeed, poseGait, type Pose } from './gait.ts';
import type { Gesture, RestFrame } from '@roomate/sim';
import type { AnimHint, GestureKind, Outfit } from '@roomate/content';
import { WornItems } from './WornItems.tsx';
import { CarriedThing } from './CarriedThing.tsx';
import { applyLife, createLifeState, resolveLifeRig } from './motionLife.ts';
import { nearFadeAt, ownMaterials } from './nearFade.ts';
import { ClipPose } from './clipPose.ts';

/** Scratch for the near-camera fade, so no frame allocates a vector. */
const nearPoint = new Vector3();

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
  /**
   * The cushion, mattress or stool this raccoon is settling onto, or null
   * when it is on its feet.
   *
   * `interactAt` says where a raccoon *stands* to use a thing, which is the
   * floor beside it; this says where it ends up when the thing is one you
   * get on. The rig walks to the standing point as it always did and then
   * eases from there onto the anchor over `REST.settleSeconds`, so sitting
   * down is a movement and not a jump onto the furniture.
   */
  rest?: RestFrame | null;
  /**
   * A small idle motion chosen by the simulation — a look round, a scratch,
   * a yawn. Drawn here, over whatever clip is playing, for as long as it
   * lasts.
   */
  gesture?: Gesture | null;
}

export type MotionRef = { readonly current: Motion };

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
  measured = false,
}: {
  readonly url: string;
  readonly motion: MotionRef;
  readonly characterId: CharacterId;
  /** Write this raccoon's spine angle to the debug read-out. See `tiltOf`. */
  readonly measured?: boolean;
}): React.JSX.Element {
  const wrapper = useRef<Group>(null);
  const lean = useRef<Group>(null);
  const seated = useRef(false);
  const framesSeen = useRef(0);
  const renderer = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const gltf = useGLTF(url);
  const { actions } = useAnimations(gltf.animations, wrapper);
  const current = useRef<Pose>('idle');
  const lastFacing = useRef(motion.current.facing);
  /**
   * How much of the standing stance is in force, 0 to 1. See `STANCE` below.
   */
  const stance = useRef(0);
  /**
   * How much of the spine stabiliser is in force, 0 to 1.
   *
   * Separate from `stance` because it does a different job: the stance is a
   * standing pose and gets out of an action clip's way, while this cancels a
   * baked turn that every generated clip carries, the `sit` clip included.
   * Tied together, sitting down let the body spin on the chair without ever
   * stopping.
   */
  const spineHold = useRef(0);
  /** Seconds the current held pose has been held. See `holdFor`. */
  const held = useRef(0);
  /** This raccoon's own materials, and how solid he is drawn, 0 to 1. */
  const fading = useRef<readonly MeshStandardMaterial[]>([]);
  const solid = useRef(1);

  // Each raccoon needs its own copy of the scene graph, or two players
  // sharing a character would share one skeleton and animate as one.
  // Object3D.clone does not rebind a skeleton to the cloned bones, which
  // leaves the mesh skinned to the original and standing in the wrong place;
  // SkeletonUtils.clone is the one that rebinds.
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  const pose = useMemo(() => resolvePose(scene, characterId), [scene, characterId]);
  const gestures = useMemo(() => resolveGestures(scene), [scene]);
  /*
   * Breath, weight, a look round and arms that swing, over whatever clip is
   * playing: the founder's word for every raccoon on 9 December was stiff.
   * See `motionLife.ts`.
   */
  const lifeRig = useMemo(
    () => resolveLifeRig(scene, scene, LOOK_SCALE[characterId] ?? 1),
    [scene, characterId],
  );
  const clipPose = useMemo(() => new ClipPose(scene), [scene]);
  const life = useRef(createLifeState(characterId.length * 7919));
  /*
   * The two bones the debug read-out's spine angle is measured between, or
   * null for every raccoon but the player's and whenever the read-out is
   * off. Looked up once: a per-frame search of the skeleton for a number
   * nothing in the game reads would be a cost paid by every player.
   */
  const spine = useMemo(() => {
    if (!measured || !debugEnabled()) return null;
    const hips = findBone(scene, 'mixamorig:Hips');
    const head = findBone(scene, 'mixamorig:Head');
    /*
     * The feet as well as the spine, because the founder's complaint about
     * the chair was not about the spine: *"is leg is on top the chair not
     * sitting down"*. Where a seated raccoon's hips and his toes are, in
     * metres off the floor, is the only reading that answers it — a brown
     * shape on a white chair proves nothing from the flat's camera.
     */
    const toes = ['mixamorig:LeftToeBase', 'mixamorig:RightToeBase']
      .map((name) => findBone(scene, name))
      .filter((bone): bone is Object3D => bone !== undefined);
    return hips && head ? { hips, head, toes } : null;
  }, [measured, scene]);
  /** The gesture being drawn, and how far through it the rig is, in seconds. */
  const gesture = useRef<{
    kind: GestureKind;
    key: string;
    elapsed: number;
    seconds: number;
  } | null>(null);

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
    /*
     * After the tuning, because the copies inherit it: this raccoon's own
     * materials, so walking in front of the camera fades him and not every
     * other raccoon wearing the same model. See `nearFade.ts`.
     */
    const own = ownMaterials(scene);
    fading.current = own;
    return () => {
      fading.current = [];
      for (const material of own) material.dispose();
    };
  }, [scene, renderer, characterId]);

  /*
   * His far levels (`perf/characterLod.ts`), on his own bones and in copies
   * of the materials made his own just above, fetched the first time he
   * stands far enough from the camera to want one.
   */
  useCharacterLods(scene, url, characterId);

  /**
   * One frame of whatever small motion the simulation has this raccoon
   * doing. The sim says which and for how long; the timing of the draw is
   * the rig's, which is why it holds its own stopwatch rather than reading
   * the clock — the same gesture looks the same at 30 frames a second as at
   * 60. It fades out as he starts walking, so nothing fights the walk clip.
   */
  function drawGesture(delta: number): void {
    const wanted = motion.current.gesture ?? null;
    const key = wanted === null ? '' : `${wanted.kind}:${wanted.startedMinute}`;
    if (wanted !== null && key !== gesture.current?.key) {
      gesture.current = { kind: wanted.kind, key, elapsed: 0, seconds: wanted.seconds };
    }
    const playing = gesture.current;
    if (playing === null) return;
    playing.elapsed += delta;
    const t = playing.elapsed / Math.max(0.1, playing.seconds);
    if (t >= 1) {
      gesture.current = null;
      return;
    }
    const still = 1 - MathUtils.clamp(motion.current.speed / MOVEMENT.walkSpeed, 0, 1);
    applyGesture(gestures, playing.kind, gestureEnvelope(t) * still);
  }

  useFrame((_, delta) => {
    const group = wrapper.current;
    if (!group) return;

    /*
     * Thin him out if he is standing between the camera and the room. The
     * chest is the measuring point, the same height the cutaway tube aims
     * at, so a raccoon is judged by where his body is rather than by his
     * feet. The step is eased so a walk-past dithers rather than blinks.
     */
    group.getWorldPosition(nearPoint);
    nearPoint.y += CUTAWAY.eye;
    const fromCamera = camera.position.distanceTo(nearPoint);
    const ease = Math.min(1, (delta * 1000) / NEAR_FADE.easeMs);
    solid.current += (nearFadeAt(fromCamera) - solid.current) * ease;
    for (const material of fading.current) material.opacity = solid.current;
    if (debugEnabled()) {
      perfStats.nearestRaccoonM = Math.min(perfStats.nearestRaccoonM, fromCamera);
      perfStats.nearFadeMin = Math.min(perfStats.nearFadeMin, solid.current);
    }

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
      const wanted = speed < BODY_FEEL.gaitStart && motion.current.action === null ? 1 : 0;
      stance.current += (wanted - stance.current) * (1 - Math.exp(-BODY_FEEL.stanceFade * delta));
      /*
       * The stabiliser stays on through an action, and only a walk takes it
       * off. A clip that poses the body is a reason to drop the standing
       * stance; it is not a reason to let the hips' baked turn walk him
       * round, which is precisely what a seated raccoon did — he rotated on
       * the chair and never stopped.
       */
      /*
       * Except lying down. The stabiliser pulls the hips back towards the
       * authored standing rest, and the `lie` clip's whole job is to turn
       * the hips through ninety degrees: held, a raccoon put to bed stood
       * bolt upright on the mattress (found in the Mend's ward, 14 December).
       */
      const lying = motion.current.action === 'lie';
      const spineWanted = speed < BODY_FEEL.gaitStart && !lying ? 1 : 0;
      spineHold.current +=
        (spineWanted - spineHold.current) * (1 - Math.exp(-BODY_FEEL.stanceFade * delta));
      clipPose.take();
      applyPose(pose, stance.current, spineHold.current);
      drawGesture(delta);
      const lift = applyLife(lifeRig, life.current, {
        delta,
        speed,
        moving: MathUtils.clamp(speed / MOVEMENT.walkSpeed, 0, 1),
      });
      clipPose.keep();
      if (lean.current) lean.current.position.y = lift;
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
        /*
         * `lie` is a lie-down, not a loop: its first frame is the raccoon on
         * his feet and its last is him flat out. Looped, he stood up on the
         * mattress every 1.7 seconds. Played once and held on the last frame,
         * he lies down and stays down.
         */
        if (want === 'lie') {
          to.setLoop(LoopOnce, 1);
          to.clampWhenFinished = true;
        }
        to.reset().play();
        if (from) to.crossFadeFrom(from, MOVEMENT.blendMs / 1000, false);
      }
      current.current = want;
      held.current = 0;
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

      /*
       * A pose you hold is not a clip you play. The generated `sit` is the
       * whole action — lower, fold most of the way to the floor, shift
       * about, come back up — and run end to end under a card that says
       * "Sit Down" it spends most of its length pitched far enough forward
       * to read as lying across the cushions. `holdFor` names the span of
       * it where the raccoon is sitting up; the mixer is taken off the
       * clock and that span is walked round instead.
       */
      const hold = holdFor(current.current);
      if (hold === undefined) {
        held.current = 0;
      } else {
        held.current += delta;
        playing.timeScale = 0;
        playing.time = holdTime(held.current, hold, playing.getClip().duration);
      }
    }

    // Weight. He leans into the run and banks into a turn, and both settle
    // back as he stops: the clips alone read as a model being slid about.
    const body = lean.current;
    if (body) {
      // Give back the turn the stance costs, in step with it: the stabiliser
      // parks the body on the rest pose, which this rig authored facing away
      // from the camera, so the correction fades in exactly as the stance does.
      body.rotation.y = (STAGE_FACING[characterId] ?? 0) * spineHold.current;
      const turn = delta > 0 ? shortestTurn(lastFacing.current, motion.current.facing) / delta : 0;
      lastFacing.current = motion.current.facing;
      const drive = MathUtils.clamp(speed / MOVEMENT.runSpeed, 0, 1);
      const bank = MathUtils.clamp(turn / BODY_FEEL.turnForFullRoll, -1, 1) * drive;
      body.rotation.x = MathUtils.damp(
        body.rotation.x,
        drive * BODY_FEEL.leanPitchAtRun,
        BODY_FEEL.leanDamping,
        delta,
      );
      body.rotation.z = MathUtils.damp(
        body.rotation.z,
        bank * BODY_FEEL.leanRollAtTurn,
        BODY_FEEL.leanDamping,
        delta,
      );
    }

    if (spine) {
      perfStats.bodyTiltDeg = tiltOf(spine.hips, spine.head);
      perfStats.bodyPose = current.current;
      perfStats.bodyHipY = worldY(spine.hips);
      /* The hips stand in for a rig with no toe bones, so the read-out is
         always a height off the floor and never an infinity. */
      perfStats.bodyToeY = spine.toes.reduce(
        (lowest, toe) => Math.min(lowest, worldY(toe)),
        worldY(spine.hips),
      );
    }
  });

  return (
    <group ref={lean}>
      <primitive ref={wrapper} object={scene} />
    </group>
  );
}

const fromBone = new Vector3();
const toBone = new Vector3();
const atBone = new Vector3();

/** How high off the floor a bone ended up, in metres, after everything. */
function worldY(bone: Object3D): number {
  bone.getWorldPosition(atBone);
  return atBone.y;
}

/**
 * How far off vertical a raccoon's spine is, in degrees.
 *
 * Read off the posed skeleton after the mixer, the stance and the gesture
 * have all had their say, so it is the body the renderer drew and not the
 * body the clip asked for. Standing or sitting up it is small; folded
 * forward over the arm of the sofa it is not.
 */
function tiltOf(hips: Object3D, head: Object3D): number {
  hips.getWorldPosition(fromBone);
  head.getWorldPosition(toBone);
  const up = toBone.sub(fromBone);
  const length = up.length();
  if (length <= 0) return 0;
  return (Math.acos(MathUtils.clamp(up.y / length, -1, 1)) * 180) / Math.PI;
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
  /**
   * Written every frame with where the body actually ended up, once the
   * settle onto a seat has been applied. The debug read-out and the
   * end-to-end specs read it: it is the only honest answer to "is he on the
   * cushion or on the floor in front of it", because it is the number the
   * renderer used.
   */
  readonly body?: { x: number; y: number; z: number } | undefined;
  /**
   * What this raccoon has in its paws, by stored line.
   *
   * The founder asked for it in as many words: *"taking things should show
   * thing in it hand"*. It hangs off the same body group a worn cap does,
   * and so off the same `hand-right` socket, which means a carried thing
   * rides the walk clip and grows with the player's own height rather than
   * being placed per model.
   */
  readonly carrying?: readonly string[] | undefined;
}

export function CharacterRig({
  characterId,
  motion,
  build,
  worn,
  body,
  carrying,
}: CharacterRigProps): React.JSX.Element {
  const group = useRef<Group>(null);
  const seat = useRef<Group>(null);
  /** How far onto the furniture the raccoon is, 0 on its feet, 1 settled. */
  const settled = useRef(0);
  /** The anchor being settled onto, or the one being left. */
  const anchor = useRef<RestFrame | null>(null);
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

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const here = motion.current;
    const wanted = here.rest ?? null;
    // The anchor is held after the raccoon lets go of it, so getting up is
    // the settle run backwards from where it was sitting rather than a cut
    // back to the floor.
    if (wanted) anchor.current = wanted;
    const seat = anchor.current;
    const target = wanted === null ? 0 : 1;
    const seconds = target === 1 ? REST.settleSeconds : REST.riseSeconds;
    // Four time constants is within a pixel of there by `seconds`, and it
    // eases out, which a straight ramp over the same time does not.
    settled.current = MathUtils.damp(settled.current, target, 4 / seconds, delta);
    const k = settled.current;

    if (seat === null || k <= 0.001) {
      anchor.current = null;
      settled.current = 0;
      g.position.set(here.x, 0, here.z);
      g.rotation.y = here.facing;
    } else {
      g.position.set(
        MathUtils.lerp(here.x, seat.origin.x, k),
        MathUtils.lerp(0, seat.origin.y, k),
        MathUtils.lerp(here.z, seat.origin.z, k),
      );
      g.rotation.y = here.facing + shortestTurn(here.facing, seat.facing) * k;
    }

    if (body) {
      body.x = g.position.x;
      body.y = g.position.y;
      body.z = g.position.z;
    }
  });

  return (
    <group ref={group}>
      {/* Build scales this wrapper, whose origin is the floor under the feet. */}
      <group ref={seat} scale={scale}>
        <Suspense fallback={<CapsuleRig characterId={characterId} />}>
          {model ? (
            <GlbRig
              url={model}
              motion={motion}
              characterId={characterId}
              measured={body !== undefined}
            />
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
          <WornItems outfit={worn} characterId={characterId} root={seat.current} />
        )}
        {carrying === undefined || carrying.length === 0 || !mounted ? null : (
          <CarriedThing root={seat.current} lines={carrying} />
        )}
      </group>
    </group>
  );
}

/** A raccoon that does not move: the start screen, and anything decorative. */
export function useStaticMotion(x: number, z: number, facingDegrees: number): MotionRef {
  return useRef<Motion>({ x, z, facing: (facingDegrees * Math.PI) / 180, speed: 0, action: null });
}
