/**
 * Sends pictures to the graphics card ahead of the frame that needs them, a
 * few milliseconds' worth at a time. Left to the first draw, everything a
 * model wears is sent in one frame, and that frame stands still.
 */

import {
  FloatType,
  type Material,
  type Mesh,
  type Object3D,
  Texture,
  type WebGLRenderer,
} from 'three';

/** Milliseconds of one frame spent sending. */
const BUDGET_MS = 10;
/**
 * And the most all late arrivals together send in one frame while he plays.
 * The page hands a picture over in no time and the card takes it in later,
 * so by the clock alone fourteen megabytes went in one frame (23 December).
 */
export const FRAME_BYTES = 2_000_000;

let frame = -1;
let sent = 0;

/** What a picture weighs on its way to the card, smaller copies of it included. */
export function weightOf(texture: Texture): number {
  const levels = (texture.mipmaps ?? []) as readonly { readonly data?: ArrayBufferView | null }[];
  const packed = levels.reduce((sum, { data }) => sum + (data?.byteLength ?? 0), 0);
  if (packed > 0) return packed;
  const {
    width = 0,
    height = 0,
    data,
  } = texture.image as { width?: number; height?: number; data?: ArrayBufferView | null };
  /* Numbers rather than colours: four bytes to each of a point's four. */
  if (texture.type === FloatType && data) return data.byteLength;
  return width * height * 4;
}

/** Whether this frame may still send so much; one too big for any frame has a frame of its own. */
function roomToSend(current: number, bytes: number): boolean {
  if (current !== frame) {
    frame = current;
    sent = 0;
  }
  return sent === 0 || sent + bytes <= FRAME_BYTES;
}

/** Every texture the materials of these hold themselves: not one only their shader code knows. */
export function texturesOf(things: readonly Object3D[]): Texture[] {
  const found = new Set<Texture>();
  for (const thing of things) {
    const worn = (thing as Mesh).material as Material | Material[] | undefined;
    if (worn === undefined) continue;
    for (const material of Array.isArray(worn) ? worn : [worn]) {
      for (const value of Object.values(material) as unknown[]) {
        if (!(value instanceof Texture)) continue;
        const texture = value as Texture;
        if (!texture.isRenderTargetTexture) found.add(texture);
      }
    }
  }
  return [...found];
}

/** The same for everything under `root`. Hidden parts are left out. */
export function texturesUnder(root: Object3D): Texture[] {
  /* The root itself may be the thing being kept hidden until this is done. */
  const things = [root];
  for (const child of root.children) child.traverseVisible((object) => things.push(object));
  return texturesOf(things);
}

/**
 * Sends from the end of `queue` until this frame's share is spent. True once
 * it is empty. Behind the door (`hurry`) only the clock counts.
 */
export function sendSome(
  gl: WebGLRenderer,
  queue: Texture[],
  now: number,
  hurry: boolean,
): boolean {
  while (queue.length > 0) {
    const next = queue.at(-1);
    if (next !== undefined && next.image !== null && next.version > 0 && !onCard(gl, next)) {
      const bytes = weightOf(next);
      if (!hurry && !roomToSend(gl.info.render.frame, bytes)) return false;
      gl.initTexture(next);
      sent += bytes;
    }
    queue.pop();
    if (performance.now() - now > BUDGET_MS) return queue.length === 0;
  }
  return true;
}

/** Whether the card has this picture as it is now: shared by two models, it is sent once. */
function onCard(gl: WebGLRenderer, texture: Texture): boolean {
  const known = gl.properties.get(texture) as { readonly __version?: number };
  return known.__version === texture.version;
}
