import {
  Component,
  Suspense,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ErrorInfo,
  type ReactNode,
  type RefObject,
} from 'react';
import { useFrame, useThree, type RootState } from '@react-three/fiber';
import type { Camera, Group, Mesh, Object3D, Texture } from 'three';
import { MODEL_ARRIVAL } from '@roomate/content';
import { fromShare, shareLeft } from '../perf/arrivalShare.ts';
import { buildSome, type Build } from '../perf/buildInTurn.ts';
import { sendSome, texturesUnder } from '../perf/sendTextures.ts';
import { startSome } from '../perf/startShaders.ts';
import { perfStats } from '../perf/stats.ts';
import { worldPending } from '../perf/worldLoad.ts';
import { compileQuietly } from '../render/compileQuietly.ts';
import { lastTouches } from '../render/lastTouches.ts';
import { drawWith, seeThrough, wear, type Swap } from './arriveSwap.ts';
import { inView } from './inView.ts';

export interface ModelBoundaryProps {
  /** What is loading, for the one dev warning if it fails. */
  readonly name: string;
  readonly children: ReactNode;
  /** Drawn while the file is on its way. Nothing, by default. */
  readonly fallback?: ReactNode;
  /** Drawn if the file never comes. Nothing, by default. */
  readonly broken?: ReactNode;
  /**
   * Whether a late arrival fades in. Off for a boundary around a whole room:
   * fading every material in a flat at once costs more than the pop it hides.
   * `'once open'` is for what the door waits for: it is simply there when the
   * door opens, and fades in only if the door had to open without it.
   */
  readonly fade?: boolean | 'once open';
  /** Asked for after the scene is up: it fades in even when its file is already here. */
  readonly late?: boolean;
  /**
   * Whether he would see this come. A late piece he would not is simply there,
   * with no fade to build. Left out, whatever is in the picture is seen.
   */
  readonly inSight?: ((camera: Camera) => boolean) | undefined;
  /** For a person or a pet: it waits, ready, until he would not see it come, and never fades in. */
  readonly unseen?: boolean;
  /** Called once the model can be seen, however late it came; never, if it does not come. */
  readonly onShown?: (() => void) | undefined;
}

/**
 * One model's own safety net.
 *
 * A `<Suspense fallback={null}>` around a model waits for its file, but a
 * file that fails throws past it, and with nothing to catch it React takes
 * down the whole canvas: one missing chair and the flat goes black. This is
 * the Suspense plus a boundary that drops just that model, so the room
 * stands without it. In dev it says so once per model; a player sees only
 * a room with one thing fewer in it.
 *
 * A model that arrives after the scene is already up fades in over
 * `MODEL_ARRIVAL.fadeMs` instead of popping into view.
 */
export function ModelBoundary({
  name,
  children,
  fallback = null,
  broken = null,
  fade = true,
  late = false,
  inSight,
  unseen = false,
  onShown,
}: ModelBoundaryProps): React.JSX.Element {
  const waited = useRef(late);
  return (
    <Catch name={name} broken={broken}>
      <Suspense
        fallback={
          <>
            <Waiting mark={waited} />
            {fallback}
          </>
        }
      >
        {fade === false ? (
          children
        ) : (
          <ArriveFade
            waited={waited}
            onlyOnceOpen={fade === 'once open'}
            late={late}
            inSight={inSight}
            unseen={unseen}
            onShown={onShown}
          >
            {children}
          </ArriveFade>
        )}
      </Suspense>
    </Catch>
  );
}

/** Models already reported, so a crowd of one missing file warns once. */
const reported = new Set<string>();

/**
 * Errors a boundary has caught, and so has answered.
 *
 * React Three Fiber hands every error a boundary catches to the browser's
 * `reportError`, which raises it on the window exactly as if nothing had
 * caught it: the console says "Uncaught" about a chair the room has already
 * done without. A failure this boundary took is marked here when it is
 * caught, and the window's report of that one error is stopped. Anything
 * else still reaches the window as before.
 */
const answered = new WeakSet<object>();

if (typeof window !== 'undefined') {
  window.addEventListener(
    'error',
    (event) => {
      const error: unknown = event.error;
      if (typeof error === 'object' && error !== null && answered.has(error)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
}

interface CatchProps {
  readonly name: string;
  readonly broken: ReactNode;
  readonly children: ReactNode;
}

class Catch extends Component<CatchProps, { readonly failed: boolean }> {
  public override state = { failed: false };

  public static getDerivedStateFromError(error: unknown): { failed: boolean } {
    if (typeof error === 'object' && error !== null) answered.add(error);
    return { failed: true };
  }

  public override componentDidCatch(error: Error, _info: ErrorInfo): void {
    if (!import.meta.env.DEV || reported.has(this.props.name)) return;
    reported.add(this.props.name);
    console.warn(`Model left out, it did not load: ${this.props.name} (${error.message})`);
  }

  public override render(): ReactNode {
    return this.state.failed ? this.props.broken : this.props.children;
  }
}

/** Marks that the boundary had to wait, so what comes after it is late. */
function Waiting({ mark }: { readonly mark: RefObject<boolean> }): null {
  useEffect(() => {
    mark.current = true;
  }, [mark]);
  return null;
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface Asking {
  readonly at: 'asking';
  readonly queue: Build[];
  readonly asked: Promise<void>[];
  swaps: readonly Swap[];
  /** Whether he was in the picture, or near it, and so has a fade to be built. */
  readonly seen: boolean;
}

/** Where a late model is: just here, its shaders being asked for, being built, its pictures sent, or fading up. */
type Arrival =
  | { readonly at: 'landed' }
  | Asking
  | { readonly at: 'compiling' }
  | {
      readonly at: 'sending';
      readonly queue: Texture[];
      readonly swaps: readonly Swap[];
      readonly seen: boolean;
    }
  | { readonly at: 'fading'; faded: number; readonly swaps: readonly Swap[] };

/**
 * True under a film: its models are there on the frame they load. A film is
 * drawn a frame at a time, so waiting for shaders would leave its actors out
 * of the first frames of every set (frame 720 of Film 3, 22 December).
 */
export const ShownAtOnce = createContext(false);

/**
 * Fades a late model in.
 *
 * Materials are shared between every copy of a model, so the fade works on
 * clones, worn only inside the draw (`arriveSwap.ts`). A mesh whose material
 * was changed meanwhile keeps the new one.
 *
 * It stays hidden until its shaders are built and its textures are on the
 * card. A copy faded this way is a different shader from the solid one, so an
 * arrival used to stop two frames dead: one as the fade began and one as it
 * ended.
 */
function ArriveFade({
  waited,
  onlyOnceOpen,
  late,
  inSight,
  unseen,
  onShown,
  children,
}: {
  readonly waited: RefObject<boolean>;
  readonly onlyOnceOpen: boolean;
  readonly late: boolean;
  readonly inSight: ((camera: Camera) => boolean) | undefined;
  readonly unseen: boolean;
  readonly onShown: (() => void) | undefined;
  readonly children: ReactNode;
}): React.JSX.Element {
  const filmed = useContext(ShownAtOnce);
  const get = useThree((state) => state.get);
  const group = useRef<Group>(null);
  const arrival = useRef<Arrival | null>(null);
  const shown = useRef(onShown);
  const stopFading = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const root = group.current;
    if (filmed || !waited.current || root === null) return;
    if (onlyOnceOpen && worldPending()) return;
    /*
     * Nor on a page whose clock is stepped by hand: no shader is ready between
     * its frames. Asked once, as he lands: a tab put away stops its clock too,
     * and coming back must not fade the room in again.
     */
    if (get().frameloop === 'never') return;
    root.visible = false;
    return () => {
      stopFading.current?.();
      stopFading.current = null;
      arrival.current = null;
      root.visible = true;
    };
  }, [waited, onlyOnceOpen, filmed, get]);

  /*
   * After the model's own effects, which is where a raccoon is given his own
   * materials. A frame drawn before them copied the ones he was about to lose,
   * and he popped in solid (22 December).
   */
  useEffect(() => {
    if (group.current?.visible === false) arrival.current = { at: 'landed' };
    else shown.current?.();
  }, [waited, filmed, get]);

  const seesIt = (root: Object3D, camera: Camera): boolean =>
    inSight === undefined ? inView(root, camera) : inSight(camera);

  /** The next piece of getting him ready to be seen. */
  function arrive(root: Object3D, by: Pick<RootState, 'gl' | 'camera' | 'scene'>, hurry: boolean) {
    const { gl, camera, scene } = by;
    let now = arrival.current;

    if (now?.at === 'landed') {
      /* Before the copies are made, which copy what it did. */
      lastTouches(scene, root);
      const queue: Build[] = [];
      root.traverse((object) => {
        if ((object as Partial<Mesh>).material !== undefined)
          queue.push(() => compileQuietly(gl, object, camera, scene, perfStats.postPasses > 0));
      });
      /* A fade is a second shader for everything he wears: not for a plant nobody is looking at. */
      const seen = !unseen && (!late || seesIt(root, camera));
      now = { at: 'asking', queue, asked: [], swaps: [], seen };
      if (seen) toFade(root, by, now);
      arrival.current = now;
    }

    if (now?.at === 'asking') {
      const { swaps, seen } = now;
      if (!buildSome(now.queue, now.asked, performance.now(), hurry)) return;
      const compiling: Arrival = { at: 'compiling' };
      arrival.current = compiling;
      const send = (): void => {
        /* Gone, or landed again, while the shaders were building. */
        if (arrival.current !== compiling) return;
        arrival.current = { at: 'sending', queue: texturesUnder(root), swaps, seen };
      };
      /* A build that fails is shown anyway: the draw reports it as it always has. */
      Promise.allSettled(now.asked).then(send, send);
      return;
    }

    if (now?.at !== 'sending') return;
    const at = performance.now();
    if (!startSome(gl, at) || !sendSome(gl, now.queue, at)) return;
    if (unseen && seesIt(root, camera)) return;
    if (!unseen && !now.seen && seesIt(root, camera)) {
      /* Somebody turned round meanwhile: he fades up after all. */
      const again: Asking = { at: 'asking', queue: [], asked: [], swaps: [], seen: true };
      toFade(root, by, again);
      arrival.current = again;
      return;
    }
    root.visible = true;
    shown.current?.();
    arrival.current = now.swaps.length === 0 ? null : { at: 'fading', faded: 0, swaps: now.swaps };
  }

  /** Makes the copies he fades in on, and asks for their shaders too. */
  function toFade(
    root: Object3D,
    { gl, camera, scene }: Pick<RootState, 'gl' | 'camera' | 'scene'>,
    asking: Asking,
  ) {
    if (reducedMotion()) return;
    const swaps = seeThrough(root);
    if (swaps.length === 0) return;
    stopFading.current = drawWith(scene, swaps);
    asking.swaps = swaps;
    for (const swap of swaps) {
      asking.queue.push(() => {
        const takeOff = wear([swap]);
        const built = compileQuietly(gl, swap.mesh, camera, scene, perfStats.postPasses > 0);
        takeOff();
        return built;
      });
    }
  }

  useFrame(({ gl, camera, scene }, delta) => {
    const now = arrival.current;
    const root = group.current;
    if (now === null || root === null || now.at === 'compiling') return;

    /* Behind the door there is no frame to hold up; in front of it all arrivals share one. */
    const hurry = worldPending();
    if (now.at !== 'fading') {
      if (!hurry && !shareLeft(gl.info.render.frame)) return;
      fromShare(() => {
        arrive(root, { gl, camera, scene }, hurry);
      });
      return;
    }

    /* The frame that first drew him is a long one, and must not be the whole of the fade. */
    now.faded += Math.min(delta * 1000, MODEL_ARRIVAL.fadeStepMs);
    const t = Math.min(1, now.faded / MODEL_ARRIVAL.fadeMs);
    const eased = t * t * (3 - 2 * t);
    for (const swap of now.swaps) {
      swap.clones.forEach((clone, i) => {
        clone.opacity = (swap.opacity[i] ?? 1) * eased;
      });
    }
    if (t >= 1) {
      stopFading.current?.();
      stopFading.current = null;
      arrival.current = null;
    }
  });

  return <group ref={group}>{children}</group>;
}
