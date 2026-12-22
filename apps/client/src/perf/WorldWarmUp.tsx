/**
 * Gets a world ready behind its loading card, so its first moment on screen
 * is a moving picture and not a frozen one.
 *
 * The veil used to lift two frames after the canvas existed. What followed,
 * in full view, was everything the first draw costs: every shader built one
 * after another and every texture sent to the card, with the phone deaf to
 * the thumb throughout. Here the scene is not drawn at all until:
 *
 *  1. the player's model is in and the files the scene asked for have
 *     arrived (or the player has waited `STRAGGLERS_MS` for the rest, which
 *     then arrive as late models always have);
 *  2. the shaders are built, side by side where the browser can
 *     (`KHR_parallel_shader_compile`), with the page still alive;
 *  3. the textures are on the card, a few milliseconds' worth a frame;
 *  4. two frames have been drawn, which pays for the shadow and post passes.
 *
 * Only then is the world `ready` (`worldLoad.ts`), and whatever covers it
 * may lift. `GIVE_UP_MS` ends the wait whatever happens: a scene that will
 * not settle is shown as it is, as it always was.
 *
 * One per canvas, keyed by the place it draws, so walking from the flat to
 * the landing in the same canvas gets the same treatment.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  DefaultLoadingManager,
  HalfFloatType,
  Texture,
  type Material,
  WebGLRenderTarget,
  type Mesh,
} from 'three';
import { useGraphicsTier } from '../render/graphicsTier.ts';
import { holdPlayable, playerLoading } from './playerFirst.ts';
import { beginWorld, holdDrawing, worldProgress, worldReady } from './worldLoad.ts';

/** How long nothing may be loading before the files count as here, in milliseconds. */
const QUIET_MS = 150;
/** How long files may keep coming once the player's own model is in. */
const STRAGGLERS_MS = 4_000;
/** The longest a world is held back for anything at all. */
const GIVE_UP_MS = 20_000;
/** Milliseconds of each frame spent sending textures to the card. */
const UPLOAD_BUDGET_MS = 10;
/** Frames drawn behind the card before it lifts. */
const FRAMES_FIRST = 2;

/* What the loading manager has been asked for, all canvases together: it has one listener each. */
const files = { loaded: 0, total: 0, quietSince: 0, loading: false };
let listening = false;

function listen(): void {
  if (listening) return;
  listening = true;
  const manager = DefaultLoadingManager;
  /* Whoever listened first still hears. three's types call these set; they start out undefined. */
  const { onStart, onProgress, onLoad }: Partial<typeof manager> = manager;
  manager.onStart = (url, loaded, total): void => {
    files.loading = true;
    onStart?.(url, loaded, total);
  };
  manager.onProgress = (url, loaded, total): void => {
    files.loaded = loaded;
    files.total = total;
    onProgress?.(url, loaded, total);
  };
  manager.onLoad = (): void => {
    files.loading = false;
    files.quietSince = performance.now();
    onLoad?.();
  };
}
listen();

/** Every texture a material holds, its own and its shader's. */
function texturesOf(material: Material, into: Set<Texture>): void {
  for (const value of Object.values(material) as unknown[]) {
    if (!(value instanceof Texture)) continue;
    const texture = value as Texture;
    if (!texture.isRenderTargetTexture) into.add(texture);
  }
}

/** three's own program has this and its types do not say so: built, asked without stalling. */
interface Buildable {
  readonly isReady?: () => boolean;
}

function isBuilt(program: object): boolean {
  return (program as Buildable).isReady?.() ?? true;
}

type Step = 'files' | 'shaders' | 'textures' | 'frames' | 'done';

export function WorldWarmUp(): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const { settings } = useGraphicsTier();
  const step = useRef<Step>('files');
  const startedAt = useRef(0);
  const playerAt = useRef<number | null>(null);
  const filesBefore = useRef({ loaded: 0, total: 0 });
  const queue = useRef<Texture[]>([]);
  /* Counted from the renderer: the frame that lets go is not yet a frame drawn. */
  const drawnAtRelease = useRef(-1);
  const [held, setHeld] = useState(true);

  const letGo = useRef<() => void>(() => undefined);

  /* Asking each shader for its errors makes the page wait for it to finish: only while developing. */
  useEffect(() => {
    gl.debug.checkShaderErrors = import.meta.env.DEV;
  }, [gl]);

  useEffect(() => {
    startedAt.current = performance.now();
    filesBefore.current = { loaded: files.loaded, total: files.total };
    beginWorld('files');
    holdDrawing(true);
    const release = holdPlayable();
    letGo.current = release;
    return () => {
      holdDrawing(false);
      release();
    };
  }, []);

  /* A positive priority takes the frame over from the canvas, so nothing is drawn while held. */
  useFrame(
    () => {
      const now = performance.now();
      if (step.current === 'done') return;
      if (now - startedAt.current > GIVE_UP_MS && step.current !== 'frames') {
        /* Still drawn twice before the card lifts: the first draw is the long one. */
        step.current = 'frames';
        draw();
        return;
      }
      if (step.current === 'files') waitForFiles(now);
      else if (step.current === 'textures') upload(now);
      else if (step.current === 'frames') countFrame();
    },
    held ? 1 : 0,
  );

  function draw(): void {
    holdDrawing(false);
    setHeld(false);
  }

  function finish(): void {
    step.current = 'done';
    draw();
    worldReady();
    letGo.current();
  }

  function waitForFiles(now: number): void {
    const before = filesBefore.current;
    worldProgress('files', files.loaded - before.loaded, files.total - before.total);
    if (playerLoading()) return;
    playerAt.current ??= now;
    const quiet = !files.loading && now - Math.max(files.quietSince, playerAt.current) > QUIET_MS;
    if (!quiet && now - playerAt.current < STRAGGLERS_MS) return;
    step.current = 'shaders';
    void build();
  }

  /**
   * Builds the shaders for the buffer they will really be drawn into: with a
   * post stack that is a linear target, without one it is the screen, and
   * three.js writes a different program for each.
   */
  async function build(): Promise<void> {
    const target = settings.post ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
    const before = gl.getRenderTarget();
    gl.setRenderTarget(target);
    const built = gl.compileAsync(scene, camera);
    gl.setRenderTarget(before);
    const total = gl.info.programs?.length ?? 0;
    const counting = window.setInterval(() => {
      const ready = (gl.info.programs ?? []).filter(isBuilt).length;
      worldProgress('shaders', ready, total);
    }, 100);
    await built;
    window.clearInterval(counting);
    target?.dispose();
    if (step.current !== 'shaders') return;
    const found = new Set<Texture>();
    scene.traverseVisible((object) => {
      const material = (object as Mesh).material as Material | Material[] | undefined;
      if (material === undefined) return;
      for (const one of Array.isArray(material) ? material : [material]) texturesOf(one, found);
    });
    queue.current = [...found];
    step.current = 'textures';
  }

  function upload(now: number): void {
    while (queue.current.length > 0) {
      const next = queue.current.pop();
      if (next !== undefined && next.image !== null && next.version > 0) gl.initTexture(next);
      if (performance.now() - now > UPLOAD_BUDGET_MS) return;
    }
    step.current = 'frames';
    draw();
  }

  function countFrame(): void {
    if (held) return;
    if (drawnAtRelease.current < 0) drawnAtRelease.current = gl.info.render.frame;
    if (gl.info.render.frame - drawnAtRelease.current >= FRAMES_FIRST) finish();
  }

  return null;
}
