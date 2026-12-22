/**
 * The film's lens: a list of shots, each a few keys in film seconds. Inside
 * a shot the lens glides along a centripetal spline through its keys, eased
 * at both ends; between shots it cuts. A small, seeded drift makes a held
 * shot breathe like a hand-held camera without ever shaking.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, PerspectiveCamera, Vector3, type Object3D } from 'three';
import { filmSeconds, smooth } from './clock.ts';

export type Vec3 = readonly [number, number, number];

export interface CamKey {
  /** Film seconds. */
  readonly t: number;
  readonly pos: Vec3;
  readonly look: Vec3;
  /** Vertical field of view, degrees. Eased between keys. */
  readonly fov?: number;
}

export interface Shot {
  readonly from: number;
  readonly to: number;
  readonly keys: readonly CamKey[];
  /** Metres of slow hand-held drift; 0 for a locked-off shot. */
  readonly drift?: number;
  /** Keys are in the anchor's frame (a car's body), not the world's. */
  readonly rel?: boolean;
}

interface Built {
  readonly shot: Shot;
  readonly lens: CatmullRomCurve3 | null;
  readonly aim: CatmullRomCurve3 | null;
}

const DEFAULT_FOV = 40;

/** Where between the keys a moment falls, 0 to 1 along the curve, eased at the ends. */
function curveAt(keys: readonly CamKey[], t: number): number {
  const first = keys[0];
  const last = keys[keys.length - 1];
  if (first === undefined || last === undefined || last.t <= first.t) return 0;
  /* Ease the whole move, then find the span: the middle stays a steady glide. */
  const u = smooth(t, first.t, last.t);
  const eased =
    first.t + (last.t - first.t) * (0.5 * u + 0.5 * ((t - first.t) / (last.t - first.t)));
  const clamped = Math.min(last.t, Math.max(first.t, eased));
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i];
    const b = keys[i + 1];
    if (a !== undefined && b !== undefined && clamped <= b.t) {
      return (i + (clamped - a.t) / Math.max(1e-6, b.t - a.t)) / (keys.length - 1);
    }
  }
  return 1;
}

function fovAt(keys: readonly CamKey[], t: number): number {
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i];
    const b = keys[i + 1];
    if (a !== undefined && b !== undefined && t <= b.t) {
      const u = smooth(t, a.t, b.t);
      return (a.fov ?? DEFAULT_FOV) + ((b.fov ?? DEFAULT_FOV) - (a.fov ?? DEFAULT_FOV)) * u;
    }
  }
  return keys[keys.length - 1]?.fov ?? keys[0]?.fov ?? DEFAULT_FOV;
}

/** The shots with their curves made, once. */
export function buildShots(shots: readonly Shot[]): readonly Built[] {
  const curve = (points: readonly Vec3[]): CatmullRomCurve3 =>
    new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      false,
      'centripetal',
    );
  return shots.map((shot) =>
    shot.keys.length > 1
      ? {
          shot,
          lens: curve(shot.keys.map((k) => k.pos)),
          aim: curve(shot.keys.map((k) => k.look)),
        }
      : { shot, lens: null, aim: null },
  );
}

/**
 * Where the lens is and what it looks at, `t` seconds in, in the shot's own
 * frame; the shot it is, or null when there is none.
 */
export function lensAt(
  built: readonly Built[],
  t: number,
  position: Vector3,
  look: Vector3,
): Shot | null {
  const current =
    built.find((b) => t >= b.shot.from && t < b.shot.to) ??
    (t < (built[0]?.shot.from ?? 0) ? built[0] : built[built.length - 1]);
  if (current === undefined) return null;
  const { shot, lens, aim } = current;
  if (lens === null || aim === null) {
    const only = shot.keys[0];
    if (only === undefined) return null;
    position.set(...only.pos);
    look.set(...only.look);
  } else {
    const u = curveAt(shot.keys, t);
    lens.getPoint(u, position);
    aim.getPoint(u, look);
  }
  const drift = shot.drift ?? 0;
  if (drift > 0) {
    position.x += Math.sin(t * 0.61 + 1.3) * drift + Math.sin(t * 1.37) * drift * 0.3;
    position.y += Math.sin(t * 0.83 + 0.4) * drift * 0.6;
    look.x += Math.sin(t * 0.47 + 2.1) * drift * 0.5;
  }
  return shot;
}

export function ShotCamera({
  shots,
  anchor,
  seconds = filmSeconds,
}: {
  readonly shots: readonly Shot[];
  /** What a `rel` shot's keys ride on, read each frame. */
  readonly anchor?: { readonly current: Object3D | null };
  /** The clock the shots are timed on; film 3's own unless a film passes its own. */
  readonly seconds?: () => number;
}): null {
  const built = useMemo(() => buildShots(shots), [shots]);
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const t = seconds();
    const shot = lensAt(built, t, camera.position, look);
    if (shot === null) return;
    const on = shot.rel === true ? anchor?.current : null;
    if (on !== null && on !== undefined) {
      on.updateWorldMatrix(true, false);
      camera.position.applyMatrix4(on.matrixWorld);
      look.applyMatrix4(on.matrixWorld);
    }
    camera.lookAt(look);
    if (camera instanceof PerspectiveCamera) {
      const fov = fovAt(shot.keys, t);
      if (Math.abs(camera.fov - fov) > 1e-4) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  }, -1);
  return null;
}
