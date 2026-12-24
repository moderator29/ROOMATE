/**
 * The game's own model of a thing you can own, built to have its picture
 * taken: on a shop's counter, on its shelves, in a portrait.
 *
 * One small renderer takes every picture, made on the first request and let
 * go (context and all) a few seconds after the last one, so a screen never
 * holds a second GPU context while the player is in the world. This file
 * brings the 3D library with it: what only shows a picture that is already
 * a file (`shapes.ts`) must not import it.
 */

import {
  type BufferGeometry,
  Group,
  Mesh,
  SRGBColorSpace,
  WebGLRenderer,
  ACESFilmicToneMapping,
} from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { propShapeFor } from './shapes.ts';
import { BUILDERS } from '../scene/props/registry.ts';
import { composeMatrix, paintParts, placeParts } from '../scene/props/shapes.tsx';
import { paintedMaterialFor } from '../scene/props/materials.ts';

/** Pixels on each side when nobody has asked for a size. */
const SIZE = 384;
/** How long the renderer waits for another request before it lets go. */
const IDLE_MS = 4000;
let queue: Promise<unknown> = Promise.resolve();
let renderer: WebGLRenderer | null = null;
let idle: ReturnType<typeof setTimeout> | null = null;

/**
 * Take a turn with the one renderer, after whatever is already queued: for a
 * picture that is not a file, such as a good standing on a shop shelf. The
 * renderer is handed over at this size and put back as it was. Null when the
 * device gives no WebGL context.
 */
export function withPictureRenderer<T>(
  width: number,
  height: number,
  take: (gl: WebGLRenderer) => T,
): Promise<T | null> {
  const job = queue.then(() => {
    const gl = ensureRenderer();
    if (gl === null) return null;
    const mapping = gl.toneMapping;
    gl.setSize(width, height, false);
    try {
      return take(gl);
    } finally {
      gl.toneMapping = mapping;
      gl.shadowMap.enabled = false;
      gl.setSize(SIZE, SIZE, false);
      scheduleRelease();
    }
  });
  queue = job.catch(() => null);
  return job;
}

/** The geometry each built subject owns, so it can be let go after its picture. */
const owned = new WeakMap<Group, readonly BufferGeometry[]>();

/** Let the geometry go once the picture is taken; materials are shared. */
export function release(subject: Group): void {
  for (const geometry of owned.get(subject) ?? []) geometry.dispose();
}

/** A piece of furniture, as the flat builds it, minus the light it throws. */
export function buildProp(itemId: string): Group | null {
  const def = propShapeFor(itemId);
  if (def === undefined) return null;

  const object: InteriorObjectDef = {
    id: `thumb-${itemId}`,
    kind: def.kind,
    room: 'thumb',
    x: 0,
    z: 0,
    width: def.width,
    depth: def.depth,
    height: def.height,
    rotation: 0,
    solid: def.solid,
  };
  const meshes = paintParts(
    placeParts(BUILDERS[def.kind](object), composeMatrix([0, 0, 0], [0, 0, 0])),
  );
  const subject = new Group();
  const kept: BufferGeometry[] = [];
  /* The light a lamp throws on the floor and the shade under a sofa are the
     room's, not the object's: left in, they set the frame and the lamp
     shrinks to a dot in the middle of its own pool. */
  for (const painted of meshes) {
    if (painted.surface === 'pool' || painted.surface === 'soft') {
      painted.geometry.dispose();
      continue;
    }
    kept.push(painted.geometry);
    subject.add(new Mesh(painted.geometry, paintedMaterialFor(painted.surface, painted.opacity)));
  }
  owned.set(subject, kept);
  return subject;
}

function ensureRenderer(): WebGLRenderer | null {
  if (idle !== null) {
    clearTimeout(idle);
    idle = null;
  }
  if (renderer !== null) return renderer;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const made = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    });
    made.setPixelRatio(1);
    made.setSize(SIZE, SIZE, false);
    made.setClearColor(0x000000, 0);
    made.outputColorSpace = SRGBColorSpace;
    made.toneMapping = ACESFilmicToneMapping;
    renderer = made;
    return made;
  } catch {
    return null;
  }
}

function scheduleRelease(): void {
  if (idle !== null) clearTimeout(idle);
  idle = setTimeout(() => {
    idle = null;
    if (renderer === null) return;
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = null;
  }, IDLE_MS);
}
