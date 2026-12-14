/**
 * Bloom scoped to the quarter, on mid and high tiers only.
 *
 * three's own `UnrealBloomPass` at half resolution, with a threshold high
 * enough that only what is lit past white glows (signs, tubes, bulbs, lit
 * windows), never a pale wall (`docs/research/nightlife.md` §5). No new
 * dependency: `docs/DECISIONS.md`, 14 December, "A scoped bloom". Lane 2's
 * render pipeline takes this over when it lands.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector2 } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

interface BloomProps {
  readonly strength: number;
  readonly radius: number;
  readonly threshold: number;
}

export function QuarterBloom({ strength, radius, threshold }: BloomProps): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const composer = useMemo(() => {
    const out = new EffectComposer(gl);
    out.addPass(new RenderPass(scene, camera));
    out.addPass(
      new UnrealBloomPass(
        new Vector2(Math.max(1, size.width / 2), Math.max(1, size.height / 2)),
        strength,
        radius,
        threshold,
      ),
    );
    out.addPass(new OutputPass());
    return out;
  }, [gl, scene, camera, strength, radius, threshold]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, dpr]);

  /*
   * The composer renders several times a frame, and the renderer's counters
   * would otherwise hold only the last pass: count the whole frame, so the
   * harness reports what the scene and the bloom cost together.
   */
  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
      composer.dispose();
    };
  }, [gl, composer]);

  /* A priority above zero takes the render over from the canvas. */
  useFrame(() => {
    gl.info.reset();
    composer.render();
  }, 1);

  return null;
}
