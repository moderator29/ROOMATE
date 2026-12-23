/**
 * The real lights of a staged home scene: the key through the windows, the
 * lamps that are on, and the bulb inside the fridge (`HomeLightLook` in
 * `packages/content/src/render/homeLight.ts`).
 *
 * While these are up, the painted floor pools are turned off. A real lamp
 * already throws its own pool, and a painted one on top reads as a pale
 * disc (`docs/research/2026-12-15-apartment-quality.md` §1).
 *
 * The fridge cone follows `doorOpen`, the same number the leaf and the shelf
 * of groceries read, so the light can never disagree with the door.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, type PointLight, type SpotLight } from 'three';
import type { HomeLightLook, InteriorObjectDef } from '@roomate/content';
import { doorOpen } from '../../game/doorSwing.ts';
import { setPoolsPainted } from '../props/materials.ts';

const DEG = Math.PI / 180;

/** Shadow map size for the practical lights: soft, and cheap enough for two. */
const PRACTICAL_SHADOW = 1024;

export interface HomeLightsProps {
  readonly look: HomeLightLook;
  readonly objects: readonly InteriorObjectDef[];
  /** The middle of the home, on the floor: where the key aims. */
  readonly centre: readonly [number, number];
}

export function HomeLights({ look, objects, centre }: HomeLightsProps): React.JSX.Element {
  useEffect(() => {
    setPoolsPainted(false);
    return () => setPoolsPainted(true);
  }, []);

  const keyTarget = useMemo(() => {
    const target = new Object3D();
    target.position.set(centre[0], 0, centre[1]);
    return target;
  }, [centre]);

  const lamps = useMemo(
    () =>
      look.lamps.flatMap((lamp) => {
        const object = objects.find((one) => one.id === lamp.objectId);
        return object === undefined ? [] : [{ lamp, object }];
      }),
    [look.lamps, objects],
  );

  const fridge = useMemo(() => objects.find((one) => one.kind === 'fridge'), [objects]);

  return (
    <>
      <primitive object={keyTarget} />
      <directionalLight
        color={look.key.colour}
        intensity={look.key.intensity}
        position={[centre[0] + look.key.from[0], look.key.from[1], centre[1] + look.key.from[2]]}
        target={keyTarget}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0006}
        /* A low sun rakes the table top: at 0.02 it striped it with its own shadow. */
        shadow-normalBias={0.05}
        /* At 5 the soft edge was wide enough to show the grain it is made of, on a table close up. */
        shadow-radius={look.key.softness ?? 3}
      />
      {lamps.map(({ lamp, object }) => (
        <pointLight
          key={lamp.objectId}
          position={[object.x, lamp.height, object.z]}
          color={lamp.colour}
          intensity={lamp.intensity}
          distance={lamp.reach}
          decay={1.6}
          castShadow={lamp.shadows}
          shadow-mapSize={[PRACTICAL_SHADOW, PRACTICAL_SHADOW]}
          shadow-bias={-0.002}
          shadow-radius={6}
        />
      ))}
      {fridge === undefined ? null : <FridgeLight look={look} fridge={fridge} />}
    </>
  );
}

/** The cone out of an open fridge, plus a little cold fill on whoever is in it. */
function FridgeLight({
  look,
  fridge,
}: {
  readonly look: HomeLightLook;
  readonly fridge: InteriorObjectDef;
}): React.JSX.Element {
  const spot = useRef<SpotLight>(null);
  const face = useRef<PointLight>(null);
  // The fridge faces +z before its own rotation; out of the door is that way.
  const turn = fridge.rotation * DEG;
  const outX = Math.sin(turn);
  const outZ = Math.cos(turn);
  const front = fridge.depth / 2;
  const target = useMemo(() => {
    const aim = new Object3D();
    aim.position.set(fridge.x + outX * 2.6, 0, fridge.z + outZ * 2.6);
    return aim;
  }, [fridge, outX, outZ]);

  useFrame(() => {
    const open = doorOpen(fridge.id);
    if (spot.current) {
      spot.current.intensity = look.fridge.intensity * open;
      spot.current.visible = open > 0.01;
    }
    if (face.current) {
      face.current.intensity = look.fridge.intensity * 0.06 * open;
      face.current.visible = open > 0.01;
    }
  });

  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={spot}
        position={[
          fridge.x + outX * (front - 0.12),
          fridge.height * 0.72,
          fridge.z + outZ * (front - 0.12),
        ]}
        target={target}
        color={look.fridge.colour}
        intensity={0}
        distance={look.fridge.reach}
        angle={look.fridge.cone * DEG}
        penumbra={look.fridge.penumbra}
        decay={1.6}
      />
      <pointLight
        ref={face}
        position={[fridge.x + outX * (front + 0.5), 1.05, fridge.z + outZ * (front + 0.5)]}
        color={look.fridge.colour}
        intensity={0}
        distance={2.2}
        decay={1.5}
      />
    </>
  );
}
