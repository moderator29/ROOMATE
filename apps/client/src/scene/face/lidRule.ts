/**
 * The colour a lid, and the lash line along it, is drawn in.
 *
 * Each rule is written once, as a term that gives both the shader's source
 * and its value: the face shader is built from `glsl`, and a test asks `at`
 * what a rig's lid comes out as. So a test of the rule is a test of what
 * the shader was built from, not of a copy of it.
 */

import { FACE_DRAW } from '@roomate/content';

/** A colour by channel, or one number for all three. */
export type LidValues = Readonly<Record<string, readonly [number, number, number] | number>>;

export interface Term {
  readonly glsl: string;
  /** Its value in one colour channel. */
  at(values: LidValues, channel: 0 | 1 | 2): number;
}

const f = (value: number): string => value.toFixed(4);

/** A uniform or a local of the shader, by its name there. */
const named = (id: string): Term => ({
  glsl: id,
  at: (values, channel) => {
    const value = values[id];
    if (value === undefined) throw new Error(`the lid rule reads ${id}, which was not given`);
    return typeof value === 'number' ? value : value[channel];
  },
});
const colour = (r: number, g: number, b: number): Term => ({
  glsl: `vec3(${f(r)}, ${f(g)}, ${f(b)})`,
  at: (_, channel) => [r, g, b][channel] ?? 0,
});
const grey = (value: number): Term => colour(value, value, value);
const scalar = (value: number): Term => ({ glsl: f(value), at: () => value });
const add = (a: Term, b: Term): Term => ({
  glsl: `(${a.glsl} + ${b.glsl})`,
  at: (values, channel) => a.at(values, channel) + b.at(values, channel),
});
const times = (a: Term, b: Term): Term => ({
  glsl: `(${a.glsl} * ${b.glsl})`,
  at: (values, channel) => a.at(values, channel) * b.at(values, channel),
});
const least = (a: Term, b: Term): Term => ({
  glsl: `min(${a.glsl}, ${b.glsl})`,
  at: (values, channel) => Math.min(a.at(values, channel), b.at(values, channel)),
});
const unit = (a: Term): Term => ({
  glsl: `clamp(${a.glsl}, 0.0, 1.0)`,
  at: (values, channel) => Math.min(1, Math.max(0, a.at(values, channel))),
});
const mix = (a: Term, b: Term, share: Term): Term => ({
  glsl: `mix(${a.glsl}, ${b.glsl}, ${share.glsl})`,
  at: (values, channel) => {
    const k = share.at(values, channel);
    return a.at(values, channel) * (1 - k) + b.at(values, channel) * k;
  },
});
/** A colour's green, which stands for how light it is: one answer for all three channels. */
const green = (a: Term): Term => ({ glsl: `${a.glsl}.g`, at: (values) => a.at(values, 1) });
/** 1 where `value` has reached `edge`. */
const reached = (edge: Term, value: Term): Term => ({
  glsl: `step(${edge.glsl}, ${value.glsl})`,
  at: (values, channel) => (value.at(values, channel) >= edge.at(values, channel) ? 1 : 0),
});

/**
 * The lid itself: the mask fur, lifted only as far as the lid is open. The
 * lift is a blink's, so it reads at a distance; a lid held shut is the
 * mask's own colour. Reads `roomateFaceLid` and `lid` (0 shut, 1 open).
 */
export const LID_COLOUR: Term = add(
  named('roomateFaceLid'),
  times(grey(FACE_DRAW.lidLift), unit(named('lid'))),
);

/**
 * What covers the painted eye: the lid, or behind a tinted lens the lens;
 * over the frame it is always the lid. Reads `lidCol`, `roomateFaceLensColour`,
 * `tinted` and `overFrame`.
 */
export const LID_COVER: Term = mix(
  mix(named('lidCol'), named('roomateFaceLensColour'), named('tinted')),
  named('lidCol'),
  named('overFrame'),
);

/**
 * The lash line along the lid: a shade darker than the lid, and on a mask
 * too dark to go darker, a shade lighter, so a shut eye is always an arc
 * and never nothing. Reads `under`, the cover it runs along.
 */
export const LASH_COLOUR: Term = mix(
  add(named('under'), grey(FACE_DRAW.lashLiftOnDark)),
  least(colour(0.05, 0.04, 0.04), times(named('under'), scalar(FACE_DRAW.lashUnderLid))),
  reached(scalar(FACE_DRAW.lashDarkBelow), green(named('under'))),
);
