/**
 * A home's light: the key through its windows and the lamps of the room he
 * is in, by the hour (`HomeShell.light`).
 *
 * The lamps drawn are always the same number (`ROOM_LAMPS_DRAWN`): three
 * compiles the count into every shader, so a room with two lamps lights two
 * and leaves the others dark, and walking from room to room compiles
 * nothing. None of them casts a shadow; the key does, and what the room
 * itself throws is kept between frames (`render/StillShadows.ts`).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Object3D, type DirectionalLight, type PointLight } from 'three';
import {
  homeLightAt,
  lampAt,
  ROOM_LAMPS_DRAWN,
  type HomeShell,
  type InteriorRoomDef,
} from '@roomate/content';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { useStillShadows } from '../../render/useStillShadows.ts';
import { setPoolsPainted } from '../props/materials.ts';

/** Metres the key's shadow is drawn either side of the room's middle. */
const REACH = 7.5;

export function HomeLamps({
  shell,
  room,
  hour,
}: {
  readonly shell: HomeShell;
  readonly room: InteriorRoomDef;
  readonly hour: number;
}): React.JSX.Element {
  useEffect(() => {
    setPoolsPainted(false);
    return () => setPoolsPainted(true);
  }, []);

  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const before = scene.environmentIntensity;
    return () => {
      scene.environmentIntensity = before;
    };
  }, [scene]);
  const { homeShadowMapSize } = useGraphicsTier().settings;
  const { key, reflection } = homeLightAt(shell, hour);
  const x = (room.x[0] + room.x[1]) / 2;
  const z = (room.z[0] + room.z[1]) / 2;
  const target = useMemo(() => new Object3D(), []);
  const light = useRef<DirectionalLight>(null);
  useEffect(() => {
    target.position.set(x, 0, z);
    target.updateMatrixWorld();
  }, [target, x, z]);

  const lit = useMemo(
    () => shell.light.lamps.filter((lamp) => lamp.room === room.id).slice(0, ROOM_LAMPS_DRAWN),
    [shell, room.id],
  );
  const bulbs = useRef<(PointLight | null)[]>([]);
  useFrame(({ clock, scene }, delta) => {
    /* The sky's picture lights a closed room far less than a street. */
    scene.environmentIntensity = reflection;
    const ease = 1 - Math.exp(-delta * 4);
    bulbs.current.forEach((bulb, i) => {
      if (bulb === null) return;
      const lamp = lit[i];
      let wanted = lamp === undefined ? 0 : lampAt(lamp, hour);
      if (lamp?.flicker !== undefined) {
        const t = clock.elapsedTime;
        wanted *= 1 + lamp.flicker * (Math.sin(t * 7.1) * 0.6 + Math.sin(t * 12.7 + 1) * 0.4);
      }
      bulb.intensity += (wanted - bulb.intensity) * ease;
    });
  });

  /* The room stands still, so its part of the key's shadow is drawn once and kept. */
  useStillShadows(light, true);

  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        color={key.colour}
        intensity={key.intensity}
        position={[x + key.from[0], key.from[1], z + key.from[2]]}
        target={target}
        castShadow
        shadow-mapSize={[homeShadowMapSize, homeShadowMapSize]}
        shadow-camera-left={-REACH}
        shadow-camera-right={REACH}
        shadow-camera-top={REACH}
        shadow-camera-bottom={-REACH}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
        shadow-bias={-0.0006}
        shadow-normalBias={0.025}
        shadow-radius={1.4}
      />
      {Array.from({ length: ROOM_LAMPS_DRAWN }, (_, i) => {
        const lamp = lit[i];
        return (
          <pointLight
            key={i}
            ref={(bulb) => {
              bulbs.current[i] = bulb;
            }}
            position={lamp === undefined ? [x, 2, z] : [...lamp.at]}
            color={lamp?.colour ?? '#ffffff'}
            intensity={0}
            distance={lamp?.reach ?? 1}
            decay={1.7}
          />
        );
      })}
    </>
  );
}
