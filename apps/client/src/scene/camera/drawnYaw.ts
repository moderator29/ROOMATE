import type { Camera, Vector3 } from 'three';

const DEG = Math.PI / 180;

/**
 * The bearing the picture is really taken from, in degrees, as `CAMERA.yaw`
 * counts it. The lens goes no faster than an eye can follow, so for a moment
 * it looks another way than the rules would have it, and a push up the glass
 * goes up the picture the player sees, not the one it is on its way to.
 *
 * It is the whole number of turns nearest `wanted`, so nothing that eases
 * from one to the next goes round the long way.
 */
export function drawnYaw(camera: Camera, wanted: number, scratch: Vector3): number {
  const way = camera.getWorldDirection(scratch);
  const drawn = Math.atan2(-way.x, -way.z) / DEG;
  return wanted + ((((drawn - wanted + 180) % 360) + 360) % 360) - 180;
}
