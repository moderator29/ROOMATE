/**
 * One raccoon, on a stage, lit as a product shot.
 *
 * This used to live beside the screens as a model viewer: two lights, a grey
 * contact shadow nobody could see, and a flat panel behind. The founder's
 * gate is the character test, so the stage is now a studio — a graded sweep
 * with a centre of light behind the head, a ground that carries a pool and a
 * contact shadow and then falls away into the backdrop, a warm rim that cuts
 * brown fur out of a dark background, and a raccoon who breathes, shifts his
 * weight, turns slowly on the spot and settles in rather than popping.
 *
 * It costs three draw calls more than nothing at all: the model, the ground
 * and the sweep. It renders the scene once — the drei contact shadow it
 * replaces rendered the model a second time into a depth target every frame.
 */

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import {
  AnimationClip,
  BufferAttribute,
  BufferGeometry,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Vector3,
  type Group,
} from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  EXPRESSIONS,
  FACE_RIGS,
  STAGE_GREETING,
  STAGE_GREETING_SECONDS,
  STAGE_HOME,
  type Expression,
  STAGE_FACING,
  arrivalOf,
  beatAt,
  standClipFor,
  STAGE_SHOW,
  getCharacter,
  type CharacterBuild,
  type CharacterId,
  type Outfit,
  type StageAct,
  type StageSet,
} from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
  type Normalisation,
} from '../normaliseCharacter.ts';
import { PauseWhenHidden } from '../../perf/PauseWhenHidden.tsx';
import { useRouter } from '../../state/router.ts';
import { ClipPose } from '../clipPose.ts';
import { authoredClips } from '../clips/authorClips.ts';
import { FaceDriver } from '../face/faceDriver.ts';
import { installFace, type FaceSlots } from '../face/faceMesh.ts';
import { HeldTools, type PlayingClip } from '../HeldTool.tsx';
import type { Motion } from '../motion.ts';
import { WornItems } from '../WornItems.tsx';
import { useFramesUntil } from './useFramesUntil.ts';
import { StudioGround } from './StudioGround.tsx';
import { StageLook } from './stageLook.ts';
import { StudioLights } from './StudioLights.tsx';
import { useCalm } from './calm.ts';
import { askFor, comeIn, gone, openHall, type HallActor } from './hallCast.ts';
import { createHallCues, feetOf, liftFeet, shuffleAt, type HallCues } from './hallCues.ts';
import { PartInTheHall } from './hallPart.ts';
import { MoveInSet } from './MoveInSet.tsx';
import { StudioSweep } from './StudioSweep.tsx';
import { tuneCharacterMaterials } from './characterMaterial.ts';
import { applyPose, breathAt, findBone, resolvePose, settleAt, weightShiftAt } from './idlePose.ts';

/** The box he keeps an eye on, and where the lens is when he turns back to it. */
const NOTICED = { ...STAGE_HOME.alive.box, for: STAGE_HOME.alive.box.for + 0.5 };
const LENS_AHEAD = 1;
/** Between one quiet fetch and the next, so none of them is felt. */
const SOON_AFTER_MS = 250;

/** The clip `armsOf` makes. */
const ARMS_CLIP = 'carry-arms';

/** Only the shoulders, arms and paws of a clip. */
function armsOf(clip: AnimationClip): AnimationClip {
  return new AnimationClip(
    ARMS_CLIP,
    clip.duration,
    clip.tracks.filter((track) => /(Shoulder|Arm|Hand)\w*\./.test(track.name)),
  );
}

/** Frames to let the mixer pose the skeleton before it is measured. */
const SEAT_AFTER_FRAMES = 3;
/**
 * Frames the raccoon is measured over before he is seated.
 *
 * One measurement was a lottery. A skinned bounding box is the pose the
 * mixer happens to have the skeleton in on that frame, and the idle clip
 * crouches and leans: measured mid-crouch the raccoon reads short, and the
 * normalisation then scales him *up* to make him 1.1 m again. That is how
 * the same model came out correctly framed in one canvas and three times
 * life size in the next — the founder's "character showcase" note on
 * 2026-12-09 was this bug, not the camera. Measuring over half a second and
 * keeping the tallest reading takes the clip's crouch out of the answer.
 */
const SEAT_OVER_FRAMES = 18;
const GIVE_UP_AFTER_FRAMES = 90;

/** Shared between the pointer handlers and the render loop. */
export interface StageTurn {
  /** Radians the player has dragged the raccoon round. */
  yaw: number;
  /** True while a finger is down, which stops the turntable. */
  dragging: boolean;
}

/**
 * A clip the stage can be asked to loop.
 *
 * Not every raccoon carries every one: a character a player only meets is
 * generated with four clips rather than ten, because it never runs. The
 * stage ignores a clip the file does not hold, and the character test only
 * offers the ones its tier was made with.
 */
export type StageClip = 'idle' | 'walk' | 'run' | 'lean' | 'stand-use';

/** What the character test prints under the raccoon. */
export interface StageStats {
  readonly triangles: number;
  readonly clips: readonly string[];
}

/**
 * Where the camera stands, worked out from the raccoon's own height.
 *
 * He fills `lens.fill` of the canvas, whatever that canvas is: the field of
 * view is vertical, so a wide landscape panel and a narrow one frame him the
 * same way and only the room either side of him changes.
 */
const LENS = {
  eye: CHARACTER_HEIGHT_M * (STAGE_SHOW.lens.eyeLine + STAGE_SHOW.lens.lift),
  distance:
    CHARACTER_HEIGHT_M /
    STAGE_SHOW.lens.fill /
    (2 * Math.tan(((STAGE_SHOW.lens.fov / 2) * Math.PI) / 180)),
} as const;

/** How finely, and how far, the camera steps back to clear a screen's keys. */
const HEADROOM_STEP = 1.02;
const HEADROOM_STEPS = 40;

/**
 * Keeps the whole raccoon in a canvas of any shape.
 *
 * The lens above frames him by height, which is right for anything wider
 * than he is. A tall narrow canvas — the creator's hero column on a desktop —
 * has less horizontal view than a raccoon with his arms out, so below
 * `minAspect` the camera steps back along its own line until he fits across
 * as well as up.
 */
function Framing({
  headroom = 0,
  footroom = 0,
  onFramed,
}: {
  readonly headroom?: number | undefined;
  readonly footroom?: number | undefined;
  readonly onFramed?: ((topPx: number) => void) | undefined;
}): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    /* What a screen lays over the foot of the stage is not his to stand in. */
    const room = Math.max(1, size.height - footroom);
    const aspect = size.width / room;
    const target = CHARACTER_HEIGHT_M * STAGE_SHOW.lens.eyeLine;
    const crown = new Vector3();
    let back = Math.max(1, STAGE_SHOW.lens.minAspect / aspect) * (size.height / room);
    if (camera instanceof PerspectiveCamera) {
      if (footroom > 0) {
        /* The picture is slid up, not tilted: he stays square to the lens. */
        const slide = (footroom - headroom) / 2;
        camera.setViewOffset(size.width, size.height, 0, slide, size.width, size.height);
      } else camera.clearViewOffset();
    }
    let topPx = 0;
    /*
     * A screen may keep keys over the top of the stage. The camera steps back
     * along its own line until the top of him sits under them (`headroom`,
     * in CSS pixels from the canvas's top edge).
     */
    for (let step = 0; step < HEADROOM_STEPS; step += 1) {
      camera.position.set(0, target + (LENS.eye - target) * back, LENS.distance * back);
      camera.lookAt(0, target, 0);
      camera.updateMatrixWorld();
      crown.set(0, CHARACTER_HEIGHT_M, 0).project(camera);
      topPx = ((1 - crown.y) / 2) * size.height;
      if (topPx >= headroom) break;
      back *= HEADROOM_STEP;
    }
    onFramed?.(topPx);
    /* A still stage drew its frame before the camera moved. */
    invalidate();
  }, [camera, size.width, size.height, invalidate, headroom, footroom, onFramed]);
  return null;
}

/** How far into the settle the stage is: the ground fades up with the model. */
type Settle = { current: number };

/** A raccoon's part in the hall, and who to tell as he plays it. */
interface HallRole {
  readonly actor: HallActor;
  readonly cues: HallCues;
  /** He is measured and dressed, and waits behind the wall to be sent in. */
  readonly onReady: (key: number) => void;
  /** He has run past the big box, and hides it. */
  readonly onPassBox: () => void;
  /** He is out of sight. */
  readonly onGone: (key: number) => void;
  /** The last bit of business asked of him; a new `key` is a new asking. */
  readonly business?: StageBusiness | undefined;
  /** He is moving in: he gets his boxes and goes out at the door. */
  readonly leaving?: boolean | undefined;
  readonly onLeft?: (() => void) | undefined;
}

/** Something for him to do, once. */
export interface StageBusiness {
  readonly key: number;
  readonly act: StageAct;
}

export interface StageRaccoonProps {
  readonly characterId: CharacterId;
  readonly url: string;
  readonly animated: boolean;
  readonly clip: StageClip;
  readonly turn: { readonly current: StageTurn };
  readonly rock: boolean;
  /** What the raccoon has on, for the wardrobe and the shop's try-on. */
  readonly worn?: Outfit | undefined;
  readonly settle: Settle;
  /** In the hall: the part he has in it, and what he and it tell each other. */
  readonly hall?: HallRole | undefined;
  readonly onStats?: ((stats: StageStats) => void) | undefined;
  readonly onSeated?: (() => void) | undefined;
}

/** The raccoon himself, measured and seated, for any small lit scene to stand somewhere. */
export function StageRaccoon({
  characterId,
  url,
  animated,
  clip,
  turn,
  rock,
  worn,
  settle,
  hall,
  onStats,
  onSeated,
}: StageRaccoonProps): React.JSX.Element {
  const cues = hall?.cues;
  const calm = useCalm();
  const wrapper = useRef<Group>(null);
  const breath = useRef<Group>(null);
  const seat = useRef<Group>(null);
  const seated = useRef(false);
  /* Worn things look their socket up in the rig, which the first render has
   * not built yet. One flag after mount, as the world rig does it. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  /*
   * Clothes wait for the body. The rig is hidden until it has been measured
   * and seated, which on a slow phone is seconds, and the worn things used to
   * hang in the empty pool of light for all of them: a hoodie and a pair of
   * jeans standing up with nobody inside.
   */
  const [dressed, setDressed] = useState(false);
  useFramesUntil(dressed);
  const mine = hall?.actor;
  const actorKey = mine?.key;
  const opens = mine === undefined || mine.first;
  const onReady = hall?.onReady;
  useEffect(() => {
    if (!dressed) return;
    if (opens) onSeated?.();
    else if (actorKey !== undefined) onReady?.(actorKey);
  }, [dressed, opens, actorKey, onReady, onSeated]);
  const told = useRef({ stopped: false, passed: false, gone: false, left: false, act: 0 });
  /* What is in his paws while he does it: a sock, a phone (`HeldTools`). */
  const held = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: null });
  const playing = useRef<PlayingClip>({ name: '', time: 0, duration: 0 });
  const frames = useRef(0);
  /** The tallest reading so far: the raccoon standing, not mid-crouch. */
  const tallest = useRef<Normalisation | null>(null);
  const landedAt = useRef(0);
  /** False until the raccoon has taken his opening angle without easing into it. */
  const aimed = useRef(false);
  const renderer = useThree((state) => state.gl);
  const gltf = useGLTF(url);
  // One copy per mount: three pedestals must not share a skeleton.
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  /*
   * At rest he stands in his own standing clip (`clips/standing.ts`), as in
   * the game: the generated idle holds his arms out from his sides. Built
   * the first time it is played, from the source body.
   */
  const clips = useMemo(() => {
    const all = [...gltf.animations, ...authoredClips(gltf.scene, gltf.animations)];
    const carry = all.find((one) => one.name === 'carry-basket');
    /* For carrying his boxes at a run: the arms of one clip, over the legs of another. */
    return carry === undefined ? all : [...all, armsOf(carry)];
  }, [gltf.animations, gltf.scene]);
  const { actions } = useAnimations(clips, wrapper);
  const atEase = standClipFor(characterId);
  const atRest = clip === 'idle' && (actions[atEase] ?? null) !== null;
  const part = useMemo(
    () => (cues === undefined ? null : new PartInTheHall(characterId, opens)),
    [cues, characterId, opens],
  );
  /* In a built place he looks about him: at his box, the meter, whatever just moved. */
  const look = useMemo(() => (cues === undefined ? null : new StageLook(scene)), [cues, scene]);
  const arrival = useMemo(() => arrivalOf(characterId), [characterId]);
  /* The face he ends his arrival on is the one he keeps for the box of socks: he is not surprised by it. */
  const settled = arrival.beats.at(-1)?.face ?? null;
  const soles = useMemo(
    () =>
      ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase'].map((name) =>
        findBone(scene, `mixamorig:${name}`),
      ),
    [scene],
  );
  const standsAt = mine?.place ?? -1;
  useEffect(
    () => () => {
      if (cues !== undefined && standsAt >= 0) liftFeet(cues, standsAt);
    },
    [cues, standsAt],
  );
  const pose = useMemo(() => resolvePose(scene, characterId, true), [scene, characterId]);
  /* What the clip wrote, kept apart from the stance drawn over it: see `clipPose.ts`. */
  const clipPose = useMemo(() => new ClipPose(scene), [scene]);
  const greeting = useMemo<Expression>(() => {
    const wanted = STAGE_GREETING[characterId];
    return EXPRESSIONS.find((one) => one === wanted) ?? 'wink';
  }, [characterId]);

  /*
   * His face, as the flat draws it: eyes with an iris and a pupil that read
   * through his glasses, brows, and a blink. Without it the stage showed
   * only what the bake holds, which is a pale sliver behind a dark lens.
   */
  const face = useRef<FaceSlots | null>(null);
  const faceDriver = useRef<FaceDriver | null>(null);

  useEffect(() => {
    tuneCharacterMaterials(scene, renderer, characterId);
    /* His long shadow, where the place has a lamp to throw it. */
    scene.traverse((child) => {
      if (child instanceof Mesh) child.castShadow = true;
    });
    const rig = FACE_RIGS[characterId];
    face.current = rig === undefined ? null : installFace(scene, rig, characterId);
    faceDriver.current =
      rig === undefined ? null : new FaceDriver(rig, characterId.length * 2654435761);
    return () => {
      face.current = null;
      faceDriver.current = null;
    };
  }, [scene, renderer, characterId]);

  useEffect(() => {
    const action = atRest ? actions[atEase] : actions[clip];
    if (!action) return;
    /*
     * The first clip is taken outright: he is measured over these frames, and
     * a body still blending out of the pose it was made in is measured, and
     * so stood, at a height that is not his.
     */
    if (seated.current) action.reset().fadeIn(0.2).play();
    else action.reset().play();
    /* In the hall his legs are always turning over; how much of them is seen follows his speed. */
    const legs = part === null ? null : actions['run'];
    legs?.reset().setEffectiveWeight(0).play();
    return () => {
      action.fadeOut(0.2);
      legs?.stop();
    };
  }, [actions, clip, atRest, atEase, part]);

  useEffect(() => {
    if (!onStats) return;
    let triangles = 0;
    scene.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      // `Mesh.geometry` is loosely typed on a traversed node, so the geometry
      // is narrowed the same way the node was.
      const geometry: unknown = child.geometry;
      if (!(geometry instanceof BufferGeometry)) return;
      const index: unknown = geometry.getIndex();
      if (index instanceof BufferAttribute) {
        triangles += index.count / 3;
        return;
      }
      const position: unknown = geometry.getAttribute('position');
      if (position instanceof BufferAttribute) triangles += position.count / 3;
    });
    onStats({ triangles: Math.round(triangles), clips: gltf.animations.map((a) => a.name) });
  }, [scene, gltf.animations, onStats]);

  useFrame((state, delta) => {
    const group = wrapper.current;
    if (!group) return;

    // The files do not honour the model contract, so the raccoon is measured
    // and seated once the mixer has posed it, exactly as the world rig does.
    if (!seated.current) {
      // No raccoon, no shadow: the ground waits for him as well.
      if (animated) settle.current = 0;
      // A still stage draws on demand; it keeps asking until he is seated.
      state.invalidate();
      frames.current += 1;
      if (frames.current >= SEAT_AFTER_FRAMES) {
        const n = measureNormalisation(group, CHARACTER_HEIGHT_M);
        const usable = n.posed && n.measuredHeight > 0.3;
        if (
          usable &&
          (tallest.current === null || n.measuredHeight > tallest.current.measuredHeight)
        )
          tallest.current = n;
        /* His own standing clip holds one height, so in the hall one reading of it is the answer. */
        const over = part !== null && atRest ? SEAT_AFTER_FRAMES : SEAT_OVER_FRAMES;
        const enough = frames.current >= over || frames.current > GIVE_UP_AFTER_FRAMES;
        if (enough && (tallest.current !== null || usable)) {
          applyNormalisation(group, tallest.current ?? n);
          seated.current = true;
          landedAt.current = state.clock.elapsedTime;
          if (cues !== undefined && opens) cues.landedAt = landedAt.current;
          setDressed(true);
        }
      }
      group.visible = seated.current;
      if (!seated.current) return;
    }

    if (part !== null && hall !== undefined) {
      const { actor } = hall;
      /* Ready, dressed and out of sight until he is sent in. */
      group.visible = actor.part !== 'coming';
      if (actor.part === 'coming') return;
      part.play(actor.part, actor.first);
      if (animated) part.step(delta);
      if (hall.leaving === true && actor.part === 'here') part.moveOut();
      const asked = hall.business;
      if (asked !== undefined && asked.key !== told.current.act && part.since !== null) {
        told.current.act = asked.key;
        actions[asked.act.clip]?.reset().play();
        part.perform(asked.act);
      }
      const doing = part.doing();
      const business = doing === null ? null : (actions[doing.clip] ?? null);
      const arms = actions[ARMS_CLIP] ?? null;
      if (arms !== null && !arms.isRunning()) arms.play();
      part.drive(actions[atEase] ?? null, actions['run'] ?? null, business, arms);
      held.current.facing = part.walk.heading;
      playing.current.name = part.acting() > 0.5 ? (doing?.clip ?? '') : '';
      playing.current.time = business?.time ?? 0;
      playing.current.duration = business?.getClip().duration ?? 0;
      if (hall.leaving === true) {
        const { carried } = hall.cues;
        carried.up = part.carrying();
        carried.x = part.walk.x;
        carried.z = part.walk.z;
        carried.heading = part.walk.heading;
        if (part.left() && !told.current.left) {
          told.current.left = true;
          hall.onLeft?.();
        }
      }
      const { x, z } = part.walk;
      seat.current?.position.set(x, 0, z);
      if (actor.part === 'here') hall.cues.unseen = part.since === null && z < STAGE_HOME.wall.z;
      if (actor.part === 'here' && part.since !== null && !told.current.stopped) {
        told.current.stopped = true;
        hall.cues.landedAt = state.clock.elapsedTime;
        if (!opens) onSeated?.();
      }
      if (actor.part === 'going' && x < STAGE_HOME.run.hidesBox && !told.current.passed) {
        told.current.passed = true;
        hall.onPassBox();
      }
      if (actor.part === 'going' && x < STAGE_HOME.run.outAt && !told.current.gone) {
        told.current.gone = true;
        hall.onGone(actor.key);
      }
    }
    /* On his mark, in the hall; anywhere else, always. */
    const standing = part === null || part.since !== null;

    // The character's own stance, laid over the clip the mixer has just run,
    // exactly as the game's rig stands him: taken before, kept after, or on a
    // frame the mixer does not write the turn would go on top of itself.
    // His own standing clip is that stance already, authored facing front.
    const sinceLanded = part?.since ?? state.clock.elapsedTime - landedAt.current;
    const called = cues !== undefined && cues.calledAt !== null && standing;
    const doing = part?.doing() ?? null;
    const free = standing && !called && doing === null;
    const beat = cues !== undefined && animated && free ? beatAt(arrival, sinceLanded) : null;
    /*
     * What he is looking at: the door, the moment somebody else is asked for;
     * else his own beats; else the box that is not just socks.
     */
    const noticing =
      cues !== undefined &&
      animated &&
      !calm &&
      free &&
      shuffleAt(state.clock.elapsedTime - 0.22, NOTICED) > 0;
    const at = called ? 'stairs' : (beat?.look ?? (noticing ? 'socks' : null));
    const turnBy = called ? 0.8 : (beat?.turn ?? (noticing ? 0.8 : 0));
    const spot = at === null ? null : STAGE_HOME.spots[at];
    if (!atRest || look !== null) {
      clipPose.take();
      if (!atRest) applyPose(pose);
      if (look !== null && !calm) {
        look.apply(spot === null ? 0 : Math.atan2(spot[0], spot[2] + LENS_AHEAD) * turnBy, delta);
      }
      clipPose.keep();
    }
    if (cues !== undefined && standsAt >= 0) {
      if (standing) cues.metering = beat?.look === 'meter' && arrival.meterRuns === true;
      const feet = feetOf(cues, standsAt);
      soles.forEach((sole, i) => {
        const foot = feet[i];
        if (sole !== undefined && foot !== undefined) sole.getWorldPosition(foot);
      });
    }

    if (face.current !== null && faceDriver.current !== null) {
      // His one reaction on being picked, then his face rests and he looks at you.
      const greets = animated && sinceLanded < STAGE_GREETING_SECONDS;
      const showing =
        cues === undefined
          ? greets
            ? greeting
            : null
          : (doing?.face ?? beat?.face ?? (noticing ? settled : null));
      /* The eyes get there before the head does. */
      const eyes =
        look === null || spot === null
          ? null
          : {
              x: MathUtils.clamp(
                Math.atan2(spot[0], spot[2] + LENS_AHEAD) * turnBy * 1.4 - look.at(),
                -1,
                1,
              ),
              y: 0,
            };
      faceDriver.current.update(animated ? delta : 0, showing, face.current, eyes);
    }

    // The turntable: a slow rock between two three-quarter views, so the four
    // angle buttons still mean what they say and his face is never away for
    // long. A finger on the stage stops it dead.
    const spin = Math.sin((state.clock.elapsedTime / STAGE_SHOW.turntableSeconds) * Math.PI * 2);
    // Each file was generated facing its own way, so the angle a screen asks
    // for is measured from the raccoon, not from the file.
    const facing = part?.walk.heading ?? (atRest ? 0 : (STAGE_FACING[characterId] ?? 0));
    const target = !standing
      ? facing
      : turn.current.dragging || !rock
        ? turn.current.yaw + facing
        : turn.current.yaw + facing + spin * STAGE_SHOW.turntableRadians;
    // On his first frame he takes his angle outright; after that he eases, so
    // a drag turns him smoothly instead of snapping.
    const snap = !aimed.current || !animated || !standing;
    aimed.current = true;
    group.rotation.y = snap ? target : MathUtils.damp(group.rotation.y, target, 8, delta);

    const shown = breath.current;
    if (!shown) return;

    if (part !== null) {
      settle.current = 1;
      /* He leans into the run and back out of it, and his knees give as he stops. */
      group.rotation.order = 'YXZ';
      group.rotation.x = part.lean + part.crouching() * 0.45;
      const give =
        STAGE_HOME.run.settle.squash * (opens ? 0 : part.settling()) +
        STAGE_HOME.leave.crouch * part.crouching();
      shown.scale.set(1 + give * 0.5, 1 - give, 1 + give * 0.5);
      return;
    }

    // The settle: his ground and shadow come up as he lands.
    const eased = animated
      ? settleAt((state.clock.elapsedTime - landedAt.current) * 1000, STAGE_SHOW.entryMs)
      : 1;
    settle.current = eased;
    // The arrival: he drops onto the stage and his weight settles.
    const entry = STAGE_SHOW.entry;
    const through =
      animated && !calm
        ? MathUtils.clamp(((state.clock.elapsedTime - landedAt.current) * 1000) / entry.ms, 0, 1)
        : 1;
    const fall = Math.min(1, through / entry.land);
    const give = Math.sin(
      Math.PI * MathUtils.clamp((through - entry.land) / (1 - entry.land), 0, 1),
    );
    shown.scale.set(
      1 + entry.squash * 0.5 * give,
      1 - entry.squash * give,
      1 + entry.squash * 0.5 * give,
    );

    /*
     * Breathing, and the weight moving from one foot to the other: for a clip
     * that has neither. His standing clip breathes for itself, and moving the
     * whole of him instead slid his feet and lifted his soles off the floor.
     */
    const clock = animated && !atRest ? state.clock.elapsedTime : 0;
    const shift = weightShiftAt(clock);
    shown.position.y = breathAt(clock) + entry.drop * (1 - fall * fall);
    shown.position.x = shift.x;
    shown.rotation.z = shift.roll;
  });

  return (
    <group ref={seat}>
      <group ref={breath}>
        <primitive ref={wrapper} object={scene} />
      </group>
      {hall === undefined || !dressed ? null : (
        <HeldTools rig={scene} feet={seat} motion={held} playing={playing} />
      )}
      {/*
        The same sockets the flat uses, so the cap the wardrobe shows you is
        the cap that walks around the living room.
      */}
      {worn === undefined || !mounted || !dressed ? null : (
        <WornItems outfit={worn} characterId={characterId} root={seat.current} />
      )}
    </group>
  );
}

/**
 * The sweep belongs to the character test and nowhere else.
 *
 * Everywhere else a raccoon stands on something of its own: the picker's
 * cards, and the title, which now has the flat behind it. A studio sweep
 * there would be a photographer's backdrop hung in the middle of the
 * screen. The ground and the lights travel with him everywhere.
 */
/** A built set behind him, in place of the sweep of light. */
export type StagePlace = 'home';

function Studio({
  characterId,
  boxOf,
  sign,
  settle,
  cues,
  set,
  place,
}: {
  readonly characterId: CharacterId;
  readonly boxOf: CharacterId;
  readonly sign: string;
  readonly settle: Settle;
  readonly cues: HallCues;
  readonly set: StageSet | undefined;
  readonly place: StagePlace | undefined;
}): React.JSX.Element {
  const size = useThree((state) => state.size);
  const route = useRouter((state) => state.route);
  const aspect = size.height > 0 ? size.width / size.height : 1;
  const sweep =
    set !== undefined || (route === 'raccoon' && size.height >= STAGE_SHOW.sweepMinHeight);
  /* A built place stands in for the sweep; his contact shadow stays, the lit pool does not. */
  if (place === 'home') {
    return (
      <>
        <MoveInSet characterId={characterId} boxOf={boxOf} sign={sign} cues={cues} />
        <StudioGround settle={settle} pool={false} cues={cues} />
      </>
    );
  }
  return (
    <>
      <StudioLights />
      {sweep ? <StudioSweep aspect={aspect} set={set} /> : null}
      <StudioGround settle={settle} pool={sweep} set={set} />
    </>
  );
}

export interface RaccoonStageProps {
  readonly characterId: CharacterId;
  /** Play the clip. Every raccoon on Create is alive; this is the seam for
   * turning the two side cards still if a phone ever needs it. */
  readonly animated: boolean;
  /** Which clip loops. Idle everywhere but the character test. */
  readonly clip?: StageClip;
  readonly turn: { readonly current: StageTurn };
  /** The slow turntable rock. Off on the creator, where he faces the player. */
  readonly rock?: boolean;
  /** Taken and not drawn: every raccoon is shown as he was modelled (`buildScale`). */
  readonly build?: CharacterBuild;
  /** What the raccoon has on, by slot. */
  readonly worn?: Outfit | undefined;
  /** Called once the model is in, for the character test's read-out. */
  readonly onStats?: ((stats: StageStats) => void) | undefined;
  /**
   * Called once he is measured, seated and drawn. He is hidden until then,
   * so whatever stands in for him must stay up until this and not `onStats`.
   */
  readonly onSeated?: (() => void) | undefined;
  /**
   * Keys a screen keeps over the top of the stage: the top of him stays this
   * many CSS pixels under the canvas's top edge, at any size.
   */
  readonly headroom?: number | undefined;
  /**
   * What a screen lays over the foot of the stage, in CSS pixels: his feet
   * stay above it, and the floor runs on underneath.
   */
  readonly footroom?: number | undefined;
  /**
   * Where the top of him was framed, in CSS pixels from the canvas's top
   * edge. Pass a stable function: it is called again whenever it changes.
   */
  readonly onFramed?: ((topPx: number) => void) | undefined;
  /**
   * Stand him on one of the interface's two sets (a sweep and a lit floor in
   * the design system's palette). Left out, the canvas is see-through and
   * the screen behind is the backdrop.
   */
  readonly set?: StageSet | undefined;
  /**
   * Who is likely to be asked for next. Their files are fetched quietly once
   * the first raccoon stands, so a tap is answered by somebody coming in and
   * not by a wait.
   */
  readonly soon?: readonly CharacterId[] | undefined;
  /** In the hall: what he is called, on the wall. */
  readonly sign?: string | undefined;
  /** In the hall: something for him to do, once for each new `key`. */
  readonly business?: StageBusiness | undefined;
  /** In the hall: he picks up his boxes and goes out at the door; `onLeft` once he has. */
  readonly leaving?: boolean | undefined;
  readonly onLeft?: (() => void) | undefined;
  /** Stand him in a built place: `home` is the hall of the flat as he moves in. */
  readonly place?: StagePlace | undefined;
}

/** Somebody who is simply here: a still stage, or a player who asked for less motion. */
const standingStill = (id: CharacterId): HallActor => ({
  key: 0,
  id,
  part: 'here',
  place: 0,
  first: true,
});

interface Hall {
  /** Raccoons come and go here. Off, there is one, and he is just here. */
  readonly live: boolean;
  readonly cast: readonly HallActor[];
  readonly here: CharacterId;
  readonly boxOf: CharacterId;
  readonly told: Pick<HallRole, 'onReady' | 'onPassBox' | 'onGone'>;
  /** Sends in whoever is waiting, if he is ready. */
  readonly call: (unseen: boolean) => boolean;
}

/** Who is in the hall, kept in step with who has been picked. */
function useHall(
  characterId: CharacterId,
  cues: HallCues,
  live: boolean,
  onSeated: (() => void) | undefined,
): Hall {
  const [cast, setCast] = useState(() => openHall(characterId));
  const [boxOf, setBoxOf] = useState(characterId);
  const ready = useRef(new Set<number>());
  const here = cast.find((actor) => actor.part === 'here')?.id ?? characterId;
  const hereNow = useRef(here);
  hereNow.current = here;

  useEffect(() => {
    if (!live) return;
    setCast((now) => askFor(now, characterId));
    /* Tapped back to the one who never left: he is already on his mark. */
    if (hereNow.current === characterId && cues.landedAt !== null) onSeated?.();
  }, [characterId, live, cues, onSeated]);

  const told = useMemo(
    () => ({
      onReady: (key: number) => {
        ready.current.add(key);
      },
      onPassBox: () => {
        setBoxOf(hereNow.current);
      },
      onGone: (key: number) => {
        setCast((now) => gone(now, key));
      },
    }),
    [],
  );
  const coming = cast.find((actor) => actor.part === 'coming');
  const call = (unseen: boolean): boolean => {
    if (coming === undefined || !ready.current.delete(coming.key)) return false;
    setCast((now) => comeIn(now, coming.key, unseen));
    /* Nobody will run past the box to hide the change. */
    if (unseen) setBoxOf(coming.id);
    return true;
  };
  return {
    live,
    cast,
    here: live ? here : characterId,
    boxOf: live ? boxOf : characterId,
    told,
    call,
  };
}

/**
 * Says when the next one comes in: as soon as he is ready, but no sooner
 * after the last than `between`, so a thumb run along the tray does not pour
 * raccoons through the door.
 */
function HallCaller({ hall, cues }: { readonly hall: Hall; readonly cues: HallCues }): null {
  const last = useRef(Number.NEGATIVE_INFINITY);
  const waiting = hall.cast.some((actor) => actor.part === 'coming');
  useFrame(({ clock }) => {
    cues.calledAt = waiting ? (cues.calledAt ?? clock.elapsedTime) : null;
    if (!waiting || clock.elapsedTime - last.current < STAGE_HOME.run.between) return;
    if (!hall.call(cues.unseen)) return;
    last.current = clock.elapsedTime;
    cues.landedAt = null;
    cues.metering = false;
  });
  return null;
}

/** One raccoon on a transparent canvas, sized by its container. */
export function RaccoonStage({
  characterId,
  animated,
  clip = 'idle',
  turn,
  rock = true,
  worn,
  onStats,
  onSeated,
  headroom,
  footroom,
  onFramed,
  set,
  soon,
  sign = '',
  business,
  leaving,
  onLeft,
  place,
}: RaccoonStageProps): React.JSX.Element | null {
  const model = getCharacter(characterId).model;
  // A still card has no settle to play: its ground is there from the first frame.
  const settle = useRef(animated ? 0 : 1);
  const [cues] = useState(createHallCues);
  const calm = useCalm();
  const [stood, setStood] = useState(false);
  const landed = useCallback(() => {
    setStood(true);
    onSeated?.();
  }, [onSeated]);
  const hall = useHall(characterId, cues, place !== undefined && animated && !calm, landed);
  useEffect(() => {
    if (!stood || soon === undefined) return;
    const waits = soon.map((id, i) =>
      window.setTimeout(
        () => {
          const url = getCharacter(id).model;
          if (url !== null) useGLTF.preload(url);
        },
        SOON_AFTER_MS * (i + 1),
      ),
    );
    return () => {
      for (const wait of waits) window.clearTimeout(wait);
    };
  }, [stood, soon]);
  if (model === null) return null;

  const shared = { animated, clip, turn, rock, worn, settle, onStats, onSeated: landed };
  return (
    <Canvas
      camera={{ position: [0, LENS.eye, LENS.distance], fov: STAGE_SHOW.lens.fov }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      /* Only a built place has a lamp that casts: elsewhere there is no shadow pass at all. */
      shadows={place === undefined ? false : { type: PCFShadowMap }}
      flat
      frameloop={animated ? 'always' : 'demand'}
      onCreated={({ camera }) => {
        camera.lookAt(0, CHARACTER_HEIGHT_M * STAGE_SHOW.lens.eyeLine, 0);
      }}
    >
      <PauseWhenHidden resting={animated ? 'always' : 'demand'} />
      <Framing headroom={headroom} footroom={footroom} onFramed={onFramed} />
      <Studio
        characterId={hall.here}
        boxOf={hall.boxOf}
        sign={sign}
        settle={settle}
        cues={cues}
        set={set}
        place={place}
      />
      {/* A new raccoon is a new one here too, so he is measured and seated afresh. */}
      {/* His own wait: while a new raccoon's file loads, the set he walks into stays up. */}
      {hall.live ? <HallCaller hall={hall} cues={cues} /> : null}
      {hall.live ? (
        hall.cast.map((actor) => {
          const url = getCharacter(actor.id).model;
          return url === null ? null : (
            <Suspense key={actor.key} fallback={null}>
              <StageRaccoon
                {...shared}
                characterId={actor.id}
                url={url}
                hall={{ actor, cues, business, leaving, onLeft, ...hall.told }}
              />
            </Suspense>
          );
        })
      ) : (
        <Suspense fallback={null}>
          <StageRaccoon
            {...shared}
            key={characterId}
            characterId={characterId}
            url={model}
            hall={
              place === undefined
                ? undefined
                : { actor: standingStill(characterId), cues, ...hall.told }
            }
          />
        </Suspense>
      )}
    </Canvas>
  );
}
