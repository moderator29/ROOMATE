/**
 * The harbour's materials, shared by the quay, the pier, the lighthouse and
 * the cafes so `MergeLocal` folds them into a few batches. The glowing
 * ones (lamp heads, the lantern, the kiosks' windows, the pier's bulbs)
 * come up as the light goes and stay down by day.
 */

import { useEffect, useMemo } from 'react';
import { CanvasTexture, Color, LinearFilter, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { COAST_TOWN_SEA, HARBOUR } from '@roomate/content';
import { pavingTexture, planksTexture, worldUv } from './harbourTextures.ts';

const C = HARBOUR.colours;
const HARBOUR_WATERLINE = COAST_TOWN_SEA.level;
const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';

function signTexture(name: string, ground: string, ink: string): CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 160;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = ground;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = ink;
  g.font = `700 96px ${TYPE}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name, c.width / 2, c.height / 2 + 6);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.anisotropy = 8;
  return t;
}

/**
 * Granite, grey and brown in patches across the world, darkened and glossed
 * where the sea wets it (founder, 16 December: "real rocks", not grass).
 */
function graniteMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const grey = new Color(C.rock);
  const brown = new Color(C.rockBrown);
  const wet = new Color(C.rockWet);
  const v = (c: Color): string => `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
  const waterline = (HARBOUR_WATERLINE + 0.55).toFixed(3);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRockWorld;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvRockWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRockWorld;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float patchy = fract(sin(dot(floor(vRockWorld.xz * 0.45), vec2(12.9898, 78.233))) * 43758.5453);
        float grain = fract(sin(dot(floor(vRockWorld * 6.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 stone = mix(${v(grey)}, ${v(brown)}, smoothstep(0.35, 0.75, patchy)) * (0.86 + grain * 0.22);
        float wetBand = 1.0 - smoothstep(${waterline} - 0.2, ${waterline} + 0.35, vRockWorld.y);
        diffuseColor.rgb = mix(stone, ${v(wet)}, wetBand * 0.8);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.28, 1.0 - smoothstep(${waterline} - 0.2, ${waterline} + 0.35, vRockWorld.y));`,
      );
  };
  material.customProgramCacheKey = () => 'harbour-granite';
  return material;
}

export function useHarbourMaterials(night: number, wet: number) {
  const m = useMemo(() => {
    const std = (color: string, roughness = 0.8, metalness = 0): MeshStandardMaterial =>
      new MeshStandardMaterial({ color, roughness, metalness });
    const glow = (color: string): MeshStandardMaterial =>
      new MeshStandardMaterial({
        color,
        roughness: 0.4,
        emissive: new Color(color),
        emissiveIntensity: 0,
      });
    const signs = HARBOUR.cafeNames.map((name, i) => {
      const map = signTexture(name, HARBOUR.colours.awnings[i % 3] ?? C.cafeWall, C.cafeWall);
      return new MeshStandardMaterial({ map, roughness: 0.6 });
    });
    const chandlerySign = new MeshStandardMaterial({
      map: signTexture(HARBOUR.chandlery.name, C.chandlery, C.cafeWall),
      roughness: 0.6,
    });
    const paving = new MeshStandardMaterial({ map: pavingTexture(), roughness: 0.85 });
    worldUv(paving, 4, 'paving');
    const planks = new MeshStandardMaterial({ map: planksTexture(), roughness: 0.8 });
    worldUv(planks, 2, 'planks');
    return {
      paving,
      planks,
      chandlerySign,
      rope: std(C.rope, 0.9),
      net: std(C.net, 0.95),
      crate: std(C.crate, 0.8),
      puddle: new MeshStandardMaterial({
        color: C.puddle,
        roughness: 0.04,
        metalness: 0.2,
        transparent: true,
        opacity: 0,
      }),
      stone: std(C.stone, 0.9),
      stoneDark: std(C.stoneDark, 0.95),
      coping: std(C.quayEdge, 0.8),
      timber: std(C.timber, 0.85),
      timberDark: std(C.timberDark, 0.9),
      pontoon: std(C.pontoon, 0.85),
      float: std(C.float, 0.6),
      rock: graniteMaterial(),
      metal: std(C.bollard, 0.5, 0.4),
      rail: std(C.rail, 0.5, 0.2),
      lighthouse: std(C.lighthouseWhite, 0.6),
      band: std(C.lighthouseBand, 0.6),
      cafeWall: std(C.cafeWall, 0.8),
      table: std(C.table, 0.5),
      chair: std(C.chair, 0.6),
      bench: std(C.bench, 0.8),
      life: std(C.life, 0.6),
      awnings: C.awnings.map((colour) => std(colour, 0.85)),
      signs,
      lampGlow: glow(C.lampGlow),
      lantern: glow(C.lanternGlass),
      window: glow(C.lampGlow),
    };
  }, []);

  /* Set while rendering, not after: `MergeLocal` bakes its batches in a layout effect that runs first. */
  useMemo(() => {
    m.lampGlow.emissiveIntensity = night * 3.2;
    m.lantern.emissiveIntensity = 0.4 + night * 4;
    m.window.emissiveIntensity = night * 1.4;
    /* Rain darkens the stone and the boards and lays a sheen on them; the puddles fill. */
    m.paving.roughness = 0.85 - wet * 0.55;
    m.paving.color.setScalar(1 - wet * 0.32);
    m.planks.roughness = 0.8 - wet * 0.45;
    m.planks.color.setScalar(1 - wet * 0.3);
    m.puddle.opacity = wet * 0.85;
    m.puddle.visible = wet > 0;
  }, [m, night, wet]);

  useEffect(
    () => () => {
      for (const value of Object.values(m)) {
        const list = Array.isArray(value) ? value : [value];
        for (const material of list) {
          material.map?.dispose();
          material.dispose();
        }
      }
    },
    [m],
  );
  return m;
}

export type HarbourMaterials = ReturnType<typeof useHarbourMaterials>;
