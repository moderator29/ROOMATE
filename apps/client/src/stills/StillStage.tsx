/**
 * The photographer's stage: mounted by the film lens on any page opened
 * with `&film=still` (development builds only). It holds the camera where
 * `tools/stills/shoot.ts` puts it and stands the raccoons it asks for in
 * the scene, so a site still is the running game, framed.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { REST } from '@roomate/content';
import {
  Bone,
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
  type WebGLRenderer,
} from 'three';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import type { Motion } from '../scene/motion.ts';
import { CharacterEnvIntensity, OUTDOOR_ENV_INTENSITY } from '../scene/lighting/characterEnv.ts';
import { ROOM_ENV_INTENSITY } from '../scene/lighting/roomEnvironment.ts';
import { SnowBank } from './SnowBank.tsx';
import type { StillActor, StillSpec, Vec3 } from './stillStage.ts';

const DOWN = new Vector3(0, -1, 0);

function vec(v: Vector3): Vec3 {
  return [v.x, v.y, v.z];
}

const WHITE = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false });
const BLACK = new MeshBasicMaterial({ color: '#000000', toneMapped: false, fog: false });

/** Draws the cast alone, white on black, over whatever the frame just drew. */
function drawMatte(gl: WebGLRenderer, scene: Scene, camera: Camera, cast: Object3D): void {
  const shown: Object3D[] = [];
  const dressed: [Mesh, Material | Material[]][] = [];
  const dress = (root: Object3D, material: Material): void => {
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const own = node.material as Material | Material[];
      const first = Array.isArray(own) ? own[0] : own;
      /* See-through parts, such as lens glare, are not the raccoon's outline. */
      if (first?.transparent === true && material === WHITE) {
        if (node.visible) shown.push(node);
        node.visible = false;
        return;
      }
      dressed.push([node, own]);
      node.material = material;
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
  dress(cast, WHITE);
  const { background } = scene;
  scene.background = new Color('#000000');
  gl.setRenderTarget(null);
  gl.render(scene, camera);
  scene.background = background;
  for (const [mesh, material] of dressed) mesh.material = material;
  for (const node of shown) node.visible = true;
}

/** The screen box of one raccoon, from every vertex as posed. */
function boxOf(root: Object3D, camera: Camera): [number, number, number, number] {
  const box: [number, number, number, number] = [100, 100, 0, 0];
  const at = new Vector3();
  root.traverseVisible((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    const { count } = node.geometry.getAttribute('position');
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

function Actor({ actor }: { readonly actor: StillActor }): React.JSX.Element {
  const motion = useMemo<{ current: Motion }>(
    () => ({ current: { x: actor.x, z: actor.z, facing: 0, speed: 0, action: null } }),
    // The one motion for this actor's life; the effect below writes each new spec into it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useEffect(() => {
    const m = motion.current;
    m.x = actor.x;
    m.z = actor.z;
    m.facing = (actor.facing * Math.PI) / 180;
    m.speed = actor.speed ?? 0;
    m.action = actor.action ?? null;
    m.clip = actor.clip ?? null;
    m.expression = actor.face ?? null;
    m.talk = actor.talk ?? 0;
    m.held = actor.held ?? null;
    m.rest =
      actor.seat === undefined
        ? null
        : {
            origin: { x: actor.x, y: Math.max(0, actor.seat - REST.sitSink), z: actor.z },
            head: { x: actor.x, z: actor.z },
            facing: m.facing,
            pose: 'sit',
          };
    m.lookAt =
      actor.look === undefined ? null : { x: actor.look[0], y: actor.look[1], z: actor.look[2] };
  }, [actor, motion]);
  return (
    <group name={`still-${actor.id}`} position-y={actor.y ?? 0}>
      <CharacterRig characterId={actor.id} motion={motion} framed />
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
        if (cast.current !== null) drawMatte(gl, scene, camera, cast.current);
        return gl.domElement.toDataURL('image/png');
      },
      boxes: () =>
        (cast.current?.children ?? []).map((one) => ({
          id: one.name.replace('still-', ''),
          box: boxOf(one, camera),
        })),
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
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera: lens }) => {
    if (spec.cam === undefined) return;
    lens.position.set(...spec.cam.pos);
    lens.lookAt(look.set(...spec.cam.look));
    if (lens instanceof PerspectiveCamera && lens.fov !== spec.cam.fov) {
      lens.fov = spec.cam.fov;
      lens.updateProjectionMatrix();
    }
  });
  return (
    <CharacterEnvIntensity value={spec.outdoor === true ? OUTDOOR_ENV_INTENSITY : ROOM_ENV_INTENSITY}>
      {(spec.banks ?? []).map((bank, i) => (
        <SnowBank key={`bank-${String(i)}`} bank={bank} />
      ))}
      <group ref={cast}>
        <Suspense fallback={null}>
          {(spec.cast ?? []).map((actor, i) => (
            <Actor key={`${actor.id}-${String(i)}`} actor={actor} />
          ))}
        </Suspense>
      </group>
    </CharacterEnvIntensity>
  );
}
