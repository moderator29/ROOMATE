/**
 * Lets a scene use its shaders for the first time a few at a time.
 *
 * Building a shader is not the end of it: the graphics driver finishes the
 * job the first time one is drawn with, and on the street that is some sixty
 * at once. All in one frame, that frame held the loading card still for as
 * long as they took. So behind the card the scene is drawn in batches of a few new
 * ones each. A batch draws one thing for each new shader and nothing else:
 * nobody sees it, and drawing again all that went before made each batch
 * dearer than the last.
 *
 * Only the player's own camera is held to this. A shadow map or a mirror
 * is drawn once and kept, and one drawn with things missing stays that way.
 */

import type { Camera, Material, Object3D, WebGLRenderer } from 'three';

/** How many are let in first, before anything is known about the device. */
const FIRST_BATCH = 3;
/** A batch done sooner than this makes the next one twice the size. */
const QUICK_MS = 50;
/** One that took longer than this makes the next one half. */
const SLOW_MS = 150;

/** What the driver sees as different: the shader, and how it is laid over what is there. */
function kindOf(gl: WebGLRenderer, material: Material, object: Object3D): string {
  const { currentProgram } = gl.properties.get(material) as {
    readonly currentProgram?: { readonly id: number };
  };
  const shader = currentProgram === undefined ? material.uuid : String(currentProgram.id);
  return `${shader}:${String(material.side)}:${String(material.transparent)}:${object.type}`;
}

export interface FirstUse {
  /** Lets the next few in, for one draw. */
  readonly nextBatch: () => void;
  /** How long the driver took over the batch just drawn. */
  readonly took: (ms: number) => void;
  /** True once a draw left no new shader out. */
  readonly complete: () => boolean;
  /** Kinds drawn with so far. */
  readonly used: () => number;
  /** Everything is drawn from here on, as if this had never been. */
  readonly end: () => void;
}

/** What each card has drawn with already, in this place or another: its shaders are kept (`keepShaders.ts`). */
const drawnWith = new WeakMap<WebGLRenderer, Set<string>>();

export function firstUse(gl: WebGLRenderer, camera: Camera): FirstUse {
  const whole = gl.renderBufferDirect.bind(gl);
  const known = drawnWith.get(gl) ?? new Set<string>();
  drawnWith.set(gl, known);
  const before = known.size;
  let size = FIRST_BATCH;
  let room = 0;
  let leftOut = true;

  gl.renderBufferDirect = (...draw) => {
    const [seenBy, , , material, object] = draw;
    if (seenBy === camera) {
      const kind = kindOf(gl, material, object);
      if (known.has(kind)) return;
      if (room === 0) {
        leftOut = true;
        return;
      }
      room -= 1;
      known.add(kind);
    }
    whole(...draw);
  };

  return {
    nextBatch: () => {
      room = size;
      leftOut = false;
    },
    took: (ms) => {
      if (ms < QUICK_MS) size *= 2;
      else if (ms > SLOW_MS) size = Math.max(1, Math.floor(size / 2));
    },
    complete: () => !leftOut,
    used: () => known.size - before,
    end: () => {
      gl.renderBufferDirect = whole;
    },
  };
}

/** Asks, without waiting, whether the graphics card has done everything sent to it up to now. */
export function whenDrawn(gl: WebGLRenderer): () => boolean {
  const context = gl.getContext() as WebGL2RenderingContext;
  const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  context.flush();
  /* No fence is a lost context: there is nothing to wait for. */
  if (fence === null) return () => true;
  return () => {
    if (context.getSyncParameter(fence, context.SYNC_STATUS) === context.UNSIGNALED) return false;
    context.deleteSync(fence);
    return true;
  };
}
