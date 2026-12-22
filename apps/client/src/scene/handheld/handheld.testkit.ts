/**
 * A raccoon doing an everyday thing, read without a renderer: the shipped
 * model posed in a clip as the game poses it, the driver run over it as the
 * rig runs it, and every thing it places handed back with his fur, in
 * metres in his own frame (y up from his soles, +z the way he faces).
 */

import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AnimationMixer,
  Euler,
  Group,
  MathUtils,
  Matrix4,
  type Object3D,
  Quaternion,
  SkinnedMesh,
  Vector3,
  type AnimationClip,
} from 'three';
import {
  CHARACTERS,
  DEFAULT_BUILD,
  HANDHELD_PROPS,
  LIPS_AHEAD_M,
  clampBuild,
  type HandheldPropId,
  type Paw,
} from '@roomate/content';
import { applyNormalisation, measureNormalisation } from '../normaliseCharacter.ts';
import { authoredClips } from '../clips/authorClips.ts';
import { faceOf, loadFile } from '../clips/posedBody.testkit.ts';
import { mouthVertex } from '../face/mouthSpot.ts';
import { findArms } from '../pawGrip.ts';
import { mendWeights } from '../tailWeights.ts';
import { jointPaws } from './pawJoints.ts';
import { HandheldDriver, type PropState } from './driver.ts';
import { LedPaws, type Led, type LedReport } from './ledPaws.ts';

export interface PlacedThing {
  readonly seen: boolean;
  /** Its own frame in his: origin on its base, y up its length. */
  readonly matrix: Matrix4;
  readonly state: PropState | null;
  /** A point on the thing, in his frame. */
  point(local: readonly [number, number, number]): Vector3;
}

export interface Moment {
  thing(prop: HandheldPropId): PlacedThing;
  /** Every skinned vertex. */
  readonly points: readonly Vector3[];
  /** The vertices that follow a paw more than anything else: the mitten. */
  paw(side: 'Right' | 'Left'): readonly Vector3[];
  joint(name: string): Vector3;
  jointTurn(name: string): Quaternion;
  /** The front of his mouth, where it is drawn. */
  readonly mouth: Vector3;
  /** The driver's reach spots. */
  readonly spots: { readonly right: Vector3; readonly left: Vector3 };
}

export interface Performer {
  /** His skin's triangles, three at a time, into `Moment.points`. */
  readonly triangles: readonly number[];
  /** The body `seconds` into a clip, the driver run from the clip's start to there. */
  at(clip: string, seconds: number): Moment;
  /** Standing idle with his paws led, long enough to have got there; `report` is how it went. */
  led(
    led: Led,
    /** Degrees his chest hangs back of the plain idle, as his own carriage may have it. */
    slouch?: number,
  ): { readonly moment: Moment; report(paw: Paw): LedReport | null };
}

export async function loadPerformer(
  url: string,
  /**
   * False leaves his paws as the files have them: one joint, no fingers to
   * close. 'open' gives him fingers that nothing closes.
   */
  {
    fingers = true,
    looking = null,
  }: {
    readonly fingers?: boolean | 'open';
    /** Turns his head and chest over the clip as the life layer does: degrees left, degrees down. */
    readonly looking?: { readonly left: number; readonly down: number } | null;
  } = {},
): Promise<Performer> {
  const gltf = await loadFile(url);
  mendWeights(gltf.scene);
  const clips: readonly AnimationClip[] = [
    ...gltf.animations,
    ...authoredClips(gltf.scene, gltf.animations, faceOf(url)),
  ];
  const scene = cloneSkeleton(gltf.scene);
  if (fingers !== false) jointPaws(scene);
  const wrapper = new Group();
  wrapper.add(scene);
  const lean = new Group();
  lean.add(wrapper);
  const root = new Group();
  root.add(lean);
  /* As wide and as tall as the rig draws him (`buildScale` in `CharacterRig.tsx`). */
  const built = clampBuild(CHARACTERS.find((c) => c.model === url)?.build ?? DEFAULT_BUILD);
  root.scale.set(built.girth, built.height, built.girth);
  const meshes: SkinnedMesh[] = [];
  scene.traverse((child) => {
    if (child instanceof SkinnedMesh) meshes.push(child as SkinnedMesh);
  });
  const find = (name: string): Object3D | undefined => scene.getObjectByName(name.replace(':', ''));
  /* Which vertices are a paw's: their strongest weight is on the hand joint or one below it. */
  const pawOf = (side: 'Right' | 'Left'): readonly number[] => {
    const owned: number[] = [];
    let offset = 0;
    for (const mesh of meshes) {
      const index = mesh.geometry.getAttribute('skinIndex');
      const weight = mesh.geometry.getAttribute('skinWeight');
      const names = mesh.skeleton.bones.map((bone) => bone.name);
      for (let i = 0; i < index.count; i += 1) {
        let best = 0;
        let bone = 0;
        for (let c = 0; c < 4; c += 1) {
          const w = weight.getComponent(i, c);
          if (w > best) {
            best = w;
            bone = index.getComponent(i, c);
          }
        }
        if ((names[bone] ?? '').startsWith(`mixamorig${side}Hand`)) owned.push(offset + i);
      }
      offset += index.count;
    }
    return owned;
  };
  const paws = { Right: pawOf('Right'), Left: pawOf('Left') };
  const arms = findArms(find);
  /* Hung off the hand and not the knuckle, a finger is in the same place and no paw the driver can close. */
  if (fingers === 'open') {
    for (const { hand } of arms) {
      const knuckle = hand.children.find((child) => child.name.endsWith('Knuckle'));
      const finger = knuckle?.children[0];
      if (knuckle === undefined || finger === undefined) continue;
      finger.position.add(knuckle.position);
      hand.add(finger);
    }
  }
  const triangles: number[] = [];
  let before = 0;
  for (const mesh of meshes) {
    const index = mesh.geometry.getIndex();
    for (let i = 0; i < (index?.count ?? 0); i += 1) triangles.push(before + (index?.getX(i) ?? 0));
    before += mesh.geometry.getAttribute('position').count;
  }

  const play = (name: string, seconds: number): (() => void) => {
    const clip = clips.find((c) => c.name === name);
    if (clip === undefined) throw new Error(`${url} has no clip ${name}`);
    const mixer = new AnimationMixer(scene);
    mixer.clipAction(clip).play();
    mixer.setTime(seconds);
    root.updateMatrixWorld(true);
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    };
  };
  {
    const stop = play('idle', 0);
    applyNormalisation(wrapper, measureNormalisation(wrapper));
    root.updateMatrixWorld(true);
    stop();
  }

  /* His mouth, read once standing at rest in the idle's first frame, in his head's frame. */
  const lips = new Vector3();
  {
    const stop = play('idle', 0);
    const head = find('mixamorigHead');
    if (head === undefined) throw new Error(`${url} has no head`);
    const points: Vector3[] = [];
    const v = new Vector3();
    for (const mesh of meshes) {
      const count = mesh.geometry.getAttribute('position').count;
      for (let i = 0; i < count; i += 1) {
        mesh.getVertexPosition(i, v);
        points.push(v.clone().applyMatrix4(mesh.matrixWorld));
      }
    }
    /* The skin his mouth is drawn on, a lip's thickness out. */
    const face = faceOf(url);
    if (face === null) throw new Error(`${url} has no face`);
    let before = 0;
    let drawn: Vector3 | null = null;
    for (const mesh of meshes) {
      const position = mesh.geometry.getAttribute('position');
      const at = mouthVertex(position, face);
      const point = at < 0 ? undefined : points[before + at];
      if (point !== undefined && (drawn === null || point.z > drawn.z)) drawn = point;
      before += position.count;
    }
    if (drawn === null) throw new Error(`${url} has no mouth`);
    lips
      .copy(drawn)
      .add(new Vector3(0, 0, LIPS_AHEAD_M))
      .sub(head.getWorldPosition(new Vector3()))
      .applyQuaternion(head.getWorldQuaternion(new Quaternion()).invert());
    stop();
  }

  const states = new Map<HandheldPropId, PropState | null>();
  const driver = new HandheldDriver(
    arms,
    (prop) => {
      const made = new Group();
      return { root: made, set: (state) => states.set(prop, state) };
    },
    faceOf(url),
  );
  /* On the bench's worktop unless a test takes it away (`surface`). */
  driver.holder.userData['surface'] = true;

  const read = (): Moment => {
    root.updateMatrixWorld(true);
    const points: Vector3[] = [];
    const v = new Vector3();
    for (const mesh of meshes) {
      const count = mesh.geometry.getAttribute('position').count;
      for (let i = 0; i < count; i += 1) {
        mesh.getVertexPosition(i, v);
        points.push(v.clone().applyMatrix4(mesh.matrixWorld));
      }
    }
    /* Read now: once the clip is stopped the bones go back to how they were bound. */
    const places = new Map<string, Vector3>();
    const turns = new Map<string, Quaternion>();
    scene.traverse((child) => {
      if (!('isBone' in child) || child.isBone !== true) return;
      places.set(child.name, child.getWorldPosition(new Vector3()));
      turns.set(child.name, child.getWorldQuaternion(new Quaternion()));
    });
    const joint = (bone: string): Vector3 => {
      const found = places.get(bone);
      if (found === undefined) throw new Error(`${url} has no ${bone}`);
      return found;
    };
    const jointTurn = (bone: string): Quaternion => {
      const found = turns.get(bone);
      if (found === undefined) throw new Error(`${url} has no ${bone}`);
      return found;
    };
    const mouth = lips
      .clone()
      .applyQuaternion(jointTurn('mixamorigHead'))
      .add(joint('mixamorigHead'));
    const things = new Map<HandheldPropId, PlacedThing>();
    for (const child of driver.holder.children) {
      const prop = child.name as HandheldPropId;
      const matrix = child.matrixWorld.clone();
      things.set(prop, {
        seen: child.visible,
        matrix,
        state: states.get(prop) ?? null,
        point: (local) => new Vector3(...local).applyMatrix4(matrix),
      });
    }
    const moment: Moment = {
      thing: (prop) => {
        const found = things.get(prop);
        if (found !== undefined) return found;
        const matrix = new Matrix4();
        return { seen: false, matrix, state: null, point: (l) => new Vector3(...l) };
      },
      points,
      paw: (side) => paws[side].flatMap((i) => points[i] ?? []),
      joint,
      jointTurn,
      mouth,
      spots: { right: driver.spots.right.clone(), left: driver.spots.left.clone() },
    };
    return moment;
  };

  const ledPaws = new LedPaws(arms, find('mixamorigSpine') ?? null);

  return {
    triangles,
    led: (led, slouch = 0) => {
      const stop = play('idle', 0);
      find('mixamorigSpine')?.rotateX(-slouch * MathUtils.DEG2RAD);
      root.updateMatrixWorld(true);
      ledPaws.update(led, 100, lean);
      const moment = read();
      const reports = { right: ledPaws.report('right'), left: ledPaws.report('left') };
      stop();
      return { moment, report: (paw) => reports[paw] };
    },
    at: (name, seconds) => {
      /* The first frame of the clip, where the driver reads his reach, then the frame asked for. */
      let stop = play(name, 0);
      driver.update('idle', 0, lean);
      driver.update(name, 0, lean);
      stop();
      stop = play(name, seconds);
      states.clear();
      driver.remember(name, lean);
      if (looking !== null) {
        const turn = (name: string, left: number, down: number): void => {
          const bone = find(name);
          if (bone === undefined || bone.parent === null) throw new Error(`${url} has no ${name}`);
          const parent = bone.parent.getWorldQuaternion(new Quaternion());
          const world = new Quaternion().setFromEuler(
            new Euler(MathUtils.degToRad(down), MathUtils.degToRad(left), 0, 'YXZ'),
          );
          bone.quaternion.premultiply(parent.clone().invert().multiply(world).multiply(parent));
          bone.updateMatrixWorld(true);
        };
        turn('mixamorigSpine2', 0, looking.down / 3);
        turn('mixamorigHead', looking.left, looking.down);
      }
      driver.update(name, seconds, lean);
      const moment = read();
      stop();
      return moment;
    },
  };
}

/** How far a point is from a thing's upright (its own y), and how far up it. */
export function aroundThing(
  thing: PlacedThing,
  point: Vector3,
): { readonly out: number; readonly up: number } {
  const local = point.clone().applyMatrix4(thing.matrix.clone().invert());
  return { out: Math.hypot(local.x, local.z), up: local.y };
}

export const sizeOf = (prop: HandheldPropId): readonly [number, number, number] =>
  HANDHELD_PROPS[prop].size;
