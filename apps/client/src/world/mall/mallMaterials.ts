/**
 * Every material the mall is made of, created once and shared.
 *
 * Physically based (`MeshStandardMaterial`) under the mall's environment
 * light, because a mall is made of the things that need it: a polished
 * floor with a sheen, stainless steel, glass that reflects the lights, and
 * linear LED lines that glow. A key is one material and one draw call.
 */

import {
  AdditiveBlending,
  Color,
  DoubleSide,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Texture,
} from 'three';
import { MALL_LIGHT, MATERIAL_LIBRARY } from '@roomate/content';
import {
  brushedTexture,
  darkStoneTexture,
  duskTexture,
  handrailTexture,
  leafSprayTexture,
  limestoneTexture,
  poolTexture,
  stepTexture,
  terrazzoTexture,
  timberSlatTexture,
} from './mallTextures.ts';
import { diningPrint } from './dining/print/atlas.ts';

export type MallMaterialKey =
  | 'floor'
  | 'inlay'
  /** The inlay's coloured stones, polished with the floor they are set in. */
  | 'mosaic'
  | 'unitFloor'
  | 'plaster'
  | 'stone'
  | 'darkMetal'
  | 'steel'
  | 'glass'
  | 'skyGlass'
  | 'timber'
  | 'lightLine'
  | 'shopGlow'
  | 'fascia'
  | 'matting'
  | 'soil'
  | 'leaf'
  | 'leafDark'
  | 'bark'
  | 'carpet'
  | 'brass'
  | 'leafCard'
  | 'goods'
  | 'goodsGlow'
  | 'brick'
  | 'tile'
  | 'concrete'
  | 'deck'
  | 'paint'
  | 'paintYellow'
  | 'travertine'
  | 'marble'
  | 'marbleDark'
  | 'slatWall'
  /** Painted light: a lamp's warm pool on a table, a floor or a menu board, added on top. */
  | 'warmPool'
  /** Painted dimness: a soft dark band where a room's walls go up into shadow. */
  | 'dusk'
  /** The restaurants' printed writing and pictures (`dining/print/`): menus, art, notices. */
  | 'print'
  /** The same atlas self-lit: a lightbox menu, a neon line, a screen. */
  | 'printGlow';

export interface MallMaterials {
  readonly byKey: Readonly<Record<MallMaterialKey, Material>>;
  readonly step: MeshStandardMaterial;
  readonly handrailUp: MeshStandardMaterial;
  readonly handrailDown: MeshStandardMaterial;
  readonly textures: readonly Texture[];
}

let shared: MallMaterials | null = null;

/** The mall's materials. Built on first call; the textures are drawn then. */
export function mallMaterials(): MallMaterials {
  if (shared !== null) return shared;
  const terrazzo = terrazzoTexture();
  const dark = darkStoneTexture();
  const limestone = limestoneTexture();
  const timber = timberSlatTexture();
  const tread = stepTexture();
  const rubberUp = handrailTexture();
  const rubberDown = handrailTexture();
  const brushed = brushedTexture();
  const leaves = leafSprayTexture();
  const pool = poolTexture();
  const dusk = duskTexture();
  const print = diningPrint().texture;
  const unitTerrazzo = terrazzo.clone();
  unitTerrazzo.repeat.set(1 / 1.8, 1 / 1.8);
  const standard = (
    parameters: ConstructorParameters<typeof MeshStandardMaterial>[0],
  ): MeshStandardMaterial => new MeshStandardMaterial(parameters);
  /** A plain finish the shared material library defines: one brass, one black steel everywhere. */
  const fromLibrary = (id: 'brass' | 'black-steel'): MeshStandardMaterial =>
    standard({
      color: new Color(MATERIAL_LIBRARY[id].colour),
      roughness: MATERIAL_LIBRARY[id].roughness,
      metalness: MATERIAL_LIBRARY[id].metalness,
    });
  const byKey: Record<MallMaterialKey, Material> = {
    floor: standard({
      map: terrazzo,
      color: new Color(MALL_LIGHT.floorTint),
      roughness: 0.09,
      metalness: 0,
      envMapIntensity: 0.9,
    }),
    inlay: standard({ map: dark, roughness: 0.08, metalness: 0, envMapIntensity: 1.2 }),
    mosaic: standard({
      map: terrazzo,
      vertexColors: true,
      roughness: 0.12,
      metalness: 0,
      envMapIntensity: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    unitFloor: standard({ map: unitTerrazzo, color: new Color('#e8ddd0'), roughness: 0.3 }),
    plaster: standard({ color: new Color('#e4d9c7'), roughness: 0.85 }),
    stone: standard({ map: limestone, color: new Color('#e0d3bf'), roughness: 0.45 }),
    darkMetal: fromLibrary('black-steel'),
    // The brushed streaks are drawn in the library's steel, so the material only adds the finish.
    steel: standard({
      map: brushed,
      roughness: MATERIAL_LIBRARY['brushed-steel'].roughness,
      metalness: MATERIAL_LIBRARY['brushed-steel'].metalness,
    }),
    glass: standard({
      color: new Color('#b9d2cf'),
      roughness: 0.04,
      metalness: 0.1,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: DoubleSide,
      envMapIntensity: 0.9,
    }),
    skyGlass: standard({
      color: new Color('#dbeaf0'),
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: DoubleSide,
    }),
    timber: standard({ map: timber, roughness: 0.62 }),
    /* A light line is what it lights with: drawn at full white, untouched by the tone map. */
    lightLine: new MeshBasicMaterial({ color: new Color('#ffe7c4'), toneMapped: false }),
    shopGlow: standard({
      color: new Color('#f6ead8'),
      emissive: new Color('#ffd49a'),
      emissiveIntensity: 0.8,
      roughness: 0.9,
    }),
    fascia: standard({ color: new Color('#1f2024'), roughness: 0.5, metalness: 0.3 }),
    matting: standard({ color: new Color('#2d2f33'), roughness: 0.95 }),
    soil: standard({ color: new Color('#3a2c22'), roughness: 1 }),
    leaf: standard({ color: new Color('#557f3c'), roughness: 0.8 }),
    leafDark: standard({ color: new Color('#34592c'), roughness: 0.85 }),
    bark: standard({ color: new Color('#6b5a4a'), roughness: 0.9 }),
    carpet: standard({ color: new Color('#3b2a2c'), roughness: 1 }),
    leafCard: standard({ map: leaves, alphaTest: 0.5, side: DoubleSide, roughness: 0.7 }),
    goods: standard({ vertexColors: true, roughness: 0.55 }),
    goodsGlow: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    brick: standard({ color: new Color('#7a4a38'), roughness: 0.8 }),
    concrete: standard({ map: limestone, color: new Color('#9a9894'), roughness: 0.9 }),
    deck: standard({ map: dark, color: new Color('#8d8e8f'), roughness: 0.75 }),
    paint: standard({ color: new Color('#ece8dc'), roughness: 0.55 }),
    paintYellow: standard({ color: new Color('#e2b43c'), roughness: 0.55 }),
    tile: standard({ color: new Color('#e9e4da'), roughness: 0.25 }),
    brass: fromLibrary('brass'),
    /* Stone and timber that take the baked PBR sets on entry (`MallSurfaces.tsx`, `MALL_PBR`). */
    travertine: standard({ map: limestone, color: new Color('#d9c8ad'), roughness: 0.4 }),
    marble: standard({ color: new Color('#ece6dc'), roughness: 0.18 }),
    marbleDark: standard({ color: new Color('#2b2826'), roughness: 0.2 }),
    slatWall: standard({ map: timber, color: new Color('#b88a5c'), roughness: 0.6 }),
    warmPool: new MeshBasicMaterial({
      map: pool,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    print: standard({
      map: print,
      vertexColors: true,
      roughness: 0.6,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    /* Held a little under full white, so a lit board glows and is never blown out. */
    printGlow: new MeshBasicMaterial({
      map: print,
      vertexColors: true,
      color: new Color(0.92, 0.9, 0.86),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    dusk: new MeshBasicMaterial({
      map: dusk,
      color: new Color('#000000'),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  };
  const step = standard({ map: tread, roughness: 0.4, metalness: 0.7, vertexColors: true });
  const handrailUp = standard({ map: rubberUp, roughness: 0.45 });
  const handrailDown = standard({ map: rubberDown, roughness: 0.45 });
  shared = {
    byKey,
    step,
    handrailUp,
    handrailDown,
    textures: [
      terrazzo,
      unitTerrazzo,
      dark,
      limestone,
      timber,
      tread,
      rubberUp,
      rubberDown,
      brushed,
      pool,
      dusk,
      print,
    ],
  };
  return shared;
}
