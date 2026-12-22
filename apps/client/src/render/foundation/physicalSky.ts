/**
 * The physical sky, built from `@takram/three-atmosphere` and
 * `@takram/three-clouds`: one post effect that draws the sky behind
 * everything and the air in front of the far buildings, and on tablets and
 * desktops a cloud layer that the same air lights.
 *
 * The libraries work on the real globe (Earth-centred coordinates, metres).
 * The game's world is placed on it once (`worldToEcef`), and the game's own
 * sun, from its own clock, is turned into the globe's frame each time the
 * hour moves (`sunInEcef`). Nothing here reads a calendar.
 */

import {
  Color,
  Data3DTexture,
  Matrix4,
  NearestFilter,
  RedFormat,
  RepeatWrapping,
  Vector3,
} from 'three';
import type { Camera, WebGLRenderer } from 'three';
import { Ellipsoid, Geodetic, radians } from '@takram/three-geospatial';
import {
  AerialPerspectiveEffect,
  AtmosphereParameters,
  PrecomputedTexturesGenerator,
} from '@takram/three-atmosphere';
import {
  CloudShape,
  CloudShapeDetail,
  CloudsEffect,
  LocalWeather,
  Turbulence,
  type CloudsQualityPreset,
} from '@takram/three-clouds';
import { PHYSICAL_SKY } from '@roomate/content';
import { lendRenderer } from './lendRenderer.ts';

type Vec3 = readonly [number, number, number];

/**
 * The game's world on the globe: x north, y up, z east, at the latitude in
 * `PHYSICAL_SKY`, so the world's y is the sky's up and the horizon is level.
 */
export function worldToEcef(
  latitude: number = PHYSICAL_SKY.latitude,
  longitude: number = PHYSICAL_SKY.longitude,
): Matrix4 {
  const origin = new Geodetic(radians(longitude), radians(latitude), 0).toECEF();
  return Ellipsoid.WGS84.getNorthUpEastFrame(origin, new Matrix4());
}

/** A direction toward the sun in world space, turned into the globe's frame. */
export function sunInEcef(toSun: Vec3, frame: Matrix4, out: Vector3 = new Vector3()): Vector3 {
  return out.set(toSun[0], toSun[1], toSun[2]).normalize().transformDirection(frame);
}

/**
 * Noise for the clouds' ray marcher to jitter its steps with, one slice a
 * frame. Interleaved gradient noise (Jimenez 2014), each slice shifted by a
 * golden-ratio step: it breaks up banding the way blue noise does, it is
 * made here and needs no download.
 */
export function marchNoise(
  size: number = PHYSICAL_SKY.noiseSize,
  depth: number = PHYSICAL_SKY.noiseDepth,
): Data3DTexture {
  const data = new Uint8Array(size * size * depth);
  for (let z = 0; z < depth; z += 1) {
    const shift = z * 5.588238;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const ign = (52.9829189 * ((0.06711056 * (x + shift) + 0.00583715 * (y + shift)) % 1)) % 1;
        data[(z * size + y) * size + x] = Math.floor(ign * 255);
      }
    }
  }
  const texture = new Data3DTexture(data, size, size, depth);
  texture.format = RedFormat;
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.wrapR = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The sky's light is physical, far dimmer per unit than the scene's lamps
 * and materials are lit; this scales the effect's radiance to the scene's
 * exposure without touching the scene.
 */
function expose(effect: AerialPerspectiveEffect, scale: number): void {
  effect.uniforms.get('SUN_SPECTRAL_RADIANCE_TO_LUMINANCE').value.multiplyScalar(scale);
  effect.uniforms.get('SKY_SPECTRAL_RADIANCE_TO_LUMINANCE').value.multiplyScalar(scale);
}

/** The sky's effects for a post stack, and how to aim and free them. */
export interface PhysicalSky {
  /** In the order they go into the stack, before bloom and tone mapping. */
  readonly effects: readonly (AerialPerspectiveEffect | CloudsEffect)[];
  /** Settles once the lookup tables are built; never, on a device that cannot build them. */
  readonly ready: Promise<void>;
  /** Points the sky's sun along a world direction toward it. */
  aim(toSun: Vec3): void;
  /** Sets how much of the sky the clouds cover; nothing without clouds. */
  cover(coverage: number): void;
  dispose(): void;
}

interface PhysicalSkyOptions {
  readonly clouds: boolean;
  readonly cloudQuality?: CloudsQualityPreset;
}

/**
 * Builds the sky for one renderer and camera. The atmosphere's lookup
 * tables are computed on the GPU (`PrecomputedTexturesGenerator`), so no
 * file is fetched; until they are ready the sky draws black for a frame.
 */
export function makePhysicalSky(
  renderer: WebGLRenderer,
  camera: Camera,
  options: PhysicalSkyOptions,
): PhysicalSky {
  const frame = worldToEcef();
  const sun = new Vector3(0, 1, 0);
  const loan = lendRenderer(renderer);
  const generator = new PrecomputedTexturesGenerator(loan.renderer);
  /* Past the edge of the world the ground runs on to the horizon in the
     colour of distant land, so the sky never sits on a black band. */
  const atmosphere = new AtmosphereParameters({
    groundAlbedo: new Color(PHYSICAL_SKY.groundAlbedo),
  });
  const air = new AerialPerspectiveEffect(
    camera,
    { sky: true, sun: true, moon: false, ground: false },
    atmosphere,
  );
  air.worldToECEFMatrix.copy(frame);
  expose(air, PHYSICAL_SKY.skyExposure);
  Object.assign(air, generator.textures);

  let clouds: CloudsEffect | null = null;
  let noise: Data3DTexture | null = null;
  if (options.clouds) {
    const made = new CloudsEffect(camera, {}, atmosphere);
    made.worldToECEFMatrix.copy(frame);
    made.qualityPreset = options.cloudQuality ?? PHYSICAL_SKY.cloudQuality;
    made.localWeatherTexture = new LocalWeather();
    made.shapeTexture = new CloudShape();
    made.shapeDetailTexture = new CloudShapeDetail();
    made.turbulenceTexture = new Turbulence();
    noise = marchNoise();
    made.stbnTexture = noise;
    Object.assign(made, generator.textures);
    /* The clouds hand the air their colour and shadow as they are made. */
    made.events.addEventListener('change', () => {
      air.overlay = made.atmosphereOverlay;
      air.shadow = made.atmosphereShadow;
      air.shadowLength = made.atmosphereShadowLength;
    });
    clouds = made;
  }

  /* The tables are built a step at a time in idle moments between frames
     (the library brings its own timer where there is no idle callback). */
  /* A device that cannot build the tables never reports ready, so a scene
     keeps its own backdrop rather than a black sky. */
  const ready = generator.update(atmosphere).then(
    () => undefined,
    () => new Promise<void>(() => undefined),
  );

  return {
    effects: clouds === null ? [air] : [clouds, air],
    ready,
    aim(toSun) {
      sunInEcef(toSun, frame, sun);
      air.sunDirection.copy(sun);
      clouds?.sunDirection.copy(sun);
    },
    cover(coverage) {
      if (clouds !== null) clouds.coverage = coverage;
    },
    dispose() {
      air.dispose();
      clouds?.dispose();
      noise?.dispose();
      generator.dispose();
      /* Not finished yet, it would wait for an idle moment to stop. */
      loan.takeBack();
    },
  };
}
