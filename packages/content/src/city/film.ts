/**
 * The city film's camera (`docs/research/2026-12-15-city-quality.md` rule
 * 12): keys on a centripetal spline, one for where the lens is and one for
 * what it looks at, eased in and out. Slow is smooth: no stretch of it is
 * faster than a brisk walk at street level.
 *
 * The story on the pavement outside Number 14 (`STREET_SCENE`) starts at
 * `storyFromS`, so the camera arrives before the first line.
 */

export interface FilmKey {
  /** Seconds into the film. */
  readonly t: number;
  readonly pos: readonly [number, number, number];
  readonly look: readonly [number, number, number];
  /** The lens's vertical field from this key on, degrees; the page's own when left out. */
  readonly fov?: number;
}

export interface FilmDef {
  readonly seconds: number;
  readonly storyFromS: number;
  /** Metres round the lens no passing car is drawn in: the lens stands in a lane. */
  readonly lensClearM: number;
  readonly keys: readonly FilmKey[];
}

export const CITY_FILM: FilmDef = {
  seconds: 56,
  storyFromS: 4,
  lensClearM: 5,
  keys: [
    { t: 0, pos: [8, 13, 37], look: [-10, 2, 17] },
    { t: 6, pos: [-1, 5.5, 29.5], look: [-10, 1.3, 18.8] },
    { t: 12, pos: [-6, 2.3, 25.6], look: [-9.4, 1.1, 18.8] },
    { t: 18, pos: [-9, 2, 24.6], look: [-9.6, 1.1, 18.8] },
    { t: 23.5, pos: [-15.5, 2.2, 25.2], look: [-20, 1.1, 18.9] },
    { t: 29, pos: [-15.6, 1.75, 24.2], look: [-16, 0.9, 19] },
    { t: 34, pos: [-13.6, 1.5, 22.8], look: [-14.6, 0.95, 18.9] },
    { t: 40, pos: [-11.4, 2.2, 24.6], look: [-12, 1, 18.8] },
    { t: 47, pos: [-4, 3.2, 26.2], look: [-5, 1.2, 18.8] },
    { t: 56, pos: [12, 14, 31], look: [-6, 3, 14] },
  ],
};
