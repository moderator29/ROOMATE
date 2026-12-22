/**
 * Where a directed shot is aimed on the plan, metres. The stage that frames
 * the shot leaves it in the camera's `userData.shotAim`, and the house reads
 * it to know which walls stand between the lens and what it is looking at.
 */
export type ShotAim = readonly [x: number, z: number];

export function readShotAim(userData: Readonly<Record<string, unknown>>): ShotAim | null {
  const aim = userData['shotAim'];
  if (!Array.isArray(aim)) return null;
  const [x, z] = aim as readonly unknown[];
  return typeof x === 'number' && typeof z === 'number' ? [x, z] : null;
}
