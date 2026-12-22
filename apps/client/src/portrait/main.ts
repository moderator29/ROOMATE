/**
 * The portrait booth: `/portrait.html`, a developer page, never shipped.
 *
 * `tools/portraits/render-portraits.ts` drives it with Playwright and writes
 * the PNGs it hands back. It exists so that the interface can show the real
 * raccoons — the nineteen approved, rigged, textured GLBs in
 * `public/assets/raccoon/` — instead of the flat vector stand-in that
 * `ui/RaccoonMark.tsx` drew from two colours.
 *
 * Everything that decides how a raccoon looks is borrowed rather than
 * reinvented, so a portrait and the live stage are the same raccoon under the
 * same lights: `STAGE_LIGHTS` for the rig, `studioEnvironment` for what the
 * gold reflects, `tuneCharacterMaterials` for fur against gold against glass,
 * `resolvePose`/`applyPose` for the character's own stance, and
 * `measureNormalisation` for seating a model whose file honours no contract.
 *
 * **It is deterministic.** No clock, no random, no frame counting: the idle
 * clip is sampled at fixed times, the tallest sample is the frame that is
 * rendered, and the camera is solved from the measured pose. The same GLB in
 * gives the same pixels out, which is what makes the tool re-runnable.
 *
 * Why the clip is posed before anything is measured: a model the mixer has
 * not touched is still in its bind pose, which on these rigs is a T-pose —
 * arms straight out, half a metre wider than the raccoon ever is while he is
 * standing. Frame that and the shot is built around a shape no player will
 * ever see.
 */

import {
  ACESFilmicToneMapping,
  AnimationMixer,
  Box3,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
  type AnimationClip,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  CHARACTERS,
  EXPRESSION_POSTURE,
  FACE_RIGS,
  STAGE_FACING,
  STAGE_LIGHTS,
  getCharacter,
  type CharacterId,
  type FaceRig,
} from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
  type Normalisation,
} from '../scene/normaliseCharacter.ts';
import { FaceDriver } from '../scene/face/faceDriver.ts';
import { installFace } from '../scene/face/faceMesh.ts';
import { MOOD_FACES, type MoodFace } from '../ui/moodFaces.ts';
import { applyPose, findBone, resolvePose } from '../scene/studio/idlePose.ts';
import { tuneCharacterMaterials } from '../scene/studio/characterMaterial.ts';
import {
  PORTRAIT_SUPERSAMPLE,
  PORTRAIT_VARIANT_NAMES,
  PORTRAIT_VARIANTS,
  frameAspect,
  headAndShoulders,
  portraitDistance,
  type PortraitVariantName,
} from './framing.ts';

/**
 * How many fixed points of the idle clip are measured.
 *
 * The clip crouches and leans, so one reading is a lottery: measured
 * mid-crouch a raccoon reads short and the normalisation scales him *up* to
 * make him 1.6 m again. The live stage solves this by keeping the tallest of
 * eighteen frames; here the samples are at fixed times instead of at whatever
 * the frame rate delivered, so the answer is the same on every machine.
 *
 * The tallest sample is also the frame that gets rendered, which is the right
 * one for a portrait anyway: it is the raccoon standing up straight.
 */
const CLIP_SAMPLES = 24;

/** Everything one raccoon needs, built once and kept for the second shot. */
interface Subject {
  readonly root: Group;
  readonly mixer: AnimationMixer;
  readonly stance: ReturnType<typeof resolvePose>;
  /** The time in the clip that measured tallest, and what it measured. */
  readonly bestTime: number;
  readonly normalisation: Normalisation;
  /**
   * The raccoon at `bestTime`, measured in the wrapper's own space with the
   * wrapper untransformed. See `measureLocalBox` for why it is measured once
   * and transformed afterwards rather than measured again when he is seated.
   */
  readonly localBox: Box3;
}

const scene = new Scene();
scene.background = null;

const renderer = new WebGLRenderer({
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
// The live stage's canvas does not override either, so these are the two
// values `@react-three/fiber` gives it. A portrait graded differently from
// the stage beside it would be the one thing this work is meant to fix.
renderer.toneMapping = ACESFilmicToneMapping;
renderer.setClearColor(new Color(0x000000), 0);
document.body.append(renderer.domElement);

const camera = new PerspectiveCamera(PORTRAIT_VARIANTS.head.fov, 1, 0.05, 40);

/** One rig, shared by every portrait, so the whole set is lit identically. */
function light(): void {
  const { ambient, key, rim, kicker } = STAGE_LIGHTS;
  scene.add(new HemisphereLight(ambient.sky, ambient.ground, ambient.intensity));
  for (const source of [key, rim, kicker]) {
    const lamp = new DirectionalLight(source.colour, source.intensity);
    const [x, y, z] = source.position;
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Finds the clip a portrait is posed in. Every raccoon carries `idle`. */
function idleClip(clips: readonly AnimationClip[]): AnimationClip {
  const idle = clips.find((clip) => clip.name === 'idle');
  if (!idle) throw new Error('No idle clip in this model.');
  return idle;
}

/**
 * Poses the skeleton at `time` and lays the character's stance over it, the
 * way the stage does every frame.
 *
 * The world-matrix pass at the end is not optional. The mixer writes local
 * rotations onto the bones and nothing else; a skinning-aware measurement
 * reads `bone.matrixWorld`, which is only recomputed when something asks.
 * Leave it out and every measurement is one pose behind.
 */
function poseAt(subject: Pick<Subject, 'root' | 'mixer' | 'stance'>, time: number): void {
  subject.mixer.setTime(time);
  applyPose(subject.stance);
  // The bones' world matrices are what a skinning-aware measurement reads,
  // and the mixer has only written their local rotations.
  subject.root.updateMatrixWorld(true);
}

/**
 * One raccoon at a time.
 *
 * The booth is driven through nineteen models in one page, and the first
 * version kept every one of them: by the seventeenth the tab had a GLB, a
 * skeleton and a 2K texture for each of them on the card at once, and the
 * renderer process fell over mid-batch. Both shots of a raccoon are taken
 * together, so holding exactly one is all the caching the tool needs.
 */
let current: { readonly id: CharacterId; readonly subject: Subject } | null = null;

/** Gives the card back everything the last raccoon was holding. */
function release(subject: Subject): void {
  scene.remove(subject.root);
  subject.mixer.stopAllAction();
  subject.root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    // `Mesh.geometry` and `Mesh.material` are loosely typed on a traversed
    // node, so each one is narrowed the same way the node was, exactly as
    // `RaccoonStage` narrows a geometry before counting its triangles.
    const geometry: unknown = child.geometry;
    if (geometry instanceof BufferGeometry) geometry.dispose();
    const material: unknown = child.material;
    for (const one of Array.isArray(material) ? material : [material]) {
      if (!(one instanceof Material)) continue;
      if (one instanceof MeshStandardMaterial) one.map?.dispose();
      one.dispose();
    }
  });
}

async function load(characterId: CharacterId): Promise<Subject> {
  if (current !== null && current.id === characterId) return current.subject;
  if (current !== null) release(current.subject);
  current = null;

  const url = getCharacter(characterId).model;
  if (url === null) throw new Error(`${characterId} has no model.`);
  const gltf = await loader.loadAsync(url);

  // A wrapper with no transform of its own, which is what the normalisation
  // seats. The loaded scene goes inside it untouched.
  const root = new Group();
  root.add(gltf.scene);
  const mixer = new AnimationMixer(gltf.scene);
  const clip = idleClip(gltf.animations);
  mixer.clipAction(clip).play();
  // Resolved before the mixer has ever run, so each bone still holds the
  // rotation its file was authored with: the anchor `applyPose` pulls back to.
  const stance = resolvePose(gltf.scene, characterId);

  tuneCharacterMaterials(gltf.scene, renderer, characterId);

  let bestTime = 0;
  let normalisation: Normalisation | null = null;
  for (let i = 0; i < CLIP_SAMPLES; i += 1) {
    const time = (clip.duration * i) / CLIP_SAMPLES;
    poseAt({ root, mixer, stance }, time);
    const measured = measureNormalisation(root, CHARACTER_HEIGHT_M);
    if (!measured.posed || measured.measuredHeight <= 0.3) continue;
    if (normalisation === null || measured.measuredHeight > normalisation.measuredHeight) {
      normalisation = measured;
      bestTime = time;
    }
  }
  if (normalisation === null) throw new Error(`${characterId} could not be measured.`);

  // The shot's own pose, measured once, with the wrapper untransformed.
  poseAt({ root, mixer, stance }, bestTime);
  const localBox = measureLocalBox(root);

  const subject: Subject = { root, mixer, stance, bestTime, normalisation, localBox };
  current = { id: characterId, subject };
  return subject;
}

/**
 * Measures the posed raccoon in the wrapper's own space, with the wrapper
 * untransformed: the twin of `measureNormalisation`, which keeps its own
 * answer to itself.
 *
 * Two traps, and the first batch of portraits fell into both.
 *
 * It has to be skinning-aware, and `Box3.setFromObject` is not. That reads
 * the geometry's own bounding box, which is the mesh before any skinning:
 * the wrong pose — a T-pose, arms out — and, on these files, the wrong
 * scale as well, because the bind matrix carries one. The Bill-Payer's
 * geometry box is 1.60 units tall where his posed skin is 1.11.
 *
 * And it has to be taken with the wrapper at identity, which is why the
 * answer is kept and transformed later rather than taken again once the
 * raccoon is seated. `SkinnedMesh.computeBoundingBox` walks the vertices
 * through `bone.matrixWorld` and back through the mesh's *bind-time*
 * inverse, so the wrapper's own scale is already inside the box it returns;
 * applying the wrapper's matrix to that box counts the scale twice. Eight of
 * the nineteen came out 2.3 m instead of 1.6 and were framed as giants with
 * a metre of air over their heads: eleven raccoons the right size in the
 * picker and eight shrunk into the middle of their tile.
 */
function measureLocalBox(root: Group): Box3 {
  root.position.set(0, 0, 0);
  root.scale.setScalar(1);
  root.rotation.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const box = new Box3();
  let posed = false;
  root.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    // Skinning-aware: the vertices where the bones currently hold them.
    child.computeBoundingBox();
    if (!child.boundingBox) return;
    box.union(new Box3().copy(child.boundingBox).applyMatrix4(child.matrixWorld));
    posed = true;
  });
  // No skinned mesh at all: a static prop, where the bind pose is the pose.
  if (!posed) box.setFromObject(root, true);
  if (box.isEmpty()) throw new Error('Nothing to frame.');
  return box;
}

/** Turns a bone about a world axis, on top of its pose, whatever its parents are doing. */
function lean(bone: Object3D | undefined, axis: Vector3, degrees: number): void {
  if (bone === undefined || bone.parent === null) return;
  const local = axis
    .clone()
    .applyQuaternion(bone.parent.getWorldQuaternion(new Quaternion()).invert());
  bone.quaternion.premultiply(
    new Quaternion().setFromAxisAngle(local, MathUtils.degToRad(degrees)),
  );
  bone.updateMatrixWorld(true);
}

/** Frames the face is given to settle, and the longest it may sit in a blink after that. */
const SETTLE = { frames: 60, step: 0.05, patience: 40, within: 0.02 } as const;

/** How much of the room's posture the head keeps in a still. */
const STILL_LEAN = { nod: 0.45, tilt: 0.8 } as const;

/** How bright an eyelid is behind dark glass, against the fur of his muzzle. */
const LID_BEHIND_GLASS = 0.24;

/**
 * Asleep behind dark glasses is only a raccoon in dark glasses. In a still
 * his lids are lit enough to be seen through them, shut.
 */
function rigFor(characterId: CharacterId, mood: MoodFace): FaceRig | undefined {
  const rig = FACE_RIGS[characterId];
  if (rig === undefined || rig.lens === null || mood !== 'asleep') return rig;
  const lid = new Color(rig.mouth.muzzle).multiplyScalar(LID_BEHIND_GLASS).getHex();
  return {
    ...rig,
    eye: { ...rig.eye, style: rig.eye.style === 'hidden' ? 'tinted' : rig.eye.style },
    lens: { ...rig.lens, colour: lid },
  };
}

/**
 * Puts a feeling on him, with the game's own face and the game's own posture,
 * so the still is the face he is wearing in the room.
 */
function feel(characterId: CharacterId, root: Object3D, mood: MoodFace): void {
  const rig = rigFor(characterId, mood);
  const slots = rig === undefined ? null : installFace(root, rig, characterId);
  if (rig !== undefined && slots !== null) {
    if (mood === 'asleep') slots.style.y = 1;
    const driver = new FaceDriver(rig, 1);
    const ahead = { x: 0, y: 0 };
    for (let i = 0; i < SETTLE.frames + SETTLE.patience; i += 1) {
      driver.update(SETTLE.step, mood, slots, ahead);
      /* Not in the middle of a blink. */
      if (i >= SETTLE.frames && Math.abs(slots.a.x - driver.dials().lid) < SETTLE.within) break;
    }
  }
  const posture = EXPRESSION_POSTURE[mood];
  if (posture === undefined) return;
  /* The head alone, and less of it: a bowed body hides the face the still is of. */
  const head = findBone(root, 'mixamorig:Head');
  lean(head, new Vector3(1, 0, 0), posture.head * STILL_LEAN.nod);
  lean(head, new Vector3(0, 0, 1), posture.tilt * STILL_LEAN.tilt);
}

/**
 * Renders one shot and returns it as a PNG data URL.
 *
 * Only one raccoon is in the scene at a time: the subject is added, shot and
 * taken out again, so nineteen models can be driven from one page without
 * nineteen of them standing in frame.
 */
async function shoot(
  characterId: CharacterId,
  variantName: PortraitVariantName,
  mood: MoodFace | null = null,
): Promise<string> {
  const variant = PORTRAIT_VARIANTS[variantName];
  const subject = await load(characterId);

  // Each file was generated facing its own way, so the angle is measured from
  // the raccoon and not from the file. The stage does the same.
  subject.root.rotation.y = STAGE_FACING[characterId] ?? 0;
  applyNormalisation(subject.root, subject.normalisation);
  scene.add(subject.root);
  poseAt(subject, subject.bestTime);
  if (mood !== null) feel(characterId, subject.root, mood);

  const box = subject.localBox.clone().applyMatrix4(subject.root.matrixWorld);
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());

  let centreY = centre.y;
  let height = size.y;
  let width = size.x;
  if (variantName === 'head') {
    const head = findBone(subject.root, 'mixamorig:Head');
    const left = findBone(subject.root, 'mixamorig:LeftShoulder');
    const right = findBone(subject.root, 'mixamorig:RightShoulder');
    const shoulderY = shoulderHeight(left, right, head, box);
    const crop = headAndShoulders(box.max.y, shoulderY);
    centreY = crop.centreY;
    height = crop.height;
    // A head is about as wide as the crop is tall once the ears are in it, so
    // the square frame is solved on the taller of the two rather than on a
    // body width that includes a tail and two arms.
    width = crop.height;
  }

  const aspect = frameAspect(variant);
  const distance = portraitDistance({ height, width }, variant, aspect);
  camera.fov = variant.fov;
  camera.aspect = aspect;
  camera.position.set(0, centreY, distance);
  camera.lookAt(0, centreY, 0);
  camera.updateProjectionMatrix();

  renderer.setSize(
    variant.pixels.width * PORTRAIT_SUPERSAMPLE,
    variant.pixels.height * PORTRAIT_SUPERSAMPLE,
    false,
  );
  renderer.render(scene, camera);
  const png = renderer.domElement.toDataURL('image/png');

  scene.remove(subject.root);
  return png;
}

/**
 * Where the shoulders are.
 *
 * The shoulder bones are the honest answer. A rig that spells its bones some
 * other way falls back to the head bone, and a rig with no head bone either
 * falls back to a fraction of the box, which is a worse portrait but still a
 * portrait rather than a thrown error in a batch of nineteen.
 */
function shoulderHeight(
  left: Object3D | undefined,
  right: Object3D | undefined,
  head: Object3D | undefined,
  box: Box3,
): number {
  const y = (bone: Object3D): number => bone.getWorldPosition(new Vector3()).y;
  if (left && right) return Math.min(y(left), y(right));
  if (head) return y(head);
  return box.max.y - (box.max.y - box.min.y) * 0.22;
}

/** Narrows what the renderer asked for, so a typo fails here and not in a PNG. */
function askedFor(id: string, variant: string): [CharacterId, PortraitVariantName] {
  if (!PORTRAIT_VARIANT_NAMES.some((name) => name === variant)) {
    throw new Error(`Unknown portrait variant: ${variant}`);
  }
  // `getCharacter` throws on an id the cast does not really hold, which is
  // the check this cast would otherwise be missing.
  const character = getCharacter(id as CharacterId);
  return [character.id, variant as PortraitVariantName];
}

/**
 * Which raccoons have portraits, and at what size.
 *
 * The renderer asks the page rather than importing the cast and the framing
 * itself, so there is one list and one set of pixel sizes in the repository.
 * A new raccoon with a GLB appears here the moment `characters.ts` names his
 * file, which is what makes "a new character means running one command" true.
 */
export interface PortraitPlan {
  readonly characters: readonly string[];
  readonly variants: readonly {
    readonly name: string;
    readonly width: number;
    readonly height: number;
  }[];
  /** Every raccoon's head again, once for each of these. */
  readonly moods: readonly string[];
  readonly supersample: number;
}

function plan(): PortraitPlan {
  return {
    characters: CHARACTERS.filter((character) => character.model !== null).map(
      (character) => character.id,
    ),
    variants: PORTRAIT_VARIANT_NAMES.map((name) => ({
      name,
      width: PORTRAIT_VARIANTS[name].pixels.width,
      height: PORTRAIT_VARIANTS[name].pixels.height,
    })),
    moods: MOOD_FACES,
    supersample: PORTRAIT_SUPERSAMPLE,
  };
}

declare global {
  interface Window {
    /** What the renderer in `tools/portraits/` calls, once per shot. */
    roomatePortrait?: (id: string, variant: string) => Promise<string>;
    /** The same, for his head in one mood. */
    roomateMood?: (id: string, mood: string) => Promise<string>;
    /** What it calls first, to learn what to shoot. */
    roomatePortraitPlan?: () => PortraitPlan;
  }
}

light();

window.roomatePortraitPlan = plan;

window.roomatePortrait = async (id: string, variant: string): Promise<string> =>
  shoot(...askedFor(id, variant));

window.roomateMood = async (id: string, mood: string): Promise<string> => {
  const face = MOOD_FACES.find((one) => one === mood);
  if (face === undefined) throw new Error(`Unknown mood: ${mood}`);
  const [characterId, head] = askedFor(id, 'head');
  /* A fresh raccoon each time: a face is put on a model once, and the lean stays. */
  if (current !== null) release(current.subject);
  current = null;
  return shoot(characterId, head, face);
};
