/**
 * Builds what was not in the first view, after the door has opened.
 *
 * A few milliseconds a frame: its shaders are asked for, then its pictures
 * are sent. Until the driver has finished one of these shaders, whatever
 * wears it is left out of the player's picture, for a frame drawn with an
 * unfinished shader stands still until it is done. It was behind him or out
 * of sight when he came in, and is there before he has turned round.
 */

import type { Camera, Material, Scene, Texture, WebGLRenderer } from 'three';
import { fromShare, shareLeft } from './arrivalShare.ts';
import { Only, type Drawable } from './firstView.ts';
import { isBuilt } from './isBuilt.ts';
import { sendSome, texturesOf } from './sendTextures.ts';
import { startSome } from './startShaders.ts';

/** How many things' shaders are asked for in one go. */
const AT_ONCE = 6;

export interface RestOfPlace {
  /** This frame's share of the work. True once there is none left. */
  readonly step: () => boolean;
  readonly end: () => void;
}

const wornBy = ({ material }: Drawable): readonly Material[] =>
  Array.isArray(material) ? material : [material];

export function restOfPlace(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  things: readonly Drawable[],
  /** Asks for shaders where they will really be drawn: into the post stack's buffer, or on the screen. */
  whereDrawn: (ask: () => void) => void,
): RestOfPlace {
  const programOf = (material: Material): object | undefined =>
    (gl.properties.get(material) as { readonly currentProgram?: object }).currentProgram;

  /* A material the first view wears too is built already. */
  const waiting = new Set<Material>();
  const queue: Drawable[] = [];
  for (const thing of things) {
    const fresh = wornBy(thing).filter((material) => programOf(material) === undefined);
    if (fresh.length === 0) continue;
    fresh.forEach((material) => waiting.add(material));
    queue.push(thing);
  }
  let pictures: Texture[] | null = null;

  const whole = gl.renderBufferDirect.bind(gl);
  gl.renderBufferDirect = (...draw) => {
    const [seenBy, , , material] = draw;
    if (seenBy === camera && waiting.has(material)) {
      const program = programOf(material);
      if (program === undefined || !isBuilt(program)) return;
      waiting.delete(material);
    }
    whole(...draw);
  };

  const work = (): boolean => {
    if (queue.length > 0) {
      const some = new Only(queue.splice(0, AT_ONCE));
      whereDrawn(() => {
        gl.compile(some, camera, scene);
      });
      return false;
    }
    pictures ??= texturesOf(things);
    const now = performance.now();
    if (!startSome(gl, now)) return false;
    return sendSome(gl, pictures, now, false);
  };

  let ended = false;
  return {
    step: () => {
      if (ended) return true;
      if (!shareLeft(gl.info.render.frame)) return false;
      if (!fromShare(work)) return false;
      /* All asked for: what the driver still owes is let in as it comes. */
      for (const material of waiting) {
        const program = programOf(material);
        if (program !== undefined && !isBuilt(program)) return false;
      }
      return true;
    },
    end: () => {
      if (ended) return;
      ended = true;
      waiting.clear();
      gl.renderBufferDirect = whole;
    },
  };
}
