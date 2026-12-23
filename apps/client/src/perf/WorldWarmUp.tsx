/**
 * Gets a world ready behind its loading card, so its first moment on screen
 * is a moving picture and not a frozen one.
 *
 * The veil used to lift two frames after the canvas existed. What followed,
 * in full view, was everything the first draw costs: every shader built one
 * after another and every texture sent to the card, with the phone deaf to
 * the thumb throughout. Here the scene is not drawn at all until:
 *
 *  1. the place itself is mounted (`PlaceComing.tsx`), the player's model is
 *     in and the files the scene asked for, with whatever else fills the
 *     place (`fillingComing`), have arrived (or none has for `STRAGGLERS_MS`
 *     and the rest are given up, to arrive as late models always have);
 *  2. the shaders of what he will see first (`firstView.ts`) are built, side
 *     by side where the browser can (`KHR_parallel_shader_compile`), with the
 *     page still alive;
 *  3. its textures are on the card, a few milliseconds' worth a frame;
 *  4. every shader has been drawn with, a few to a draw (`firstUse.ts`),
 *     and nothing has come into the picture since that was not built for;
 *  5. two frames have been drawn, whole, and the card has done them.
 *
 * Only then is the world `ready` (`worldLoad.ts`), and whatever covers it
 * may lift. What was out of the first view is built after that, a little a
 * frame (`restOfPlace.ts`). `GIVE_UP_MS` ends the wait for stragglers: a scene that will not
 * settle is shown as it is. One with nothing in it, or whose place has not
 * come, is not shown at all.
 *
 * One per canvas, keyed by the place it draws, so walking from the flat to
 * the landing in the same canvas gets the same treatment.
 */

import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  DefaultLoadingManager,
  HalfFloatType,
  type Mesh,
  type Object3D,
  type Texture,
  WebGLRenderTarget,
} from 'three';
import { useGraphicsTier } from '../render/graphicsTier.ts';
import { lastTouches } from '../render/lastTouches.ts';
import { holdPlayable, playerLoading } from './playerFirst.ts';
import { sendSome, texturesOf } from './sendTextures.ts';
import { Only, splitView, type Drawable } from './firstView.ts';
import { keepShaders } from './keepShaders.ts';
import { smallPicture, type SmallPicture } from './smallPicture.ts';
import { restOfPlace, type RestOfPlace } from './restOfPlace.ts';
import { isBuilt } from './isBuilt.ts';
import { firstUse, whenDrawn, type FirstUse } from './firstUse.ts';
import {
  beginWorld,
  fillingOnItsWay,
  holdDrawing,
  placeOnItsWay,
  setWarming,
  worldFailed,
  worldMoved,
  worldProgress,
  worldReady,
} from './worldLoad.ts';

/** How long nothing may be loading before the files count as here, in milliseconds. */
const QUIET_MS = 150;
/**
 * How long nothing may arrive, once the player's own model is in, before the
 * door opens without the rest. While files still come it stays shut: on a slow
 * line four seconds in all opened it on half a room, and the other half came in
 * round him (the founder's recording, 23 December).
 */
const STRAGGLERS_MS = 4_000;
/** And the longest it stays shut for files that do keep coming: what is not here by then comes unseen. */
const FILES_MS = 10_000;
/** The longest a world is held back for anything at all. */
const GIVE_UP_MS = 20_000;
/** Frames drawn behind the card before it lifts. */
const FRAMES_FIRST = 2;

/* What the loading manager has been asked for, all canvases together: it has one listener each. */
const files = { loaded: 0, total: 0, quietSince: 0, cameAt: 0, loading: false };
let listening = false;

function listen(): void {
  if (listening) return;
  listening = true;
  const manager = DefaultLoadingManager;
  /* Whoever listened first still hears. three's types call these set; they start out undefined. */
  const { onStart, onProgress, onLoad, onError }: Partial<typeof manager> = manager;
  manager.onStart = (url, loaded, total): void => {
    files.loading = true;
    onStart?.(url, loaded, total);
  };
  manager.onProgress = (url, loaded, total): void => {
    files.loaded = loaded;
    files.total = total;
    files.cameAt = performance.now();
    onProgress?.(url, loaded, total);
  };
  manager.onLoad = (): void => {
    files.loading = false;
    files.quietSince = performance.now();
    onLoad?.();
  };
  manager.onError = (url): void => {
    worldFailed();
    onError?.(url);
  };
}
listen();

function hasSomething(scene: Object3D): boolean {
  let found = false;
  scene.traverseVisible((object) => {
    found ||= (object as Partial<Mesh>).isMesh === true;
  });
  return found;
}

type Step = 'files' | 'shaders' | 'textures' | 'first use' | 'frames' | 'done';

/** The batch being drawn: when it began, and what says the card has done it. */
interface Using {
  readonly batches: FirstUse;
  readonly picture: SmallPicture;
  drawn: (() => boolean) | null;
  at: number;
}

interface WorldWarmUpProps {
  /** False in a canvas with no post stack: a shader is built for where it is drawn. */
  readonly post?: boolean;
}

export function WorldWarmUp({ post = true }: WorldWarmUpProps): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const { settings } = useGraphicsTier();
  const throughPost = settings.post && post;
  const step = useRef<Step>('files');
  const startedAt = useRef(0);
  const playerAt = useRef<number | null>(null);
  const filesBefore = useRef({ loaded: 0, total: 0 });
  const queue = useRef<Texture[]>([]);
  /* Counted from the renderer: the frame that lets go is not yet a frame drawn. */
  const drawnAtRelease = useRef(-1);
  const wholeDrawn = useRef<(() => boolean) | null>(null);
  const [held, setHeld] = useState(true);

  const using = useRef<Using | null>(null);
  /* What the first view leaves out, and the work of building it once he is in. */
  const unseen = useRef<readonly Drawable[]>([]);
  const built = useRef(new WeakSet<Drawable>());
  const rest = useRef<RestOfPlace | null>(null);
  const shaders = useRef(0);
  const textures = useRef(0);

  const letGo = useRef<() => void>(() => undefined);

  /* Asking each shader for its errors makes the page wait for it to finish: only while developing. */
  useEffect(() => {
    gl.debug.checkShaderErrors = import.meta.env.DEV;
  }, [gl]);

  useEffect(() => {
    startedAt.current = performance.now();
    filesBefore.current = { loaded: files.loaded, total: files.total };
    /* What came for the last world says nothing about this one. */
    files.cameAt = 0;
    beginWorld('files');
    performance.mark('roomate:warm:files');
    holdDrawing(true);
    setWarming(true);
    const release = holdPlayable();
    letGo.current = release;
    return () => {
      using.current?.batches.end();
      using.current?.picture.end();
      using.current = null;
      rest.current?.end();
      rest.current = null;
      setWarming(false);
      holdDrawing(false);
      release();
    };
  }, []);

  /* A positive priority takes the frame over from the canvas, so nothing is drawn while held. */
  useFrame(
    () => {
      const now = performance.now();
      if (step.current === 'done') {
        keepShaders(gl);
        if (rest.current?.step() !== true) return;
        rest.current.end();
        rest.current = null;
        return;
      }
      /* Giving up is for stragglers. Without the place there is nothing to show: its door stays shut. */
      if (placeOnItsWay()) startedAt.current = now;
      /* Drawing is the last of it, and has to be done whatever happens. */
      const drawing = step.current === 'first use' || step.current === 'frames';
      if (now - startedAt.current > GIVE_UP_MS && !drawing) to('first use');
      if (step.current === 'files') waitForFiles(now);
      else if (step.current === 'textures') upload(now);
      else if (step.current === 'first use') useSome(now);
      else if (step.current === 'frames') countFrame();
    },
    held ? 1 : 0,
  );

  /** The next step, with a mark in the browser's own timeline: a slow phone's trace says where the wait went. */
  function to(next: Step): void {
    step.current = next;
    performance.mark(`roomate:warm:${next}`);
  }

  function draw(): void {
    holdDrawing(false);
    setHeld(false);
  }

  function finish(): void {
    to('done');
    draw();
    worldReady();
    letGo.current();
  }

  function waitForFiles(now: number): void {
    const before = filesBefore.current;
    worldProgress('files', files.loaded - before.loaded, files.total - before.total);
    /* The place before its files: the time allowed for a file starts when both are in. */
    if (playerLoading() || placeOnItsWay()) return;
    playerAt.current ??= now;
    const quiet =
      !files.loading &&
      !fillingOnItsWay() &&
      now - Math.max(files.quietSince, playerAt.current) > QUIET_MS;
    const waited = now - playerAt.current;
    const silent = now - Math.max(files.cameAt, playerAt.current);
    if (!quiet && silent < STRAGGLERS_MS && waited < FILES_MS) return;
    void build(newInView());
  }

  /**
   * What the picture holds that nothing was built for yet. Asked again before
   * anything is drawn: the lens may have moved since, or something come in,
   * and whatever is drawn unbuilt holds the whole page still while it is.
   */
  function newInView(): readonly Drawable[] {
    const { first, rest: later } = splitView(scene, camera);
    unseen.current = later.filter((thing) => !built.current.has(thing));
    return first.filter((thing) => !built.current.has(thing));
  }

  /**
   * Asks for shaders for the buffer they will really be drawn into: with a
   * post stack that is a linear target, without one it is the screen, and
   * three.js writes a different program for each.
   */
  function whereDrawn<T>(ask: () => T): T {
    const target = throughPost ? new WebGLRenderTarget(1, 1, { type: HalfFloatType }) : null;
    const before = gl.getRenderTarget();
    gl.setRenderTarget(target);
    const asked = ask();
    gl.setRenderTarget(before);
    target?.dispose();
    return asked;
  }

  /** Builds the shaders of the first view, or of what has come into it. */
  async function build(things: readonly Drawable[]): Promise<void> {
    to('shaders');
    lastTouches(scene, scene);
    for (const thing of things) built.current.add(thing);
    const building = whereDrawn(() => gl.compileAsync(new Only(things), camera, scene));
    const total = gl.info.programs?.length ?? 0;
    const counting = window.setInterval(() => {
      const ready = (gl.info.programs ?? []).filter(isBuilt).length;
      worldProgress('shaders', ready, total * 2);
    }, 100);
    await building;
    window.clearInterval(counting);
    shaders.current = total;
    if (step.current !== 'shaders') return;
    queue.current = texturesOf(things);
    textures.current = queue.current.length;
    to('textures');
  }

  function upload(now: number): void {
    const all = sendSome(gl, queue.current, now, true);
    worldMoved('textures', textures.current - queue.current.length);
    if (!all) return;
    const missed = newInView();
    if (missed.length > 0) void build(missed);
    else to('first use');
  }

  /** One draw with a few new shaders in it, then nothing until the card has done it. */
  function useSome(now: number): void {
    const batch = (using.current ??= {
      batches: firstUse(gl, camera),
      picture: smallPicture(gl, throughPost ? settings.postSamples : null),
      drawn: null,
      at: 0,
    });
    const { batches, picture } = batch;
    if (batch.drawn !== null) {
      if (!batch.drawn()) return;
      batches.took(now - batch.at);
      worldMoved('first use', batches.used());
      worldProgress('shaders', shaders.current + batches.used(), shaders.current * 2);
      const tooLong = now - startedAt.current > GIVE_UP_MS * 3;
      if (batches.complete() || tooLong) {
        batches.end();
        picture.end();
        using.current = null;
        const missed = newInView();
        if (missed.length > 0 && !tooLong) {
          void build(missed);
          return;
        }
        rest.current = restOfPlace(gl, scene, camera, unseen.current, whereDrawn);
        unseen.current = [];
        setWarming(false);
        to('frames');
        draw();
        return;
      }
    }
    batch.at = now;
    batches.nextBatch();
    picture.draw(scene, camera);
    batch.drawn = whenDrawn(gl);
  }

  function countFrame(): void {
    if (held || placeOnItsWay()) return;
    if (drawnAtRelease.current < 0) drawnAtRelease.current = gl.info.render.frame;
    /* Frames of nothing are not a place: a scene that never filled stays behind its door. */
    if (gl.info.render.frame - drawnAtRelease.current < FRAMES_FIRST || !hasSomething(scene))
      return;
    /* And the card has to have done them: the batches before drew one thing of each kind, not the place. */
    wholeDrawn.current ??= whenDrawn(gl);
    if (wholeDrawn.current()) finish();
  }

  return null;
}
