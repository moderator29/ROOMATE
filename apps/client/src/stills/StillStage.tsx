/**
 * The photographer's stage: mounted by the film lens on any page opened
 * with `&film=still` (development builds only). It holds the camera where
 * `tools/stills/shoot.ts` puts it and stands the raccoons it asks for in
 * the scene, so a site still is the running game, framed.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { FLAT_3B, GLASSHOUSE, REST } from '@roomate/content';
import { restFrameFor, type RestFrame } from '@roomate/sim';
import {
  Bone,
  FogExp2,
  type PointLight,
  type Camera,
  Color,
  type Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PerspectiveCamera,
  Raycaster,
  type Scene,
  SkinnedMesh,
  Vector3,
  Vector4,
  type WebGLRenderer,
} from 'three';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import type { Motion } from '../scene/motion.ts';
import { CharacterEnvIntensity, OUTDOOR_ENV_INTENSITY } from '../scene/lighting/characterEnv.ts';
import { ROOM_ENV_INTENSITY } from '../scene/lighting/roomEnvironment.ts';
import { FoodStage } from './food/FoodStage.tsx';
import { FootShadow } from './FootShadow.tsx';
import { SnowBank } from './SnowBank.tsx';
import type { StillActor, StillSpec, Vec3 } from './stillStage.ts';

const DOWN = new Vector3(0, -1, 0);

function vec(v: Vector3): Vec3 {
  return [v.x, v.y, v.z];
}

const RED = new MeshBasicMaterial({ color: '#ff0000', toneMapped: false, fog: false });
const BOTH = new MeshBasicMaterial({ color: '#ff00ff', toneMapped: false, fog: false });
const GREEN = new MeshBasicMaterial({ color: '#00ff00', toneMapped: false, fog: false });
const BLACK = new MeshBasicMaterial({ color: '#000000', toneMapped: false, fog: false });

/** Draws the cast alone, red on black, over whatever the frame just drew. */
function drawMatte(gl: WebGLRenderer, scene: Scene, camera: Camera, cast: Object3D): void {
  const shown: Object3D[] = [];
  const dressed: [Mesh, Material | Material[]][] = [];
  const dress = (root: Object3D, material: Material): void => {
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const mesh = node as Mesh;
      const own = mesh.material;
      const first = Array.isArray(own) ? own[0] : own;
      /* See-through parts, such as lens glare, are not the raccoon's outline. */
      if (first?.transparent === true && material !== BLACK) {
        if (node.visible) shown.push(node);
        node.visible = false;
        return;
      }
      dressed.push([mesh, own]);
      mesh.material = material;
    });
  };
  for (const child of scene.children) {
    let holds = false;
    child.traverse((node) => (holds ||= node === cast));
    if (!holds && child.visible) {
      shown.push(child);
      child.visible = false;
    }
  }
  for (let node = cast; node.parent !== null; node = node.parent) {
    for (const child of node.parent.children) {
      if (child === node || !child.visible || child.name === 'still-bank') continue;
      shown.push(child);
      child.visible = false;
    }
  }
  scene.traverseVisible((node) => {
    if (node.name === 'still-bank') dress(node, BLACK);
  });
  for (const one of cast.children) dress(one, one.userData['apart'] === true ? BOTH : RED);
  const { background } = scene;
  scene.background = new Color('#000000');
  gl.setRenderTarget(null);
  gl.render(scene, camera);
  scene.background = background;
  for (const [mesh, material] of dressed) mesh.material = material;
  for (const node of shown) node.visible = true;
}

/** Draws everything solid in green on black, so what is left black is the sky. */
function drawSky(gl: WebGLRenderer, scene: Scene, camera: Camera): void {
  const { background, overrideMaterial } = scene;
  scene.background = new Color('#000000');
  scene.overrideMaterial = GREEN;
  gl.setRenderTarget(null);
  gl.render(scene, camera);
  scene.background = background;
  scene.overrideMaterial = overrideMaterial;
}

/** Slides the painted brows off the face: the fur under them is what is left. */
function shaveBrows(gl: WebGLRenderer, root: Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    const { uniforms } = gl.properties.get((node as SkinnedMesh).material) as {
      uniforms?: Readonly<Record<string, { value: unknown } | undefined>>;
    };
    const brow = uniforms?.['roomateFaceBrow']?.value;
    if (brow instanceof Vector4) brow.set(9, 9, 0.001, 0.0001);
  });
}

/** The screen box of one raccoon, from every vertex as posed. */
function boxOf(root: Object3D, camera: Camera): [number, number, number, number] {
  const box: [number, number, number, number] = [100, 100, 0, 0];
  const at = new Vector3();
  root.traverseVisible((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    const { count } = (node as SkinnedMesh).geometry.getAttribute('position');
    for (let i = 0; i < count; i += 7) {
      node.getVertexPosition(i, at).applyMatrix4(node.matrixWorld).project(camera);
      const [x, y] = [(at.x + 1) * 50, (1 - at.y) * 50];
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
  });
  return box;
}

/** Where he sits: the game's own seat when the spec names one, else a bare height. */
function restOf({ on, seat, x, z, facing }: StillActor): RestFrame | null {
  if (on !== undefined) {
    const home = on.home === 'flat' ? FLAT_3B : GLASSHOUSE;
    const thing = home.objects.find((one) => one.id === on.thing);
    const frame = thing === undefined ? undefined : restFrameFor(thing, 'sit', on.seat);
    if (frame === undefined) throw new Error(`no seat ${on.thing} in the ${on.home}`);
    return frame;
  }
  if (seat === undefined) return null;
  return {
    origin: { x, y: Math.max(0, seat - REST.sitSink), z },
    head: { x, z },
    facing: (facing * Math.PI) / 180,
    pose: 'sit',
  };
}

function Actor({
  actor,
  outdoor,
}: {
  readonly actor: StillActor;
  readonly outdoor: boolean;
}): React.JSX.Element {
  const motion = useMemo<{ current: Motion }>(
    () => ({ current: { x: actor.x, z: actor.z, facing: 0, speed: 0, action: null } }),
    // The one motion for this actor's life; the effect below writes each new spec into it.
    [],
  );
  useEffect(() => {
    const m = motion.current;
    const rest = restOf(actor);
    m.x = actor.x;
    m.z = actor.z;
    m.facing = rest?.facing ?? (actor.facing * Math.PI) / 180;
    m.speed = actor.speed ?? 0;
    m.action = actor.action ?? (actor.on === undefined ? null : 'sit');
    m.clip = actor.clip ?? null;
    m.expression = actor.face ?? null;
    m.talk = actor.talk ?? 0;
    m.held = actor.held ?? null;
    m.rest = rest;
    m.lookAt =
      actor.look === undefined ? null : { x: actor.look[0], y: actor.look[1], z: actor.look[2] };
  }, [actor, motion]);
  return (
    <group
      name={`still-${actor.id}`}
      position-y={actor.y ?? 0}
      userData={{ apart: actor.apart === true, browless: actor.browless === true }}
    >
      <CharacterRig characterId={actor.id} motion={motion} framed worn={actor.worn} />
      {outdoor ? <FootShadow x={actor.x} z={actor.z} size={actor.shadow ?? 0.95} /> : null}
    </group>
  );
}

export function StillStage(): React.JSX.Element {
  const [spec, setSpec] = useState<StillSpec>({});
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const cast = useRef<Group>(null);
  useEffect(() => registerDirectorCamera(), []);
  useEffect(() => {
    window.roomateStill = {
      set: setSpec,
      find: () => {
        const heads: { name: string; head: Vec3 }[] = [];
        scene.traverseVisible((node) => {
          if (node instanceof Bone && /head$/i.test(node.name))
            heads.push({ name: node.name, head: vec(node.getWorldPosition(new Vector3())) });
        });
        const toward = camera.getWorldDirection(new Vector3());
        return { heads, eye: vec(camera.position), toward: vec(toward), ready: true };
      },
      matte: () => {
        const page = document.createElement('canvas');
        [page.width, page.height] = [gl.domElement.width, gl.domElement.height];
        const g = page.getContext('2d');
        if (g === null) return '';
        g.globalCompositeOperation = 'lighter';
        drawSky(gl, scene, camera);
        g.drawImage(gl.domElement, 0, 0);
        if (cast.current !== null) drawMatte(gl, scene, camera, cast.current);
        g.drawImage(gl.domElement, 0, 0);
        return page.toDataURL('image/png');
      },
      boxes: () =>
        (cast.current?.children ?? []).map((one) => ({
          id: one.name.replace('still-', ''),
          box: boxOf(one, camera),
        })),
      tally: () => {
        let arrived = 0;
        for (const one of cast.current?.children ?? []) {
          let skinned = false;
          one.traverse((node) => (skinned ||= node instanceof SkinnedMesh));
          if (skinned) arrived += 1;
        }
        return { programs: gl.info.programs?.length ?? 0, cast: arrived };
      },
      parts: () =>
        scene.children.map((child) => {
          let meshes = 0;
          child.traverseVisible((node) => (meshes += node instanceof Mesh ? 1 : 0));
          return `${child.name === '' ? child.type : child.name} ${String(meshes)}`;
        }),
      floor: (x, y, z) => {
        const hit = new Raycaster(new Vector3(x, y, z), DOWN, 0, 200).intersectObjects(
          scene.children,
          true,
        )[0];
        return hit?.point.y ?? null;
      },
    };
    return () => {
      delete window.roomateStill;
    };
  }, [scene, camera, gl]);
  useEffect(() => {
    const hidden: Object3D[] = [];
    for (const name of spec.without ?? []) {
      const part = scene.getObjectByName(name);
      if (part?.visible !== true) continue;
      part.visible = false;
      hidden.push(part);
    }
    return () => {
      for (const part of hidden) part.visible = true;
    };
  }, [scene, spec.without]);
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera: lens }) => {
    /* A piece of clothing shows itself again every frame, so its shape is what is left out. */
    for (const name of spec.unworn ?? [])
      cast.current?.traverse((node) => {
        if (node.name === `trimming-${name}`)
          for (const shape of node.children) shape.visible = false;
      });
    for (const one of cast.current?.children ?? [])
      if (one.userData['browless'] === true) shaveBrows(gl, one);
    if (spec.cam === undefined) return;
    lens.position.set(...spec.cam.pos);
    lens.lookAt(look.set(...spec.cam.look));
    if (lens instanceof PerspectiveCamera && lens.fov !== spec.cam.fov) {
      lens.fov = spec.cam.fov;
      lens.updateProjectionMatrix();
    }
  });
  /* After the street has set its own sky and air for the frame, before the frame is drawn. */
  const fill = useRef<PointLight>(null);
  useFrame(({ camera: lens, internal }) => {
    const { sky, haze, fill: bounce } = spec.light ?? {};
    if (sky !== undefined) scene.backgroundIntensity = sky;
    if (haze !== undefined && scene.fog instanceof FogExp2) scene.fog.density = haze;
    if (fill.current !== null) {
      fill.current.intensity = bounce ?? 0;
      fill.current.position.copy(lens.position).setY(lens.position.y + 0.1);
    }
    /* A callback with a place in the queue stops the canvas drawing itself. Where
       the page has no post effects to draw it instead, that falls to this one. */
    if (internal.priority === 1) gl.render(scene, lens);
  }, 0.5);
  return (
    <CharacterEnvIntensity
      value={spec.outdoor === true ? OUTDOOR_ENV_INTENSITY : ROOM_ENV_INTENSITY}
    >
      {(spec.banks ?? []).map((bank, i) => (
        <SnowBank key={`bank-${String(i)}`} bank={bank} />
      ))}
      {/* The photographer's bounce: it reaches the cast and dies before the houses. */}
      <pointLight ref={fill} color="#fff3e2" distance={7} decay={2} intensity={0} />
      {spec.food === undefined ? null : <FoodStage foods={spec.food} />}
      <group ref={cast}>
        <Suspense fallback={null}>
          {(spec.cast ?? []).map((actor, i) => (
            <Actor key={`${actor.id}-${String(i)}`} actor={actor} outdoor={spec.outdoor === true} />
          ))}
        </Suspense>
      </group>
    </CharacterEnvIntensity>
  );
}
