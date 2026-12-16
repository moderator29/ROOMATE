/**
 * Where a fall of rain or snow happens, when it is not round the camera:
 * a fixed box, and a hole in it where nothing falls (a room's plan, seen
 * from inside, so the weather falls past the windows and never indoors).
 */

export interface FallRegion {
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  /** Nothing falls over this rectangle: min x, min z, max x, max z. */
  readonly hole: readonly [number, number, number, number];
}

/** How many of `perCameraBox` fit in the region, at the same density. */
export function countFor(
  region: FallRegion,
  perCameraBox: number,
  boxM: number,
  highM: number,
): number {
  const [x, y, z] = region.size;
  const share = (x * y * z) / (boxM * boxM * highM);
  return Math.max(1, Math.round(perCameraBox * share));
}

/** GLSL: 0 inside the hole, 1 outside it, with a soft edge. */
export const HOLE_GLSL = `
uniform vec4 uHole;
float outsideHole( vec3 p ) {
  vec2 inside = step( uHole.xy, p.xz ) * step( p.xz, uHole.zw );
  return 1.0 - inside.x * inside.y;
}
`;
