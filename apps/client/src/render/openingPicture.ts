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
 * Mount one `<Sharpen />` in the scene that wears them.
 */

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
  /** The whole picture, decoded; null once the card has it. */
  image: HTMLImageElement | null;
  /** How many levels are still held back. */
  coarse: number;
}

const loader = new TextureLoader();
/* On a manager of its own: no door waits for these. */
const whole = new ImageLoader(new LoadingManager());
const coming = new Set<Coming>();

/** The picture at `url`, open on its small copy. `firstSet` is what the whole one stands behind. */
export function openingPicture(url: string, firstSet: readonly string[]): Texture {
  const texture = loader.load(firstCopyOf(url));
  onceCame(firstSet, () => {
    whole
      .loadAsync(url)
      .then(async (image) => {
        await image.decode();
        coming.add({ texture, image, coarse: Math.log2(image.width / FIRST_PICTURE.pixels) });
      })
      /* It keeps the small one: softer, never missing. */
      .catch(() => undefined);
  });
  return texture;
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
  useFrame((_, delta) => {
    /* Behind the door the small ones do: the card would take the whole ones in while he waits. */
    if (worldPending()) return;
    let sent = false;
    for (const one of coming) {
      const { texture, image } = one;
      if (image !== null) {
        if (sent) continue;
        sent = true;
        one.image = null;
        /* Another size is another texture to the card. */
        texture.dispose();
        texture.image = image;
        texture.needsUpdate = true;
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
