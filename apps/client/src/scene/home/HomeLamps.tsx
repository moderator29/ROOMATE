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
  eveningShare,
  homeLightAt,
  lampAt,
  ROOM_LAMPS_DRAWN,
  type HomeLight,
  type InteriorRoomDef,
} from '@roomate/content';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { useStillShadows } from '../../render/useStillShadows.ts';
import { setWallLight } from '../lighting/placeLight.ts';
import { setShadesLit } from '../props/litShades.ts';
import { setPoolsPainted } from '../props/materials.ts';

/** Metres the key's shadow is drawn either side of the room's middle. */
const REACH = 7.5;
/** Candela below which a lamp may be moved without anybody seeing it go. */
const DARK = 0.12;

export function HomeLamps({
  shell,
  room,
  hour,
  drawn = ROOM_LAMPS_DRAWN,
}: {
  readonly shell: { readonly light: HomeLight };
  readonly room: InteriorRoomDef;
  readonly hour: number;
  /** How many lamps this home has room for: one number for all of its rooms. */
  readonly drawn?: number;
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
  useEffect(() => setShadesLit(eveningShare(hour)), [hour]);
  const { homeShadowMapSize } = useGraphicsTier().settings;
  const { key, reflection, onBodies } = homeLightAt(shell, hour);
  useEffect(() => {
    setWallLight(scene, onBodies ?? null);
    return () => setWallLight(scene, null);
  }, [scene, onBodies]);
  const [x, z] = shell.light.covers?.[room.id]?.at ?? [
    (room.x[0] + room.x[1]) / 2,
    (room.z[0] + room.z[1]) / 2,
  ];
  const covers = shell.light.covers?.[room.id];
  const across = covers?.across ?? REACH;
  const below = covers?.below ?? REACH;
  const above = covers?.above ?? REACH;
  const target = useMemo(() => new Object3D(), []);
  const light = useRef<DirectionalLight>(null);
  useEffect(() => {
    target.position.set(x, 0, z);
    target.updateMatrixWorld();
  }, [target, x, z]);
  useEffect(() => {
    light.current?.shadow.camera.updateProjectionMatrix();
  }, [across, below, above]);

  const wanted = useMemo(
    () => shell.light.lamps.filter((lamp) => lamp.room === room.id).slice(0, drawn),
    [shell, room.id, drawn],
  );
  const lit = useRef(wanted);
  const bulbs = useRef<(PointLight | null)[]>([]);
  const placed = useRef(false);
  useFrame(({ clock, scene }, delta) => {
    /* The sky's picture lights a closed room far less than a street. */
    scene.environmentIntensity = reflection;
    /*
     * There are only so many real lamps, so the next room's are these ones,
     * moved. They go down where they are, move in the dark, and come up
     * there: a lamp is never seen to jump.
     */
    const moving = lit.current !== wanted;
    const ease = 1 - Math.exp(-delta * (moving ? 14 : 4));
    let brightest = 0;
    bulbs.current.forEach((bulb, i) => {
      if (bulb === null) return;
      const lamp = moving ? undefined : lit.current[i];
      let level = lamp === undefined ? 0 : lampAt(lamp, hour);
      if (lamp?.flicker !== undefined) {
        const t = clock.elapsedTime;
        level *= 1 + lamp.flicker * (Math.sin(t * 7.1) * 0.6 + Math.sin(t * 12.7 + 1) * 0.4);
      }
      bulb.intensity += (level - bulb.intensity) * ease;
      brightest = Math.max(brightest, bulb.intensity);
    });
    if (placed.current && (!moving || brightest > DARK)) return;
    placed.current = true;
    lit.current = wanted;
    bulbs.current.forEach((bulb, i) => {
      const lamp = wanted[i];
      if (bulb === null || lamp === undefined) return;
      bulb.position.set(lamp.at[0], lamp.at[1], lamp.at[2]);
      bulb.color.set(lamp.colour);
      bulb.distance = lamp.reach;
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
        shadow-camera-left={-across}
        shadow-camera-right={across}
        shadow-camera-top={above}
        shadow-camera-bottom={-below}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-bias={-0.0006}
        shadow-normalBias={0.025}
        shadow-radius={1.4}
      />
      {Array.from({ length: drawn }, (_, i) => (
        <pointLight
          key={i}
          ref={(bulb) => {
            bulbs.current[i] = bulb;
          }}
          intensity={0}
          distance={1}
          decay={1.7}
        />
      ))}
    </>
  );
}
