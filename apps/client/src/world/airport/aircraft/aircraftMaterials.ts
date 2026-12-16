/**
 * The materials an airliner is drawn with: lacquered paint from its shape's
 * livery atlas, bare aluminium for the wings, dark composite for fan faces
 * and tyres. Every one reflects the scene's sky, so the paint picks up a
 * real highlight along the crown and the wings read as metal.
 *
 * The paint reads its livery band from a per-aircraft attribute, so one
 * instanced call draws a mixed fleet.
 */

import { Color, DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import { LIVERIES } from '@roomate/content';
import type { AirframeSlot } from './airframeGeometry.ts';

/** How brightly a lit cabin window glows, over its lit colour. */
const WINDOW_GLOW = 2.2;

/** The per-instance attribute that picks a livery band. */
export const LIVERY_ATTRIBUTE = 'aLivery';

export function paintMaterial(atlas: Texture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: atlas,
    roughness: 0.3,
    metalness: 0.05,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float ${LIVERY_ATTRIBUTE};`)
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.y = (vMapUv.y + ${LIVERY_ATTRIBUTE}) / ${LIVERIES.length.toFixed(1)};\n#endif`,
      );
    /* A lit cabin window is painted with alpha under one (`liveryAtlas.ts`): it glows with its own colour, and the paint stays opaque. */
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${WINDOW_GLOW.toFixed(2)} * (1.0 - diffuseColor.a);\ndiffuseColor.a = 1.0;`,
    );
  };
  material.customProgramCacheKey = () => 'aircraft-livery';
  return material;
}

/** Every slot but the paint, shared by every shape. */
export function plainMaterials(): Record<Exclude<AirframeSlot, 'paint'>, MeshStandardMaterial> {
  return {
    metal: new MeshStandardMaterial({
      color: new Color('#d9dce0'),
      metalness: 0.32,
      roughness: 0.38,
      side: DoubleSide,
    }),
    dark: new MeshStandardMaterial({
      color: new Color('#1d2127'),
      metalness: 0.4,
      roughness: 0.5,
      side: DoubleSide,
    }),
    gearMetal: new MeshStandardMaterial({
      color: new Color('#b5b9be'),
      metalness: 0.6,
      roughness: 0.4,
    }),
    gearDark: new MeshStandardMaterial({
      color: new Color('#1f2124'),
      metalness: 0,
      roughness: 0.85,
    }),
  };
}
