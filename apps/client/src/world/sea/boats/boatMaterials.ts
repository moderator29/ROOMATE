/**
 * The boats' paints, one material per slot (`BOAT_SLOTS`), shared by every
 * boat in the harbour. The hull is painted by height in its own frame:
 * antifouling below the waterline, a dark boot stripe on it, and the
 * topsides in each boat's instance colour above; a thin wet line darkens
 * where the water laps. Windows glow warm once the light goes. The canvas
 * and accent slots are white, painted per boat by instance colour.
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshStandardMaterial, type Material } from 'three';
import { BOAT_PAINT } from '@roomate/content';
import type { BoatSlot } from './boatKit.ts';

export type BoatMaterials = Readonly<Record<BoatSlot, Material>>;

function hullMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.02,
    side: DoubleSide,
  });
  const antifoul = new Color(BOAT_PAINT.antifoul);
  const stripe = new Color(BOAT_PAINT.stripe);
  const v = (c: Color): string => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHullY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHullY = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHullY;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float boot = smoothstep(0.015, 0.03, vHullY) * (1.0 - smoothstep(0.13, 0.145, vHullY));
        diffuseColor.rgb = vHullY < 0.02 ? ${v(antifoul)} : mix(diffuseColor.rgb, ${v(stripe)}, boot);
        diffuseColor.rgb *= 1.0 - 0.25 * (1.0 - smoothstep(0.14, 0.35, vHullY)) * step(0.02, vHullY);`,
      );
  };
  material.customProgramCacheKey = () => 'boat-hull';
  return material;
}

export function useBoatMaterials(night: number): BoatMaterials {
  const materials = useMemo(() => {
    const standard = (color: string, roughness: number, metalness = 0): MeshStandardMaterial =>
      new MeshStandardMaterial({ color, roughness, metalness });
    return {
      hull: hullMaterial(),
      deck: standard(BOAT_PAINT.deck, 0.78),
      white: standard(BOAT_PAINT.cabin, 0.42),
      glass: new MeshStandardMaterial({
        color: BOAT_PAINT.glass,
        roughness: 0.08,
        metalness: 0.4,
        emissive: new Color(BOAT_PAINT.windowGlow),
        emissiveIntensity: 0,
      }),
      metal: standard(BOAT_PAINT.mast, 0.35, 0.6),
      canvas: new MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      accent: new MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
    };
  }, []);

  useEffect(() => {
    const glass = materials.glass;
    if (glass instanceof MeshStandardMaterial) glass.emissiveIntensity = night * 1.6;
  }, [materials, night]);

  useEffect(
    () => () => {
      Object.values(materials).forEach((m) => m.dispose());
    },
    [materials],
  );
  return materials;
}
