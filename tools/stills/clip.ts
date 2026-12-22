/**
 * A clip as a list of beats: at a moment, some of the cast change what they
 * are doing, and where they stand, where they look and where the camera is
 * glide there over the beat's `over` seconds.
 */

import type {
  StillActor,
  StillLens,
  StillSpec,
  Vec3,
} from '../../apps/client/src/stills/stillStage.ts';

export const FPS = 24;

export interface Beat {
  /** Seconds in. */
  readonly t: number;
  /** Seconds the moves take; clips and faces change at once. */
  readonly over?: number;
  readonly cam?: StillLens;
  /** Only what changes, by the actor's id. */
  readonly cast?: Readonly<Record<string, Partial<StillActor>>>;
}

const GLIDES = ['x', 'z', 'y', 'facing', 'talk', 'seat'] as const;

const ease = (u: number): number => u * u * (3 - 2 * u);
const mix = (a: number, b: number, u: number): number => a + (b - a) * u;
const mixed = (a: Vec3, b: Vec3, u: number): Vec3 => [
  mix(a[0], b[0], u),
  mix(a[1], b[1], u),
  mix(a[2], b[2], u),
];

function actorAt(was: StillActor, change: Partial<StillActor>, u: number): StillActor {
  const now: Record<string, unknown> = { ...was, ...change };
  for (const key of GLIDES) {
    const [from, to] = [was[key], change[key]];
    if (from !== undefined && to !== undefined) now[key] = mix(from, to, u);
  }
  if (was.look !== undefined && change.look !== undefined)
    now['look'] = mixed(was.look, change.look, u);
  return now as unknown as StillActor;
}

/** The stage as it stands `t` seconds in. */
export function specAt(opening: StillSpec, beats: readonly Beat[], t: number): StillSpec {
  let spec = opening;
  for (const beat of beats) {
    if (t < beat.t) break;
    const over = beat.over ?? 0;
    const u = over === 0 ? 1 : ease(Math.min(1, (t - beat.t) / over));
    const { cam, cast } = spec;
    spec = {
      ...spec,
      ...(cam === undefined || beat.cam === undefined
        ? {}
        : {
            cam: {
              pos: mixed(cam.pos, beat.cam.pos, u),
              look: mixed(cam.look, beat.cam.look, u),
              fov: mix(cam.fov, beat.cam.fov, u),
            },
          }),
      ...(cast === undefined
        ? {}
        : {
            cast: cast.map((one) => {
              const change = beat.cast?.[one.id];
              return change === undefined ? one : actorAt(one, change, u);
            }),
          }),
    };
  }
  return spec;
}
