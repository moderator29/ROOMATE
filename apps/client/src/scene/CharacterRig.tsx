/**
 * A raccoon in the world.
 *
 * `GlbRig` loads one of the three generated models, seats it through
 * `normaliseCharacter` (the files do not honour the contract on their own)
 * and blends idle, walk and run from the raccoon's own speed. While a model
 * loads nothing stands in for him (`StillComing`), and a
 * raccoon with no model of his own wears `STAND_IN_MODEL`: never a capsule.
 */

import { use, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ModelBoundary } from './ModelBoundary.tsx';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  LoopOnce,
  LoopRepeat,
  MathUtils,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  Vector4,
  type AnimationAction,
  type Camera,
  type WebGLRenderer,
  MeshStandardMaterial,
  type Group,
  type Object3D,
} from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  ACTION_SECONDS,
  BODY_FEEL,
  CUTAWAY,
  FACE_DRAW,
  FACE_RIGS,
  clipChain,
  MODEL_ARRIVAL,
  BED_BEATS,
  BED_NODES,
  meshPart,
  BED_IN_SECONDS,
  BED_STEPS,
  isStandClip,
  standClipFor,
  bedClips,
  seatBody,
  seatOfBack,
  SIT_BEATS,
  SIT_IN_CLIP_SECONDS,
  SIT_LOOK,
  SIT_STEPS,
  STAND_HIP_M,
  seatSpine,
  MOVEMENT,
  REST,
  LOOK_SCALE,
  STRIDES,
  HEAD_ACTS,
  HEAD_AHEAD,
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
} from '@roomate/content';
import { standingOf, type Standing } from './firstPlaced.ts';
import { CHARACTER_HEIGHT_M, applyNormalisation } from './normaliseCharacter.ts';
import { createRoomEnvironment, ROOM_ENV_INTENSITY } from './lighting/roomEnvironment.ts';
import { CharacterSunburn } from './lighting/characterEnv.ts';
import { createPlaceLight, type PlaceLight } from './lighting/placeLight.ts';
import { debugEnabled, perfStats } from '../perf/stats.ts';
import { useCharacterLods } from '../perf/characterLod.ts';
import { tuneCharacterMaterials } from './studio/characterMaterial.ts';
import { applyPose, findBone, resolvePose } from './studio/idlePose.ts';
import { holdFor, holdTime } from './studio/restClip.ts';
import { applyGesture, gestureEnvelope, resolveGestures } from './studio/gesturePose.ts';
import { gaitForSpeed, type Pose } from './gait.ts';
import type { RestFrame } from '@roomate/sim';
import type {
  BedClip,
  CharacterClip,
  StageClip,
  GestureKind,
  LodBands,
  Outfit,
  SitClip,
} from '@roomate/content';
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
import { authoredClips, workOutAhead } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { WornItems } from './WornItems.tsx';
import { Trimmings } from './Trimmings.tsx';
import { CarriedThing, type Load } from './CarriedThing.tsx';
import { HeldTools, type PlayingClip } from './HeldTool.tsx';
import { LedPaws } from './handheld/ledPaws.ts';
import { HandheldDriver, gulpNow, hasHandheld, sippingNow } from './handheld/driver.ts';
import { HandheldProps, handheldReady } from './handheld/HandheldProps.tsx';
import { jointPaws } from './handheld/pawJoints.ts';
import { wearerReady } from './bodyReady.ts';
import { mendWeights } from './tailWeights.ts';
import { buildProp } from './handheld/shapes.ts';
import { playSound } from '../audio/bus.ts';
import { applyLife, createLifeState, eyesFor, lookToward, resolveLifeRig } from './motionLife.ts';
import { applyFade, ownMaterials, playCameraLive, solidity } from './nearFade.ts';
import { insideHisEyes } from './camera/eyeLens.ts';
import { playerHead } from './cameraView.ts';
import { useClipActions } from './clipActions.ts';
import { ClipPose } from './clipPose.ts';
import { WalkRig, carriageFor, feetAreHis, paceOf } from './walk/walkRig.ts';
import { FurDriver, installFur, layTail, type FurUniforms, type SeatSide } from './furLife.ts';
import { installFace, type FaceSlots } from './face/faceMesh.ts';
import { throwsShadow } from './sunBody.ts';
import { StillComing } from './StillComing.tsx';
import { usePlayerShown } from './usePlayerShown.ts';
import { markPlayerModelReady, registerPlayerRig } from '../perf/playerFirst.ts';
import { FaceDriver } from './face/faceDriver.ts';
import { findFeet, settleFeet, shinsFollow } from './seatedFeet.ts';
import { bendLegs, findLegs, type Sole } from './seatedLegs.ts';
import { softDisc } from './softDisc.ts';
import { findTrunk, leanBack } from './seatedSpine.ts';
import { createSeatMoment, seatMoment, seatPlan, type SeatPlan } from './seatStage.ts';
import { bodiesHere, bodyAt, bodyHere, type BodyHere } from './bodiesHere.ts';
import { findArms, gripPaws, type Arm } from './pawGrip.ts';
import { layPaws, pawsRest, sitsOver } from './seatedPaws.ts';
import { createSpots, leaveSeat, pressSeat } from './seatDent.ts';
import { createStand, stepStand, useGround } from './walk/ground.ts';
import { slipPast } from './walk/slipPast.ts';
import { applyYoung, resolveYoungRig } from './youngBody.ts';
import { bedIdOf, leaveCover, takeCover } from './sleptIn.ts';
import { withoutParts } from './meshSkip.ts';
import { restLegOn } from './bedLegs.ts';
import { clipUnder, createBedClip, placeBedClip, releaseBedClip } from './bedClip.ts';
import {
  bodyVertexCount,
  clipLine,
  drapeMesh,
  dropBeyond,
  joinReads,
  layFold,
  readBody,
  startDrape,
  startFold,
  type DrapeGrid,
  type DrapeMesh,
  type FoldStrip,
} from './duvet.ts';
import {
  fitRestFrame,
  reclineFor,
  feetOnM,
  seatForward,
  seatLip,
  tableEdge,
  seatOrigin,
  type SeatedAt,
  type SitDrawing,
} from './restFit.ts';
import {
  bedBody,
  bedMoment,
  bedPlan,
  sameBed,
  bedShift,
  coverEdge,
  coverNow,
  onDrawnPillow,
  createBedMoment,
  type BedPlan,
  type BedRest,
  type Point,
} from './bedStage.ts';
import { createFoot, reachFoot, stepFoot, type FootAim, type StepWindow } from './footPlant.ts';

/** Scratch for the near-camera fade, so no frame allocates a vector. */
const nearPoint = new Vector3();

/**
 * Getting into bed or down onto a seat, as the outer rig stages it
 * (`bedStage.ts`, `seatStage.ts`) for the inner one to draw: which clip is
 * under the body, null when neither.
 */
interface LieDrawing {
  /** 0 upright, 1 lying. */
  tip: number;
  pose: BedClip | SitClip | null;
  /** Seconds into `pose` to hold it at, or null to let it play. */
  time: number | null;
  /** How far his tail is folded up his back, out of the mattress's way. */
  tuck: number;
  /** How far his tail is laid down along his legs instead, once he lies. */
  tail: number;
  /** Whether there is a cover over him, which hides it. */
  covered: boolean;
}

import { LOOK_HEIGHT_M, type Motion, type MotionRef } from './motion.ts';
import { guarded } from './poseGuard.ts';

export type { Motion, MotionRef };

function GlbRig({
  url,
  motion,
  characterId,
  measured = false,
  young = false,
  lie,
  player = false,
  sit = null,
  aside,
  load,
  drawn,
  bands,
}: {
  /** From how far off he is drawn lighter; the usual distances when left out. */
  readonly bands?: LodBands | undefined;
  /** Where he leaves how he is drawn for a frame: null while there is no body. */
  readonly drawn: { current: ((delta: number) => void) | null };
  /** Where his paws go round what he carries in both arms (`CarriedThing.tsx`), in his own space. */
  readonly load?: Load | undefined;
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
  const renderer = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const place = useThree((state) => state.scene);
  const gltf = useGLTF(url);
  /* His skin is got ready between frames, not on the one he comes in on. */
  use(wearerReady(gltf.scene, { characterId, animations: gltf.animations, young }));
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
  useEffect(() => {
    if (player) workOutAhead(clips);
  }, [player, clips]);
  const current = useRef<Pose | CharacterClip>('idle');
  /** The action that is really playing it: the mixer throws them all away when his clips are made anew. */
  const playedBy = useRef<AnimationAction | null>(null);
  /** The clip he stands at rest in, his own (`clips/standing.ts`). */
  const atEase = standClipFor(characterId);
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
  const { mixer, actions } = useClipActions(clips, scene);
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
  /** Where he is put so that he stands on his mark, and what he was last put by. */
  const standing = useMemo(() => standingOf(gltf.scene, clips, young), [gltf.scene, clips, young]);
  const placed = useRef<Standing | null>(null);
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
  /** Where the lens behind his eyes is hung (`camera/eyeLens.ts`). */
  const headBone = useMemo(() => findBone(scene, 'mixamorig:Head') ?? null, [scene]);
  /** The legs, bent over the clip while he sits (`seatedLegs.ts`). */
  const legs = useMemo(() => findLegs((name) => findBone(scene, name)), [scene]);
  /** His feet as he was built, set down flat or left to hang (`seatedFeet.ts`), and how long he has sat. */
  const feetBuilt = useMemo(() => findFeet(scene, legs), [scene, legs]);
  const seatedFor = useRef(0);
  const seatedBend = useRef(0);
  /** His hips, spine and neck, leant back on a backrest (`seatedSpine.ts`), and how far just now. */
  const trunk = useMemo(() => findTrunk((name) => findBone(scene, name)), [scene]);
  const seatSide = useRef<SeatSide>('sat');
  const recline = useRef(0);
  /** His ankle over his sole, before the build scales him: read standing. */
  const ankleOver = useRef(0.1);
  /** And how each foot lies on the floor, read then too. */
  const soles = useRef<readonly Sole[] | undefined>(undefined);
  /** The arms, closed on `motion.grip` when it is set (`pawGrip.ts`). */
  const arms = useMemo(() => findArms((name) => findBone(scene, name)), [scene]);
  const gripWeight = useRef(0);
  const armsRound = useRef<readonly [Vector3, Vector3]>([new Vector3(), new Vector3()]);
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
      throwsShadow(child as Mesh);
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
  useCharacterLods(scene, url, `${characterId}:${sunburn}`, bands);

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

  /* Drawn by the rig that holds him, ahead of the seat or the bed it then puts him on. */
  const draw = (delta: number): void => {
    const group = wrapper.current;
    if (!group) return;
    mixer.update(delta);
    applyYoung(youngRig, young ? 1 : 0);

    /* Whole, unless the lens is inside him (`nearFade.ts`). */
    group.getWorldPosition(nearPoint);
    nearPoint.y += CUTAWAY.eye;
    const fromCamera = camera.position.distanceTo(nearPoint);
    const playCamera = playCameraLive();
    const wantedSolid = player && insideHisEyes() ? 0 : solidity(playCamera, fromCamera);
    solid.current = wantedSolid;
    applyFade(fading.current, solid.current);
    light.current?.wear(scene, place);
    group.visible = solid.current > 0.02;
    if (debugEnabled()) {
      perfStats.nearestRaccoonM = Math.min(perfStats.nearestRaccoonM, fromCamera);
      perfStats.nearFadeMin = Math.min(perfStats.nearFadeMin, solid.current);
      if (!player) perfStats.others[characterId] = { x: nearPoint.x, z: nearPoint.z };
    }

    /* On the first frame his clip has posed, and again if he grows up (`firstPlaced.ts`). */
    if (placed.current !== standing) {
      if (placed.current === null) stance.current = 1;
      placed.current = standing;
      applyNormalisation(group, standing.normalisation);
      ankleOver.current = standing.ankleOver ?? ankleOver.current;
      soles.current = standing.soles;
      if (sit !== null) sit.current.ankleM = ankleOver.current;
    }

    const pace = paceOf(motion.current.speed, aside?.speed ?? 0);
    /* Pushing at a wall covers no floor: he stands there, he does not tread air. */
    const speed = walkRig.current?.stalled === true ? 0 : pace;
    if (face.current !== null && faceDriver.current !== null) {
      const playingClip = isAuthoredClip(current.current) ? current.current : null;
      const eyeRoll = playingClip === 'eye-roll' && clipSeconds.current < 1.1;
      const looking = sit?.current.look ?? lookFor(motion.current);
      faceDriver.current.update(
        delta,
        motion.current.expression ??
          clipFace(playingClip, lie?.current.time ?? clipSeconds.current),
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
    // The standing stabiliser is authored for the idle pose. An action clip
    // poses the whole body itself, so the stance fades out of its way.
    /* An authored clip poses the whole body from bind, so the stance and the stabiliser stand aside. */
    const authoredNow = isAuthoredClip(current.current);
    /* Standing at rest is authored too, and is still standing: the life of an idle goes over it. */
    const atRest = isStandClip(current.current);
    const wanted =
      speed < BODY_FEEL.gaitStart && motion.current.action === null && (!authoredNow || atRest)
        ? 1
        : 0;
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
    /*
     * The stance bends the generated idle into a character. His own
     * standing clip is that character already (`clips/standing.ts`), so
     * over it the stance adds nothing.
     */
    applyPose(pose, atRest ? 0 : stance.current, spineHold.current);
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
        delta > 0 && !placed ? shortestTurn(lastFacing.current, motion.current.facing) / delta : 0;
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
        slipPast(motion.current, bodiesHere(), aside),
        GAIT_FEEL.pass.rate,
        delta,
      );
      /* The head goes first into a turn: it looks where he will be facing a moment on. */
      headLead.current = MathUtils.damp(
        headLead.current,
        MathUtils.clamp(turn * GAIT_FEEL.headLead, -GAIT_FEEL.headLeadMost, GAIT_FEEL.headLeadMost),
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
      talking: (motion.current.talk ?? 0) > 0.05 && (!authoredNow || current.current === 'seated'),
      lookAt: sit?.current.look ?? lookFor(motion.current) ?? leadLook(headLead.current, speed),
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
      atRest,
      facesAhead: facesAhead(current.current),
      headActs: (HEAD_ACTS as readonly string[]).includes(current.current),
      standing: onlyStanding(current.current, motion.current),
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
      /* Lying down his tail lies down too, back and down along his legs; sat, it curls round beside him. */
      const laid = lie?.current.tail ?? 0;
      fur.current.roomateFurTuck.value = Math.max(
        current.current === 'seat-in' ? 0 : (sit?.current.weight ?? 0),
        (lie?.current.tuck ?? 0) * (1 - laid),
        clipSits(current.current) && current.current !== 'seat-in' ? 1 : 0,
      );
      const uncovered = laid > 0 && lie?.current.covered !== true;
      /* Kept while he gets up: his seat is let go of before he is off it. */
      const { rest } = motion.current;
      if (rest) seatSide.current = rest.hemmed === true ? 'byArms' : 'sat';
      layTail(
        fur.current,
        uncovered ? (lie?.current.tuck ?? 0) : fur.current.roomateFurTuck.value,
        uncovered ? laid : 0,
        recline.current,
        inCar(current.current) ? 'byDoor' : seatSide.current,
      );
      /* Curled round beside him it has him on one side and the seat on the other: it stirs, it does not swing. */
      fur.current.roomateFurTail.value *= MathUtils.lerp(
        1,
        REST.seat.tailStirs,
        fur.current.roomateFurTuck.value,
      );
      if (laid > 0 && !uncovered) {
        fur.current.roomateFurLift.value = MathUtils.lerp(
          fur.current.roomateFurLift.value,
          REST.bed.tailLaid,
          laid,
        );
      }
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
      const staging = current.current === 'seat-in';
      seatedBend.current = staging ? bent : MathUtils.damp(seatedBend.current, bent, 12, delta);
      const idleLean = (sit.current.paws?.table ?? null) === null ? 1 : REST.seat.table.upright;
      /* With something to do he sits up to it; with nothing to do he is right back on it. */
      const back =
        sit.current.recline *
        (current.current === 'seated' || staging ? idleLean : REST.seat.recline.busyShare) *
        (current.current === 'sleep-sofa' ? 0 : 1);
      recline.current = staging
        ? back
        : MathUtils.damp(recline.current, back, REST.seat.recline.rate, delta);
      if (seatedBend.current <= 0.001) {
        seatedFor.current = 0;
        sit.current.hang = 0;
      } else {
        facingRoot.updateWorldMatrix(true, true);
        facingRoot.getWorldQuaternion(facingTurn);
        facingRoot.getWorldScale(rigScale);
        if (trunk !== null) {
          leanBack(
            trunk,
            facingAhead.set(0, 0, 1).applyQuaternion(facingTurn),
            recline.current,
            sitsOver((sit.current.paws?.seatY ?? null) !== null) * lapWeight.current,
          );
        }
        bendLegs(
          legs,
          facingAhead.set(0, 0, 1).applyQuaternion(facingTurn),
          seatedBend.current,
          sit.current.floorY + ankleOver.current * rigScale.y,
          soles.current,
        );
        seatedFor.current += delta;
        sit.current.hang = settleFeet(legs, feetBuilt, facingAhead, seatedBend.current, {
          ankleY: sit.current.floorY + ankleOver.current * rigScale.y,
          soles: soles.current,
          lip: sit.current.lip,
          soft: sit.current.lipSoft,
          follows: shinsFollow(characterId),
          size: rigScale.y,
          seconds: seatedFor.current,
          share: ownShare(characterId),
        });
      }
    }
    /* Nothing to do with his paws: they lie on his lap, wherever his build puts it. */
    const idleLap =
      sit !== null &&
      (motion.current.grip ?? motion.current.led ?? null) === null &&
      current.current === 'seated';
    const lapGoal = idleLap ? sit.current.weight : 0;
    lapWeight.current =
      current.current === 'seat-in'
        ? (sit?.current.lap ?? 0)
        : MathUtils.damp(lapWeight.current, lapGoal, 6, delta);
    if (sit !== null) sit.current.paw = null;
    const paws = sit?.current.paws ?? null;
    if (
      lapWeight.current > 0.001 &&
      paws !== null &&
      hipBone &&
      legs.length > 0 &&
      arms.length > 0
    ) {
      facingAhead.set(0, 0, 1).applyQuaternion(facingTurn);
      const down = layPaws(arms, legs, hipBone, facingAhead, paws, lapWeight.current);
      if (sit !== null && lapWeight.current > 0.9) sit.current.paw = down;
    }
    const grip = motion.current.grip ?? pawsRound(load, lean.current, armsRound.current);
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

    const gait = gaitForSpeed(
      speed,
      current.current === 'walk' || current.current === 'run' ? current.current : 'idle',
    );
    const action = motion.current.action;
    // An action only holds while they are standing on the spot. The moment
    // they move it drops, so no clip plays over a walk.
    /* A bed is staged by the outer rig (`bedStage.ts`): the `lie` clip is a sleep on the knees. */
    const inBedClip = lie?.current.pose ?? null;
    const staged: Pose | BedClip | SitClip | null = inBedClip ?? action;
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
    /* On his way onto a seat he sits first, then does what he came to do. In a staged bed the staging is the sleep: a scene's own lying clip would lie him the old way in it. */
    const named = inBedClip !== null ? null : (motion.current.clip ?? null);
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
    const want: Pose | CharacterClip =
      clipPlays && asked !== null
        ? asked
        : gait === 'idle' && acting !== null
          ? acting
          : gait === 'idle' && (actions[atEase] ?? null) !== null
            ? atEase
            : stride;
    clipSeconds.current += delta;
    const now: AnimationAction | null = actions[current.current] ?? null;
    if (want !== current.current || now !== playedBy.current) {
      /*
       * This is the one place a clip is started. The idle used to be started by
       * an effect of its own, which on a slow page came seconds after he had
       * begun on something else: it played on over it at full weight, and
       * somebody asleep on a sofa stood at rest flat on his back, his head
       * rolling round with the idle.
       */
      const from = now === playedBy.current ? now : null;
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
        if ((def?.seat === true && def.loop) || isStandClip(want)) {
          to.time = ownShare(characterId) * to.getClip().duration;
        }
        if (from) to.crossFadeFrom(from, MOVEMENT.blendMs / 1000, false);
        /* From nothing at all he is in it now, not a frame later. */ else mixer.update(0);
      }
      current.current = want;
      playedBy.current = to;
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
      pace > GAIT_FEEL.moveBelow,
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
      /* Getting into bed is scrubbed by how far in he is, forwards or back. */
      const scrub = current.current === inBedClip ? (lie?.current.time ?? null) : null;
      if (scrub !== null) {
        playing.timeScale = 0;
        playing.time = Math.min(scrub, playing.getClip().duration - 1e-3);
      }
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
          shin:
            (legs[0] === undefined ? 0.2 : boneLength(legs[0].shin, legs[0].foot)) +
            ankleOver.current * root.getWorldScale(rigScale).y,
          back: seatOfBack(characterId) * rigScale.y,
        };
        const was = sit.current.hip ?? drawn;
        sit.current.hip = {
          over: MathUtils.damp(was.over, drawn.over, 20, delta),
          ahead: MathUtils.damp(was.ahead, drawn.ahead, 20, delta),
          aside: MathUtils.damp(was.aside, drawn.aside, 20, delta),
          thigh: drawn.thigh,
          shin: drawn.shin,
          back: drawn.back,
        };
      } else {
        sit.current.hip = null;
      }
    }

    sit?.current.land?.();

    if (player && headBone !== null) playerHead.y = worldY(headBone);
    if (spine) {
      perfStats.bodyTiltDeg = tiltOf(spine.hips, spine.head);
      /*
       * The read-out says what he is doing, not which clip: at rest is `idle`
       * whoever he is, and getting onto a bed or a sofa is the clip the rig
       * scrubs him through, which is not the one the mixer was last asked for.
       */
      perfStats.bodyPose =
        lie?.current.pose ?? (isStandClip(current.current) ? 'idle' : current.current);
      perfStats.bodyHipY = worldY(spine.hips);
      /* The hips stand in for a rig with no toe bones, so the read-out is
         always a height off the floor and never an infinity. */
      perfStats.bodyToeY = spine.toes.reduce(
        (lowest, toe) => Math.min(lowest, worldY(toe)),
        worldY(spine.hips),
      );
    }
  };
  useLayoutEffect(() => {
    drawn.current = draw;
  });
  useLayoutEffect(
    () => () => {
      drawn.current = null;
    },
    [drawn],
  );

  return (
    <group ref={lean}>
      <primitive ref={wrapper} object={scene} />
      <HeldTools rig={scene} feet={lean} motion={motion} playing={nowPlaying} />
      <HandheldProps driver={handheld} />
    </group>
  );
}

/** Whether a clip has him sat on something: his tail curls round out of its way. */
function clipSits(name: Pose | CharacterClip): boolean {
  return name === 'sit' || (isAuthoredClip(name) && AUTHORED_CLIP_DEFS[name].seat === true);
}

/** Whether that seat is a car's, with a door beside it. */
function inCar(name: Pose | CharacterClip): boolean {
  return isAuthoredClip(name) && AUTHORED_CLIP_DEFS[name].car === true;
}

function boneLength(from: Object3D, to: Object3D): number {
  return from.getWorldPosition(fromBone).distanceTo(to.getWorldPosition(toBone));
}

const rigScale = new Vector3();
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

/** A late model's fade-in, and a little over. */
const BODY_ARRIVED_S = MODEL_ARRIVAL.fadeMs / 1000 + 0.25;
/** No body to drape over: the cover lies flat. */
const NOBODY = new Float32Array(0);

/** A bed's own made duvet: its nodes and how wide one sleeper's part of it is. */
interface MadeDuvet {
  readonly nodes: readonly Object3D[];
  readonly across: number | undefined;
  /** The bed it is the duvet of, where that bed is known (`sleptIn.ts`). */
  readonly bedId: string | null;
  /** How far the made duvet itself runs past his feet's point, as drawn: the cover ends where it does. */
  readonly foot: number | undefined;
}

const duvetBox = new Box3();
const duvetCorner = new Vector3();

const nodeAt = new Vector3();
const bedAt = new Vector3();

/**
 * The made duvet of the bed this sleeper is in: of every bed's duvet in the
 * scene (`BED_NODES`), the nearest to him, if it is near enough to be his.
 * A bed drawn without one (a ward bed) gives none, and the cover is then
 * drawn across the whole bed.
 */
function findMadeDuvet(scene: Object3D, sleeper: Object3D, across: number | undefined): MadeDuvet {
  sleeper.getWorldPosition(bedAt);
  let nearest: Object3D | null = null;
  let least = MADE_DUVET_WITHIN_M;
  scene.traverse((child) => {
    if (child.name !== BED_NODES.duvet) return;
    const away = child.getWorldPosition(nodeAt).distanceTo(bedAt);
    if (away < least) {
      least = away;
      nearest = child;
    }
  });
  const found = nearest as Object3D | null;
  if (found === null) return { nodes: [], across, bedId: null, foot: undefined };
  const drawn = drawnDuvet(found, sleeper);
  return {
    nodes: [found],
    across: drawn?.across ?? across,
    bedId: bedIdOf(found),
    foot: drawn?.foot,
  };
}

/**
 * The made duvet as it is drawn, in the sleeper's own frame: twice the way
 * to its nearer side edge, and how far it runs past his feet's point. A
 * model is often narrower and shorter than the footprint it stands on, and
 * a cover cut to the footprint hung out past the mattress on every side.
 */
function drawnDuvet(
  duvet: Object3D,
  sleeper: Object3D,
): { readonly across: number; readonly foot: number } | null {
  duvetBox.setFromObject(duvet);
  if (duvetBox.isEmpty()) return null;
  sleeper.updateWorldMatrix(true, false);
  let left = 0;
  let right = 0;
  let foot = 0;
  for (let corner = 0; corner < 8; corner++) {
    duvetCorner.set(
      corner & 1 ? duvetBox.max.x : duvetBox.min.x,
      corner & 2 ? duvetBox.max.y : duvetBox.min.y,
      corner & 4 ? duvetBox.max.z : duvetBox.min.z,
    );
    sleeper.worldToLocal(duvetCorner);
    left = Math.min(left, duvetCorner.x);
    right = Math.max(right, duvetCorner.x);
    foot = Math.max(foot, duvetCorner.z);
  }
  const side = Math.min(-left, right);
  return side > 0 && foot > 0 ? { across: side * 2, foot } : null;
}

/** A left cover's own materials, given back: its cloth goes on to the next sleeper. */
function dropMaterials(mesh: Mesh): void {
  mesh.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const part = child as Mesh;
    if (part !== mesh) part.geometry.dispose();
    for (const material of Array.isArray(part.material) ? part.material : [part.material])
      material.dispose();
  });
}

/** The same cloth on a mesh of its own, with its own material. */
function clothOf(mesh: Mesh): Mesh {
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const copy = new Mesh(mesh.geometry, material?.clone());
  copy.castShadow = true;
  copy.receiveShadow = true;
  return copy;
}

/**
 * Leave the cover on the bed as it lies: the bed was slept in and stays that
 * way (`sleptIn.ts`). The cloth goes to a mesh of the bed's own, and the
 * rig's two start again from nothing.
 */
function leaveSleptIn(
  sheet: Mesh,
  fold: Mesh | null,
  bedId: string,
  up: number,
  grid: DrapeGrid,
  shaped: DrapeMesh,
): void {
  const mesh = clothOf(sheet);
  sheet.updateWorldMatrix(true, false);
  sheet.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
  if (fold?.visible === true) mesh.add(clothOf(fold));
  leaveCover(bedId, { mesh, up, grid, shaped });
  sheet.geometry = new BufferGeometry();
  if (fold !== null) fold.geometry = new BufferGeometry();
}

/** A made duvet further than this from where he lies is some other bed's. */
const MADE_DUVET_WITHIN_M = 1.6;
const UPWARD = new Vector3(0, 1, 0);
const bodyTurn = new Quaternion();
const bodyAhead = new Vector3();
const footAt = new Vector3();
const footGoal = new Vector3();
const footAim: FootAim = { x: 0, z: 0, lift: 0 };
const ACROSS_BED = new Vector3(1, 0, 0);
const bedTurn = new Quaternion();
const shift = new Vector3();

/** The bones a bed is solved from (`bedStage.ts`). */
/** A body's geometry without his glasses, made once for each body however many raccoons wear it. */
const bareFaced = new WeakMap<BufferGeometry, BufferGeometry | null>();

/**
 * The mesh his glasses are part of, and the same body without them, or null
 * where he wears none in his mesh or his model is not there yet.
 */
function glassesOf(
  body: Object3D,
  characterId: string | undefined,
): { readonly mesh: Mesh; readonly whole: BufferGeometry; readonly bare: BufferGeometry } | null {
  if (characterId === undefined || !REST.bed.eyesUnderGlasses.includes(characterId)) return null;
  const eyewear = meshPart(characterId, 'eyewear');
  if (eyewear === undefined) return null;
  let found: { mesh: Mesh; whole: BufferGeometry; bare: BufferGeometry } | null = null;
  body.traverse((child) => {
    if (found !== null || !(child instanceof Mesh)) return;
    const mesh = child as Mesh;
    const whole = mesh.geometry;
    if ((whole.getIndex()?.count ?? 0) !== eyewear.length * 3) return;
    if (!bareFaced.has(whole)) bareFaced.set(whole, withoutParts(whole, [eyewear]));
    const bare = bareFaced.get(whole) ?? null;
    if (bare !== null) found = { mesh, whole, bare };
  });
  return found;
}

const pillowBox = new Box3();
const pillowMiddle = new Vector3();

/**
 * How far down the bed from the frame's pillow point the drawn pillow's
 * middle is, the way he lies, or null where no pillow is drawn near it. A
 * model's pillow is rarely where its footprint says: his head lay against
 * the headboard with the pillow in front of his chest.
 */
function drawnPillowAhead(scene: Object3D, frame: RestFrame): number | null {
  let nearest: number | null = null;
  let least: number = REST.bed.pillowWithinM;
  scene.traverse((child) => {
    if (child.name !== BED_NODES.pillow) return;
    pillowBox.setFromObject(child);
    if (pillowBox.isEmpty()) return;
    pillowBox.getCenter(pillowMiddle);
    const dx = pillowMiddle.x - frame.head.x;
    const dz = pillowMiddle.z - frame.head.z;
    const away = Math.hypot(dx, dz);
    if (away >= least) return;
    least = away;
    nearest = dx * Math.sin(frame.facing) + dz * Math.cos(frame.facing);
  });
  return nearest;
}

const backFrom = new Vector3();
const backTo = new Vector3();

/**
 * Where "behind his back" starts, in the bed's frame: which side of his
 * line his back is on, and how far out from it his tail is cut.
 */
function behindHim(
  body: Object3D,
  frame: Object3D,
  bones: BedBoneSet | null,
  into: { x: number; side: number },
): void {
  body.updateWorldMatrix(true, false);
  frame.worldToLocal(body.localToWorld(backFrom.set(0, 0, 0)));
  frame.worldToLocal(body.localToWorld(backTo.set(0, 0, 1)));
  /* His front is the way his own +z points; his back is the other side. */
  const side = backTo.x - backFrom.x > 0 ? -1 : 1;
  into.side = side;
  if (bones === null) {
    into.x = 10 * side;
    return;
  }
  frame.worldToLocal(bones.hips.getWorldPosition(backTo));
  into.x = backTo.x + REST.bed.tailCutM * side;
}

interface BedBoneSet {
  readonly hips: Object3D;
  readonly chest: Object3D;
  readonly head: Object3D;
  readonly crown: Object3D;
  readonly knees: readonly Object3D[];
  readonly ankles: readonly Object3D[];
  readonly thighs: readonly Object3D[];
}

function findBedBones(root: Object3D): BedBoneSet | null {
  const bone = (name: string): Object3D | undefined => findBone(root, `mixamorig:${name}`);
  const hips = bone('Hips');
  const chest = bone('Spine2');
  const head = bone('Head');
  if (!hips || !chest || !head) return null;
  const present = (list: readonly (Object3D | undefined)[]): Object3D[] =>
    list.filter((found): found is Object3D => found !== undefined);
  return {
    hips,
    chest,
    head,
    crown: bone('HeadTop_End') ?? head,
    knees: present([bone('LeftLeg'), bone('RightLeg')]),
    ankles: present([bone('LeftFoot'), bone('RightFoot')]),
    thighs: present([bone('LeftUpLeg'), bone('RightUpLeg')]),
  };
}

/** The middle of his head, as a share of the way from the base of his skull to the tip of the head bone. */
const HEAD_MIDDLE = 0.65;

const bonePoints = {
  hips: new Vector3(),
  chest: new Vector3(),
  head: new Vector3(),
  crown: new Vector3(),
  knees: [new Vector3(), new Vector3()],
  ankles: [new Vector3(), new Vector3()],
};

/** Where those bones are drawn, in `room`'s own frame. World matrices must be current. */
function readBedBones(
  bones: BedBoneSet,
  room: Object3D,
): { hips: Point; chest: Point; head: Point; knees: Point[]; ankles: Point[] } {
  const at = (bone: Object3D, into: Vector3): Vector3 =>
    room.worldToLocal(bone.getWorldPosition(into));
  at(bones.crown, bonePoints.crown);
  return {
    hips: at(bones.hips, bonePoints.hips),
    chest: at(bones.chest, bonePoints.chest),
    head: at(bones.head, bonePoints.head).lerp(bonePoints.crown, HEAD_MIDDLE),
    knees: bones.knees.map((bone, i) => at(bone, bonePoints.knees[i] ?? new Vector3())),
    ankles: bones.ankles.map((bone, i) => at(bone, bonePoints.ankles[i] ?? new Vector3())),
  };
}

const spotAt = new Vector3();
const spotTo = new Vector3();
const LOOK_AHEAD = { yaw: 0, pitch: 0 } as const;

const ARMS = new WeakMap<object, readonly Arm[]>();

/** The arms of the body `bones` were found on, looked for once a body. */
function armsOf(bones: object, him: Object3D): readonly Arm[] {
  const known = ARMS.get(bones);
  if (known !== undefined) return known;
  const found = findArms((name) => him.getObjectByName(name.replace(':', '')));
  ARMS.set(bones, found);
  return found;
}

/** Where in the world his paws go round what he carries, written into `out`; null with his arms empty. */
function pawsRound(
  load: Load | undefined,
  lean: Group | null,
  out: readonly [Vector3, Vector3],
): readonly [Vector3, Vector3] | null {
  const at = load?.current ?? null;
  const him = lean?.parent ?? null;
  if (at === null || him === null) return null;
  him.updateWorldMatrix(true, false);
  out[0].copy(at[0]).applyMatrix4(him.matrixWorld);
  out[1].copy(at[1]).applyMatrix4(him.matrixWorld);
  return out;
}

/** Only standing there, with nothing in his arms or under them: his shoulders may follow a look. */
function onlyStanding(clip: string, motion: Motion): boolean {
  const { rest, grip, action } = motion;
  return (
    (clip === 'idle' || isStandClip(clip)) &&
    (rest ?? null) === null &&
    (grip ?? null) === null &&
    action === null
  );
}

/** A clip of standing or sitting there, in which his head has nothing of its own to do. */
function facesAhead(clip: string): boolean {
  if ((HEAD_ACTS as readonly string[]).includes(clip)) return false;
  if ((HEAD_AHEAD.except as readonly string[]).includes(clip)) return false;
  return (
    clip === 'idle' ||
    isStandClip(clip) ||
    clip === 'talk' ||
    clip === 'listen' ||
    (isAuthoredClip(clip) && AUTHORED_CLIP_DEFS[clip].seat === true)
  );
}

/** A seat he steps up to and sits down on: not a car's, and not one his legs lie out along. */
function staysOnFeet(seat: RestFrame): boolean {
  return seat.pose === 'sit' && seat.exact !== true && seat.front !== 'along';
}

/** How far ahead of him his feet are on a seat: past its front edge. */
function feetAhead({ front = REST.seat.frontM }: RestFrame): number {
  return front === 'along' ? 0 : front + REST.seat.cut.kneeM;
}

/** The floor he stands on, in the world: his own group's zero, `ahead` of him the way he faces. */
function worldFloor(group: Object3D, ahead = 0, facing = 0): number {
  if (group.parent === null) return 0;
  /* Under him, not at the room's own origin: a train rolls and a plane climbs, and that is a long way off. */
  group.parent.updateWorldMatrix(true, false);
  atRoot.set(
    group.position.x + Math.sin(facing) * ahead,
    0,
    group.position.z + Math.cos(facing) * ahead,
  );
  return group.parent.localToWorld(atRoot).y;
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
  /**
   * He belongs to the place: he is there when its door opens, and if his model
   * comes later, he waits until nobody is looking his way (`ModelBoundary`).
   */
  readonly unseen?: boolean;
  /** His model was asked for after the door had opened, by whoever draws him. */
  readonly late?: boolean;
  /** From how far off he is drawn lighter; the usual distances when left out. */
  readonly bands?: LodBands;
  /** Called once he can be seen, for whoever draws him. */
  readonly onShown?: () => void;
  /** Whether the player would see him come, where a wall can say so. Left out, whether he is in the picture. */
  readonly inSight?: (camera: Camera) => boolean;
  /** Never faded, not the player: a film's actors (`film3/cast.tsx`). */
  readonly framed?: boolean;
}

/** A steady share, 0 to 1, that is each raccoon's own. */
function ownShare(id: string): number {
  let sum = 0;
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 997;
  return sum / 997;
}

export function CharacterRig({
  characterId,
  motion: asked,
  build,
  worn,
  body,
  carrying,
  player = false,
  framed = false,
  makesWay = false,
  unseen = false,
  late = false,
  onShown,
  bands,
  inSight,
}: CharacterRigProps): React.JSX.Element {
  /* The one door every pose comes in by: nobody sits on what is not there. A film places its own. */
  const motion = useMemo(() => (framed ? asked : guarded(asked)), [asked, framed]);
  // The player's model jumps the queue ahead of the crowd's (`perf/playerFirst.ts`).
  useEffect(() => (player ? registerPlayerRig() : undefined), [player]);
  const playerShown = usePlayerShown(player);
  const group = useRef<Group>(null);
  const buildGroup = useRef<Group>(null);
  /** How the body under this rig is drawn for a frame, once there is one. */
  const drawn = useRef<((delta: number) => void) | null>(null);
  const load: Load = useRef(null);
  /** Getting into bed: the clip to show and how far back he is tipped. */
  const lie = useRef<LieDrawing>({
    tip: 0,
    pose: null,
    time: null,
    tuck: 0,
    tail: 0,
    covered: false,
  });
  const moment = useMemo(createBedMoment, []);
  /** The bed he is getting into, kept while the frame and where he came from are the same. */
  const planned = useRef<{ seat: RestFrame; x: number; z: number; plan: BedPlan } | null>(null);
  const bedBones = useRef<BedBoneSet | null>(null);
  /** What the cover is draped over, the bed's own made duvet it stands in for, and the scene to find that in. */
  const draped = useRef<'flat' | 'body' | 'left' | null>(null);
  const madeDuvet = useRef<MadeDuvet | null>(null);
  const madeHidden = useRef(false);
  /** The turned-back fold on the cover, the cover's own shape, and the row the fold was last laid at. */
  const fold = useRef<Mesh>(null);
  const strip = useRef<FoldStrip | null>(null);
  const shapedCover = useRef<DrapeMesh | null>(null);
  const foldAt = useRef(-1);
  /** A new fold for a new drape, in the colour of the duvet's underside. */
  const layStrip = (grid: DrapeGrid, colour: string): void => {
    strip.current = startFold(grid);
    foldAt.current = -1;
    const turned = fold.current;
    if (turned === null) return;
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(strip.current.positions, 3));
    shape.setIndex(new BufferAttribute(strip.current.index, 1));
    turned.geometry.dispose();
    turned.geometry = shape;
    const cloth = turned.material;
    if (cloth instanceof MeshStandardMaterial) cloth.color.set(colour);
  };
  /** How far up a slept-in bed's cover was left, and how far up his own was last frame. */
  const slept = useRef<number | null>(null);
  const coverWas = useRef(1);
  /**
   * The lying frame moved down the bed so his cheek is on the drawn pillow.
   * Found once for a pillow point; the frame itself is new every frame.
   */
  const pillowed = useRef<{ x: number; z: number; ahead: number | null } | null>(null);
  const pillowFrame = useRef<{ from: RestFrame; to: RestFrame } | null>(null);
  const onHisPillow = (frame: RestFrame): RestFrame => {
    if (frame.pose !== 'lie' || frame.covered !== true) return frame;
    if (pillowFrame.current?.from === frame) return pillowFrame.current.to;
    const was = pillowed.current;
    const found =
      was !== null && was.x === frame.head.x && was.z === frame.head.z
        ? was
        : { x: frame.head.x, z: frame.head.z, ahead: drawnPillowAhead(scene, frame) };
    pillowed.current = found;
    const to = onDrawnPillow(frame, found.ahead);
    pillowFrame.current = { from: frame, to };
    return to;
  };
  /** His glasses, off in bed: the mesh they are part of, wearing the body without them. */
  const glasses = useRef<{ mesh: Mesh; whole: BufferGeometry } | null>(null);
  const glassesOn = (): void => {
    const off = glasses.current;
    if (off === null) return;
    off.mesh.geometry = off.whole;
    glasses.current = null;
  };
  useEffect(() => glassesOn, []);
  /** Where behind his back starts, this frame. */
  const behind = useMemo(() => ({ x: 0, side: 1 }), []);
  const scene = useThree((state) => state.scene);
  /** Whether he has been read since he fell still, and how far up him the cover is drawn. */
  const readAsleep = useRef(false);
  const coverUp = useRef(0);
  /** His two feet on the way round to the bedside, and how far in he was last frame. */
  const feet = useMemo(() => [createFoot(), createFoot()] as const, []);
  const lastIn = useRef(0);
  /** The leg bones as the clip left them, to put back before the next frame's clip. */
  const legsWere = useRef<{ bone: Object3D; turn: Quaternion }[]>([]);
  useFrame(() => {
    for (const { bone, turn } of legsWere.current) bone.quaternion.copy(turn);
    legsWere.current.length = 0;
  }, -1);
  /** Puts his feet where `steps` has them, `stepping` of the way from where the clip and the seat do. */
  const stepRound = (
    bones: BedBoneSet,
    room: Object3D,
    root: Object3D,
    k: number,
    firstFoot: number,
    steps: { readonly first: readonly StepWindow[]; readonly second: readonly StepWindow[] },
    stepping: number,
  ): void => {
    root.updateMatrixWorld(true);
    (buildGroup.current ?? root).getWorldQuaternion(bodyTurn);
    bodyAhead.set(0, 0, 1).applyQuaternion(bodyTurn);
    for (let i = 0; i < 2; i += 1) {
      const thigh = bones.thighs[i];
      const shin = bones.knees[i];
      const ankle = bones.ankles[i];
      const foot = feet[i];
      if (!thigh || !shin || !ankle || !foot) continue;
      room.worldToLocal(ankle.getWorldPosition(footAt));
      stepFoot(
        foot,
        i === firstFoot ? steps.first : steps.second,
        k,
        lastIn.current,
        footAt,
        footAim,
      );
      footGoal.set(
        MathUtils.lerp(footAt.x, footAim.x, stepping),
        MathUtils.lerp(footAt.y, ankleM.current + footAim.lift * REST.bed.stepLiftM, stepping),
        MathUtils.lerp(footAt.z, footAim.z, stepping),
      );
      room.localToWorld(footGoal);
      legsWere.current.push(
        { bone: thigh, turn: thigh.quaternion.clone() },
        { bone: shin, turn: shin.quaternion.clone() },
      );
      reachFoot(thigh, shin, ankle, footGoal, bodyAhead);
    }
  };
  const ontoY = useRef(0);
  const farIn = useRef(0);
  /**
   * Puts his hip bone where the seat holds it and his feet where he planted
   * them. His own body calls it once his clip is on his bones (`GlbRig`): it
   * joins the frame loop when its model arrives, after this rig, and a clip
   * written later would undo it.
   */
  const landHim = (): void => {
    const g = group.current;
    const bones = bedBones.current;
    const room = g?.parent ?? null;
    if (!g || bones === null || room === null) return;
    const k = farIn.current;
    g.updateMatrixWorld(true);
    const read = readBedBones(bones, room);
    if (k < 0.02 || ankleM.current === 0) {
      const low = Math.min(...read.ankles.map((ankle) => ankle.y)) - g.position.y;
      if (k < 0.02) standHip.current = read.hips.y - g.position.y;
      ankleM.current = k < 0.02 ? low : REST.bed.footM * 2 * scale[1];
    }
    const stoodAt = standHip.current > 0 ? standHip.current : STAND_HIP_M * scale[1];
    const hipY = MathUtils.lerp(stoodAt, ontoY.current, sitting.drop) - sitting.under;
    g.position.x += sitting.x - read.hips.x;
    g.position.y += hipY - read.hips.y;
    g.position.z += sitting.z - read.hips.z;
    if (sitting.planted > 0) stepRound(bones, room, g, k, 0, SIT_STEPS, sitting.planted);
    else for (const foot of feet) foot.down = false;
    lastIn.current = k;
    pressOn(bones, room);
    shadeFeet(bones, g);
  };
  /** The soft shadow on the floor under feet that do not reach it. */
  const hung = useRef<Mesh>(null);
  const hungMap = useMemo(softDisc, []);
  const lipAt = useMemo(() => new Vector3(), []);
  const tableAt = useMemo(() => new Vector3(), []);
  const shadeFeet = (bones: BedBoneSet, body: Object3D): void => {
    const shadow = hung.current;
    const [left, right] = bones.ankles;
    if (shadow === null || !left || !right) return;
    const { shadow: how } = REST.seat.feet;
    shadow.visible = sit.current.hang > 0.01;
    if (!shadow.visible) return;
    body.updateMatrixWorld(true);
    left.getWorldPosition(spotAt).lerp(right.getWorldPosition(spotTo), 0.5);
    spotAt.y = sit.current.floorY + how.overM;
    body.worldToLocal(spotAt);
    shadow.position.set(spotAt.x, spotAt.y, spotAt.z + how.aheadM);
    if (shadow.material instanceof MeshBasicMaterial)
      shadow.material.opacity = how.opacity * sit.current.hang;
  };
  /** The seat he is on, for what of it gives; and where on it he presses. */
  const pressed = useRef<SeatPlan | null>(null);
  const spots = useMemo(() => createSpots(5), []);
  /** Tells the upholstery where he is on it (`seatDent.ts`). */
  const pressOn = (bones: BedBoneSet, room: Object3D): void => {
    const plan = pressed.current;
    const { load } = sitting;
    if (plan === null || plan.softY === null || load <= 0) {
      leaveSeat(spots);
      return;
    }
    const { dent } = REST.seat;
    const top = room.localToWorld(spotAt.set(0, plan.softY, 0)).y;
    const [hips, left, right, back, paw] = spots;
    if (!hips || !left || !right || !back || !paw) return;
    bones.hips.getWorldPosition(spotAt);
    Object.assign(hips, { x: spotAt.x, y: top, z: spotAt.z }, dent.hips);
    hips.depth = dent.hips.depth * load + sitting.under;
    [left, right].forEach((spot, i) => {
      const thigh = bones.thighs[i];
      const knee = bones.knees[i];
      if (!thigh || !knee) return;
      thigh.getWorldPosition(spotAt).lerp(knee.getWorldPosition(spotTo), 0.5);
      Object.assign(spot, { x: spotAt.x, y: top, z: spotAt.z }, dent.thigh);
      spot.depth *= load;
      spot.shade *= load;
    });
    hips.shade *= load;
    if (plan.backAt === null) back.depth = back.shade = 0;
    else {
      room.localToWorld(spotAt.set(plan.backAt.x, plan.backAt.y, plan.backAt.z));
      Object.assign(back, { x: spotAt.x, y: spotAt.y, z: spotAt.z }, dent.back);
      const leant = Math.min(1, sitting.lean);
      back.depth *= leant;
      back.shade *= leant;
    }
    const down = sit.current.paw;
    if (down === null) paw.depth = paw.shade = 0;
    else Object.assign(paw, { x: down.x, y: top, z: down.z }, dent.paw);
    pressSeat(spots, spots);
  };
  /** He is on no seat: nothing holds him there and it comes back up. */
  const offSeat = (): void => {
    sit.current.land = null;
    sit.current.look = null;
    sit.current.paws = null;
    sit.current.lip = null;
    if (hung.current) hung.current.visible = false;
    if (pressed.current === null) return;
    pressed.current = null;
    leaveSeat(spots);
  };
  useEffect(() => () => leaveSeat(spots), [spots]);
  /** Seconds his bones have been there to read. */
  const bodyFor = useRef(0);
  /** His ankle over his sole, read while he still stands. */
  const ankleM = useRef(0);
  /** His hip bone over his soles, read then too; and where the seat has him this frame. */
  const standHip = useRef(0);
  const sitting = useMemo(createSeatMoment, []);
  /** How far his body slopes from his propped head down to his hips, once lying. */
  const slope = useRef<number>(REST.bed.slopeGuess);
  /** And how far he is turned, seen from above, to lie straight down it. */
  const skew = useRef(0);
  const bedRest = useMemo<BedRest>(() => ({ slope: 0, skew: 0 }), []);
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
  /** The same as the sim has it, before it is fitted to a height: a staged sit is fitted by his bones. */
  const seatAsIs = useRef<RestFrame | null>(null);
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
  /* Gone with a bed's duvet turned back: the bed is made again. */
  useEffect(
    () => () => {
      for (const node of madeDuvet.current?.nodes ?? []) node.visible = true;
    },
    [],
  );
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
  const sit = useRef<SitDrawing>({
    weight: 0,
    floorY: 0,
    ankleM: 0.1,
    hip: null,
    recline: 0,
    lap: 0,
    look: null,
    paws: null,
    paw: null,
    lip: null,
    lipSoft: false,
    hang: 0,
    land: null,
  });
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
    drawn.current?.(delta);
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
    spot.y = stand.current.level + (g.parent?.matrixWorld.elements[13] ?? 0);
    spot.resting = wanted !== null;
    spot.knocking = here.clip === 'door-knock';
    // The anchor is held after the raccoon lets go of it, so getting up is
    // the settle run backwards from where it was sitting rather than a cut
    // back to the floor.
    const heightM = CHARACTER_HEIGHT_M * scale[1];
    if (wanted) {
      anchor.current = onHisPillow(fitRestFrame(wanted, heightM));
      seatAsIs.current = wanted;
    }
    const seat = anchor.current;
    const target = wanted === null ? 0 : 1;
    if (born.current) {
      born.current = false;
      if (wanted !== null) settled.current = 1;
    }
    const lying = seat?.pose === 'lie';
    if (lying) {
      /* Staged, so a straight ramp: each beat eases itself (`bedStage.ts`). */
      const seconds = target === 1 ? ACTION_SECONDS.sleep.enter : ACTION_SECONDS.sleep.leave;
      settled.current = MathUtils.clamp(
        settled.current + (target === 1 ? delta : -delta) / seconds,
        0,
        1,
      );
    } else if (seat !== null && staysOnFeet(seat)) {
      /* Staged too (`seatStage.ts`); called away, he is up twice as fast. */
      const { enter, leave, leaveHurried } = ACTION_SECONDS.sit;
      const up = here.speed > MOVEMENT.walkSpeed * 0.2 ? leaveHurried : leave;
      settled.current = MathUtils.clamp(
        settled.current + (target === 1 ? delta / enter : -delta / up),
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
      offSeat();
      settled.current = 0;
      lie.current.tip = 0;
      lie.current.pose = null;
      lie.current.time = null;
      lie.current.tuck = 0;
      lie.current.tail = 0;
      planned.current = null;
      bedBones.current = null;
      bodyFor.current = 0;
      readAsleep.current = false;
      slope.current = REST.bed.slopeGuess;
      skew.current = 0;
      if (tipper) {
        tipper.quaternion.identity();
        tipper.position.set(0, 0, 0);
        tipper.scale.set(scale[0], scale[1], scale[2]);
      }
      if (madeDuvet.current !== null) {
        /* Up and away: the cover stays where he pushed it, on the bed that has no made one now. */
        const bedId = madeDuvet.current.bedId;
        if (
          cover.current &&
          drape.current !== null &&
          shapedCover.current !== null &&
          bedId !== null
        ) {
          leaveSleptIn(
            cover.current,
            fold.current,
            bedId,
            coverWas.current,
            drape.current,
            shapedCover.current,
          );
        } else {
          for (const node of madeDuvet.current.nodes) node.visible = true;
        }
        madeDuvet.current = null;
        madeHidden.current = false;
      }
      if (cover.current) cover.current.visible = false;
      if (fold.current) fold.current.visible = false;
      glassesOn();
      slept.current = null;
      coverWas.current = 1;
      strip.current = null;
      shapedCover.current = null;
      draped.current = null;
      drape.current = null;
      if (clipping.current) {
        releaseBedClip(bed);
        clipping.current = false;
      }
      asleepFor.current = 0;
      g.position.set(stood.x, standY, stood.z);
      g.rotation.y = here.facing;
    } else if (lying) {
      /* From where he is drawn standing, which another body passing may have moved a little off where he is. */
      const from = { x: stood.x, z: stood.z, facing: here.facing };
      const was = planned.current;
      const plan =
        was !== null && was.seat === seat && was.x === here.x && was.z === here.z
          ? was.plan
          : /* On it he keeps his side: nudged over its middle line by a passer-by, he rolled over. */
            bedPlan(
              seat,
              from,
              heightM,
              target === 1 && was !== null && sameBed(was.seat, seat) ? was.plan.side : undefined,
            );
      planned.current = { seat, x: here.x, z: here.z, plan };
      bedMoment(plan, from, k, moment);
      const clips = bedClips(plan.side === 1);
      const asleep = k >= 1 && target === 1;
      lie.current.tip = moment.lying;
      lie.current.tuck = MathUtils.smoothstep(k, 0, BED_BEATS.backed);
      lie.current.tail = moment.lying * moment.lying;
      lie.current.covered = seat.covered === true;
      lie.current.pose = asleep ? clips.asleep : clips.into;
      lie.current.time = asleep ? null : k * BED_IN_SECONDS;
      sit.current.weight = 0;
      offSeat();
      /* The group is the bed's own frame, for the cover; the body moves inside it. */
      g.position.set(plan.anchor.x, plan.anchor.y, plan.anchor.z);
      g.rotation.y = plan.facing;
      if (tipper) {
        if (bedBones.current === null) bedBones.current = findBedBones(tipper);
        const bones = bedBones.current;
        const room = g.parent;
        /* Twice: the slope found on the first pass is stood on by the second. */
        for (let pass = 0; pass < 2; pass += 1) {
          const down = moment.lying * moment.lying;
          tipper.quaternion
            .setFromAxisAngle(UPWARD, skew.current * down)
            .multiply(bedTurn.setFromAxisAngle(ACROSS_BED, slope.current * down))
            .multiply(bedTurn.setFromAxisAngle(UPWARD, -plan.facing))
            .multiply(moment.turn);
          if (bones === null || room === null) break;
          g.updateMatrixWorld(true);
          const read = readBedBones(bones, room);
          if (k < 0.02 || ankleM.current === 0) {
            ankleM.current =
              k < 0.02
                ? Math.min(...read.ankles.map((ankle) => ankle.y)) -
                  (plan.anchor.y + tipper.position.y)
                : REST.bed.footM * 2 * scale[1];
          }
          const body = bedBody(seatBody(characterId), scale[0], scale[1], ankleM.current);
          bedShift(plan, moment, read, body, 0, shift, bedRest);
          /* The room's move, in the bed's frame. */
          shift.applyAxisAngle(UPWARD, -plan.facing);
          tipper.position.add(shift);
          if (moment.lying < 0.98) break;
          slope.current = MathUtils.clamp(
            slope.current + bedRest.slope * REST.bed.slopeGain,
            0,
            REST.bed.slopeMost,
          );
          skew.current = MathUtils.clamp(
            skew.current + bedRest.skew * REST.bed.slopeGain,
            -REST.bed.skewMost,
            REST.bed.skewMost,
          );
        }
        /*
         * His feet, round to the bedside: each planted where it was put, or
         * stepping to where his body now wants it (`footPlant.ts`).
         */
        const stepping =
          1 - MathUtils.smoothstep(k, BED_BEATS.crouched, BED_BEATS.crouched + BED_STEPS.liftOff);
        if (bones !== null && room !== null && stepping > 0 && bones.thighs.length === 2) {
          stepRound(bones, room, g, k, plan.side === 1 ? 0 : 1, BED_STEPS, stepping);
        } else {
          for (const foot of feet) foot.down = false;
          /* On the bed his legs lie on it: turned up out of the mattress where the clip has them in it. */
          if (bones !== null && room !== null && moment.legsUp > 0) {
            g.updateMatrixWorld(true);
            const top = room.localToWorld(footGoal.set(0, plan.mattressY - REST.bed.sinkM, 0)).y;
            const bare = seat.covered === true ? null : REST.bed.bare;
            for (let i = 0; i < 2; i += 1) {
              const thigh = bones.thighs[i];
              const knee = bones.knees[i];
              const ankle = bones.ankles[i];
              if (!thigh || !knee || !ankle) continue;
              restLegOn(
                thigh,
                knee,
                ankle,
                top,
                (bare ?? REST.bed).kneeM * scale[1],
                (bare ?? REST.bed).footM * scale[1],
                moment.legsUp,
                legsWere.current,
              );
            }
            /* And his arms: the one under him went into the front of the cushion. */
            if (bare !== null && tipper !== null) {
              for (const { upper, fore, hand } of armsOf(bones, tipper)) {
                restLegOn(
                  upper,
                  fore,
                  hand,
                  top,
                  bare.elbowM * scale[1],
                  bare.wristM * scale[1],
                  moment.legsUp,
                  legsWere.current,
                );
              }
            }
          }
        }
        lastIn.current = k;
        if (bones === null || room === null) {
          /* No body yet: his shadow waits where the held point will be. */
          tipper.position
            .set(
              moment.x - plan.anchor.x,
              -plan.anchor.y * (1 - moment.lift),
              moment.z - plan.anchor.z,
            )
            .applyAxisAngle(UPWARD, -plan.facing);
        }
      }
      /*
       * Asleep: a slow breath lifts his side, and the cover rises and falls
       * with it. His head is kept its own size.
       */
      asleepFor.current += delta;
      const flat = MathUtils.smoothstep(k, BED_BEATS.over, 1);
      const breath =
        flat * 0.5 * (1 - Math.cos((asleepFor.current * 2 * Math.PI) / REST.breathSeconds));
      const wide = 1 + REST.breathRise * breath;
      const deep = 1 + REST.breathDepth * breath;
      if (tipper) tipper.scale.set(scale[0] * wide, scale[1], scale[2] * deep);
      /* `applyYoung` has set it afresh this frame. */
      if (bedBones.current !== null) {
        bedBones.current.head.scale.x /= wide;
        bedBones.current.head.scale.z /= deep;
      }
      /*
       * The duvet is the bed's own. Made, it is the bed's (`BED_NODE`). As he
       * backs up to the bed it is turned back to the foot, and from then on it
       * is drawn here: flat while he gets in, draped over the body he is once
       * he is down and drawn up to his chest with his paw. Getting up it goes
       * back the same way and the bed is made again.
       */
      const sheet = cover.current;
      if (sheet && tipper) {
        /*
         * Not until his model has finished arriving: a late model fades in on
         * see-through copies of its materials (`ModelBoundary`), and a cut
         * taken from those drew him invisible under the cover.
         */
        if (bedBones.current !== null) bodyFor.current += delta;
        const arrived = bodyFor.current > BODY_ARRIVED_S;
        /* Getting up, it is not put away: it lies where he left it until he is gone. */
        const leaving = target === 0;
        /*
         * Nobody sleeps in his glasses: they come off as he leans down from
         * the edge of the bed and go back on when he sits up there again.
         */
        if (seat.covered === true && k > BED_BEATS.sat) {
          if (glasses.current === null) {
            const his = glassesOf(tipper, characterId);
            if (his !== null) {
              his.mesh.geometry = his.bare;
              glasses.current = { mesh: his.mesh, whole: his.whole };
            }
          }
        } else {
          glassesOn();
        }
        /* Only where there is bedding: on a sofa he lies on top of it, all of him drawn. */
        const { on: coverOn, under: down } = coverNow(
          seat.covered === true,
          k,
          leaving,
          drape.current !== null,
          arrived,
        );
        if (!coverOn) {
          drape.current = null;
          draped.current = null;
        } else {
          if (madeDuvet.current === null)
            madeDuvet.current = findMadeDuvet(scene, g, seat.mattress?.across ?? seat.across);
          const look = madeDuvet.current;
          /* A slept-in bed: its cover is his from where it was left, the same cloth. */
          const was = drape.current === null && look.bedId !== null ? takeCover(look.bedId) : null;
          if (was !== null) {
            slept.current = was.up;
            sheet.geometry.dispose();
            sheet.geometry = was.mesh.geometry;
            sheet.position.set(0, was.shaped.origin.y, was.shaped.origin.z);
            drape.current = was.grid;
            shapedCover.current = was.shaped;
            draped.current = 'left';
            dropMaterials(was.mesh);
            layStrip(was.grid, REST.cover.sheetColour);
          }
          const tuning = REST.cover;
          /* A new body (the model in place of the capsule) starts the reads again. */
          const size = bodyVertexCount(tipper);
          const changed = size !== bodySize.current;
          /* Once he is still, read him again from nothing: where his paw went pulling it up is not him. */
          const still = asleep && !readAsleep.current;
          if (still) {
            readAsleep.current = true;
            reads.current = [];
            readFor.current = 0;
            nextRead.current = 0;
          }
          const first = down && draped.current !== 'body';
          const again =
            down &&
            (first ||
              changed ||
              still ||
              (readFor.current < REST.cover.readSeconds && readFor.current >= nextRead.current));
          if (drape.current === null || again) {
            if (again) {
              g.updateMatrixWorld(true);
              behindHim(tipper, g, bedBones.current, behind);
              const points = dropBeyond(readBody(tipper, g), behind.x, behind.side);
              if (first) readFor.current = 0;
              if (first || changed || still) {
                reads.current = [points];
                bodySize.current = size;
                readFor.current = Math.min(readFor.current, 0.8);
              } else {
                reads.current.push(points);
              }
              nextRead.current = readFor.current + 0.5;
            }
            /* Until he is down there is nobody under it: it lies flat. */
            drape.current = startDrape(again ? joinReads(reads.current) : NOBODY, heightM, tuning, {
              mattressY: seat.origin.y - REST.lieLift - g.position.y,
              across: look.across,
              foot: look.foot ?? plan.foot,
            });
            draped.current = again ? 'body' : 'flat';
            const shaped = drapeMesh(drape.current, tuning);
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new BufferAttribute(shaped.positions, 3));
            geometry.setAttribute('color', new BufferAttribute(shaped.colours, 3));
            geometry.setIndex(new BufferAttribute(shaped.index, 1));
            geometry.computeVertexNormals();
            sheet.geometry.dispose();
            sheet.geometry = geometry;
            sheet.position.set(0, shaped.origin.y, shaped.origin.z);
            shapedCover.current = shaped;
            layStrip(drape.current, tuning.sheetColour);
          }
        }
        if (draped.current === 'body') readFor.current += delta;
        const laid = drape.current;
        sheet.visible = laid !== null;
        /* One duvet: while this one is drawn, the made one is not. Set when it changes, not every frame. */
        if (madeDuvet.current !== null && madeHidden.current !== (laid !== null)) {
          madeHidden.current = laid !== null;
          for (const node of madeDuvet.current.nodes) node.visible = laid === null;
        }
        /* Nobody under it once his legs are out: what is left of the rise sinks. */
        const rise =
          draped.current === 'body'
            ? MathUtils.lerp(REST.cover.left.rumple, 1, moment.legsUp)
            : draped.current === 'left'
              ? REST.cover.left.rumple
              : 1;
        sheet.scale.set(1, wide * rise, 1);
        if (laid === null && fold.current) fold.current.visible = false;
        if (laid !== null) {
          /* Rows run from the foot: so many of them are up. */
          const rows = laid.nz + 1;
          const perRow = (laid.nx + 1) * 6;
          const span = laid.zFoot - laid.zTop;
          const hipZ = -heightM * (REST.lieHeadShare - REST.bed.hipFromHeadShare);
          const back = MathUtils.clamp((laid.zFoot - REST.bed.turnBackM) / span, 0, 1);
          const hips = MathUtils.clamp((laid.zFoot - hipZ) / span, 0, 1);
          /*
           * Getting up he pushes it right back before he rises, while he is
           * still lying: nothing of him has to come up through it.
           */
          const pulled = leaving ? MathUtils.smoothstep(k, BED_BEATS.over, 0.99) : moment.cover;
          const edge = coverEdge(k, pulled, back, hips, slept.current ?? 1);
          /* Getting up he pushes it down past his hips and no further, and it does not come back up. */
          const up = leaving ? Math.min(coverWas.current, Math.max(edge, back)) : edge;
          coverWas.current = up;
          const upTo = Math.ceil(rows * up);
          sheet.geometry.setDrawRange(0, upTo * perRow);
          coverUp.current = up;
          const turned = fold.current;
          const lay = strip.current;
          const shaped = shapedCover.current;
          if (turned && lay !== null && shaped !== null && upTo !== foldAt.current) {
            foldAt.current = upTo;
            turned.visible = layFold(lay, shaped, laid, REST.cover, upTo, (1 - up) * span);
            const spots = turned.geometry.getAttribute('position');
            if (turned.visible && spots !== undefined) {
              spots.needsUpdate = true;
              turned.geometry.computeVertexNormals();
            }
          }
        }
        /*
         * Under the cloth he is not drawn: the cut follows the duvet up
         * from his feet as it is pulled, and goes when he sits up.
         */
        if (laid !== null && down) {
          clipUnder(tipper, bed);
          clipping.current = true;
          const cut = laid.zFoot - (laid.zFoot - clipLine(laid, REST.cover)) * coverUp.current;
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
      sit.current.floorY =
        seat.front === 'along' ? seat.origin.y + REST.sitSink : (seat.feetM ?? 0);
      sit.current.floorY += worldFloor(g, feetAhead(seat), seat.facing);
      const hip = sit.current.hip;
      if (tipper && bedBones.current === null) bedBones.current = findBedBones(tipper);
      const bones = bedBones.current;
      const room = g.parent;
      if (staysOnFeet(seat) && bones !== null && room !== null) {
        const asIs = seatAsIs.current ?? seat;
        const thigh = bones.thighs[0];
        const shin = bones.knees[0];
        const foot = bones.ankles[0];
        const his = {
          back: seatOfBack(characterId) * scale[1],
          thigh: thigh && shin ? boneLength(thigh, shin) : 0.2,
          shin: (shin && foot ? boneLength(shin, foot) : 0.2) + sit.current.ankleM * scale[1],
        };
        const forward = seatForward(asIs, his);
        const plan = seatPlan(asIs, forward, stood);
        seatMoment(plan, { x: stood.x, z: stood.z, facing: here.facing }, k, sitting);
        const there = k >= 1 && target === 1;
        lie.current.pose = there ? null : 'seat-in';
        lie.current.time = there ? null : k * SIT_IN_CLIP_SECONDS;
        lie.current.tuck = MathUtils.smoothstep(k, 0.06, SIT_BEATS.round);
        sit.current.weight = sitting.bent;
        /* On a chair's rung his feet go up as his legs bend, not all at once. */
        sit.current.floorY += (feetOnM(asIs, his) - (asIs.feetM ?? 0)) * sitting.bent;
        sit.current.lap = sitting.lap;
        sit.current.recline =
          reclineFor(asIs, forward, seatSpine(characterId), scale[1]) * sitting.lean;
        g.rotation.y = sitting.facing;
        ontoY.current = plan.hipY;
        farIn.current = k;
        const table = tableEdge(asIs, tableAt);
        if (table !== null) room.localToWorld(table.edge);
        sit.current.paws = pawsRest(
          characterId,
          asIs,
          (plan.softY ?? 0) + worldFloor(g),
          scale[1],
          table === null ? null : { topY: table.edge.y, edge: table.edge },
        );
        /* The seat first, over the shoulder it is coming round to; then up, and ahead of him. */
        const round = Math.sign(shortestTurn(here.facing, plan.facing)) || 1;
        sit.current.look =
          target === 0 || k >= SIT_LOOK.ahead
            ? null
            : k < SIT_LOOK.until
              ? { yaw: -round * SIT_LOOK.yaw, pitch: SIT_LOOK.pitch }
              : LOOK_AHEAD;
        pressed.current = plan;
        const lip = seatLip(asIs, lipAt);
        sit.current.lipSoft = plan.softY !== null;
        sit.current.lip = lip === null ? null : room.localToWorld(lip);
        sit.current.land = landHim;
      } else {
        offSeat();
        if (wanted !== null && !exact && hip !== null) seatedAt.current = seatOrigin(wanted, hip);
        const at = seatedAt.current ?? seat.origin;
        g.position.set(
          MathUtils.lerp(stood.x, at.x, k),
          MathUtils.lerp(standY, at.y, k),
          MathUtils.lerp(stood.z, at.z, k),
        );
        g.rotation.y = here.facing + shortestTurn(here.facing, seat.facing) * k;
      }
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
        {/* The part of it turned back towards the foot, doubled over on the rest. */}
        <mesh ref={fold} visible={false} castShadow receiveShadow>
          <meshStandardMaterial roughness={0.95} side={DoubleSide} />
        </mesh>
      </mesh>
      <mesh
        ref={hung}
        name="feet-shadow"
        visible={false}
        rotation-x={-Math.PI / 2}
        scale={[REST.seat.feet.shadow.acrossM, REST.seat.feet.shadow.longM, 1]}
        renderOrder={2}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={hungMap} transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Build scales this wrapper, whose origin is the floor under the feet. */}
      <group ref={buildGroup} scale={scale}>
        <ModelBoundary
          name={model}
          fallback={<StillComing />}
          broken={<StillComing />}
          fade="once open"
          late={late}
          unseen={unseen}
          inSight={inSight}
          onShown={onShown ?? playerShown}
        >
          <GlbRig
            url={model}
            motion={motion}
            characterId={characterId}
            bands={bands}
            measured={body !== undefined}
            young={build?.young === true}
            lie={lie}
            player={player}
            framed={framed}
            sit={sit}
            aside={spot.aside}
            load={load}
            drawn={drawn}
          />
          {/*
            What is in his paws waits for the paws: inside the boundary, so a
            can or a jar never hangs in the air while the body is loading.
          */}
          {carrying === undefined || carrying.length === 0 || !mounted ? null : (
            <CarriedThing root={buildGroup.current} lines={carrying} load={load} />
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
