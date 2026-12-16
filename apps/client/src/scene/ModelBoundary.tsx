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

/**
 * Fades a late model in.
 *
 * Materials are shared between every copy of a model, so the fade works on
 * clones: each mesh gets see-through copies for a quarter of a second, and
 * its own materials back the moment the fade ends. A mesh whose material was
 * changed meanwhile keeps the new one.
 */
function ArriveFade({
  waited,
  children,
}: {
  readonly waited: RefObject<boolean>;
  readonly children: ReactNode;
}): React.JSX.Element {
  const group = useRef<Group>(null);
  const fade = useRef<{ start: number; swaps: Swap[] } | null>(null);

  useLayoutEffect(() => {
    const root = group.current;
    if (!waited.current || root === null || reducedMotion()) return;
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
    if (swaps.length === 0) return;
    fade.current = { start: -1, swaps };
    return () => {
      restore(swaps);
      fade.current = null;
    };
  }, [waited]);

  useFrame((state) => {
    const running = fade.current;
    if (running === null) return;
    const now = state.clock.elapsedTime * 1000;
    if (running.start < 0) running.start = now;
    const t = Math.min(1, (now - running.start) / MODEL_ARRIVAL.fadeMs);
    const eased = t * t * (3 - 2 * t);
    for (const swap of running.swaps) {
      swap.clones.forEach((clone, i) => {
        clone.opacity = (swap.opacity[i] ?? 1) * eased;
      });
    }
    if (t >= 1) {
      restore(running.swaps);
      fade.current = null;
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
