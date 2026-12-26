/**
 * The materials the airport's buildings are made of: horizontal metal
 * cladding (the facade set the street's buildings use), standing-seam metal
 * roofs, reflective glazing, cast concrete, painted steel, and the ground's
 * own surfaces. One material per slot, shared by every structure in the
 * airport, so the terminal, the piers, the tower and the bridges are the
 * same family.
 */

import {
  BackSide,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  type Material,
  type Texture,
} from 'three';
import { AIRPORT_NIGHT_FRONT, FACADE_SETS } from '@roomate/content';
import { surfaceMaterial } from '../field/surfaces.ts';
import type { StructureSlot } from './structure.ts';

const loader = new TextureLoader();

function tiled(texture: Texture, metres: number, colour: boolean): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.repeat.set(1 / metres, 1 / metres);
  texture.anisotropy = 8;
  return texture;
}

/** The street's cladding set, its grain doubled back to the tint as the kit does. */
function cladding(): MeshStandardMaterial {
  const metres = FACADE_SETS.cladding.metresPerTile;
  const base = '/assets/textures/building/cladding';
  return new MeshStandardMaterial({
    color: new Color('#e4e6e6').multiplyScalar(1.7),
    map: tiled(loader.load(`${base}/grain.webp`), metres, false),
    normalMap: tiled(loader.load(`${base}/normal.webp`), metres, false),
    roughnessMap: tiled(loader.load(`${base}/rough.webp`), metres, false),
    roughness: 0.7,
    metalness: 0.15,
  });
}

/** Standing seams every 0.6 m, as a normal and a roughness map painted once. */
function seamMaps(): { normal: CanvasTexture; rough: CanvasTexture } {
  const size = 64;
  const normal = document.createElement('canvas');
  normal.width = size;
  normal.height = 4;
  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = 4;
  const n = normal.getContext('2d');
  const r = rough.getContext('2d');
  if (n !== null && r !== null) {
    for (let x = 0; x < size; x += 1) {
      const t = x / size;
      /* A rib at the middle of each tile: the slope either side of it. */
      const slope = t > 0.44 && t < 0.5 ? 1 : t >= 0.5 && t < 0.56 ? -1 : 0;
      const nx = Math.round(128 + slope * 90);
      n.fillStyle = `rgb(${nx},128,255)`;
      n.fillRect(x, 0, 1, 4);
      const shine = slope === 0 ? 120 : 70;
      r.fillStyle = `rgb(${shine},${shine},${shine})`;
      r.fillRect(x, 0, 1, 4);
    }
  }
  const make = (canvas: HTMLCanvasElement): CanvasTexture => {
    const t = new CanvasTexture(canvas);
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.colorSpace = NoColorSpace;
    /* Seams run along the roof's v (across x), one every 0.6 m. */
    t.repeat.set(1 / 0.6, 1);
    return t;
  };
  return { normal: make(normal), rough: make(rough) };
}

let made: Map<StructureSlot, Material> | null = null;

/**
 * What is laid with a photographed surface, made when it is first asked for:
 * the hall wears none of these, and its door must not wait for the pictures
 * of the road outside.
 */
const LAID: Partial<Record<StructureSlot, () => Material>> = {
  concrete: () => surfaceMaterial('concrete', 3, { tint: '#efece6' }),
  paving: () => surfaceMaterial('concrete', 1.6, { tint: '#dcd6cb' }),
  green: () => surfaceMaterial('grass', 2, { tint: '#c9d2a8' }),
  /* The lighter stripe a mower leaves across the infield. */
  mown: () => surfaceMaterial('grass', 3, { tint: '#e4dfc4' }),
  /*
   * A mid asphalt grey. The scanned asphalt is nearly black on its own, so
   * it is lifted past white: the kerb road reads as road, not a void.
   */
  road: () => surfaceMaterial('asphalt', 4, { lift: ROAD_LIFT }),
};

/** The glazing's own faint glow by day, and how far the scanned asphalt is lifted. */
const GLASS_DAY_EMISSIVE = '#0b1418';
const ROAD_LIFT = 2.2;

/** The shared material for a slot, made on first use. */
function materialOf(slot: StructureSlot): Material | undefined {
  made ??= plain();
  const known = made.get(slot);
  if (known !== undefined) return known;
  const laid = LAID[slot]?.();
  if (laid !== undefined) made.set(slot, laid);
  return laid;
}

export function structureMaterials(): { readonly get: typeof materialOf } {
  return { get: materialOf };
}

/** Dark glass, giving back the sky. */
const glass = (): MeshStandardMaterial =>
  new MeshStandardMaterial({
    color: '#3d5866',
    metalness: 0.85,
    roughness: 0.05,
    emissive: GLASS_DAY_EMISSIVE,
  });

function plain(): Map<StructureSlot, Material> {
  const seams = seamMaps();
  return new Map<StructureSlot, Material>([
    ['cladding', cladding()],
    [
      'roof',
      new MeshStandardMaterial({
        color: '#d3d7db',
        metalness: 0.65,
        roughness: 0.38,
        normalMap: seams.normal,
        normalScale: new Vector2(0.8, 0.8),
        roughnessMap: seams.rough,
        side: DoubleSide,
      }),
    ],
    ['glass', glass()],
    ['glazing', glass()],
    ['steel', new MeshStandardMaterial({ color: '#59606a', metalness: 0.65, roughness: 0.42 })],
    ['dark', new MeshStandardMaterial({ color: '#25292e', metalness: 0.2, roughness: 0.6 })],
    ['white', new MeshStandardMaterial({ color: '#e6e8e9', metalness: 0.1, roughness: 0.45 })],
    [
      'lit',
      new MeshStandardMaterial({ color: '#fff4dc', emissive: '#fff1d0', emissiveIntensity: 1.4 }),
    ],
    ['foliage', new MeshStandardMaterial({ color: '#4d6b39', roughness: 0.9 })],
    ['bark', new MeshStandardMaterial({ color: '#6a563f', roughness: 0.95 })],
    /* The hall's inner ceiling, seen from below: warm and matte. */
    [
      'ceiling',
      new MeshStandardMaterial({
        color: '#e4ddcf',
        roughness: 0.7,
        side: BackSide,
        /* The daylight bounced up off the floor, which the scene's lights do not carry. */
        emissive: '#b8b0a0',
        emissiveIntensity: 0.42,
      }),
    ],
    /* Vehicle bodies: white, coloured per vehicle by the instance colour. */
    ['paint', new MeshStandardMaterial({ color: '#ffffff', metalness: 0.25, roughness: 0.42 })],
    ['hivis', new MeshStandardMaterial({ color: '#d4e04a', emissive: '#2a2e08', roughness: 0.5 })],
  ]);
}

/**
 * Night on the landside: the front the road sees glows blue with the lit
 * halls behind it. No other glass does, or every pane inside the hall, a
 * bus's windows and the station over the road turned flat bright blue. The road is wet, so it is darker and smoother and takes the
 * lights. Day puts both back. The materials are the airport's own, so
 * every pane and lane changes together.
 */
export function setLandsideNight(night: boolean): void {
  const all = structureMaterials();
  const front = all.get('glazing');
  const road = all.get('road');
  const look = AIRPORT_NIGHT_FRONT;
  if (front instanceof MeshStandardMaterial) {
    front.emissive.set(night ? look.glazing.colour : GLASS_DAY_EMISSIVE);
    front.emissiveIntensity = night ? look.glazing.intensity : 1;
  }
  if (road instanceof MeshStandardMaterial) {
    road.roughness = night ? look.wetRoad.roughness : 1;
    road.color.setScalar(ROAD_LIFT * (night ? look.wetRoad.darken : 1));
  }
}

/** Let go of the materials, when the airport is left. */
export function disposeStructureMaterials(): void {
  if (made === null) return;
  for (const material of made.values()) {
    const standard = material as MeshStandardMaterial;
    standard.map?.dispose();
    standard.normalMap?.dispose();
    standard.roughnessMap?.dispose();
    material.dispose();
  }
  made = null;
}
