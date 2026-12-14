/**
 * Loading what the asset intake writes: meshopt geometry and KTX2 textures.
 *
 * drei's `useGLTF` already decodes meshopt. KTX2 needs a `KTX2Loader` that
 * knows what the device's GPU can take, so it is made once per renderer and
 * handed to every glTF load through drei's `extendLoader`. The Basis
 * transcoder is served from `/basis/`, copied from the three release the
 * client is built against (`perf/basisTranscoder.test.ts` holds them
 * equal), so no request leaves for a CDN.
 *
 * Use it as `useGLTF(url, false, true, useKtx2(gl))`, or `useAssetGLTF(url)`.
 */

import { useCallback } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { WebGLRenderer } from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

export const BASIS_TRANSCODER_PATH = '/basis/';

const loaders = new WeakMap<WebGLRenderer, KTX2Loader>();

/** One KTX2 loader per renderer: support detection reads the GPU's formats. */
export function ktx2LoaderFor(gl: WebGLRenderer): KTX2Loader {
  const known = loaders.get(gl);
  if (known !== undefined) return known;
  const loader = new KTX2Loader().setTranscoderPath(BASIS_TRANSCODER_PATH).detectSupport(gl);
  loaders.set(gl, loader);
  return loader;
}

/** drei's `extendLoader` argument. */
type ExtendLoader = NonNullable<Parameters<typeof useGLTF>[3]>;

/**
 * drei's loader is three-stdlib's copy of `GLTFLoader`, whose
 * `setKTX2Loader` is typed against three-stdlib's `KTX2Loader`. The client
 * does not depend on three-stdlib, so it hands over three's own loader,
 * which is the same class at run time; this is the one narrowing.
 */
interface TakesKtx2 {
  setKTX2Loader: (loader: KTX2Loader) => unknown;
}

/** drei's `extendLoader` for this canvas's renderer. */
export function useKtx2(): ExtendLoader {
  const gl = useThree((state) => state.gl);
  return useCallback(
    (loader) => {
      (loader as unknown as TakesKtx2).setKTX2Loader(ktx2LoaderFor(gl));
    },
    [gl],
  );
}

/** A model from the intake: meshopt on, Draco off (the intake never writes it), KTX2 wired. */
export function useAssetGLTF(url: string): ReturnType<typeof useGLTF<string>> {
  return useGLTF(url, false, true, useKtx2());
}
