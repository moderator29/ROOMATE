/**
 * Whether a point sits inside the cutaway cone the props dissolve in.
 *
 * The same test `props/materials.ts` runs per pixel, run once per frame for
 * a whole overlay: a painted screen laid over a prop has its own material,
 * so without this the prop dissolves and its screen stays hanging in front
 * of the camera.
 */

export interface CutCone {
  readonly camera: { readonly x: number; readonly y: number; readonly z: number };
  readonly focus: { readonly x: number; readonly y: number; readonly z: number };
  readonly radius: number;
  readonly clearance: number;
  /** How much wider the cone is where it leaves the camera, as a fraction. */
  readonly flare: number;
}

export function inCutaway(x: number, y: number, z: number, cone: CutCone): boolean {
  if (cone.radius <= 0) return false;
  const ax = cone.focus.x - cone.camera.x;
  const ay = cone.focus.y - cone.camera.y;
  const az = cone.focus.z - cone.camera.z;
  const span = Math.hypot(ax, ay, az);
  if (span < 0.001) return false;
  const px = x - cone.camera.x;
  const py = y - cone.camera.y;
  const pz = z - cone.camera.z;
  const along = (px * ax + py * ay + pz * az) / span;
  if (along <= 0 || along >= span - cone.clearance) return false;
  const k = along / span;
  const radial = Math.hypot(px - ax * k, py - ay * k, pz - az * k);
  const reach = cone.radius * (1 + cone.flare * (1 - k));
  return radial < reach;
}
