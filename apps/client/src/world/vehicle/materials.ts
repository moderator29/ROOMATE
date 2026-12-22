/**
 * The fleet's four materials: clearcoat paint, tinted glass, lit lenses and
 * a soft shadow on the road.
 *
 * Paint and trim share one mesh. A `paint` weight on each vertex says how
 * much of the vehicle's own colour it takes, and the same weight moves the
 * finish: paint is glossy under a clearcoat, trim is satin plastic, a tyre
 * is rubber. So one draw paints every car on the street its own colour and
 * leaves every grille black.
 *
 * The lenses read their state from the batch colour, one channel each: red
 * is the headlamps, green the tail and brake lamps, blue the indicators and
 * the reversing lamp as bits. A car braking and a car indicating are the
 * same draw as the car parked beside them.
 */

import {
  DataTexture,
  DoubleSide,
  LinearFilter,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  RGBAFormat,
  UnsignedByteType,
  type Texture,
} from 'three';
import { VEHICLE_LOOK } from '@roomate/content';
import { joinFamily } from '../../render/foundation/shaderFamily.ts';

/** Vertex colour times the batch colour, by how much paint the vertex takes. */
const PAINTED_COLOUR = /* glsl */ `
#if defined( USE_COLOR ) || defined( USE_BATCHING_COLOR )
  vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR
  vColor.rgb *= color;
#endif
#ifdef USE_BATCHING_COLOR
  vColor.rgb *= mix( vec3( 1.0 ), getBatchingColor( getIndirectIndex( gl_DrawID ) ).rgb, paint );
#endif
  vPaint = paint;
`;

export interface FinishSpec {
  /** Where `paint` is 1. */
  readonly paintRoughness: number;
  readonly paintMetalness: number;
  readonly clearcoat: number;
  /** Where `paint` is 0. */
  readonly trimRoughness: number;
  readonly trimMetalness: number;
}

export function paintMaterial(spec: FinishSpec): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: spec.paintRoughness,
    metalness: spec.paintMetalness,
    clearcoat: spec.clearcoat,
    clearcoatRoughness: VEHICLE_LOOK.paint.clearcoatRoughness,
  });
  joinFamily(material, 'fleet-paint', (shader) => {
    shader.uniforms['trimRoughness'] = { value: spec.trimRoughness };
    shader.uniforms['trimMetalness'] = { value: spec.trimMetalness };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float paint;\nvarying float vPaint;',
      )
      .replace('#include <color_vertex>', PAINTED_COLOUR);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vPaint;\nuniform float trimRoughness;\nuniform float trimMetalness;',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix( trimRoughness, roughnessFactor, vPaint );',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix( trimMetalness, metalnessFactor, vPaint );',
      )
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vPaint;\n#endif',
      );
  });
  return material;
}

export function bodyMaterial(): MeshPhysicalMaterial {
  return paintMaterial({
    paintRoughness: VEHICLE_LOOK.paint.roughness,
    paintMetalness: VEHICLE_LOOK.paint.metalness,
    clearcoat: VEHICLE_LOOK.paint.clearcoat,
    trimRoughness: VEHICLE_LOOK.trim.roughness,
    trimMetalness: VEHICLE_LOOK.trim.metalness,
  });
}

/** Rims take the rim finish as paint; the tyre is rubber. */
export function wheelMaterial(): MeshPhysicalMaterial {
  const material = paintMaterial({
    paintRoughness: 0.28,
    paintMetalness: 0.85,
    clearcoat: 0.6,
    trimRoughness: 0.88,
    trimMetalness: 0,
  });
  /* Lying snow does not settle on a wheel that turns, nor under an arch. */
  material.userData.roomateSnow = true;
  return material;
}

export function glassMaterial(): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: VEHICLE_LOOK.glass.colour,
    roughness: VEHICLE_LOOK.glass.roughness,
    metalness: 0.1,
    transparent: true,
    opacity: VEHICLE_LOOK.glass.opacity,
    envMapIntensity: 1.6,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });
}

/**
 * Lenses: dim by day, lit by the state in the batch colour.
 *
 * Roles (`LAMP_CODE`): 0 head, 1 tail, 2 left indicator, 3 right indicator,
 * 4 reversing, 5 a sign (the taxi's roof lamp, the bus's blind).
 */
const LAMP_COLOUR = /* glsl */ `
  vColor = vec4( 1.0 );
  vColor.rgb *= color;
  float level = 0.0;
  float off = ${VEHICLE_LOOK.lamps.headOffShare.toFixed(3)};
#ifdef USE_BATCHING_COLOR
  vec4 state = getBatchingColor( getIndirectIndex( gl_DrawID ) );
  float bits = floor( state.b * 8.0 + 0.5 );
  float leftOn = mod( bits, 2.0 );
  float rightOn = mod( floor( bits / 2.0 ), 2.0 );
  float reverseOn = mod( floor( bits / 4.0 ), 2.0 );
  if ( lamp < 0.5 ) { level = state.r; off = ${VEHICLE_LOOK.lamps.headOffShare.toFixed(3)}; }
  else if ( lamp < 1.5 ) { level = state.g; off = ${VEHICLE_LOOK.lamps.tailOffShare.toFixed(3)}; }
  else if ( lamp < 2.5 ) { level = leftOn; off = ${VEHICLE_LOOK.lamps.indicatorOffShare.toFixed(3)}; }
  else if ( lamp < 3.5 ) { level = rightOn; off = ${VEHICLE_LOOK.lamps.indicatorOffShare.toFixed(3)}; }
  else if ( lamp < 4.5 ) { level = reverseOn; off = ${VEHICLE_LOOK.lamps.reverseOffShare.toFixed(3)}; }
  else { level = 0.45 + 0.55 * state.r; off = 0.6; }
#endif
  vColor.rgb *= mix( off, 1.0, level ) * ( 1.0 + level * 0.9 );
`;

export function lampMaterial(): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader): void => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float lamp;')
      .replace('#include <color_vertex>', LAMP_COLOUR);
  };
  material.customProgramCacheKey = (): string => 'fleet-lamps';
  return material;
}

/** A soft dark pad, rounded at the corners, built in code: no image to load. */
function shadowTexture(): Texture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = Math.abs((x + 0.5) / size - 0.5) * 2;
      const v = Math.abs((y + 0.5) / size - 0.5) * 2;
      /* A rounded rectangle's distance, softened towards the edge. */
      const qx = Math.max(u - 0.55, 0);
      const qy = Math.max(v - 0.7, 0);
      const d = Math.hypot(qx / 0.45, qy / 0.3);
      const alpha = Math.max(0, Math.min(1, 1 - d)) ** 1.6;
      const i = (y * size + x) * 4;
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = Math.round(alpha * 255);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function shadowMaterial(): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: '#000000',
    map: shadowTexture(),
    transparent: true,
    opacity: VEHICLE_LOOK.shadow.opacity,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
