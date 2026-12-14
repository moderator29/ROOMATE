/**
 * The station's materials, made once per look (day or night).
 *
 * PBR throughout (`MeshStandardMaterial`): the hall reads as stone, glass,
 * painted steel and timber because each has its own roughness and metalness
 * and the environment reflects in the glass. At night the same materials
 * carry their glow: the ceiling panels, the lit signs and the windows round
 * the forecourt.
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type Texture } from 'three';
import { RIVERSIDE_CENTRAL } from '@roomate/content';
import {
  asphaltTexture,
  ballastTexture,
  concreteTexture,
  facadeTexture,
  poolTexture,
  roofTexture,
  slabTexture,
  slatTexture,
  tactileTexture,
  windowGlowTexture,
} from './railTextures.ts';

const C = RIVERSIDE_CENTRAL.colours;

/** A hex colour as sRGB bytes, for drawing on a canvas (no colour management). */
function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function std(
  colour: string,
  roughness: number,
  metalness = 0,
  map: Texture | null = null,
): MeshStandardMaterial {
  /* A map already carries the colour: tinting it again would darken it twice. */
  return new MeshStandardMaterial({
    color: map === null ? colour : '#ffffff',
    roughness,
    metalness,
    map,
  });
}

function doubleSided(material: MeshStandardMaterial): MeshStandardMaterial {
  material.side = DoubleSide;
  return material;
}

function metres(map: Texture | null, across: number, up: number): Texture | null {
  if (map === null) return null;
  map.repeat.set(1 / across, 1 / up);
  return map;
}

function tiled(map: Texture | null, metres: number): Texture | null {
  if (map === null) return null;
  map.repeat.set(1 / metres, 1 / metres);
  return map;
}

export interface StationMaterials {
  readonly paving: MeshStandardMaterial;
  readonly floor: MeshStandardMaterial;
  readonly plinth: MeshStandardMaterial;
  readonly concrete: MeshStandardMaterial;
  readonly tactile: MeshStandardMaterial;
  readonly safety: MeshStandardMaterial;
  readonly asphalt: MeshStandardMaterial;
  readonly kerb: MeshStandardMaterial;
  readonly roof: MeshStandardMaterial;
  readonly soffit: MeshStandardMaterial;
  readonly fascia: MeshStandardMaterial;
  readonly steel: MeshStandardMaterial;
  readonly mullion: MeshStandardMaterial;
  readonly glass: MeshStandardMaterial;
  readonly darkGlass: MeshStandardMaterial;
  readonly ballast: MeshStandardMaterial;
  readonly rail: MeshStandardMaterial;
  readonly sleeper: MeshStandardMaterial;
  readonly stainless: MeshStandardMaterial;
  readonly darkMetal: MeshStandardMaterial;
  readonly timber: MeshStandardMaterial;
  readonly planter: MeshStandardMaterial;
  readonly soil: MeshStandardMaterial;
  readonly leaf: MeshStandardMaterial;
  readonly bark: MeshStandardMaterial;
  readonly paint: MeshStandardMaterial;
  readonly signBlue: MeshStandardMaterial;
  readonly lightPanel: MeshStandardMaterial;
  readonly screen: MeshStandardMaterial;
  readonly greenLamp: MeshStandardMaterial;
  readonly redLamp: MeshStandardMaterial;
  readonly lampHead: MeshStandardMaterial;
  readonly glow: MeshBasicMaterial;
  readonly facades: readonly MeshStandardMaterial[];
  readonly towers: readonly MeshStandardMaterial[];
  readonly roadPaint: MeshStandardMaterial;
  readonly coffee: MeshStandardMaterial;
  readonly upholstery: MeshStandardMaterial;
  readonly trainBody: MeshStandardMaterial;
  readonly trainWindow: MeshStandardMaterial;
  readonly trainFloor: MeshStandardMaterial;
  readonly rubber: MeshStandardMaterial;
}

/** Facade walls for the buildings round the station: cream, charcoal, stone, white. */
const WALLS = ['#d9cfbd', '#4a4c50', '#b7aa96', '#e8e6e1', '#8f7f6d'] as const;

export function useStationMaterials(night: boolean): StationMaterials {
  const made = useMemo<StationMaterials>(() => {
    const glow = night ? 1 : 0;
    const lightPanel = new MeshStandardMaterial({
      color: C.interiorLight,
      emissive: C.interiorLight,
      emissiveIntensity: night ? 2.4 : 0.9,
      roughness: 0.4,
    });
    const facades = WALLS.map((wall, i) => {
      /* One repeat is four bays of 4.5 m by six storeys of 3.5 m, in metres. */
      const material = std(wall, 0.85, 0, metres(facadeTexture(rgb(wall), 4, 6, 40 + i), 18, 21));
      if (night) {
        material.emissiveMap = metres(windowGlowTexture(4, 6, 40 + i), 18, 21);
        material.emissive = new Color('#ffffff');
        material.emissiveIntensity = 1.3;
      }
      return material;
    });
    const towers = ['#7f8f9c', '#a9b2b8', '#5b6670'].map((tone, i) => {
      /* One repeat is six bays of 4 m by twelve storeys of 3.8 m. */
      const material = std(
        tone,
        0.35,
        0.3,
        metres(facadeTexture(rgb(tone), 6, 12, 80 + i), 24, 45.6),
      );
      material.envMapIntensity = 1.2;
      if (night) {
        material.emissiveMap = metres(windowGlowTexture(6, 12, 80 + i), 24, 45.6);
        material.emissive = new Color('#ffffff');
        material.emissiveIntensity = 1.1;
      }
      return material;
    });
    const glass = new MeshStandardMaterial({
      color: C.glass,
      roughness: 0.04,
      metalness: 0.2,
      transparent: true,
      opacity: night ? 0.16 : 0.3,
      envMapIntensity: 1.6,
      depthWrite: false,
      side: DoubleSide,
    });
    const darkGlass = new MeshStandardMaterial({
      color: '#22303a',
      roughness: 0.05,
      metalness: 0.4,
      envMapIntensity: 1.5,
    });
    const trainWindow = new MeshStandardMaterial({
      color: C.trainWindow,
      roughness: 0.05,
      metalness: 0.3,
      transparent: true,
      opacity: 0.32,
      envMapIntensity: 1.4,
      depthWrite: false,
    });
    const screen = new MeshStandardMaterial({
      color: '#0d2236',
      emissive: '#3f8fd0',
      emissiveIntensity: 0.6 + glow * 0.6,
      roughness: 0.2,
    });
    const lamp = (hex: string): MeshStandardMaterial =>
      new MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      });
    return {
      paving: std(C.paving, 0.82, 0, tiled(slabTexture(rgb(C.paving), 4, 1), 4.8)),
      floor: std('#b8b0a3', 0.28, 0, tiled(slabTexture(rgb('#b8b0a3'), 4, 7), 4)),
      plinth: std(C.plinth, 0.7, 0, tiled(concreteTexture(rgb(C.plinth), 3), 3)),
      concrete: std(C.concrete, 0.9, 0, tiled(concreteTexture(rgb(C.concrete), 2), 3)),
      tactile: std(C.tactile, 0.75, 0, tiled(tactileTexture(rgb(C.tactile)), 0.6)),
      safety: std(C.safety, 0.6),
      asphalt: std(C.asphalt, 0.92, 0, tiled(asphaltTexture(rgb(C.asphalt)), 6)),
      kerb: std('#a6a39c', 0.8, 0, tiled(concreteTexture(rgb('#a6a39c'), 8), 1)),
      roof: doubleSided(std(C.roof, 0.38, 0.55, tiled(roofTexture(rgb(C.roof)), 2.4))),
      soffit: doubleSided(std(C.soffit, 0.62, 0, tiled(slatTexture(rgb(C.soffit)), 1.2))),
      fascia: std('#2a2c30', 0.45, 0.6),
      steel: std(C.steel, 0.35, 0.25),
      mullion: std(C.mullion, 0.4, 0.6),
      glass,
      darkGlass,
      ballast: std(C.ballast, 1, 0, tiled(ballastTexture(rgb(C.ballast)), 1.5)),
      rail: std(C.rail, 0.3, 0.9),
      sleeper: std(C.sleeper, 0.9),
      stainless: std('#c5c8cc', 0.25, 0.85),
      darkMetal: std('#2b2e33', 0.45, 0.6),
      timber: std('#9a6b43', 0.6, 0, tiled(slatTexture(rgb('#9a6b43')), 0.8)),
      planter: std('#55585c', 0.7, 0.1),
      soil: std('#3b2f25', 1),
      leaf: std('#5d7d45', 0.8),
      bark: std('#5a4636', 0.95),
      paint: std('#f2f1ec', 0.5),
      signBlue: std(C.signBlue, 0.4, 0.2),
      lightPanel,
      screen,
      greenLamp: lamp('#38d46a'),
      redLamp: lamp('#ff4a3d'),
      lampHead: new MeshStandardMaterial({
        color: '#fff3dc',
        emissive: '#ffd9a0',
        emissiveIntensity: night ? 3 : 0.2,
      }),
      glow: new MeshBasicMaterial({
        color: '#ffcf8a',
        alphaMap: poolTexture(),
        transparent: true,
        opacity: night ? 0.55 : 0,
        depthWrite: false,
      }),
      facades,
      towers,
      roadPaint: std('#e9e7e0', 0.7),
      coffee: std('#6e3f22', 0.6),
      upholstery: std('#3d5a73', 0.85),
      trainBody: std(C.trainBody, 0.3, 0.35),
      trainWindow,
      trainFloor: std('#4b4e52', 0.8),
      rubber: std('#151617', 0.9),
    };
  }, [night]);
  useEffect(
    () => () => {
      for (const value of Object.values(made)) {
        if (Array.isArray(value)) {
          for (const m of value as MeshStandardMaterial[]) m.dispose();
        } else if (value instanceof MeshStandardMaterial || value instanceof MeshBasicMaterial) {
          value.dispose();
        }
      }
    },
    [made],
  );
  return made;
}
