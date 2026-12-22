/**
 * The sun, with a soft shadow fitted round the player (`HIGH-GEN-UPGRADE`
 * item 2). The shadow map covers the tier's reach either side of the focus
 * at the tier's map size (`GRAPHICS_TIERS`), so a phone keeps a sharp
 * shadow where it matters instead of a blurred one over the whole district.
 * The box follows the focus a few metres at a time, in whole texels
 * (`shadowFit.ts`), so walking never makes shadow edges crawl and what
 * stands still keeps its shadow between moves (`render/StillShadows.ts`).
 *
 * Soft edges come from PCF with a blur radius: the canvas must ask for
 * `shadows={{ type: PCFShadowMap }}` (three removed PCFSoftShadowMap).
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DirectionalLight, Object3D } from 'three';
import { CITY_LIGHT, SHADOW_STEP_M, type TierSettings } from '@roomate/content';
import { useStillShadows } from '../useStillShadows.ts';
import { takeShadowOnly } from '../shadowOnly.ts';
import { fitShadow } from './shadowFit.ts';

type Vec3 = readonly [number, number, number];

interface SunShadowProps {
  /** What the shadow must cover: the player, or the camera's target. Read every frame. */
  readonly focusRef: { readonly current: Vec3 };
  /** Any vector pointing at the sun. */
  readonly toSun: Vec3;
  readonly colour: string;
  readonly intensity: number;
  readonly settings: TierSettings;
}

export function SunShadow({
  focusRef,
  toSun,
  colour,
  intensity,
  settings,
}: SunShadowProps): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  const light = useMemo(() => new DirectionalLight(), []);
  const target = useMemo(() => new Object3D(), []);
  const held = useMemo(() => ({ current: light }), [light]);

  useEffect(() => {
    light.target = target;
    scene.add(target);
    return () => {
      scene.remove(target);
      light.dispose();
    };
  }, [scene, light, target]);

  useEffect(() => {
    light.color.set(colour);
    light.intensity = intensity;
  }, [light, colour, intensity]);

  useEffect(() => {
    light.castShadow = settings.shadows;
    const shadow = light.shadow;
    if (shadow.mapSize.x !== settings.shadowMapSize) {
      shadow.mapSize.set(settings.shadowMapSize, settings.shadowMapSize);
      shadow.map?.dispose();
      shadow.map = null;
    }
    shadow.radius = CITY_LIGHT.shadowRadius;
    shadow.bias = CITY_LIGHT.shadowBias;
    shadow.normalBias = CITY_LIGHT.shadowNormalBias;
  }, [light, settings]);

  useFrame(() => {
    const fit = fitShadow(
      focusRef.current,
      toSun,
      settings.shadowReach,
      settings.shadowMapSize,
      SHADOW_STEP_M,
    );
    light.position.set(...fit.position);
    target.position.set(...fit.target);
    target.updateMatrixWorld();
    const camera = light.shadow.camera;
    if (camera.right !== fit.half || camera.far !== fit.far) {
      camera.left = -fit.half;
      camera.right = fit.half;
      camera.top = fit.half;
      camera.bottom = -fit.half;
      camera.near = fit.near;
      camera.far = fit.far;
      camera.updateProjectionMatrix();
    }
  });
  useEffect(() => takeShadowOnly(scene, light), [scene, light]);
  /* After the light is placed: what stands still is only drawn again when it moves. */
  useStillShadows(held, settings.shadows);

  return <primitive object={light} />;
}
