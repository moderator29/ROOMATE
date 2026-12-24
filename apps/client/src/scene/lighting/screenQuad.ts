/**
 * The one piece of geometry every painted background in the game is drawn
 * on: a quad in clip space, as far away as the camera sees, that ignores the
 * camera, costs one draw call and needs no texture.
 *
 * The sky behind the flat (`Backdrop`) and the studio sweep behind the
 * character test (`StudioSweep`) are the same machine with a different
 * fragment shader, so they share this vertex stage rather than each
 * inventing one.
 */

/** Hands the fragment shader the canvas coordinate, 0 to 1 in each axis. */
export const SCREEN_QUAD_VERTEX = /* glsl */ `
  varying vec2 vScreen;
  void main() {
    vScreen = uv;
    gl_Position = vec4(position.xy * 2.0, 1.0, 1.0);
  }
`;

/**
 * A number as GLSL source. Tuning lives in `@roomate/content`, and a shader
 * cannot read it at runtime without a uniform per value, so the constants
 * are baked into the source instead.
 */
export const glsl = (value: number): string => value.toFixed(5);

/**
 * Linear to sRGB, for a raw shader.
 *
 * Three converts every colour handed to it into linear space, and adds the
 * conversion back on the end of a built-in material's shader. A raw
 * `ShaderMaterial` gets no such help, so a painted gradient comes out far
 * darker than the hex it was written with unless it converts itself.
 */
export const SRGB_OUT = /* glsl */ `
  vec3 roomateToSrgb(vec3 linear) {
    vec3 high = pow(linear, vec3(0.41666)) * 1.055 - 0.055;
    vec3 low = linear * 12.92;
    return mix(high, low, step(linear, vec3(0.0031308)));
  }
`;
