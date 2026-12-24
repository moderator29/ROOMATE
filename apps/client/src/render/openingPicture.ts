/**
 * A picture a place opens on: small first, whole when there is time.
 *
 * The small copy (`FIRST_SET` in `packages/content`) is a few kilobytes and
 * is there when the door opens. Once everything the door waits for is in, the
 * whole one is fetched and takes its place: the same texture, so no shader is
 * built again. The card is held to the coarse levels of it that the small copy
 * already showed, and let down to the fine ones over `sharpenSeconds`: what is
 * far off never changes, and what is near comes into focus.
 *
 * A picture packed for the graphics card (KTX2) cannot take the small one's
 * place in the same texture, so whoever wears it is handed the whole one to
 * put on in its stead (`openingPacked`). It has the same maps, so that builds
 * no shader either.
 *
 * Mount one `<Sharpen />` in the scene that wears them. When it goes, whatever
 * is still small is made whole at once: the next place wears the same ones.
 */

import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  ImageLoader,
  LoadingManager,
  TextureLoader,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { FIRST_PICTURE, firstCopyOf } from '@roomate/content';
import { onceCame } from '../perf/filesCame.ts';
import { worldPending } from '../perf/worldLoad.ts';

interface Coming {
  readonly texture: Texture;
  /** Puts the whole picture on; null once the card has it. */
  put: (() => void) | null;
  /** How many levels are still held back. */
  coarse: number;
}

const loader = new TextureLoader();
/* On a manager of its own: no door waits for these. */
const whole = new ImageLoader(new LoadingManager());
const coming = new Set<Coming>();
/** How many scenes are bringing them into focus. */
let sharpening = 0;

function comes(texture: Texture, across: number, put: () => void): void {
  if (sharpening === 0) put();
  else coming.add({ texture, put, coarse: Math.log2(across / FIRST_PICTURE.pixels) });
}

/** The picture at `url`, open on its small copy. `firstSet` is what the whole one stands behind. */
export function openingPicture(url: string, firstSet: readonly string[]): Texture {
  const texture = loader.load(firstCopyOf(url));
  thenWhole(texture, url, firstSet);
  return texture;
}

/** The same, for whoever puts a picture on only once it is here. `small` is another size's copy. */
export async function openedPicture(
  url: string,
  firstSet: readonly string[],
  small = firstCopyOf(url),
): Promise<Texture> {
  const texture = await loader.loadAsync(small);
  thenWhole(texture, url, firstSet);
  return texture;
}

function thenWhole(texture: Texture, url: string, firstSet: readonly string[]): void {
  onceCame(firstSet, () => {
    whole
      .loadAsync(url)
      .then(async (image) => {
        await image.decode();
        comes(texture, image.width, () => {
          /* Another size is another texture to the card. */
          texture.dispose();
          texture.image = image;
          texture.needsUpdate = true;
        });
      })
      /* It keeps the small one: softer, never missing. */
      .catch(() => undefined);
  });
}

/**
 * A packed picture's small copy, then `load`ed whole. `prepare` readies either
 * for what it is laid on; `wear` puts the whole one where the small one was.
 */
export async function openingPacked(
  url: string,
  firstSet: readonly string[],
  load: (url: string) => Promise<Texture>,
  prepare: (texture: Texture) => Texture,
  wear: (texture: Texture) => void,
): Promise<Texture> {
  const small = await loader.loadAsync(firstCopyOf(url));
  /* Packed pictures lie the way they were scanned. */
  small.flipY = false;
  onceCame(firstSet, () => {
    load(url)
      .then((packed) => {
        const { width } = packed.image as { width: number };
        comes(prepare(packed), width, () => {
          wear(packed);
          small.dispose();
        });
      })
      .catch(() => undefined);
  });
  return prepare(small);
}

/** Holds the card to the picture's coarse levels, `level` of them down from the whole. */
function holdAt(gl: WebGLRenderer, texture: Texture, level: number): void {
  const kept = gl.properties.get(texture) as { readonly __webglTexture?: WebGLTexture };
  if (kept.__webglTexture === undefined) return;
  const ctx = gl.getContext() as WebGL2RenderingContext;
  gl.state.bindTexture(ctx.TEXTURE_2D, kept.__webglTexture);
  ctx.texParameterf(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_LOD, level);
}

/** Puts whole pictures in as they come, one a frame, and brings them into focus. */
export function Sharpen(): null {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    sharpening += 1;
    return () => {
      sharpening -= 1;
      if (sharpening > 0) return;
      for (const { put } of coming) put?.();
      coming.clear();
    };
  }, []);
  useFrame((_, delta) => {
    /* Behind the door the small ones do: the card would take the whole ones in while he waits. */
    if (worldPending()) return;
    let sent = false;
    for (const one of coming) {
      const { texture, put } = one;
      if (put !== null) {
        if (sent) continue;
        sent = true;
        one.put = null;
        put();
        gl.initTexture(texture);
      } else {
        one.coarse -= (delta / FIRST_PICTURE.sharpenSeconds) * 2;
      }
      holdAt(gl, texture, Math.max(0, one.coarse));
      if (one.coarse <= 0) coming.delete(one);
    }
  });
  return null;
}
