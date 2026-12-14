/**
 * Where the review harness stands (W-01).
 *
 * Pure: a door, the way the front looks out, and a shot in; a camera position
 * and an aim point out. The same rule for every place, so two lanes' frames
 * can be put side by side and mean the same thing.
 */

export interface ReviewDoor {
  readonly x: number;
  readonly z: number;
  /** Unit vector out of the front door, across the street. */
  readonly outX: number;
  readonly outZ: number;
}

export interface ReviewShotSpec {
  readonly id: string;
  readonly distance: number;
  readonly height: number;
  readonly aimHeight: number;
}

export interface ReviewCamera {
  readonly position: readonly [number, number, number];
  readonly aim: readonly [number, number, number];
}

/** How far out from the frontage the street frame stands, metres: on the far kerb line. */
const STREET_OFFSET = 4.5;

/**
 * The camera for a shot.
 *
 * - From the air the camera is `distance` away along the line of sight, up at
 *   its height and out over the street, looking at the door.
 * - Down the street it stands in the carriageway, `distance` along the
 *   frontage, at eye height: the frame that shows a street as a street.
 * - The low follow and the entrance frames stand straight out from the door.
 */
export function reviewCamera(
  door: ReviewDoor,
  shot: ReviewShotSpec,
  side: 1 | -1 = 1,
): ReviewCamera {
  const alongX = door.outZ * side;
  const alongZ = -door.outX * side;
  const aim: readonly [number, number, number] = [door.x, shot.aimHeight, door.z];

  if (shot.height >= shot.distance * 0.5) {
    /* An aerial: the distance is the line of sight, not the ground run. */
    const ground = Math.sqrt(Math.max(0, shot.distance ** 2 - shot.height ** 2));
    return {
      position: [
        door.x + door.outX * ground * 0.8 + alongX * ground * 0.6,
        shot.height,
        door.z + door.outZ * ground * 0.8 + alongZ * ground * 0.6,
      ],
      aim,
    };
  }
  if (shot.distance >= 30) {
    return {
      position: [
        door.x + door.outX * STREET_OFFSET + alongX * shot.distance,
        shot.height,
        door.z + door.outZ * STREET_OFFSET + alongZ * shot.distance,
      ],
      aim: [door.x + door.outX * 1.5, shot.aimHeight, door.z + door.outZ * 1.5],
    };
  }
  /* A touch off the axis, so a front is seen with depth and not as a flat elevation. */
  const skew = shot.distance >= 5 ? 0.22 : 0;
  return {
    position: [
      door.x + door.outX * shot.distance + alongX * shot.distance * skew,
      shot.height,
      door.z + door.outZ * shot.distance + alongZ * shot.distance * skew,
    ],
    aim,
  };
}

/** Straight-line distance from the camera to the door at ground level, metres. */
export function reviewRange(door: ReviewDoor, camera: ReviewCamera): number {
  const [x, y, z] = camera.position;
  return Math.hypot(x - door.x, y, z - door.z);
}

export interface ReviewBlocker {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** How much of the sight line from the camera to the door runs through something solid, 0 to 1. */
export function sightBlocked(
  door: ReviewDoor,
  camera: ReviewCamera,
  blockers: readonly ReviewBlocker[],
): number {
  const samples = 24;
  let inside = 0;
  for (let i = 0; i < samples; i += 1) {
    /* Stop short of the door: the door is in a wall, and the wall is not in the way. */
    const t = (i / samples) * 0.9;
    const x = camera.position[0] + (door.x + door.outX * 1.5 - camera.position[0]) * t;
    const z = camera.position[2] + (door.z + door.outZ * 1.5 - camera.position[2]) * t;
    if (blockers.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)) inside += 1;
  }
  return inside / samples;
}

/** True when the camera itself stands inside something solid. */
export function cameraInside(camera: ReviewCamera, blockers: readonly ReviewBlocker[]): boolean {
  const [x, , z] = camera.position;
  /* A little room round the lens: a camera a hand from a wall sees only the wall. */
  const pad = 0.6;
  return blockers.some(
    (b) => x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad,
  );
}

/**
 * The camera for a shot, placed so it sees the door.
 *
 * It tries the named distance on one side and then the other, then steps
 * in closer, and takes the first place where the lens is outside everything
 * solid and the line to the door is clear. If nowhere is clear it takes the
 * least blocked, and the harness's blocked-frame check says so.
 */
export function clearReviewCamera(
  door: ReviewDoor,
  shot: ReviewShotSpec,
  blockers: readonly ReviewBlocker[],
): ReviewCamera {
  if (shot.height >= shot.distance * 0.5) return reviewCamera(door, shot, 1);
  let best: ReviewCamera | null = null;
  let bestScore = Infinity;
  for (const scale of [1, 0.8, 0.62, 0.45]) {
    for (const side of [1, -1] as const) {
      const camera = reviewCamera(door, { ...shot, distance: shot.distance * scale }, side);
      const score = sightBlocked(door, camera, blockers) + (cameraInside(camera, blockers) ? 1 : 0);
      if (score === 0) return camera;
      if (score < bestScore) {
        best = camera;
        bestScore = score;
      }
    }
  }
  return best ?? reviewCamera(door, shot, 1);
}
