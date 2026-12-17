/**
 * The city film's camera (`CITY_FILM`): development builds only, behind
 * `&film=city`. It takes the lens from whatever camera rig the street has
 * and flies the keys, and its clock is the one the street's story reads, so
 * the camera and the comedy can never drift apart.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, Vector3 } from 'three';
import { CITY_FILM, type FilmDef } from '@roomate/content';

/** The film's clock, in milliseconds. Read by the story; written here. */
export const FILM_CLOCK = { current: 0 };

export function filmAsked(): boolean {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return false;
  return new URLSearchParams(window.location.search).get('film') === 'city';
}

/**
 * `&filmat=<seconds>` holds the film at one moment, for a still; the story
 * and the camera stop there, the snow and the traffic do not.
 */
function heldAt(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('filmat');
  const at = raw === null ? NaN : Number(raw);
  return Number.isFinite(at) ? at : null;
}

/** Eased at the two ends only: the middle is a steady glide. */
function glide(u: number): number {
  const edge = 0.08;
  if (u < edge) return (u * u) / (2 * edge * (1 - edge));
  if (u > 1 - edge) return 1 - ((1 - u) * (1 - u)) / (2 * edge * (1 - edge));
  return (u - edge / 2) / (1 - edge);
}

/** The key time a moment of the film plays: the whole move eases in and out. */
export function keyTimeAt(film: FilmDef, seconds: number): number {
  return film.seconds * glide(Math.min(1, Math.max(0, seconds / film.seconds)));
}

/** Where on the spline a moment falls: keys are spaced in time, not evenly. */
export function splineAt(film: FilmDef, seconds: number): number {
  const keys = film.keys;
  const t = keyTimeAt(film, seconds);
  for (let i = 0; i < keys.length - 1; i += 1) {
    const a = keys[i];
    const b = keys[i + 1];
    if (a !== undefined && b !== undefined && t <= b.t) {
      return (i + (t - a.t) / (b.t - a.t)) / (keys.length - 1);
    }
  }
  return 1;
}

export function FilmCamera({ film = CITY_FILM }: { readonly film?: FilmDef }): null {
  const { lens, aim } = useMemo(
    () => ({
      lens: new CatmullRomCurve3(
        film.keys.map((k) => new Vector3(...k.pos)),
        false,
        'centripetal',
      ),
      aim: new CatmullRomCurve3(
        film.keys.map((k) => new Vector3(...k.look)),
        false,
        'centripetal',
      ),
    }),
    [film],
  );
  const target = useMemo(() => new Vector3(), []);
  const held = useMemo(() => heldAt(), []);
  /*
   * `&filmhold=1` keeps the film on its first frame until the recorder,
   * once the street has loaded, calls `window.roomateFilmStart()`.
   */
  const waiting = useRef(
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('filmhold'),
  );
  useEffect(() => {
    const start = (fromMs = 0): void => {
      FILM_CLOCK.current = fromMs;
      waiting.current = false;
    };
    Object.assign(window, { roomateFilmStart: start });
    return () => {
      Reflect.deleteProperty(window, 'roomateFilmStart');
    };
  }, []);
  useFrame(({ camera }, delta) => {
    FILM_CLOCK.current = waiting.current
      ? FILM_CLOCK.current
      : held !== null
        ? held * 1000
        : Math.min(FILM_CLOCK.current + Math.min(delta, 0.1) * 1000, film.seconds * 1000);
    const u = splineAt(film, FILM_CLOCK.current / 1000);
    lens.getPoint(u, camera.position);
    aim.getPoint(u, target);
    camera.lookAt(target);
  });
  return null;
}
