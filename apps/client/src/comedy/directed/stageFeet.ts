/**
 * Where a staged raccoon's feet are: the lowest of his ankle and toe joints,
 * in metres off the floor, after the clip, the build and the stage have all
 * moved him. The founder's stills showed a thief standing in the air at the
 * fridge; this is the reading that says so without a picture.
 */

import { Vector3, type Object3D } from 'three';

/** The name a staged raccoon's group carries, so his feet can be found. */
export const STAGE_ACTOR_PREFIX = 'stage-actor:';

/** The joints that rest on the floor when he stands. */
const CONTACTS = /^mixamorig:?(Left|Right)(Foot|ToeBase|Toe_End)$/;

const at = new Vector3();

/** The lowest floor joint under `root`, world metres, or null for a rig with none. */
export function lowestContactY(root: Object3D): number | null {
  root.updateWorldMatrix(true, true);
  let low = Infinity;
  root.traverse((child) => {
    if (!CONTACTS.test(child.name)) return;
    child.getWorldPosition(at);
    low = Math.min(low, at.y);
  });
  return Number.isFinite(low) ? low : null;
}

export interface StagedFeet {
  readonly id: string;
  /** Lowest floor joint, world metres. */
  readonly feetY: number;
}

/** Every staged raccoon under `scene` and where his feet are. */
export function stagedFeet(scene: Object3D): readonly StagedFeet[] {
  const out: StagedFeet[] = [];
  scene.traverse((child) => {
    if (!child.name.startsWith(STAGE_ACTOR_PREFIX)) return;
    const feetY = lowestContactY(child);
    if (feetY !== null) out.push({ id: child.name.slice(STAGE_ACTOR_PREFIX.length), feetY });
  });
  return out;
}
