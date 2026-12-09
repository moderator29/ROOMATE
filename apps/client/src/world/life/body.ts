/**
 * The city's person, as a ruler.
 *
 * Until 9 December this file built the crowd's figure out of boxes — feet,
 * legs, a torso, a skull with a face merged into it — and the founder read
 * the result as a blocky placeholder man rather than a raccoon. The crowd is
 * now drawn from the cast's own models (`Crowd.tsx`), each stood at the
 * height this ruler gives it, so the geometry is gone and the measurements
 * stay: the street's furniture, stalls and benches are all tested against
 * the people who use them, and these are those people's proportions, in
 * metres at a build of 1.
 *
 * `soleY` is the bottom of the foot and `bodyY` its negative, so the soles
 * are on the paving; the crown is `headY + headRadius`, which is
 * `FIGURE_HEIGHT_M` in `packages/content`.
 */
export const FIGURE = {
  soleY: -0.46,
  bodyY: 0.46,
  /** Centre of the skull. */
  headY: 0.99,
  headRadius: 0.2,
  /** Top of the thigh, below the body's centre: where a sitter's hip is. */
  hipY: -0.06,
} as const;
