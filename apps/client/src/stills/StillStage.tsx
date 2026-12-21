/**
 * The photographer's stage: mounted by the film lens on any page opened
 * with `&film=still` (development builds only). It holds the camera where
 * `tools/stills/shoot.ts` puts it and stands the raccoons it asks for in
 * the scene, so a site still is the running game, framed.
 */

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { REST } from '@roomate/content';
import { Bone, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import { registerDirectorCamera } from '../scene/nearFade.ts';
import type { Motion } from '../scene/motion.ts';
import { CharacterEnvIntensity, OUTDOOR_ENV_INTENSITY } from '../scene/lighting/characterEnv.ts';
import { ROOM_ENV_INTENSITY } from '../scene/lighting/roomEnvironment.ts';
import type { StillActor, StillSpec, Vec3 } from './stillStage.ts';

const DOWN = new Vector3(0, -1, 0);

function vec(v: Vector3): Vec3 {
  return [v.x, v.y, v.z];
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
    <group position-y={actor.y ?? 0}>
      <CharacterRig characterId={actor.id} motion={motion} framed />
    </group>
  );
}

export function StillStage(): React.JSX.Element {
  const [spec, setSpec] = useState<StillSpec>({});
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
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
  }, [scene, camera]);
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
      <Suspense fallback={null}>
        {(spec.cast ?? []).map((actor, i) => (
          <Actor key={`${actor.id}-${String(i)}`} actor={actor} />
        ))}
      </Suspense>
    </CharacterEnvIntensity>
  );
}
