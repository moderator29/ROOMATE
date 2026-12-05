/**
 * The one piece of geometry every painted background in the game is drawn
 * on: a quad in clip space that ignores the camera, costs one draw call and
 * needs no texture.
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
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

/**
 * A number as GLSL source. Tuning lives in `@roomate/content`, and a shader
 * cannot read it at runtime without a uniform per value, so the constants
 * are baked into the source instead.
 */
export const glsl = (value: number): string => value.toFixed(5);
