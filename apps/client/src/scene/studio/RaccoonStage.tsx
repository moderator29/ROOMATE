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

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import {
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
import { WornItems } from '../WornItems.tsx';
import { useFramesUntil } from './useFramesUntil.ts';
import { StudioGround } from './StudioGround.tsx';
import { StageLook } from './stageLook.ts';
import { StudioLights } from './StudioLights.tsx';
import { CALM } from './calm.ts';
import { createHallCues, shuffleAt, type HallCues } from './hallCues.ts';
import { MoveInSet } from './MoveInSet.tsx';
import { StudioSweep } from './StudioSweep.tsx';
import { tuneCharacterMaterials } from './characterMaterial.ts';
import { applyPose, breathAt, findBone, resolvePose, settleAt, weightShiftAt } from './idlePose.ts';

/** The box he keeps an eye on, and where the lens is when he turns back to it. */
const NOTICED = { ...STAGE_HOME.alive.box, for: STAGE_HOME.alive.box.for + 0.5 };
const LENS_AHEAD = 1;

/**
 * Who is standing here while one raccoon gives way to the next. The one who
 * was picked waits for the lamp to go down (`alive.dip.out`); his file is
 * asked for at once, so the wait costs him nothing.
 */
function useHandOver(characterId: CharacterId, eased: boolean): CharacterId {
  const [shown, setShown] = useState(characterId);
  const calm = !eased || CALM;
  useEffect(() => {
    if (calm) {
      setShown(characterId);
      return;
    }
    if (shown === characterId) return;
    const { model } = getCharacter(characterId);
    if (model !== null) useGLTF.preload(model);
    const wait = window.setTimeout(() => {
      setShown(characterId);
    }, STAGE_HOME.alive.dip.out * 1000);
    return () => {
      window.clearTimeout(wait);
    };
  }, [characterId, shown, calm]);
  return calm ? characterId : shown;
}

/** Notes, on the stage's own clock, the moment he is told to go. */
function LeavingCue({
  leaving,
  cues,
}: {
  readonly leaving: boolean;
  readonly cues: HallCues;
}): null {
  const clock = useThree((state) => state.clock);
  useEffect(() => {
    if (!leaving) return;
    cues.leavingAt = clock.elapsedTime;
    cues.landedAt = null;
  }, [leaving, cues, clock]);
  return null;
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

interface ModelProps {
  readonly characterId: CharacterId;
  readonly url: string;
  readonly animated: boolean;
  readonly clip: StageClip;
  readonly turn: { readonly current: StageTurn };
  readonly rock: boolean;
  /** What the raccoon has on, for the wardrobe and the shop's try-on. */
  readonly worn?: Outfit | undefined;
  readonly settle: Settle;
  /** In a built place: what he and the place tell each other. */
  readonly cues?: HallCues | undefined;
  readonly onStats?: ((stats: StageStats) => void) | undefined;
  readonly onSeated?: (() => void) | undefined;
}

function Model({
  characterId,
  url,
  animated,
  clip,
  turn,
  rock,
  worn,
  settle,
  cues,
  onStats,
  onSeated,
}: ModelProps): React.JSX.Element {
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
  useEffect(() => {
    if (dressed) onSeated?.();
  }, [dressed, onSeated]);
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
  const clips = useMemo(
    () => [...gltf.animations, ...authoredClips(gltf.scene, gltf.animations)],
    [gltf.animations, gltf.scene],
  );
  const { actions } = useAnimations(clips, wrapper);
  const atEase = standClipFor(characterId);
  const atRest = clip === 'idle' && (actions[atEase] ?? null) !== null;
  /* In a built place he looks about him: at his box, the meter, whatever just moved. */
  const look = useMemo(() => (cues === undefined ? null : new StageLook(scene)), [cues, scene]);
  const arrival = useMemo(() => arrivalOf(characterId), [characterId]);
  const soles = useMemo(
    () =>
      ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase'].map((name) =>
        findBone(scene, `mixamorig:${name}`),
      ),
    [scene],
  );
  useEffect(
    () => () => {
      if (cues === undefined) return;
      cues.landedAt = null;
      cues.standing = false;
      cues.metering = false;
    },
    [cues],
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
    return () => {
      action.fadeOut(0.2);
    };
  }, [actions, clip, atRest, atEase]);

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
        const enough = frames.current >= SEAT_OVER_FRAMES || frames.current > GIVE_UP_AFTER_FRAMES;
        if (enough && (tallest.current !== null || usable)) {
          applyNormalisation(group, tallest.current ?? n);
          seated.current = true;
          landedAt.current = state.clock.elapsedTime;
          if (cues !== undefined) cues.landedAt = landedAt.current;
          setDressed(true);
        }
      }
      group.visible = seated.current;
      if (!seated.current) return;
    }

    // The character's own stance, laid over the clip the mixer has just run,
    // exactly as the game's rig stands him: taken before, kept after, or on a
    // frame the mixer does not write the turn would go on top of itself.
    // His own standing clip is that stance already, authored facing front.
    const sinceLanded = state.clock.elapsedTime - landedAt.current;
    const beat = cues !== undefined && animated ? beatAt(arrival, sinceLanded) : null;
    /* What he is looking at: his own beats first, then the box that is not just socks. */
    const noticing =
      cues !== undefined &&
      animated &&
      !CALM &&
      shuffleAt(state.clock.elapsedTime - 0.22, NOTICED) > 0;
    const at = beat?.look ?? (noticing ? 'socks' : null);
    const turnBy = beat?.turn ?? (noticing ? 0.8 : 0);
    const spot = at === null ? null : STAGE_HOME.spots[at];
    if (!atRest || look !== null) {
      clipPose.take();
      if (!atRest) applyPose(pose);
      if (look !== null && !CALM) {
        look.apply(spot === null ? 0 : Math.atan2(spot[0], spot[2] + LENS_AHEAD) * turnBy, delta);
      }
      clipPose.keep();
    }
    if (cues !== undefined) {
      cues.metering = beat?.look === 'meter' && arrival.meterRuns === true;
      soles.forEach((sole, i) => {
        const place = cues.feet[i];
        if (sole !== undefined && place !== undefined) sole.getWorldPosition(place);
      });
      cues.standing = true;
    }

    if (face.current !== null && faceDriver.current !== null) {
      // His one reaction on being picked, then his face rests and he looks at you.
      const greets = animated && sinceLanded < STAGE_GREETING_SECONDS;
      const showing =
        cues === undefined
          ? greets
            ? greeting
            : null
          : (beat?.face ?? (noticing ? 'surprised' : null));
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
    const facing = atRest ? 0 : (STAGE_FACING[characterId] ?? 0);
    const target =
      turn.current.dragging || !rock
        ? turn.current.yaw + facing
        : turn.current.yaw + facing + spin * STAGE_SHOW.turntableRadians;
    // On his first frame he takes his angle outright; after that he eases, so
    // a drag turns him smoothly instead of snapping.
    const snap = !aimed.current || !animated;
    aimed.current = true;
    group.rotation.y = snap ? target : MathUtils.damp(group.rotation.y, target, 8, delta);

    const shown = breath.current;
    if (!shown) return;

    // The settle: his ground and shadow come up as he lands.
    const eased = animated
      ? settleAt((state.clock.elapsedTime - landedAt.current) * 1000, STAGE_SHOW.entryMs)
      : 1;
    settle.current = eased;
    // The arrival: he drops onto the stage and his weight settles.
    const entry = STAGE_SHOW.entry;
    const through =
      animated && !CALM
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
  settle,
  cues,
  set,
  place,
}: {
  readonly characterId: CharacterId;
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
        <MoveInSet characterId={characterId} cues={cues} />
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
  /** Stand him in a built place: `home` is the hall of the flat as he moves in. */
  readonly place?: StagePlace | undefined;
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
  place,
}: RaccoonStageProps): React.JSX.Element | null {
  const model = getCharacter(characterId).model;
  // A still card has no settle to play: its ground is there from the first frame.
  const settle = useRef(animated ? 0 : 1);
  const [cues] = useState(createHallCues);
  /* In a built place the lamp dips and the last raccoon goes before the next is here. */
  const shown = useHandOver(characterId, animated && place !== undefined);
  const here = getCharacter(shown).model;
  if (model === null || here === null) return null;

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
      <Studio characterId={shown} settle={settle} cues={cues} set={set} place={place} />
      {/* A new raccoon is a new Model, so he is measured and seated afresh. */}
      {/* His own wait: while a new raccoon's file loads, the set he walks into stays up. */}
      <LeavingCue leaving={shown !== characterId} cues={cues} />
      <Suspense fallback={null}>
        <Model
          key={shown}
          characterId={shown}
          url={here}
          animated={animated}
          clip={clip}
          turn={turn}
          rock={rock}
          worn={worn}
          settle={settle}
          cues={place === undefined ? undefined : cues}
          onStats={onStats}
          onSeated={onSeated}
        />
      </Suspense>
    </Canvas>
  );
}
