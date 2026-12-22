/**
 * The light a street stands in until its sky file lands.
 *
 * Without it a night street's shopfronts are near black for as long as the
 * file takes, and the moment it lands is a freeze: a scene that gains a sky
 * to reflect needs every lit material's shader built again. So there is one
 * from the start, painted from the three bands of the real file
 * (`HDRI_BANDS`) at the size of the 256 file, which is what the shaders are
 * built for: the swap changes the picture's detail and nothing else.
 */

import {
  DataTexture,
  EquirectangularReflectionMapping,
  FloatType,
  LinearSRGBColorSpace,
  PMREMGenerator,
  RGBAFormat,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { HDRI_BANDS, type HdriId } from '@roomate/content';

const WIDTH = 256;
const HEIGHT = 128;
/** Degrees from the horizon where its own band ends and the next one begins. */
const HORIZON_ENDS = 20;
const NEXT_BEGINS = 40;

/** The three bands as a picture of the whole sky, top row straight up. */
export function paintBands(id: HdriId): Float32Array<ArrayBuffer> {
  const { top, horizon, bottom } = HDRI_BANDS[id];
  const data = new Float32Array(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y += 1) {
    const up = 90 - ((y + 0.5) / HEIGHT) * 180;
    const k = Math.min(
      1,
      Math.max(0, (Math.abs(up) - HORIZON_ENDS) / (NEXT_BEGINS - HORIZON_ENDS)),
    );
    const far = up >= 0 ? top : bottom;
    const row = [0, 1, 2].map((c) => (horizon[c] ?? 0) * (1 - k) + (far[c] ?? 0) * k);
    for (let x = 0; x < WIDTH; x += 1) data.set([...row, 1], (y * WIDTH + x) * 4);
  }
  return data;
}

/** Once per renderer and sky: the texture belongs to the context it was made in. */
const made = new WeakMap<WebGLRenderer, Map<HdriId, Texture>>();

export function standInSky(gl: WebGLRenderer, id: HdriId): Texture {
  const mine = made.get(gl) ?? new Map<HdriId, Texture>();
  made.set(gl, mine);
  const known = mine.get(id);
  if (known !== undefined) return known;
  const image = new DataTexture(paintBands(id), WIDTH, HEIGHT, RGBAFormat, FloatType);
  image.mapping = EquirectangularReflectionMapping;
  image.colorSpace = LinearSRGBColorSpace;
  /* A data texture's first row is the bottom of the picture. */
  image.flipY = true;
  image.needsUpdate = true;
  const pmrem = new PMREMGenerator(gl);
  const light = pmrem.fromEquirectangular(image).texture;
  pmrem.dispose();
  image.dispose();
  mine.set(id, light);
  return light;
}
