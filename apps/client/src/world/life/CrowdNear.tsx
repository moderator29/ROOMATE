/**
 * One of the nearest few people on the street, drawn as their full model.
 *
 * The same pipeline as the player's own raccoon (`scene/CharacterRig.tsx`):
 * the file through `useGLTF`, a skeleton of its own through
 * `SkeletonUtils.clone`, the same clips blended by the same rule at the same
 * pace, the same spine stabiliser, and the same life layer on top
 * (`scene/motionLife.ts`) — one way of moving for everybody in the game,
 * the townsfolk included: they are built on the same rig with the same
 * ten clips, so nothing here branches on species.
 *
 * The slot it draws is chosen every frame by `Crowd.tsx`. It says it is
 * ready only once its model is posed, and until then the far flipbook goes
 * on drawing that person, so nobody blinks out while a file loads.
 */

import { use, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  AnimationMixer,
  type Color,
  MathUtils,
  Mesh,
  MeshLambertMaterial,
  type AnimationAction,
  type Group,
  type Material,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  BODY_FEEL,
  CROWD,
  CROWD_LOD_BANDS,
  CROWD_LOD_WORTH_FETCHING,
  FACE_RIGS,
  GATE_TIER,
  MOVEMENT,
  LOOK_SCALE,
  PASTIMES,
  REST,
  STAGE_FACING,
  TALK_FEEL,
  type CrowdModelId,
} from '@roomate/content';
import type { CrowdActivity, Pastime, TalkAct } from '@roomate/sim';
import { applyPose, findBone, resolvePose } from '../../scene/studio/idlePose.ts';
import { gaitForSpeed, poseGait, type Pose } from '../../scene/gait.ts';
import {
  applyLife,
  applySit,
  createLifeState,
  resolveLifeRig,
  type LifeRig,
} from '../../scene/motionLife.ts';
import { applyFade, playCameraLive, solidity } from '../../scene/nearFade.ts';
import { ClipPose } from '../../scene/clipPose.ts';
import { bendLegs, findLegs, type Sole } from '../../scene/seatedLegs.ts';
import { solesAt } from './perch.ts';
import { applyYoung, resolveYoungRig } from '../../scene/youngBody.ts';
import { measureModel, nearMap } from './crowdBake.ts';
import { hashUnit, nearUrl } from './crowdCasting.ts';
import { useCharacterLods } from '../../perf/characterLod.ts';
import { bodyReady } from '../../scene/bodyReady.ts';
import { FurDriver, installFur, type FurUniforms } from '../../scene/furLife.ts';
import { installFace, type FaceSlots } from '../../scene/face/faceMesh.ts';
import { FaceDriver } from '../../scene/face/faceDriver.ts';
import { crowdFace, crowdTalk } from './crowdFace.ts';

/** What `Crowd.tsx` writes into a slot each frame. */
export interface NearSlot {
  id: string;
  model: CrowdModelId;
  x: number;
  y: number;
  /** What is under his feet: `y` is lower than it when he sits on something low. */
  floorY: number;
  z: number;
  facing: number;
  speed: number;
  activity: CrowdActivity;
  /** Metres, soles to crown. */
  height: number;
  /** A child: drawn with a child's proportions (`youngBody.ts`). */
  young: boolean;
  tint: Color;
  /** In a conversation: what they are doing in it this moment, or null (`conversationBeat`). */
  talk: TalkAct | null;
  /** Where to look, as a turn from the body's facing (positive to the left), or null. */
  lookYaw: number | null;
  /** What is in their hands (`pastimeOf`): a phone is held up and read. */
  pastime: Pastime | null;
}

export interface NearCrowd {
  readonly slots: (NearSlot | null)[];
  /** The person each slot has actually drawn this frame, or null. */
  readonly ready: (string | null)[];
}

interface CrowdNearProps {
  readonly model: CrowdModelId;
  readonly index: number;
  readonly near: NearCrowd;
}

/** How far up a body its chest is, as a share of its height. */
const CHEST = 0.5;
const chest = new Vector3();

/** Everything a slot's body is wearing, its far levels' copies too. */
function worn(scene: Object3D): readonly Material[] {
  const found = new Set<Material>();
  scene.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const material: Material | Material[] = (child as Mesh).material;
    for (const one of Array.isArray(material) ? material : [material]) found.add(one);
  });
  return [...found];
}

/** Scratch for the seated legs: which way the body faces. */
const seatTurn = new Quaternion();
const seatAhead = new Vector3();

export function CrowdNear({ model, index, near }: CrowdNearProps): React.JSX.Element {
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const gltf = useGLTF(nearUrl(model)) as unknown as GLTF;
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  const measure = useMemo(() => measureModel(gltf), [gltf]);
  const material = useMemo(() => new MeshLambertMaterial({ map: nearMap(gltf) }), [gltf]);
  const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
  const actions = useMemo(() => {
    const out = new Map<string, AnimationAction>();
    for (const clip of gltf.animations) out.set(clip.name, mixer.clipAction(clip));
    return out;
  }, [gltf.animations, mixer]);
  const stance = useMemo(() => resolvePose(scene, model), [scene, model]);
  const lifeRig = useRef<LifeRig | null>(null);
  const life = useRef(createLifeState(index * CROWD.near.seedStride + CROWD.near.seedOffset));
  const clipPose = useMemo(() => new ClipPose(scene), [scene]);
  /** The legs, bent knee-down over the sit while seated (`seatedLegs.ts`). */
  const legs = useMemo(() => findLegs((name) => findBone(scene, name)), [scene]);
  /** His soles at the height he is drawn, worked out once for each person in the slot. */
  const solesNow = useRef<{ height: number; soles: readonly Sole[] }>({ height: 0, soles: [] });
  const youngRig = useMemo(() => resolveYoungRig(scene), [scene]);
  const playing = useRef<Pose>('idle');
  const person = useRef<string | null>(null);
  /** How solid the slot is drawn (`scene/nearFade.ts`). */
  const solid = useRef(1);
  const camera = useThree((state) => state.camera);
  const still = useRef(1);
  const sat = useRef(0);
  /* The tail and ears (`furLife.ts`), on this slot's own material. */
  const fur = useRef<FurUniforms | null>(null);
  const furDriver = useMemo(
    () => new FurDriver(index * CROWD.near.seedStride + CROWD.near.seedOffset + 101),
    [index],
  );
  /* The face (`crowdFace.ts`): eased between what the person is doing, on this slot's material. */
  const face = useRef<FaceSlots | null>(null);
  const faceDriver = useRef<FaceDriver | null>(null);
  const faceSeconds = useRef(0);
  const laughs = useRef(0);
  const lastTalk = useRef<NearSlot['talk']>(null);

  /* Their skin is got ready between frames, not on the one they step up in. */
  use(bodyReady(gltf.scene, 'passerby'));

  /*
   * Dressed before a frame can be drawn: a moment later and he was drawn once
   * in his file's own material, a shader and four megabytes nobody wears.
   */
  useLayoutEffect(() => {
    scene.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      child.material = material;
      child.frustumCulled = false;
    });
    fur.current = installFur(scene);
    const rig = Object.entries(FACE_RIGS).find(([id]) => id === model)?.[1];
    face.current = rig === undefined ? null : installFace(scene, rig, `crowd-${model}`);
    faceDriver.current =
      face.current === null || rig === undefined
        ? null
        : new FaceDriver(rig, index * CROWD.near.seedStride + CROWD.near.seedOffset + 211);
    return () => {
      face.current = null;
      faceDriver.current = null;
      material.dispose();
      mixer.stopAllAction();
      near.ready[index] = null;
      person.current = null;
    };
  }, [scene, material, mixer, near, index, model]);

  /* Far levels on this person's own bones (`perf/characterLod.ts`), wearing copies of the material above. */
  useCharacterLods(
    scene,
    nearUrl(model),
    material,
    CROWD_LOD_BANDS[GATE_TIER],
    CROWD_LOD_WORTH_FETCHING,
  );

  useFrame((_, delta) => {
    const group = outer.current;
    const body = inner.current;
    if (group === null || body === null) return;
    const slot = near.slots[index] ?? null;
    if (slot === null || slot.model !== model) {
      group.visible = false;
      near.ready[index] = null;
      person.current = null;
      return;
    }

    /* A new person in this slot starts somewhere of their own in the clip. */
    if (person.current !== slot.id) {
      person.current = slot.id;
      const start = actions.get('idle');
      mixer.stopAllAction();
      if (start !== undefined) {
        start.reset().play();
        start.time = hashUnit(slot.id) * start.getClip().duration;
      }
      playing.current = 'idle';
      sat.current = slot.activity === 'sitting' ? 1 : 0;
      faceSeconds.current = 0;
      lastTalk.current = null;
    }

    const speed = slot.speed;
    const gait = gaitForSpeed(speed, poseGait(playing.current));
    const want: Pose = gait === 'run' && !actions.has('run') ? 'walk' : gait;
    if (want !== playing.current) {
      const from = actions.get(playing.current);
      const to = actions.get(want);
      if (to !== undefined) {
        to.reset().play();
        if (from !== undefined) to.crossFadeFrom(from, MOVEMENT.blendMs / 1000, false);
      }
      playing.current = want;
    }
    const action = actions.get(playing.current);
    /*
     * Never left in the bind pose: an action the mixer has let go of — the
     * effect's cleanup stops every action, and a remount in development
     * runs it with the slot still held — is started again here. Without
     * this a nearby raccoon stood in a T-pose until its slot changed hands.
     */
    if (action !== undefined && !action.isRunning()) action.play();
    if (action !== undefined) {
      const authored =
        playing.current === 'run'
          ? MOVEMENT.runClipSpeed
          : playing.current === 'walk'
            ? MOVEMENT.walkClipSpeed
            : 0;
      const [min, max] = MOVEMENT.clipRateRange;
      action.timeScale = authored > 0 ? MathUtils.clamp(speed / authored, min, max) : 1;
    }
    mixer.update(delta);
    applyYoung(youngRig, slot.young ? 1 : 0);
    clipPose.take();

    const standing = speed < BODY_FEEL.gaitStart ? 1 : 0;
    still.current += (standing - still.current) * (1 - Math.exp(-BODY_FEEL.stanceFade * delta));
    applyPose(stance, still.current, still.current);
    body.rotation.y = (STAGE_FACING[model] ?? 0) * still.current;

    group.position.set(slot.x, slot.y, slot.z);
    /* Whole, unless the lens is inside him (`scene/nearFade.ts`). */
    chest.set(slot.x, slot.y + slot.height * CHEST, slot.z);
    const fromLens = camera.position.distanceTo(chest);
    const live = playCameraLive();
    const before = solid.current;
    solid.current = solidity(live, fromLens);
    if (Math.abs(solid.current - before) > 0.002) applyFade(worn(scene), solid.current);
    group.rotation.y = slot.facing;
    group.scale.setScalar(slot.height);
    body.scale.setScalar(1 / measure.height);
    body.position.set(
      -measure.centre.x / measure.height,
      -measure.centre.y / measure.height,
      -measure.centre.z / measure.height,
    );

    lifeRig.current ??= resolveLifeRig(group, scene, LOOK_SCALE[model] ?? 1);
    sat.current = MathUtils.damp(
      sat.current,
      slot.activity === 'sitting' ? 1 : 0,
      CROWD.near.sitDampPerSecond,
      delta,
    );
    applySit(lifeRig.current, sat.current);
    /*
     * The founder, 16 December: the riders sat with their legs along the
     * seat like a plank. Thighs forward along the cushion, shins straight
     * down to the floor, over the turn `applySit` gives.
     */
    if (legs.length > 0 && sat.current > 0.001) {
      group.updateMatrixWorld(true);
      group.getWorldQuaternion(seatTurn);
      const floor = group.getWorldPosition(chest).y - slot.y + slot.floorY;
      if (solesNow.current.height !== slot.height)
        solesNow.current = {
          height: slot.height,
          soles: solesAt(measure.leg.soles, slot.height),
        };
      bendLegs(
        legs,
        seatAhead.set(0, 0, 1).applyQuaternion(seatTurn),
        sat.current,
        floor + measure.ankle * slot.height,
        solesNow.current.soles,
        REST.seat.feet.reach.perched,
      );
    }
    /* A conversation, in the body: hands while speaking, nods, a laugh that rocks the head back. */
    const beat = life.current.elapsed;
    const act = slot.talk;
    const nod =
      act === 'nod'
        ? TALK_FEEL.nod * Math.max(0, Math.sin(beat * TALK_FEEL.nodHz * Math.PI * 2))
        : act === 'laugh'
          ? -TALK_FEEL.laughBack +
            TALK_FEEL.laughShake * Math.sin(beat * TALK_FEEL.laughHz * Math.PI * 2)
          : 0;
    const lift = applyLife(lifeRig.current, life.current, {
      delta,
      speed,
      moving: MathUtils.clamp(speed / MOVEMENT.walkSpeed, 0, 1),
      talking: act === 'speak' || act === 'laugh' || (act === null && slot.activity === 'talking'),
      lookAt: slot.lookYaw === null ? null : { yaw: slot.lookYaw, pitch: 0 },
      nod: nod + (slot.pastime === 'phone' ? PASTIMES.phoneBow : 0),
      hold: slot.pastime === 'phone' ? PASTIMES.phoneHold : 0,
    });
    group.position.y += lift;
    if (fur.current !== null) {
      furDriver.step(
        fur.current,
        delta,
        MathUtils.clamp(speed / MOVEMENT.walkSpeed, 0, 1),
        act === 'speak' || act === 'laugh',
      );
      fur.current.roomateFurTuck.value = sat.current;
    }
    if (act === 'laugh') {
      group.position.y +=
        TALK_FEEL.laughBounceM * Math.abs(Math.sin(beat * TALK_FEEL.laughHz * Math.PI));
    }
    if (face.current !== null && faceDriver.current !== null) {
      faceSeconds.current += delta;
      /* Each new laugh is a punchline landing: the face bursts. */
      if (act === 'laugh' && lastTalk.current !== 'laugh') laughs.current += 1;
      lastTalk.current = act;
      faceDriver.current.update(
        delta,
        crowdFace(slot, faceSeconds.current),
        face.current,
        null,
        0,
        { talk: crowdTalk(slot, faceSeconds.current), burst: laughs.current },
      );
    }
    clipPose.keep();

    material.color.copy(slot.tint);
    group.visible = true;
    near.ready[index] = slot.id;
  });

  return (
    <group ref={outer} visible={false}>
      <group ref={inner}>
        <primitive object={scene} />
      </group>
    </group>
  );
}
