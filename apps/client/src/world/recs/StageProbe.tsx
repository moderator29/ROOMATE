/**
 * What a frame on the review stage costs, and where its horizon is (W-01).
 *
 * No frame rate: this machine renders in software. Draw calls, triangles,
 * texture memory and the number of real lights are what the scene asks of a
 * device, and they are the numbers a budget is written in.
 */

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Light, Mesh, Vector3, type Material, type Object3D, type Texture } from 'three';

export interface StageCost {
  readonly calls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  /** Estimated GPU bytes held by the textures in the scene, mipmaps included. */
  readonly textureBytes: number;
  /** Real lights in the scene, the sun and the fills included. */
  readonly lights: number;
  /** Where the horizon falls, 0 at the top of the frame and 1 at the bottom. */
  readonly horizon: number;
}

declare global {
  interface Window {
    __recsCost?: StageCost;
    __recsReady?: boolean;
    /** Whether the subject on the stage has an interior frame of its own. */
    __recsInterior?: boolean;
    /** Re-aims the stage from a new query string without reloading the page. */
    __recsGo?: (search: string) => void;
  }
}

/** Frames drawn before the stage calls itself settled. */
const SETTLE_FRAMES = 24;

const MAP_KEYS = ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap'] as const;

function texturesOf(material: Material, into: Set<Texture>): void {
  const slots = material as unknown as Record<string, unknown>;
  for (const key of MAP_KEYS) {
    const value = slots[key];
    if (value !== null && typeof value === 'object' && 'isTexture' in value) {
      into.add(value as Texture);
    }
  }
}

function textureBytes(texture: Texture): number {
  const image = texture.image as { width?: number; height?: number } | null | undefined;
  const width = image?.width ?? 0;
  const height = image?.height ?? 0;
  return Math.round(width * height * 4 * (texture.generateMipmaps ? 4 / 3 : 1));
}

function sceneTotals(scene: Object3D): { bytes: number; lights: number } {
  const textures = new Set<Texture>();
  let lights = 0;
  scene.traverse((node) => {
    if (node instanceof Light && node.visible) lights += 1;
    if (node instanceof Mesh) {
      const material = node.material as Material | Material[];
      for (const one of Array.isArray(material) ? material : [material]) texturesOf(one, textures);
    }
  });
  /* Clones share one upload: count each image once, not each handle on it. */
  const seen = new Set<unknown>();
  let bytes = 0;
  for (const texture of textures) {
    if (seen.has(texture.source)) continue;
    seen.add(texture.source);
    bytes += textureBytes(texture);
  }
  return { bytes, lights };
}

const ahead = new Vector3();

/** `stamp` changes with the shot; the stage is not settled until frames have been drawn since. */
export function StageProbe({ stamp }: { readonly stamp: string }): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const frames = useRef(0);
  const seen = useRef('');

  useFrame(() => {
    if (seen.current !== stamp) {
      seen.current = stamp;
      frames.current = 0;
      window.__recsReady = false;
    }
    frames.current += 1;
    if (frames.current % 12 !== 0) return;
    camera.getWorldDirection(ahead);
    ahead.y = 0;
    const flat = ahead.lengthSq() < 1e-6 ? ahead.set(0, 0, -1) : ahead.normalize();
    flat.multiplyScalar(100_000).add(camera.position);
    flat.y = 0;
    flat.project(camera);
    const totals = sceneTotals(scene);
    window.__recsCost = {
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      textureBytes: totals.bytes,
      lights: totals.lights,
      horizon: Math.min(1, Math.max(0, (1 - flat.y) / 2)),
    };
    if (frames.current >= SETTLE_FRAMES) window.__recsReady = true;
  });

  return null;
}
