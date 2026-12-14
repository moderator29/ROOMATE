/**
 * GLSL shared by the quarter's own shaders: hashes, a value noise, and the
 * one fog every surface in the quarter fades into, so a facade, the road
 * and a sign all disappear into the same blue at the same distance.
 */

export const GLSL_COMMON = /* glsl */ `
float qHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float qNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = qHash(i);
  float b = qHash(i + vec2(1.0, 0.0));
  float c = qHash(i + vec2(0.0, 1.0));
  float d = qHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 qFog(vec3 colour, float depth, vec3 fogColour, float density) {
  float f = 1.0 - exp(-density * density * depth * depth);
  return mix(colour, fogColour, clamp(f, 0.0, 1.0));
}
`;
