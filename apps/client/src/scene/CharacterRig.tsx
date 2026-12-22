/**
 * A raccoon in the world.
 *
 * `GlbRig` loads one of the three generated models, seats it through
 * `normaliseCharacter` (the files do not honour the contract on their own)
 * and blends idle, walk and run from the raccoon's own speed. While a model
 * loads only his soft shadow is on the floor (`ArrivingShadow`), and a
 * raccoon with no model of his own wears `STAND_IN_MODEL`: never a capsule.
 */

import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ModelBoundary } from './ModelBoundary.tsx';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  Vector4,
  type AnimationAction,
  type Camera,
  type WebGLRenderer,
  type MeshStandardMaterial,
  type Group,
  type Object3D,
} from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  BODY_FEEL,
  CUTAWAY,
  FACE_DRAW,
  FACE_RIGS,
  clipChain,
  MOVEMENT,
  NEAR_FADE,
  REST,
  LOOK_SCALE,
  STRIDES,
  GAIT_FEEL,
  CARRY_WEIGHT,
  GAIT_MANNER,
  ladenManner,
  STAGE_FACING,
  SUNBURN_TINT,
  CHARACTER_SIZE,
  clampBuild,
  getCharacter,
  STAND_IN_MODEL,
  type CharacterBuild,
  STAGE_ROOM,
  type CharacterId,
  seatBody,
} from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
} from './normaliseCharacter.ts';
import { createRoomEnvironment, ROOM_ENV_INTENSITY } from './lighting/roomEnvironment.ts';
import { CharacterSunburn } from './lighting/characterEnv.ts';
import { createPlaceLight, type PlaceLight } from './lighting/placeLight.ts';
import { debugEnabled, perfStats } from '../perf/stats.ts';
import { useCharacterLods } from '../perf/characterLod.ts';
import { tuneCharacterMaterials } from './studio/characterMaterial.ts';
import { applyPose, findBone, resolvePose } from './studio/idlePose.ts';
import { holdFor, holdTime } from './studio/restClip.ts';
import { applyGesture, gestureEnvelope, resolveGestures } from './studio/gesturePose.ts';
import { gaitForSpeed, poseBeforeMeasured, type Pose } from './gait.ts';
import type { RestFrame } from '@roomate/sim';
import type { CharacterClip, StageClip, GestureKind, Outfit } from '@roomate/content';
import {
  AUTHORED_CLIP_DEFS,
  CLIP_PACE,
  CHARACTER_TRIMMINGS,
  EXPRESSION_POSTURE,
  NOD,
  POSTURE_SECONDS,
  clipFace,
  isAuthoredClip,
  type MoodPosture,
} from '@roomate/content';
import { authoredClips } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { WornItems } from './WornItems.tsx';
import { Trimmings } from './Trimmings.tsx';
import { CarriedThing } from './CarriedThing.tsx';
import { HeldTools, type PlayingClip } from './HeldTool.tsx';
import { LedPaws } from './handheld/ledPaws.ts';
import { HandheldDriver, gulpNow, hasHandheld, sippingNow } from './handheld/driver.ts';
import { HandheldProps, handheldReady } from './handheld/HandheldProps.tsx';
import { jointPaws } from './handheld/pawJoints.ts';
import { mendWeights } from './tailWeights.ts';
import { buildProp } from './handheld/shapes.ts';
import { playSound } from '../audio/bus.ts';
import { applyLife, createLifeState, eyesFor, lookToward, resolveLifeRig } from './motionLife.ts';
import {
  applyFade,
  cornerFade,
  occlusionFade,
  ownMaterials,
  playCameraLive,
  solidity,
} from './nearFade.ts';
import { cutaway } from './props/materials.ts';
import { ClipPose } from './clipPose.ts';
import { WalkRig, carriageFor, feetAreHis } from './walk/walkRig.ts';
import { FurDriver, installFur, type FurUniforms } from './furLife.ts';
import { installFace, type FaceSlots } from './face/faceMesh.ts';
import { ArrivingShadow } from './ArrivingShadow.tsx';
import { usePlayerShown } from './usePlayerShown.ts';
import { markPlayerModelReady, registerPlayerRig } from '../perf/playerFirst.ts';
import { FaceDriver } from './face/faceDriver.ts';
import { bendLegs, findLegs, readSoles, type Sole } from './seatedLegs.ts';
import { bodiesHere, bodyAt, bodyHere, type BodyHere } from './bodiesHere.ts';
import { createStand, stepStand, useGround } from './walk/ground.ts';
import { slipPast } from './walk/slipPast.ts';
import { findArms, gripPaws, restPaws } from './pawGrip.ts';
import { pressSeat } from './props/seatPress.ts';
import { applyYoung, resolveYoungRig } from './youngBody.ts';
import { clipUnder, createBedClip, placeBedClip, releaseBedClip } from './bedClip.ts';
import {
  bodyVertexCount,
  clipLine,
  drapeMesh,
  joinReads,
  readBody,
  startDrape,
  type DrapeGrid,
} from './duvet.ts';
import { fitRestFrame, lieStage, seatOrigin, type SeatedAt, type SitDrawing } from './restFit.ts';

/** Scratch for the near-camera fade, so no frame allocates a vector. */
const nearPoint = new Vector3();
const onScreen = new Vector3();

/** Frames to let the mixer pose the skeleton before measuring it. */
const SEAT_AFTER_FRAMES = 3;
/** A measurement outside these is the unposed file, not the raccoon. */
const MIN_PLAUSIBLE_HEIGHT = 0.3;
const MAX_PLAUSIBLE_OFFSET = 2;
/** Take whatever we have rather than leave a player invisible for ever. */
const GIVE_UP_AFTER_FRAMES = 90;

/**
 * Getting into bed, as the outer rig stages it (`lieStage`) for the inner
 * one to draw: which clip is under the body, null when not lying down.
 */
interface LieDrawing {
  tip: number;
  pose: 'sit' | 'idle' | null;
}

import { LOOK_HEIGHT_M, type Motion, type MotionRef } from './motion.ts';

export type { Motion, MotionRef };

function GlbRig({
  url,
  motion,
  characterId,
  measured = false,
  young = false,
  lie,
  player = false,
  framed = false,
  sit = null,
  aside,
}: {
  /** The player's own raccoon: never faded, whatever stands where. */
  readonly player?: boolean;
  /** Never faded either, but not the player: a film's actors, framed on purpose. */
  readonly framed?: boolean;
  /** What the seat and his skeleton tell each other (`SitDrawing`): null where nobody sits. */
  readonly sit?: { readonly current: SitDrawing } | null;
  /** The step aside he is taking, which his feet walk (`MakeWay.tsx`). */
  readonly aside?: BodyHere['aside'];
  /** Set while getting into bed: the clip the staging wants under him. */
  readonly lie?: { readonly current: LieDrawing };
  readonly url: string;
  readonly motion: MotionRef;
  readonly characterId: CharacterId;
  /** Draw a child's proportions on this body: see `youngBody.ts`. */
  readonly young?: boolean;
  /** Write this raccoon's spine angle to the debug read-out. See `tiltOf`. */
  readonly measured?: boolean;
}): React.JSX.Element {
  const wrapper = useRef<Group>(null);
  const lean = useRef<Group>(null);
  const seated = useRef(false);
  const framesSeen = useRef(0);
  const renderer = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const place = useThree((state) => state.scene);
  const gltf = useGLTF(url);
  const light = useRef<PlaceLight | null>(null);
  const sunburn = useContext(CharacterSunburn);
  // The player's model is in: the crowd may start loading (`perf/playerFirst.ts`).
  useEffect(() => {
    if (player) markPlayerModelReady();
  }, [player]);
  /* The file's own clips, and the authored ones built on its skeleton (`clips/authorClips.ts`). */
  const clips = useMemo(
    () => [
      ...onTheMark(gltf.animations),
      ...authoredClips(gltf.scene, gltf.animations, FACE_RIGS[characterId] ?? null),
    ],
    [characterId, gltf.animations, gltf.scene],
  );
  const { actions } = useAnimations(clips, wrapper);
  const current = useRef<Pose | CharacterClip>('idle');
  /** What is playing and how far in, for the tool in his paws (`HeldTool.tsx`). */
  const nowPlaying = useRef<PlayingClip>({ name: 'idle', time: 0, duration: 0 });
  /** Seconds into the authored clip playing, for the face it wears by default. */
  const clipSeconds = useRef(0);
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
  /** His face's uniforms and what drives them; null for a model with no face rig. */
  const face = useRef<FaceSlots | null>(null);
  const faceDriver = useRef<FaceDriver | null>(null);
  /** The nod count last seen and seconds into the nod playing (-1 for none). */
  const nod = useRef<NodState>({ seen: null, since: -1 });
  /** The posture his feeling puts in his body, eased (`EXPRESSION_POSTURE`). */
  const posture = useRef<Record<keyof MoodPosture, number>>({ ...STILL_POSTURE });

  // Each raccoon needs its own copy of the scene graph, or two players
  // sharing a character would share one skeleton and animate as one.
  // Object3D.clone does not rebind a skeleton to the cloned bones, which
  // leaves the mesh skinned to the original and standing in the wrong place;
  // SkeletonUtils.clone is the one that rebinds.
  const scene = useMemo(() => {
    const own = cloneSkeleton(gltf.scene);
    /* The skin on the right joints first, then the paws' own (`handheld/pawJoints.ts`). */
    mendWeights(own);
    jointPaws(own);
    return own;
  }, [gltf.scene]);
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
  /* His legs, tied to the floor he covers (`walk/walkRig.ts`): made once his group is in the scene. */
  const walkRig = useRef<WalkRig | null>(null);
  const headLead = useRef(0);
  /** Radians a second he is turning, to his left. */
  const turning = useRef(0);
  const ground = useGround();
  /** What he carries, 0 to 1, and his shoulders turned past somebody, radians: both eased. */
  const carriedWeight = useRef(0);
  const slip = useRef(0);
  /** The lean his pace carries, radians, and how far a push has sat him down, metres. */
  const carried = useRef(0);
  const sunk = useRef(0);
  useEffect(() => {
    walkRig.current = null;
  }, [scene, characterId]);
  const youngRig = useMemo(() => resolveYoungRig(scene), [scene]);
  const life = useRef(createLifeState(characterId.length * 7919));
  /* His tail and ears (`furLife.ts`): installed with his own materials, timed per raccoon. */
  const fur = useRef<FurUniforms | null>(null);
  const furDriver = useRef(new FurDriver(characterId.length * 104729 + 17));
  /*
   * The two bones the debug read-out's spine angle is measured between, or
   * null for every raccoon but the player's and whenever the read-out is
   * off. Looked up once: a per-frame search of the skeleton for a number
   * nothing in the game reads would be a cost paid by every player.
   */
  /** The hip bone, always: the seat is fitted to where it really is. */
  const hipBone = useMemo(() => findBone(scene, 'mixamorig:Hips') ?? null, [scene]);
  /** The legs, bent over the clip while he sits (`seatedLegs.ts`). */
  const legs = useMemo(() => findLegs((name) => findBone(scene, name)), [scene]);
  const seatedBend = useRef(0);
  useEffect(
    () => () => {
      pressSeat(legs, 0, 0, 0, 0);
    },
    [legs],
  );
  /** His ankle over his sole, before the build scales him: read standing. */
  const ankleOver = useRef(0.1);
  /** And how each foot lies on the floor, read then too. */
  const soles = useRef<readonly Sole[] | undefined>(undefined);
  /** The arms, closed on `motion.grip` when it is set (`pawGrip.ts`). */
  const arms = useMemo(() => findArms((name) => findBone(scene, name)), [scene]);
  const gripWeight = useRef(0);
  /** The everyday things in his paws, and his paws on them (`handheld/driver.ts`). */
  const handheld = useMemo(
    () => (arms.length === 2 ? new HandheldDriver(arms, buildProp, FACE_RIGS[characterId]) : null),
    [arms, characterId],
  );
  /** His paws while a player leads them (`handheld/ledPaws.ts`). */
  const ledPaws = useMemo(() => {
    if (handheld === null) return null;
    const made = new LedPaws(arms, findBone(scene, 'mixamorig:Spine') ?? null);
    handheld.holder.add(made.holder);
    return made;
  }, [arms, handheld, scene]);
  /** How far his paws are laid on his lap. */
  const lapWeight = useRef(0);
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
    const room = createRoomEnvironment(renderer);
    tuneCharacterMaterials(scene, renderer, characterId, {
      environment: room,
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
    if (sunburn > 0) {
      /* Past white on red, so the fur's own brown is pushed toward tomato, not just darkened. */
      const [r, g, b] = SUNBURN_TINT.multiply;
      const burn = new Color(1, 1, 1).lerp(new Color(r, g, b), sunburn);
      for (const material of own) material.color.multiply(burn);
    }
    fading.current = own;
    light.current = createPlaceLight(room);
    /* His face, in his own material: see `face/faceShader.ts`. */
    const rig = FACE_RIGS[characterId];
    face.current = rig === undefined ? null : installFace(scene, rig, characterId);
    fur.current = installFur(scene);
    faceDriver.current =
      rig === undefined ? null : new FaceDriver(rig, characterId.length * 2654435761);
    return () => {
      fading.current = [];
      face.current = null;
      fur.current = null;
      for (const material of own) material.dispose();
    };
  }, [scene, renderer, characterId, sunburn]);

  /*
   * His far levels (`perf/characterLod.ts`), on his own bones and in copies
   * of the materials made his own just above, fetched the first time he
   * stands far enough from the camera to want one.
   */
  useCharacterLods(scene, url, `${characterId}:${sunburn}`);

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
    /* Before the seating measure, so a young body is seated as it is drawn. */
    applyYoung(youngRig, young ? 1 : 0);

    /*
     * A ghost while he stands between the camera and the player, solid
     * otherwise (`nearFade.ts`). The chest is the measuring point, the same
     * height the cutaway tube aims at, and the player is where that tube
     * points; with no tube running there is no player to hide.
     */
    group.getWorldPosition(nearPoint);
    nearPoint.y += CUTAWAY.eye;
    const fromCamera = camera.position.distanceTo(nearPoint);
    const ease = Math.min(1, (delta * 1000) / NEAR_FADE.easeMs);
    const focus = cutaway.uCutRadius.value > 0 ? cutaway.uCutFocus.value : null;
    /*
     * Only someone standing in the way fades. The player never does, and
     * nobody lying in bed does: a sleeper is below every line of sight, and
     * a body lying across the bed the camera is watching is the subject.
     */
    const inBed = (lie?.current.tip ?? 0) > 0.01;
    /* And nobody near the lens stands behind a thumb (`cornerFade`). */
    onScreen.copy(nearPoint).project(camera);
    const playCamera = playCameraLive();
    const wantedSolid = solidity(
      !player && !framed && !inBed,
      playCamera,
      fromCamera,
      () => occlusionFade(camera.position, nearPoint, focus),
      () => cornerFade(onScreen, fromCamera, document.documentElement.dataset.hud !== 'hidden'),
    );
    /* A film cuts: easing across a cut would draw a few frames of ghost. */
    solid.current = playCamera ? solid.current + (wantedSolid - solid.current) * ease : wantedSolid;
    applyFade(fading.current, solid.current);
    light.current?.wear(scene, place);
    group.visible = solid.current > 0.02;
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
          const feet = legs[0]?.foot;
          if (feet && lean.current) {
            lean.current.updateWorldMatrix(true, true);
            ankleOver.current = lean.current.worldToLocal(feet.getWorldPosition(atRoot)).y;
            soles.current = readSoles(legs, lean.current.parent ?? lean.current);
          }
        }
      }
      // Keep the raccoon out of sight until it has been seated, rather than
      // letting a frame of the unseated pose flash up.
      group.visible = seated.current;
    }

    /* A step aside is walked, not slid; a hair's breadth is not a step. */
    const stepping = aside !== undefined && aside.speed > STEP_ASIDE_SPEED ? aside.speed : 0;
    /* Pushing at a wall covers no floor: he stands there, he does not tread air. */
    const own = walkRig.current?.stalled === true ? 0 : motion.current.speed;
    const speed = Math.max(own, stepping);
    if (face.current !== null && faceDriver.current !== null) {
      const playingClip = isAuthoredClip(current.current) ? current.current : null;
      const eyeRoll = playingClip === 'eye-roll' && clipSeconds.current < 1.1;
      const looking = lookFor(motion.current);
      faceDriver.current.update(
        delta,
        motion.current.expression ?? clipFace(playingClip, clipSeconds.current),
        face.current,
        eyeRoll
          ? { x: Math.sin(clipSeconds.current * 2.6) * 0.5, y: 1 }
          : looking === null
            ? null
            : eyesFor(life.current, looking),
        motion.current.sauce ?? 0,
        {
          talk: motion.current.talk ?? 0,
          burst: motion.current.burst ?? 0,
          sip: sippingNow(current.current, actions[current.current]?.time ?? 0),
          gulp: gulpNow(current.current, actions[current.current]?.time ?? 0),
          far: farRead(renderer, camera, group),
        },
      );
    }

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
      /* An authored clip poses the whole body from bind, so the stance and the stabiliser stand aside. */
      const authoredNow = isAuthoredClip(current.current);
      const wanted =
        speed < BODY_FEEL.gaitStart && motion.current.action === null && !authoredNow ? 1 : 0;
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
       * Only when that clip is really playing: a bed with a rest frame is
       * staged by the outer rig on the sit and idle clips, which want it.
       */
      const lying = motion.current.action === 'lie' && (lie?.current.pose ?? null) === null;
      const spineWanted = speed < BODY_FEEL.gaitStart && !lying && !authoredNow ? 1 : 0;
      spineHold.current +=
        (spineWanted - spineHold.current) * (1 - Math.exp(-BODY_FEEL.stanceFade * delta));
      clipPose.take();
      if (lean.current) handheld?.remember(current.current, lean.current);
      applyPose(pose, stance.current, spineHold.current);
      drawGesture(delta);
      if (lean.current) {
        walkRig.current ??= new WalkRig(
          lean.current,
          (name) => findBone(scene, name),
          STRIDES[characterId],
          GAIT_MANNER[characterId],
        );
      }
      const body = lean.current;
      if (body) {
        // Give back the turn the stance costs, in step with it: the stabiliser
        // parks the body on the rest pose, which this rig authored facing away
        // from the camera, so the correction fades in exactly as the stance does.
        body.rotation.y = (STAGE_FACING[characterId] ?? 0) * spineHold.current;
        /*
         * Weight, before the feet are held so they stay down through it: he
         * carries himself forward at a run, and every start, stop and turn is
         * a push his body leans into and settles from.
         */
        const weight = walkRig.current?.weigh(delta, speed, motion.current.facing);
        /* Put somewhere new, facing another way: he did not turn to get there. */
        const placed = walkRig.current?.placed ?? false;
        const turn =
          delta > 0 && !placed
            ? shortestTurn(lastFacing.current, motion.current.facing) / delta
            : 0;
        if (placed) headLead.current = 0;
        lastFacing.current = motion.current.facing;
        turning.current = turn;
        carriedWeight.current = MathUtils.damp(
          carriedWeight.current,
          CARRY_WEIGHT[motion.current.inHand ?? motion.current.held ?? 'mug'] ?? 0,
          GAIT_FEEL.pass.rate,
          delta,
        );
        slip.current = MathUtils.damp(
          slip.current,
          /* From where he is drawn, so that he never slips past himself. */
          slipPast(
            {
              x: motion.current.x + (aside?.x ?? 0),
              z: motion.current.z + (aside?.z ?? 0),
              facing: motion.current.facing,
            },
            bodiesHere(),
          ),
          GAIT_FEEL.pass.rate,
          delta,
        );
        /* The head goes first into a turn: it looks where he will be facing a moment on. */
        headLead.current = MathUtils.damp(
          headLead.current,
          MathUtils.clamp(
            turn * GAIT_FEEL.headLead,
            -GAIT_FEEL.headLeadMost,
            GAIT_FEEL.headLeadMost,
          ),
          GAIT_FEEL.headLeadRate,
          delta,
        );
        carried.current = MathUtils.damp(
          carried.current,
          MathUtils.clamp(speed / MOVEMENT.runSpeed, 0, 1) * BODY_FEEL.leanPitchAtRun,
          BODY_FEEL.leanDamping,
          delta,
        );
        body.rotation.x = carried.current + (weight?.pitch ?? 0);
        body.rotation.z = -(weight?.roll ?? 0);
        sunk.current = weight?.crouch ?? 0;
      }
      const lift = applyLife(lifeRig, life.current, {
        delta,
        speed,
        moving: MathUtils.clamp(speed / MOVEMENT.walkSpeed, 0, 1),
        talking:
          (motion.current.talk ?? 0) > 0.05 && (!authoredNow || current.current === 'seated'),
        lookAt: lookFor(motion.current) ?? leadLook(headLead.current, speed),
        manner: carriageFor(
          ladenManner(GAIT_MANNER[characterId], carriedWeight.current),
          walkRig.current,
          handsFree(motion.current) ? 1 : 0,
          slip.current,
        ),
        /* Drinking, or in a clip that says where he looks with nobody speaking to him: his head is the clip's. */
        sipping:
          hasHandheld(current.current) && (motion.current.lookAt ?? null) === null
            ? 1
            : sippingNow(current.current, actions[current.current]?.time ?? 0),
        nod: nodNow(nod.current, motion.current.nod ?? 0, delta),
        idle: stance.current,
        peer: faceDriver.current?.peer() ?? 0,
        idleClip: current.current === 'idle',
        /* A line being said or an emote being drawn: he faces the room, not where the idle looks. */
        acting: (motion.current.talk ?? 0) > 0.05 || gesture.current !== null,
        posture: easePosture(
          posture.current,
          faceDriver.current?.current().expression ?? motion.current.expression ?? 'neutral',
          delta,
        ),
      });
      if (fur.current !== null) {
        furDriver.current.step(
          fur.current,
          delta,
          MathUtils.clamp(speed / MOVEMENT.walkSpeed, 0, 1),
          (motion.current.talk ?? 0) > 0.05,
          {
            turn: turning.current,
            speed,
            phase: walkRig.current?.gait.phase ?? 0,
            pricks: motion.current.prick ?? 0,
            belly: GAIT_MANNER[characterId].belly,
          },
        );
        fur.current.roomateFurTuck.value = Math.max(
          sit?.current.weight ?? 0,
          lie?.current.tip ?? 0,
          clipSits(current.current) ? 1 : 0,
        );
      }
      if (lean.current) lean.current.position.y = lift - sunk.current;
      /*
       * On a seat his legs are a sitter's whatever clip has the rest of him:
       * a phone call, a wag of the finger and a flex are all authored on
       * their feet, and played on a sofa they stood him up in the cushion.
       */
      const facingRoot = lean.current?.parent;
      if (sit !== null && facingRoot && legs.length > 0) {
        const bent = current.current === 'sleep-sofa' ? 0 : sit.current.weight;
        seatedBend.current = MathUtils.damp(seatedBend.current, bent, 12, delta);
        if (seatedBend.current > 0.001) {
          facingRoot.updateWorldMatrix(true, true);
          facingRoot.getWorldQuaternion(facingTurn);
          facingRoot.getWorldScale(rigScale);
          bendLegs(
            legs,
            facingAhead.set(0, 0, 1).applyQuaternion(facingTurn),
            seatedBend.current,
            sit.current.floorY + ankleOver.current * rigScale.y,
            soles.current,
          );
        }
      }
      /* The cushion gives under him; a hard seat takes no notice. */
      const [left, right] = legs;
      if (left !== undefined && right !== undefined) {
        left.thigh.getWorldPosition(hipHere);
        hipHere.add(right.thigh.getWorldPosition(hipOther)).multiplyScalar(0.5);
        pressSeat(
          legs,
          hipHere.x,
          hipHere.y - REST.seat.hipOverSoftM,
          hipHere.z,
          REST.seat.dent.depthM * seatedBend.current,
        );
      }
      /* Nothing to do with his paws: they lie on his lap, wherever his build puts it. */
      const idleLap =
        sit !== null &&
        (motion.current.grip ?? motion.current.led ?? null) === null &&
        current.current === 'seated';
      lapWeight.current = MathUtils.damp(
        lapWeight.current,
        idleLap ? sit.current.weight : 0,
        6,
        delta,
      );
      if (lapWeight.current > 0.001 && legs.length > 0 && arms.length > 0) {
        restPaws(arms, legs, REST.sitPawOverThighM * rigScale.y, lapWeight.current);
      }
      const grip = motion.current.grip ?? null;
      gripWeight.current = MathUtils.damp(gripWeight.current, grip === null ? 0 : 1, 5, delta);
      if (grip !== null && arms.length > 0 && gripWeight.current > 0.001) {
        lean.current?.updateMatrixWorld(true);
        gripPaws(arms, grip, gripWeight.current);
      }
      if (handheld !== null && lean.current && handheldReady()) {
        handheld.update(current.current, actions[current.current]?.time ?? 0, lean.current);
        if (player) for (const sound of handheld.due) playSound(sound);
      }
      if (lean.current) ledPaws?.update(motion.current.led ?? null, delta, lean.current);
      /* Last, over everything: each foot held where it was put down. */
      if (walkRig.current) {
        walkRig.current.plant(
          delta,
          motion.current.facing,
          feetAreHis(current.current) &&
            motion.current.action === null &&
            (sit?.current.weight ?? 0) < 0.001 &&
            (lie?.current.tip ?? 0) < 0.001,
          ground,
          motion.current.stand ?? 0,
        );
      }
      clipPose.keep();
    }

    const gait = gaitForSpeed(
      speed,
      current.current === 'walk' || current.current === 'run' ? current.current : 'idle',
    );
    const action = motion.current.action;
    // An action only holds while they are standing on the spot. The moment
    // they move it drops, so no clip plays over a walk.
    /* A bed is staged by the outer rig: the `lie` clip is a sleep on the knees. */
    const staged: Pose | null = action === 'lie' ? (lie?.current.pose ?? 'lie') : action;
    /*
     * The generated `sit` is a man lowering himself: its hips hang up to a
     * quarter of a metre behind him, in the backrest, and its head pokes
     * forward. The authored one sits up, on every body alike.
     */
    const acting = staged === 'sit' && (actions['seated'] ?? null) !== null ? 'seated' : staged;
    /*
     * A named clip (`motion.clip`) wins while he stands still, over an action
     * too: a sofa sleep is asked for with the sit action and the sleep-sofa
     * clip. Only a clip authored to move (the sneak) keeps playing on the move.
     */
    const named = motion.current.clip ?? null;
    const standIn = motion.current.clipFallback ?? null;
    /* A model without the named clip plays the scene's stand-in, else the nearest one it carries (`clipChain`). */
    const asked: StageClip | null =
      named === null || (actions[named] ?? null) !== null
        ? named
        : (standIn ?? clipChain(named).find((name) => (actions[name] ?? null) !== null) ?? named);
    const clipDef = asked !== null && isAuthoredClip(asked) ? AUTHORED_CLIP_DEFS[asked] : null;
    const clipPlays =
      asked !== null &&
      (actions[asked] ?? null) !== null &&
      (gait === 'idle' || clipDef?.moving === true);
    /* On the move there is one clip to ask for: the walk rig blends the run into it by speed. */
    const stride = gait === 'idle' ? 'idle' : 'walk';
    const want: Pose | CharacterClip = poseBeforeMeasured(
      seated.current,
      clipPlays && asked !== null ? asked : gait === 'idle' && acting !== null ? acting : stride,
      stride,
    );
    clipSeconds.current += delta;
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
        const def = isAuthoredClip(want) ? AUTHORED_CLIP_DEFS[want] : null;
        if (want === 'lie' || def?.loop === false) {
          to.setLoop(LoopOnce, 1);
          to.clampWhenFinished = true;
        } else if (def !== null) {
          to.setLoop(LoopRepeat, Infinity);
        }
        to.reset().play();
        /* Two of them on one sofa must not nod in step: each starts his sit at his own place in it. */
        if (def?.seat === true && def.loop) to.time = ownShare(characterId) * to.getClip().duration;
        if (from) to.crossFadeFrom(from, MOVEMENT.blendMs / 1000, false);
      }
      current.current = want;
      held.current = 0;
      clipSeconds.current = 0;
    }

    /*
     * The walk and the run are put where the floor he has covered says they
     * are, never left to the clock (`walk/walkRig.ts`). Every frame, moving
     * or not: it is how the rig knows he has stopped, or been cut elsewhere.
     */
    walkRig.current?.drive(
      delta,
      motion.current.facing,
      current.current === 'walk',
      { walk: actions['walk'] ?? null, run: actions['run'] ?? null },
      MOVEMENT.blendMs / 1000,
      motion.current.speed > GAIT_FEEL.moveBelow,
      motion.current.onTheSpot === true ? motion.current.speed : 0,
    );
    // Action clips are not locomotion and keep their authored pace.
    const playing = actions[current.current];
    nowPlaying.current.name = current.current;
    nowPlaying.current.time = playing?.time ?? 0;
    nowPlaying.current.duration = playing?.getClip().duration ?? 0;
    if (playing) {
      const pacedDef = isAuthoredClip(current.current) ? AUTHORED_CLIP_DEFS[current.current] : null;
      const pacedClip = pacedDef?.moving === true;
      const authored = pacedClip
        ? MOVEMENT.walkSpeed * (pacedDef?.paceShareOfWalk ?? CLIP_PACE.sneakShareOfWalk)
        : 0;
      const [min, max] = MOVEMENT.clipRateRange;
      /* The walk's own clock is stopped: the walk rig has just put it where it belongs. */
      if (current.current !== 'walk') {
        playing.timeScale =
          authored > 0
            ? pacedClip && speed < BODY_FEEL.gaitStart
              ? CLIP_PACE.sneakStandingRate
              : MathUtils.clamp(speed / authored, min, max)
            : 1;
      }

      /*
       * A pose you hold is not a clip you play. The generated `sit` is the
       * whole action — lower, fold most of the way to the floor, shift
       * about, come back up — and run end to end under a card that says
       * "Sit Down" it spends most of its length pitched far enough forward
       * to read as lying across the cushions. `holdFor` names the span of
       * it where the raccoon is sitting up; the mixer is taken off the
       * clock and that span is walked round instead.
       */
      const hold = current.current === 'sit' ? holdFor('sit') : undefined;
      if (hold === undefined) {
        held.current = 0;
      } else {
        held.current += delta;
        playing.timeScale = 0;
        playing.time = holdTime(held.current, hold, playing.getClip().duration);
      }
    }

    const root = lean.current?.parent ?? null;
    if (sit !== null && hipBone && root) {
      if (sit.current.weight > 0) {
        /* Off the drawn bones, in the world: scale, build and clip included. */
        root.getWorldQuaternion(facingTurn);
        facingAhead.set(0, 0, 1).applyQuaternion(facingTurn);
        hipBone.getWorldPosition(atBone).sub(root.getWorldPosition(atRoot));
        const drawn = {
          over: atBone.y,
          ahead: atBone.dot(facingAhead),
          aside: atBone.x * facingAhead.z - atBone.z * facingAhead.x,
          thigh: legs[0] === undefined ? 0.2 : boneLength(legs[0].thigh, legs[0].shin),
          back: seatBody(characterId).back * root.getWorldScale(rigScale).y,
        };
        const was = sit.current.hip ?? drawn;
        sit.current.hip = {
          over: MathUtils.damp(was.over, drawn.over, 20, delta),
          ahead: MathUtils.damp(was.ahead, drawn.ahead, 20, delta),
          aside: MathUtils.damp(was.aside, drawn.aside, 20, delta),
          thigh: drawn.thigh,
          back: drawn.back,
        };
      } else {
        sit.current.hip = null;
      }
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
      <HeldTools rig={scene} feet={lean} motion={motion} playing={nowPlaying} />
      <HandheldProps driver={handheld} />
    </group>
  );
}

/** Whether a clip has him sat on something: his tail goes up his back out of its way. */
function clipSits(name: Pose | CharacterClip): boolean {
  return name === 'sit' || (isAuthoredClip(name) && AUTHORED_CLIP_DEFS[name].seat === true);
}

function boneLength(from: Object3D, to: Object3D): number {
  return from.getWorldPosition(fromBone).distanceTo(to.getWorldPosition(toBone));
}

const rigScale = new Vector3();
const hipHere = new Vector3();
const hipOther = new Vector3();
const fromBone = new Vector3();
const toBone = new Vector3();
const atBone = new Vector3();

/** How high off the floor a bone ended up, in metres, after everything. */
const atRoot = new Vector3();
const facingAhead = new Vector3();

const viewport = new Vector4();
const headAt = new Vector3();

/**
 * How small his head is on screen: 0 close, 1 at the play camera's distance
 * (`FACE_DRAW.shaded.far`). Measured against the viewport being drawn, so a
 * cell of a faces sheet is judged at its own size.
 */
function farRead(renderer: WebGLRenderer, camera: Camera, body: Object3D): number {
  if (!(camera instanceof PerspectiveCamera)) return 0;
  const { headMetres, fullBelowPx, noneAbovePx } = FACE_DRAW.shaded.far;
  body.getWorldPosition(headAt);
  headAt.y += LOOK_HEIGHT_M;
  const distance = Math.max(0.1, camera.position.distanceTo(headAt));
  renderer.getCurrentViewport(viewport);
  const tall = viewport.w / renderer.getPixelRatio();
  const px = (headMetres * tall) / (2 * Math.tan((camera.fov * Math.PI) / 360) * distance);
  return 1 - MathUtils.smoothstep(px, fullBelowPx, noneAbovePx);
}

/** Nothing in his paws and nothing they are closed on. */
function handsFree(motion: Motion): boolean {
  return (motion.held ?? motion.inHand ?? motion.grip ?? motion.led ?? null) === null;
}

/** On the move and turning, he looks into the turn; otherwise wherever he pleases. */
function leadLook(
  lead: number,
  speed: number,
): { readonly yaw: number; readonly pitch: number } | null {
  return speed > BODY_FEEL.gaitStart && Math.abs(lead) > 0.02 ? { yaw: lead, pitch: 0 } : null;
}

/** Where he is looking, as a turn from where he faces, or null for nowhere in particular. */
function lookFor(motion: Motion): { readonly yaw: number; readonly pitch: number } | null {
  const at = motion.lookAt ?? null;
  if (at === null) return null;
  return lookToward({ x: motion.x, y: LOOK_HEIGHT_M, z: motion.z }, motion.facing, at);
}

/** Eases the body's posture towards the one his feeling wants, and returns it. */
function easePosture(
  now: Record<keyof MoodPosture, number>,
  expression: string,
  delta: number,
): MoodPosture {
  const wanted = EXPRESSION_POSTURE[expression] ?? STILL_POSTURE;
  const k = 1 - Math.exp(-delta / (POSTURE_SECONDS / 3));
  for (const key of POSTURE_KEYS) now[key] += (wanted[key] - now[key]) * k;
  return now;
}

/** A body with no feeling in it. */
const STILL_POSTURE: MoodPosture = {
  spine: 0,
  chest: 0,
  head: 0,
  tilt: 0,
  shoulders: 0,
  armsIn: 0,
  elbows: 0,
  knees: 0,
  footUp: 0,
  breath: 0,
};
const POSTURE_KEYS = Object.keys(STILL_POSTURE) as readonly (keyof MoodPosture)[];

interface NodState {
  seen: number | null;
  since: number;
}

/** The head's drop for a nod this frame: a new count starts one; one sine down and back. */
function nodNow(state: NodState, count: number, delta: number): number {
  if (state.seen === null) state.seen = count;
  else if (count !== state.seen) {
    state.seen = count;
    state.since = 0;
  } else if (state.since >= 0) state.since += delta;
  if (state.since < 0 || state.since > NOD.seconds) {
    state.since = -1;
    return 0;
  }
  return Math.sin((state.since / NOD.seconds) * Math.PI) * NOD.depth;
}
const facingTurn = new Quaternion();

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

/** The floor he stands on, in the world: his own group's zero. */
function worldFloor(group: Object3D): number {
  return group.parent === null ? 0 : group.parent.getWorldPosition(atRoot).y;
}

/** The signed angle from `a` to `b`, never the long way round. */
function shortestTurn(a: number, b: number): number {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/**
 * How big a raccoon is drawn. The player and the cast are drawn as they were
 * modelled, whatever build a saved profile carries. Somebody in the
 * background may be a little smaller or bigger, and a child is smaller still
 * (`youngBody.ts` gives him his own proportions), always by the same amount
 * every way: height one way and girth the other squashed the faces the
 * founder approved.
 *
 * It is applied to a wrapper, never to the skinned mesh, so the feet stay on
 * the floor and the mixer, the skeleton and the clips never see it.
 */
export function buildScale(build?: CharacterBuild): [number, number, number] {
  if (build === undefined) return [1, 1, 1];
  const { min, max } = CHARACTER_SIZE.folk;
  const { height, young } = clampBuild(build);
  const size = young === true ? height : MathUtils.clamp(height, min, max);
  return [size, size, size];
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
   * For somebody in the background: a little bigger or smaller, or a child.
   * The player and the cast are given none (`buildScale`).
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
  /** The player's own raccoon, which the near fade never touches. */
  readonly player?: boolean;
  /** He steps aside for others (`MakeWay.tsx`). Left out for anybody a scene has placed. */
  readonly makesWay?: boolean;
  /** Never faded, not the player: a film's actors (`film3/cast.tsx`). */
  readonly framed?: boolean;
}

/** Metres a second from which a step aside takes his feet with it. */
const STEP_ASIDE_SPEED = 0.5;

/** A steady share, 0 to 1, that is each raccoon's own. */
function ownShare(id: string): number {
  let sum = 0;
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 997;
  return sum / 997;
}

export function CharacterRig({
  characterId,
  motion,
  build,
  worn,
  body,
  carrying,
  player = false,
  framed = false,
  makesWay = false,
}: CharacterRigProps): React.JSX.Element {
  // The player's model jumps the queue ahead of the crowd's (`perf/playerFirst.ts`).
  useEffect(() => (player ? registerPlayerRig() : undefined), [player]);
  const playerShown = usePlayerShown(player);
  const group = useRef<Group>(null);
  const buildGroup = useRef<Group>(null);
  /** Getting into bed: the clip to show and how far back he is tipped. */
  const lie = useRef<LieDrawing>({ tip: 0, pose: null });
  /** How far onto the furniture the raccoon is, 0 on its feet, 1 settled. */
  const settled = useRef(0);
  /** The cover pulled up over him in bed, and the clock his breathing runs on. */
  const cover = useRef<Mesh>(null);
  const asleepFor = useRef(0);
  /*
   * Somebody who is already in bed or on a seat when they first appear — a
   * patient on a ward, a roommate asleep when the player walks in — is
   * drawn there, not stood on the pillow and walked through getting in.
   * The founder's photo of the Boss standing on a Mend bed was a body put
   * on a bed anchor and left on its feet.
   */
  const born = useRef(true);
  /** The anchor being settled onto, or the one being left. */
  const anchor = useRef<RestFrame | null>(null);
  const character = getCharacter(characterId);
  const model = character?.model ?? STAND_IN_MODEL;
  const scale = useMemo(() => buildScale(player ? undefined : build), [player, build]);
  /** The duvet's drape over him, read off his lying body, and how long he has been read. */
  const drape = useRef<DrapeGrid | null>(null);
  const readFor = useRef(0);
  const nextRead = useRef(0);
  /** Every read of him so far, and how many vertices he had when read. */
  const reads = useRef<Float32Array[]>([]);
  const bodySize = useRef(0);
  /** The plane that stops drawing him under the duvet, and whether it is on. */
  const bed = useMemo(createBedClip, []);
  const clipping = useRef(false);
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    /* Only materials that carry a plane are clipped; everything else is untouched. */
    gl.localClippingEnabled = true;
  }, [gl]);
  useEffect(() => () => releaseBedClip(bed), [bed]);
  /*
   * Worn things look their socket up in the rig, which does not exist on the
   * first render. One flag after mount is cheaper than a callback ref that
   * would re-run the lookup every time the group is touched.
   */
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  /** How far onto a seat he is, and where the drawn hips are, read back off the rig. */
  const sit = useRef<SitDrawing>({ weight: 0, floorY: 0, hip: null });
  /** The origin that put him on this seat, kept while he gets up. */
  const seatedAt = useRef<SeatedAt | null>(null);
  /** The pieces of his own look the model does not carry (`CHARACTER_TRIMMINGS`). */
  const trimmings = CHARACTER_TRIMMINGS[characterId];
  /** Where he stands, for the doors and for the others: see `bodiesHere.ts`. */
  const spot = useMemo(
    () => bodyAt(characterId, makesWay, motion.current),
    [characterId, makesWay, motion],
  );
  useEffect(() => bodyHere(spot), [spot]);
  /** Whether his paws are taken: an action, a clip or a seat puts the clipboard away. */
  const handsBusy = useRef(false);
  /** Up on the pavement or down on the road (`walk/ground.ts`). */
  const ground = useGround();
  const stand = useRef(createStand());

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const here = motion.current;
    const wanted = here.rest ?? null;
    const standY = stepStand(stand.current, here, ground, delta);
    here.stand = standY;
    handsBusy.current = here.action !== null || (here.clip ?? null) !== null || wanted !== null;
    const on = wanted === null ? here : { ...wanted.origin, facing: wanted.facing };
    spot.told.x = on.x;
    spot.told.z = on.z;
    spot.told.facing = on.facing;
    spot.told.clip =
      here.clip ?? here.action ?? (here.speed > STAGE_ROOM.passingSpeed ? 'walk' : null);
    /* On his feet he is drawn a step aside from anybody he would be inside. */
    const stood = { x: here.x + spot.aside.x, z: here.z + spot.aside.z };
    spot.x = stood.x;
    spot.z = stood.z;
    spot.resting = wanted !== null;
    spot.knocking = here.clip === 'door-knock';
    // The anchor is held after the raccoon lets go of it, so getting up is
    // the settle run backwards from where it was sitting rather than a cut
    // back to the floor.
    const heightM = CHARACTER_HEIGHT_M * scale[1];
    if (wanted) anchor.current = fitRestFrame(wanted, heightM);
    const seat = anchor.current;
    const target = wanted === null ? 0 : 1;
    if (born.current) {
      born.current = false;
      if (wanted !== null) settled.current = 1;
    }
    const lying = seat?.pose === 'lie';
    if (lying) {
      /* Staged, so a straight ramp: each stage eases itself (`lieStage`). */
      const seconds = target === 1 ? REST.lieSeconds : REST.lieRiseSeconds;
      settled.current = MathUtils.clamp(
        settled.current + (target === 1 ? delta : -delta) / seconds,
        0,
        1,
      );
    } else {
      const seconds = target === 1 ? REST.settleSeconds : REST.riseSeconds;
      // Four time constants is within a pixel of there by `seconds`, and it
      // eases out, which a straight ramp over the same time does not.
      settled.current = MathUtils.damp(settled.current, target, 4 / seconds, delta);
    }
    const k = settled.current;
    const tipper = buildGroup.current;

    if (seat === null || k <= 0.001) {
      anchor.current = null;
      seatedAt.current = null;
      sit.current.weight = 0;
      settled.current = 0;
      lie.current.tip = 0;
      lie.current.pose = null;
      if (tipper) {
        tipper.rotation.x = 0;
        tipper.scale.set(scale[0], scale[1], scale[2]);
      }
      if (cover.current) cover.current.visible = false;
      drape.current = null;
      if (clipping.current) {
        releaseBedClip(bed);
        clipping.current = false;
      }
      asleepFor.current = 0;
      g.position.set(stood.x, standY, stood.z);
      g.rotation.y = here.facing;
    } else if (lying) {
      const stage = lieStage(seat, { ...here, ...stood }, k, heightM);
      sit.current.weight = stage.pose === 'sit' ? 1 - MathUtils.smoothstep(stage.tip, 0, 0.3) : 0;
      sit.current.floorY = worldFloor(g);
      g.position.set(stage.x, stage.y, stage.z);
      g.rotation.y = stage.facing;
      lie.current.tip = stage.tip;
      lie.current.pose = stage.pose;
      /* About the feet, which is the wrapper's origin: he lies back, not over. */
      if (tipper) tipper.rotation.x = (-Math.PI / 2) * stage.tip;
      /*
       * Asleep: a slow breath lifts his front, which once he is on his back
       * is up. The body is scaled front to back about its own middle, so the
       * chest rises and the back stays on the mattress.
       */
      asleepFor.current += delta;
      const flat = MathUtils.smoothstep(stage.tip, REST.cover.from, 1);
      const breath =
        1 +
        REST.breathDepth *
          flat *
          0.5 *
          (1 - Math.cos((asleepFor.current * 2 * Math.PI) / REST.breathSeconds));
      if (tipper) tipper.scale.set(scale[0], scale[1], scale[2] * breath);
      /*
       * The duvet: once he is flat his body is read and the cloth draped over
       * it, read again for a few seconds so a paw that moves stays under, and
       * pulled up from his feet. It breathes with him and goes as he sits up.
       */
      const sheet = cover.current;
      if (sheet && tipper) {
        const flatNow = stage.tip >= 0.995;
        if (!flatNow) {
          if (flat <= 0.01) drape.current = null;
        } else {
          /* A new body (the model in place of the capsule) starts the reads again. */
          const size = bodyVertexCount(tipper);
          const changed = size !== bodySize.current;
          if (
            drape.current === null ||
            changed ||
            (readFor.current < REST.cover.readSeconds && readFor.current >= nextRead.current)
          ) {
            g.updateMatrixWorld(true);
            const points = readBody(tipper, g);
            if (drape.current === null) readFor.current = 0;
            if (drape.current === null || changed) {
              reads.current = [points];
              bodySize.current = size;
              readFor.current = Math.min(readFor.current, 0.8);
            } else {
              reads.current.push(points);
            }
            drape.current = startDrape(joinReads(reads.current), heightM, REST.cover, {
              mattressY: seat.origin.y - REST.lieLift - g.position.y,
              across: seat.across,
            });
            nextRead.current = readFor.current + 0.5;
            const shaped = drapeMesh(drape.current, REST.cover);
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new BufferAttribute(shaped.positions, 3));
            geometry.setAttribute('color', new BufferAttribute(shaped.colours, 3));
            geometry.setIndex(new BufferAttribute(shaped.index, 1));
            geometry.computeVertexNormals();
            sheet.geometry.dispose();
            sheet.geometry = geometry;
            sheet.position.set(0, shaped.origin.y, shaped.origin.z);
          }
        }
        if (drape.current !== null) readFor.current += delta;
        const drawn = MathUtils.smoothstep(readFor.current, 0, 0.8);
        const pulled = drape.current === null ? 0 : flatNow ? drawn : Math.min(drawn, flat);
        sheet.visible = pulled > 0.01;
        sheet.scale.set(1, breath, Math.max(pulled, 0.01));
        /*
         * Under the cloth he is not drawn: the cut follows the duvet up
         * from his feet as it is pulled, and goes when he sits up.
         */
        const grid = drape.current;
        if (grid !== null && pulled > 0.01) {
          if (!clipping.current || flatNow) clipUnder(tipper, bed);
          clipping.current = true;
          const cut = grid.zFoot - (grid.zFoot - clipLine(grid, REST.cover)) * pulled;
          placeBedClip(bed, g, cut);
        } else if (clipping.current) {
          releaseBedClip(bed);
          clipping.current = false;
        }
      }
    } else {
      /*
       * Seated by the hips, not by a share of the height: whatever the clip
       * does with them, the origin goes where it puts them on the cushion,
       * and forward until his knees clear the front of it (`seatOrigin`).
       */
      const exact = seat.exact === true;
      sit.current.weight = exact ? 0 : k;
      sit.current.floorY = seat.front === 'along' ? seat.origin.y + REST.sitSink : 0;
      sit.current.floorY += worldFloor(g);
      const hip = sit.current.hip;
      if (wanted !== null && !exact && hip !== null) seatedAt.current = seatOrigin(wanted, hip);
      const at = seatedAt.current ?? seat.origin;
      g.position.set(
        MathUtils.lerp(stood.x, at.x, k),
        MathUtils.lerp(standY, at.y, k),
        MathUtils.lerp(stood.z, at.z, k),
      );
      g.rotation.y = here.facing + shortestTurn(here.facing, seat.facing) * k;
      if (cover.current) cover.current.visible = false;
    }

    if (body) {
      body.x = g.position.x;
      body.y = g.position.y;
      body.z = g.position.z;
    }
  });

  return (
    <group ref={group}>
      {/* The duvet in bed: its shape is draped over him once he lies down. */}
      <mesh ref={cover} visible={false} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      {/* Build scales this wrapper, whose origin is the floor under the feet. */}
      <group ref={buildGroup} scale={scale}>
        <ModelBoundary
          name={model}
          fallback={<ArrivingShadow />}
          broken={<ArrivingShadow />}
          onShown={playerShown}
        >
          <GlbRig
            url={model}
            motion={motion}
            characterId={characterId}
            measured={body !== undefined}
            young={build?.young === true}
            lie={lie}
            player={player}
            framed={framed}
            sit={sit}
            aside={spot.aside}
          />
          {/*
            What is in his paws waits for the paws: inside the boundary, so a
            can or a jar never hangs in the air while the body is loading.
          */}
          {carrying === undefined || carrying.length === 0 || !mounted ? null : (
            <CarriedThing root={buildGroup.current} lines={carrying} />
          )}
          {/*
            What he wears comes with him, never before him: outside the
            boundary the Boss Lady's bun, whistle and clipboard hung in the
            air on their own until her body was ready. Inside the build
            wrapper, beside the model rather than parented to its bones: a
            metre here is a metre on the raccoon.
          */}
          {worn === undefined || !mounted ? null : (
            <WornItems outfit={worn} characterId={characterId} root={buildGroup.current} />
          )}
          {trimmings === undefined || !mounted ? null : (
            <Trimmings pieces={trimmings} root={buildGroup.current} handsBusy={handsBusy} />
          )}
        </ModelBoundary>
      </group>
    </group>
  );
}

/** A raccoon that does not move: the start screen, and anything decorative. */
export function useStaticMotion(x: number, z: number, facingDegrees: number): MotionRef {
  return useRef<Motion>({ x, z, facing: (facingDegrees * Math.PI) / 180, speed: 0, action: null });
}
