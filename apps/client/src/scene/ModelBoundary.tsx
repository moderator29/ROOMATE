import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  type ErrorInfo,
  type ReactNode,
  type RefObject,
} from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Material, Mesh } from 'three';
import { MODEL_ARRIVAL } from '@roomate/content';
import { perfStats } from '../perf/stats.ts';
import { compileQuietly } from '../render/compileQuietly.ts';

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
   */
  readonly fade?: boolean;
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
}: ModelBoundaryProps): React.JSX.Element {
  const waited = useRef(false);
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
        {fade ? <ArriveFade waited={waited}>{children}</ArriveFade> : children}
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

interface Swap {
  readonly mesh: Mesh;
  readonly original: Material | Material[];
  readonly clones: readonly Material[];
  readonly opacity: readonly number[];
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** See-through copies of everything under `root`, worn until `restore`. */
function wearClones(root: Group): Swap[] {
  const swaps: Swap[] = [];
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    const original = mesh.material;
    const list = Array.isArray(original) ? original : [original];
    const clones = list.map((material) => {
      const copy = material.clone();
      copy.transparent = true;
      copy.opacity = 0;
      return copy;
    });
    swaps.push({ mesh, original, clones, opacity: list.map((m) => m.opacity) });
    mesh.material = Array.isArray(original) ? clones : (clones[0] ?? original);
  });
  return swaps;
}

/** Where a late model is: just here, having its shaders built, or fading up. */
type Arrival =
  | { readonly at: 'landed' }
  | { readonly at: 'compiling' }
  | { readonly at: 'fading'; start: number; readonly swaps: readonly Swap[] };

/**
 * Fades a late model in.
 *
 * Materials are shared between every copy of a model, so the fade works on
 * clones: each mesh gets see-through copies for a quarter of a second, and
 * its own materials back the moment the fade ends. A mesh whose material was
 * changed meanwhile keeps the new one.
 *
 * It stays hidden until its shaders are built. A see-through copy is a
 * different shader from the solid one, so an arrival used to stop two frames
 * dead: one as the fade began and one as it ended.
 */
function ArriveFade({
  waited,
  children,
}: {
  readonly waited: RefObject<boolean>;
  readonly children: ReactNode;
}): React.JSX.Element {
  const group = useRef<Group>(null);
  const arrival = useRef<Arrival | null>(null);
  const worn = useRef<readonly Swap[]>([]);

  useLayoutEffect(() => {
    const root = group.current;
    if (!waited.current || root === null) return;
    root.visible = false;
    arrival.current = { at: 'landed' };
    return () => {
      restore(worn.current);
      worn.current = [];
      arrival.current = null;
      root.visible = true;
    };
  }, [waited]);

  useFrame(({ gl, camera, scene, clock }) => {
    const now = arrival.current;
    const root = group.current;
    if (now === null || root === null || now.at === 'compiling') return;

    if (now.at === 'landed') {
      const compiling: Arrival = { at: 'compiling' };
      arrival.current = compiling;
      const build = (): Promise<void> =>
        compileQuietly(gl, root, camera, scene, perfStats.postPasses > 0);
      const solid = build();
      const swaps = reducedMotion() ? [] : wearClones(root);
      worn.current = swaps;
      const show = (): void => {
        /* Gone, or landed again, while the shaders were building. */
        if (arrival.current !== compiling) return;
        root.visible = true;
        arrival.current = swaps.length === 0 ? null : { at: 'fading', start: -1, swaps };
      };
      /* A build that fails is shown anyway: the draw reports it as it always has. */
      Promise.all([solid, swaps.length === 0 ? null : build()]).then(show, show);
      return;
    }

    const time = clock.elapsedTime * 1000;
    if (now.start < 0) now.start = time;
    const t = Math.min(1, (time - now.start) / MODEL_ARRIVAL.fadeMs);
    const eased = t * t * (3 - 2 * t);
    for (const swap of now.swaps) {
      swap.clones.forEach((clone, i) => {
        clone.opacity = (swap.opacity[i] ?? 1) * eased;
      });
    }
    if (t >= 1) {
      restore(now.swaps);
      worn.current = [];
      arrival.current = null;
    }
  });

  return <group ref={group}>{children}</group>;
}

function restore(swaps: readonly Swap[]): void {
  for (const swap of swaps) {
    const current = swap.mesh.material;
    const stillOurs = Array.isArray(current)
      ? current === (swap.clones as Material[]) || current.every((m, i) => m === swap.clones[i])
      : swap.clones.includes(current);
    if (stillOurs) swap.mesh.material = swap.original;
    for (const clone of swap.clones) clone.dispose();
  }
}
