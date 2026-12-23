/**
 * The post-processing stack, by tier (`docs/QUALITY-BAR.md`).
 *
 * Ambient occlusion in corners and under things (N8AO, high tier only),
 * bloom on what is truly bright — lamps, lit signs, tail lights — a gentle
 * grade, a vignette, AgX tone mapping and SMAA. The renderer's own tone
 * mapping is switched off while this runs, so the image is tone mapped
 * exactly once; when the stack unmounts it is put back.
 *
 * Renders at priority 1, which tells react-three-fiber the stack owns the
 * frame.
 *
 * With a `lut` (the render foundation's per-district, per-hour grade,
 * `foundation/hooks.ts` `useGradeLut`), the grade is that table, applied
 * after tone mapping in place of the fixed contrast and saturation. The
 * table is updated in place as the hour moves; the stack is not rebuilt.
 *
 * With `sky` (the foundation's physical sky, `foundation/hooks.ts`
 * `usePhysicalSky`), those effects run first, on the scene's own light,
 * before bloom and tone mapping.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AgXToneMapping,
  Color,
  HalfFloatType,
  NoToneMapping,
  type ShaderMaterial,
  type Texture,
  Vector2,
  type WebGLRenderer,
} from 'three';
import {
  BloomEffect,
  BrightnessContrastEffect,
  type Effect,
  EffectComposer,
  EffectPass,
  HueSaturationEffect,
  LUT3DEffect,
  type LuminanceMaterial,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import type { N8AOPostPass } from 'n8ao';
import { POST_FX, type TierSettings } from '@roomate/content';
import { CrispEffect } from './crispEffect.ts';
import { perfStats } from '../perf/stats.ts';
import { readGoodPixels } from './goodPixels.ts';
import { FreshEffectPass, keepNoDepth, ScenePass } from './tilePasses.ts';
import { drawingHeld } from '../perf/worldLoad.ts';
import { loadChunk } from '../platform/loadChunk.ts';

/** The occlusion pass, once fetched: only the high tier draws it, so only it downloads it. */
let aoPass: typeof N8AOPostPass | null = null;

function useOcclusion(wanted: boolean): typeof N8AOPostPass | null {
  const [pass, setPass] = useState<typeof N8AOPostPass | null>(() => aoPass);
  useEffect(() => {
    if (!wanted || pass !== null) return;
    let live = true;
    loadChunk(() => import('n8ao'))
      .then((module) => {
        aoPass = module.N8AOPostPass;
        if (live) setPass(() => module.N8AOPostPass);
      })
      /* Corners a little lighter without it, nothing worse. */
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [wanted, pass]);
  return wanted ? pass : null;
}

const drawn = new Vector2();

/**
 * A new size or a new pixel ratio resizes the stack in the very frame it is
 * first drawn at, never rebuilds it. The ratio alone used to pass it by: the
 * canvas shrank for a slow phone, and the scene was still drawn as large.
 */
function fitToCanvas(stack: EffectComposer, gl: WebGLRenderer): void {
  const { x, y } = gl.getDrawingBufferSize(drawn);
  if (stack.inputBuffer.width === x && stack.inputBuffer.height === y) return;
  const size = gl.getSize(drawn);
  stack.setSize(size.x, size.y);
}

interface PostStackProps {
  readonly settings: TierSettings;
  /** The grade as a 3D lookup table; without one, the fixed gentle grade. */
  readonly lut?: Texture;
  /** How bright a thing is, in the scene's own light, before it glows (`glowsFrom.ts`). */
  readonly glowsFrom?: number;
  /** The physical sky's effects, run before everything else; kept by the caller. */
  readonly sky?: readonly Effect[] | undefined;
}

export function PostStack({
  settings,
  lut,
  glowsFrom = POST_FX.bloomThreshold,
  sky,
}: PostStackProps): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  const { postSamples, ambientOcclusion, bloom, bloomSteps, edgeFilter } = settings;
  const Occlusion = useOcclusion(ambientOcclusion);
  const composer = useRef<EffectComposer | null>(null);
  const glowing = useRef<BloomEffect | null>(null);
  const crisping = useRef<CrispEffect | null>(null);
  const get = useThree((state) => state.get);

  /*
   * Built and let go by one effect. It used to be a memo that an effect
   * disposed: React may take effects down and put them back with the memos
   * kept (StrictMode does, to what mounts after the canvas), and what came back
   * was a composer with no passes, holding the frame and drawing nothing.
   */
  useEffect(() => {
    const made = new EffectComposer(gl, {
      frameBufferType: HalfFloatType,
      multisampling: Math.min(postSamples, gl.capabilities.maxSamples),
    });
    made.addPass(new ScenePass(scene, camera));
    if (Occlusion !== null) {
      const ao = new Occlusion(scene, camera);
      ao.configuration.aoRadius = POST_FX.aoRadius;
      ao.configuration.intensity = POST_FX.aoIntensity;
      ao.configuration.distanceFalloff = POST_FX.aoDistanceFalloff;
      ao.configuration.color = new Color(POST_FX.aoColour);
      ao.configuration.halfRes = true;
      ao.configuration.gammaCorrection = false;
      ao.setQualityMode('Low');
      made.addPass(ao);
    }
    const glow = bloom
      ? new BloomEffect({
          luminanceThreshold: POST_FX.bloomThreshold,
          luminanceSmoothing: POST_FX.bloomSmoothing,
          intensity: POST_FX.bloomIntensity,
          mipmapBlur: true,
          levels: bloomSteps,
        })
      : null;
    if (glow !== null) readGoodPixels(glow.luminancePass.fullscreenMaterial as ShaderMaterial);
    /* First, on the scene as it was drawn. Under a physical sky its neighbours have no sky yet. */
    const crisp = sky === undefined ? new CrispEffect() : null;
    const effects = [
      ...(crisp === null ? (sky ?? []) : [crisp]),
      ...(glow === null ? [] : [glow]),
      new ToneMappingEffect({ mode: ToneMappingMode.AGX }),
      ...(lut === undefined
        ? [
            new BrightnessContrastEffect({ contrast: POST_FX.contrast }),
            new HueSaturationEffect({ saturation: POST_FX.saturation }),
          ]
        : [new LUT3DEffect(lut)]),
      new VignetteEffect({
        darkness: POST_FX.vignetteDarkness,
        offset: POST_FX.vignetteOffset,
      }),
      ...(edgeFilter ? [new SMAAEffect({ preset: SMAAPreset.MEDIUM })] : []),
    ];
    made.addPass(
      sky === undefined
        ? new FreshEffectPass(camera, ...effects)
        : new EffectPass(camera, ...effects),
    );
    keepNoDepth(made);
    const { width, height } = get().size;
    made.setSize(width, height);
    composer.current = made;
    glowing.current = glow;
    crisping.current = crisp;

    /* Said as it is built, not when it first draws: a model that lands behind
       the loading card has its shaders built for where they will be drawn. */
    perfStats.postPasses = made.passes.length;

    const before = gl.toneMapping;
    gl.toneMapping = NoToneMapping;
    return () => {
      composer.current = null;
      glowing.current = null;
      crisping.current = null;
      gl.toneMapping = before === NoToneMapping ? AgXToneMapping : before;
      gl.info.autoReset = true;
      perfStats.postPasses = 0;
      made.dispose();
    };
  }, [gl, scene, camera, get, postSamples, Occlusion, bloom, bloomSteps, edgeFilter, lut, sky]);

  /* It follows the daylight all day long: a number set, never a stack built again. Every render, for a new stack too. */
  useEffect(() => {
    if (glowing.current !== null)
      (glowing.current.luminancePass.fullscreenMaterial as LuminanceMaterial).threshold = glowsFrom;
  });

  /*
   * The whole frame's cost, every pass of it. Three resets its counters on
   * each render call, so with a stack the last pass — one full-screen
   * triangle — was all `AdaptiveQuality` ever saw. Counting is held open
   * across the stack and read off once it is done.
   */
  useFrame((_, delta) => {
    /* Still behind its loading card: `perf/WorldWarmUp.tsx` says when. */
    const stack = composer.current;
    if (stack === null || drawingHeld()) return;
    fitToCanvas(stack, gl);
    crisping.current?.setFor(gl.getPixelRatio(), window.devicePixelRatio || 1);
    gl.info.autoReset = false;
    gl.info.reset();
    stack.render(delta);
    perfStats.drawCalls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;
    perfStats.postPasses = stack.passes.length;
  }, 1);

  return null;
}
